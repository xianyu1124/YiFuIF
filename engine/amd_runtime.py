"""Optional Windows HIP backend. No ROCm DLLs are loaded in the normal worker."""
from pathlib import Path
import hashlib
import json
import os
import queue
import re
import subprocess
import sys
import threading
from types import SimpleNamespace

if __name__=='__main__':
    sys.path.insert(0,str(Path(__file__).resolve().parent))

import gpu_runtime
from model_store import UserError

ROOT = gpu_runtime.ROOT/'ROCm-7.2-CT2-4.9.4'
# Intersection of the packaged rocBLAS kernels and the Windows CT2 wheel.
ARCHES = {'gfx1100', 'gfx1101', 'gfx1102', 'gfx1150', 'gfx1151', 'gfx1200', 'gfx1201'}
CANDIDATES = re.compile(
    r'\b(?:RX\s*(?:7900|7800|7700|7600|9070|9060)(?:XTX|XT|GRE|M|S)?|PRO\s+W(?:7900|7800|7700|7600)|'
    r'PRO\s+R9700|(?:8060|8050|8040|890|880)S?M?)\b', re.I)
# The installed tree is pinned independently of any mutable download cache.
FINGERPRINT = '2bd426954f58b6c727f5fda8a881c46b12bb18317dd4d63015fb4a6773a31eee'
FILES = 687
DISK_BYTES = 500743252


def verify(path, deep=True):
    """Refuse extra files (including import hooks), links, missing and modified files."""
    if not gpu_runtime.local(path) or not path.is_dir():
        return False
    try:
        files = []
        size = 0
        for base, dirs, names in os.walk(path):
            if len(dirs)>32 or len(names)>1024 or len(files)>FILES:
                return False
            for name in dirs+names:
                f = Path(base)/name
                if f.is_symlink() or f.is_junction():
                    return False
            for name in names:
                f = Path(base)/name
                if not f.is_file() or f.stat().st_nlink!=1:
                    return False
                size += f.stat().st_size
                files.append((f.relative_to(path).as_posix(), f))
        if len(files)!=FILES or size!=DISK_BYTES:
            return False
        if deep:
            tree = hashlib.sha256()
            for name,f in sorted(files):
                with f.open('rb') as data:
                    tree.update(name.encode()+b'\0'+hashlib.file_digest(data,'sha256').digest())
            return tree.hexdigest()==FINGERPRINT
        return True
    except (ValueError,OSError):
        return False


def remove():
    # Delete only the exact app-managed ROCm bundle. Never touch system drivers.
    import shutil
    if not verify(ROOT):
        raise UserError('AMD 组件目录或文件异常，未执行移除')
    try:
        shutil.rmtree(ROOT)
    except OSError:
        raise UserError('无法移除 AMD 组件，请检查文件占用') from None


def status(rows, deep=False):
    """A driver version is not proof that its HIP runtime works."""
    cards = [row for row in rows if row[0]=='amd']
    if not cards:
        return dict(state='none',available=False)
    _,name,driver = max(cards,key=lambda row:(bool(CANDIDATES.search(row[1])),bool(row[2])))
    state = 'unsupported'
    if 'MICROSOFT BASIC' in name.upper():
        state='driver'
    elif CANDIDATES.search(name):
        if not driver or sys.platform!="win32" or sys.getwindowsversion().build < 22000 or sys.version_info[:2]!=(3,12):
            state = 'driver' if not driver else 'platform'
        elif not verify(ROOT,deep):
            state = 'repair' if ROOT.exists() else 'missing'
        else:
            state = 'installed'
    if deep and state=='installed':
        try:
            probe=Session(ROOT,None,1,'auto')
            probe.close()
        except (RuntimeError,OSError,ValueError,KeyError):
            state='unavailable'
    return dict(name=name,driver=driver,state=state,available=state=='installed')


class Session:
    """One isolated GPU process per session. Bound all replies and timeouts, including native crashes."""
    shared = False

    def __init__(self, directory, weights, threads, lang, *, vulkan=None):
        self.model = SimpleNamespace(device='vulkan' if vulkan else 'amd',compute_type='float16')
        env = {k:v for k,v in os.environ.items() if k.upper() in {
            'SYSTEMROOT','WINDIR','TEMP','TMP','LOCALAPPDATA','APPDATA','USERPROFILE','PROGRAMDATA',
            'NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE','SYSTEMDRIVE','COMSPEC'}}
        env.update(PATH=str(Path(env['SYSTEMROOT'])/'System32'),OMP_NUM_THREADS='1',
                   OMP_WAIT_POLICY='PASSIVE',KMP_BLOCKTIME='0',OPENBLAS_NUM_THREADS='1',
                   ROCBLAS_USE_HIPBLASLT='0',HF_HUB_OFFLINE='1',HF_HUB_DISABLE_TELEMETRY='1')
        script=Path(__file__).resolve()
        if vulkan:
            script=script.with_name('vulkan_runtime.py')
        self.proc = subprocess.Popen([sys.executable,'-I','-B','-u','-X','utf8',str(script)],
            cwd=gpu_runtime.APP,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW)
        self.replies = queue.Queue(2)
        threading.Thread(target=self._read,args=(self.proc.stdout,self.replies),daemon=True).start()
        info = self._call(dict(vulkan=vulkan,root=str(directory),weights=str(weights) if weights else '',threads=threads),
                          timeout=90 if weights else 12)
        self.model.is_multilingual=info['multi']
        self.name=info['name']
        if not self.model.is_multilingual and lang not in ('en','auto'):
            self.close()
            raise UserError('英文专用模型只支持英语，请更换模型或原文语言')

    @staticmethod
    def _read(stream,replies):
        try:
            while line:=stream.readline(262144):
                replies.put_nowait(json.loads(line))
        except (ValueError,queue.Full,OSError):
            pass
        finally:
            try:
                replies.put_nowait(None)
            except queue.Full:
                pass

    def _call(self,params,audio=b'',timeout=45):
        try:
            if self.proc is None or self.proc.poll() is not None:
                raise RuntimeError
            self.proc.stdin.write(json.dumps(params).encode()+b'\n')
            if audio:
                self.proc.stdin.write(audio)
            self.proc.stdin.flush()
            reply=self.replies.get(timeout=timeout)
            if not isinstance(reply,dict) or not reply.get('ok'):
                raise RuntimeError
            return reply
        except (RuntimeError,OSError,queue.Empty,ValueError):
            self.close()
            raise RuntimeError('GPU worker') from None

    def transcribe(self,audio,**kwargs):
        if audio.size>16000*600:
            raise RuntimeError('AMD segment limit')
        data=audio.astype('<f4',copy=False).tobytes()
        result=self._call(dict(size=len(data),options=kwargs,shared=self.shared),data)
        return [SimpleNamespace(text=result['text'])],SimpleNamespace(language=result['lang'])

    def release_segment(self):
        self.shared=False

    def close(self):
        proc=getattr(self,'proc',None)
        if proc is not None:
            self.proc=None
            try:
                if proc.poll() is None:
                    proc.kill()
                proc.wait(timeout=5)
            except (OSError,subprocess.TimeoutExpired):
                pass
            for pipe in (proc.stdin,proc.stdout):
                try:
                    pipe.close()
                except OSError:
                    pass

    def __del__(self):
        try:
            self.close()
        except Exception:
            pass


def child():
    import ctypes as ct
    # Keep native library chatter off the private protocol pipe.
    output=sys.stdout
    sys.stdout=sys.stderr
    def reply(**kw):
        print(json.dumps(dict(ok=True,**kw)),file=output,flush=True)
    stream=sys.stdin.buffer
    req=json.loads(stream.readline(65536))
    root=Path(req['root'])
    if not verify(root):
        return
    sys.path.insert(0,str(root))
    core=root/'_rocm_sdk_core/bin'
    libs=root/'_rocm_sdk_libraries_custom/bin'
    handles=[os.add_dll_directory(str(p)) for p in (core,libs,root/'ctranslate2')]
    gpu_runtime.require_core()
    hip=ct.WinDLL(str(core/'amdhip64_7.dll'))
    count=ct.c_int()
    if hip.hipInit(0) or hip.hipGetDeviceCount(ct.byref(count)):
        return
    for index in range(min(32,count.value)):
        buf=ct.create_string_buffer(65536)
        properties=getattr(hip,'hipGetDevicePropertiesR0700',None) or hip.hipGetDevicePropertiesR0600
        if properties(buf,index):
            continue
        arch=re.search(rb'\bgfx[0-9a-f]+\b',buf.raw)
        if arch and arch[0].decode() in ARCHES:
            break
    else:
        return
    if hip.hipSetDevice(index):
        return
    import ctranslate2
    if (Path(ctranslate2.__file__).parent!=root/'ctranslate2'
            or 'float16' not in ctranslate2.get_supported_compute_types('cuda',index)):
        return
    if not req['weights']:
        reply(multi=True,name=buf.value.decode(errors='replace'))
        return
    import numpy as np
    from faster_whisper import WhisperModel
    # CTranslate2 exposes HIP through its unified "cuda" device enum.
    from run import session_type
    model=session_type(WhisperModel)(req['weights'],device='cuda',device_index=index,compute_type='float16',
                       cpu_threads=req['threads'],num_workers=1,local_files_only=True)
    if model.model.n_mels!=model.feature_extractor.mel_filters.shape[0]:
        return
    reply(multi=model.model.is_multilingual,name=buf.value.decode(errors='replace'))
    while header:=stream.readline(65536):
        req=json.loads(header)
        n=req['size']
        if not 0<n<=16000*600*4 or n%4:
            return
        data=stream.read(n)
        if len(data)!=n:
            return
        model.shared=req.get('shared',False)
        if not model.shared:
            model.release_segment()
        parts,info=model.transcribe(np.frombuffer(data,dtype='<f4').copy(),**req['options'])
        reply(text=''.join(p.text for p in parts),lang=info.language)


if __name__=='__main__':
    child()
