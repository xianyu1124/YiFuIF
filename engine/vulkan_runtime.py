"""Optional Windows Vulkan worker, isolated from the CUDA and HIP runtimes."""
import ctypes as ct
import json
import re
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

if __name__=='__main__':
    sys.path.insert(0,str(Path(__file__).resolve().parent))

import gpu_runtime
import model_store
import vulkan_model
from model_store import UserError

ROOT=gpu_runtime.ROOT/'Vulkan-1.9.6'
URL='https://api.nuget.org/v3-flatcontainer/whisper.net.runtime.vulkan/1.9.6/whisper.net.runtime.vulkan.1.9.6.nupkg'
SIZE=38798245
SHA='d2fcb589269d1a70ae164f1402adba977aad3504579dfb50fe993674527be11e'
DLLS={
    'ggml-base-whisper.dll':(697344,'c93203d665cc1dff6d8a30887780f714dbad488dff35e77bb69d7580c6507bc3'),
    'ggml-cpu-whisper.dll':(978944,'06fc010ea462f92024dc15e60d83566be7b9349033009d26e0b5764934df25b6'),
    'ggml-vulkan-whisper.dll':(40598528,'c580e2310b6bd5b5e76b07830abf2347014cda6008f6d51ee74ca20119955239'),
    'ggml-whisper.dll':(61440,'33ba7c112cc450dcc8a10678bc155f8acc8988938522c43986ef27f20fdad34e'),
    'whisper.dll':(488448,'8292f1e4134e2983d341d3d4a5cc666807793bc8e1136eee0756ffd23ac54006'),
}


def verified(root,deep=True):
    try:
        return (gpu_runtime.local(root) and root.is_dir() and {p.name for p in root.iterdir()}==set(DLLS)
                and all(gpu_runtime.file_ok(root/k,size,h,deep) and (root/k).stat().st_nlink==1
                        for k,(size,h) in DLLS.items()))
    except OSError:
        return False


def enumerate_devices():
    """Read the same physical-device order used by GGML_VK_VISIBLE_DEVICES."""
    P,U=ct.c_void_p,ct.c_uint32
    class App(ct.Structure):
        _fields_=[('kind',U),('next',P),('name',ct.c_char_p),('version',U),
                  ('engine',P),('ver',U),('api',U)]
    class Create(ct.Structure):
        _fields_=[('kind',U),('next',P),('flags',U),('app',ct.POINTER(App)),
                  ('layers',U),('layer_names',P),('extensions',U),('extension_names',P)]
    vk=ct.WinDLL('vulkan-1.dll',winmode=0x800)
    app=App(name=b'YiFuIF',api=(1<<22)|(2<<12))
    config=Create(kind=1,app=ct.pointer(app))
    instance=P()
    if vk.vkCreateInstance(ct.byref(config),None,ct.byref(instance)):
        return []
    try:
        count=U()
        if vk.vkEnumeratePhysicalDevices(instance,ct.byref(count),None) or not 0<count.value<=32:
            return []
        devices=(P*count.value)()
        if vk.vkEnumeratePhysicalDevices(instance,ct.byref(count),devices):
            return []
        result=[]
        for i,device in enumerate(devices):
            props=ct.create_string_buffer(4096)
            vk.vkGetPhysicalDeviceProperties(P(device),props)
            version,driver,vendor,device_id,kind=(U*5).from_buffer(props)
            if kind not in (1,2):
                continue
            name=props.raw[20:276].split(b'\0')[0].decode('utf8','replace')
            api=(version>>22 & 127,version>>12 & 1023,version & 4095)
            if api[:2]>=(1,2):
                result.append(dict(index=i,name=name,vendor=vendor,id=device_id,api='.'.join(map(str,api))))
        return result
    finally:
        vk.vkDestroyInstance(instance,None)


def managed_files():
    """Only known component files and derived GGML weights, never CT2 sources."""
    for name in DLLS:
        item=ROOT/name
        if gpu_runtime.local(item) and item.is_file():
            yield item
    cache=vulkan_model.CACHE
    if gpu_runtime.local(cache) and cache.is_dir():
        for item in cache.iterdir():
            if (re.fullmatch(r'whisper-[a-z0-9.-]+-[0-9a-f]{12}\.(bin|json)',item.name)
                    and gpu_runtime.local(item) and item.is_file()):
                yield item


def managed_bytes():
    try:
        return sum(f.stat().st_size for f in managed_files())
    except OSError:
        return 0


def remove():
    try:
        for item in managed_files():
            item.unlink()
        for directory in (ROOT,vulkan_model.CACHE):
            if gpu_runtime.local(directory) and directory.is_dir() and not any(directory.iterdir()):
                directory.rmdir()
    except OSError:
        raise UserError('无法移除 Vulkan 组件，请检查文件占用') from None


def status(deep=False):
    # Never let a broken or slow display driver terminate the main worker.
    result=dict(state='driver',available=False,bytes=managed_bytes())
    try:
        check=subprocess.run([sys.executable,'-I','-B','-X','utf8',str(Path(__file__).resolve()),'--list'],
              cwd=gpu_runtime.APP,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,
              creationflags=subprocess.CREATE_NO_WINDOW,timeout=6)
        cards=json.loads(check.stdout) if not check.returncode else []
        if cards:
            # CUDA already has its own selector. Prefer Radeon on hybrid PCs.
            card=min(cards,key=lambda c:(c['vendor']!=0x1002,c['vendor']==0x10de))
            ok=verified(ROOT,deep)
            result.update(card=card,available=ok,state='installed' if ok else 'repair' if ROOT.exists() else 'missing')
    except (OSError,subprocess.TimeoutExpired,ValueError,TypeError,KeyError):
        pass
    return result


def open_model(cfg,path,threads,progress,root=ROOT,card=None):
    from amd_runtime import Session
    if not card:
        info=status()
        if not info['available']:
            raise RuntimeError('Vulkan unavailable')
        card=info['card']
    weights=vulkan_model.prepare(cfg,path,progress)
    return Session(root,weights,threads,cfg.get('from'),vulkan=card)


def install(progress,transfer,sources=()):
    info=status(True)
    if not info.get('card'):
        raise UserError('未找到兼容的 Vulkan 设备，请更新显卡驱动')
    gpu_runtime.require_core()
    if not gpu_runtime.local(ROOT):
        raise UserError('Vulkan 目录异常')
    ROOT.parent.mkdir(parents=True,exist_ok=True)
    if shutil.disk_usage(ROOT.parent).free<280*1024**2:
        raise UserError('Vulkan 安装空间不足')
    archive=ROOT.parent/'whisper-vulkan-1.9.6.nupkg'
    try:
        progress('正在准备 Vulkan 识别组件…')
        if not gpu_runtime.local(archive):
            raise UserError('Vulkan 目录异常')
        external=None
        if not model_store.verified(archive,SIZE,SHA):
            import local_assets
            external=local_assets.component_package(sources,[archive.name,URL.rsplit('/',1)[-1]],SIZE,SHA)
            if not external:
                model_store.download(URL,archive,SIZE,SHA,lambda done:transfer('Vulkan',done,SIZE),block_size=1048576)
        with tempfile.TemporaryDirectory(dir=ROOT.parent,prefix='.vk-') as scratch:
            tmp=Path(scratch)
            dest=tmp/'bin'
            dest.mkdir()
            with zipfile.ZipFile(external or archive) as z:
                for name,(size,_) in DLLS.items():
                    member=z.getinfo('build/win-x64/'+name)
                    if member.file_size!=size:
                        raise ValueError
                    with z.open(member) as src,(dest/name).open('xb') as out:
                        shutil.copyfileobj(src,out,1024*1024)
            if not verified(dest):
                raise UserError('Vulkan 组件校验失败')
            progress('正在用 Tiny 验证 Vulkan 推理…')
            cfg={'mode':'tiny','from':'en'}
            worker=open_model(cfg,model_store.check_folder(cfg),1,progress,dest,info['card'])
            try:
                import numpy as np
                worker.transcribe(np.zeros(16000,np.float32),language='en',beam_size=1)
            finally:
                worker.close()
            if ROOT.exists():
                if not ROOT.is_dir() or any(p.name not in DLLS or not p.is_file() or not gpu_runtime.local(p)
                                            for p in ROOT.iterdir()):
                    raise UserError('Vulkan 目录存在其他文件，请检查后重试')
                ROOT.rename(tmp/'previous')
            try:
                dest.rename(ROOT)
            except OSError:
                if (tmp/'previous').exists():
                    (tmp/'previous').rename(ROOT)
                raise
        if not external:
            archive.unlink(missing_ok=True)
        return info['card']['name']
    except UserError:
        raise
    except (OSError,ValueError,KeyError,RuntimeError,zipfile.BadZipFile):
        raise UserError('Vulkan 安装或推理验证失败，请检查驱动，可继续使用 CPU') from None


def child():
    from vulkan_whisper import Native
    out=sys.stdout
    sys.stdout=sys.stderr
    def reply(**kwargs):
        print(json.dumps(dict(ok=True,**kwargs)),file=out,flush=True)
    stream=sys.stdin.buffer
    req=json.loads(stream.readline(65536))
    folder=Path(req['root'])
    if not verified(folder):
        return
    model=Native(folder,Path(req['weights']),req['vulkan'],req['threads'])
    reply(name=model.name,multi=model.multi)
    while header:=stream.readline(65536):
        msg=json.loads(header)
        n=msg['size']
        if not 0<n<=16000*4*30 or n%4:
            return
        data=stream.read(n)
        if len(data)!=n:
            return
        text,language=model.transcribe(data,msg['options'])
        reply(text=text,lang=language)


if __name__=='__main__':
    if sys.argv[1:]==['--list']:
        print(json.dumps(enumerate_devices()))
    else:
        child()
