"""Short-lived inspection. Never open an audio stream to enumerate devices."""
import ctypes as ct
import hashlib
import json
import os
import gpu_runtime
from cpu_platform import ARCH, CPU_ONLY, FFMPEG
from pathlib import Path
import time
import wave

from model_store import UserError


def display_rows():
    """Enumerate physical display adapters (NVIDIA, AMD, Intel) without loading CUDA."""
    class Display(ct.Structure):
        _fields_=[('cb',ct.c_uint32),('name',ct.c_wchar*32),('description',ct.c_wchar*128),
                  ('flags',ct.c_uint32),('id',ct.c_wchar*128),('key',ct.c_wchar*128)]
    seen, found = set(), []
    try:
        user=ct.WinDLL('user32.dll',winmode=0x800)
        for index in range(64):
            row=Display(cb=ct.sizeof(Display))
            if not user.EnumDisplayDevicesW(None,index,ct.byref(row),0):
                break
            desc=(row.description or '').strip()[:128]
            dev_id=(row.id or '').upper()
            upper=desc.upper()
            if not desc or desc in seen or ('MICROSOFT BASIC' in upper and 'VEN_1002' not in dev_id) or 'VIRTUAL' in upper or 'MIRROR' in upper:
                continue
            vendor=('nvidia' if ('VEN_10DE' in dev_id or 'NVIDIA' in upper) else
                    'amd' if ('VEN_1002' in dev_id or 'AMD' in upper or 'RADEON' in upper) else
                    'intel' if ('VEN_8086' in dev_id or 'INTEL' in upper) else '')
            if vendor:
                seen.add(desc)
                version=''
                if vendor=='amd' and 'MICROSOFT BASIC' not in upper:
                    import winreg
                    prefix='\\Registry\\Machine\\'
                    if row.key.lower().startswith(prefix.lower()):
                        try:
                            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,row.key[len(prefix):]) as key:
                                version=str(winreg.QueryValueEx(key,'DriverVersion')[0])[:48]
                        except OSError:
                            pass
                found.append((vendor, desc, version))
    except (OSError,AttributeError):
        pass
    return found


def display_adapters():
    return [(v,n) for v,n,_ in display_rows()]


def amd_info(deep=False):
    import amd_runtime
    return amd_runtime.status(display_rows(),deep)


def nvidia_adapter():
    """Detect a display adapter even when the CUDA driver cannot be loaded."""
    for vendor, desc in display_adapters():
        if vendor == 'nvidia':
            return desc or 'NVIDIA'
    return ''


def driver_info():
    result = dict(name='',vram=0,vendor='none',adapters=[],available=False,driverOK=False,state='cpu',reason='未检测到 NVIDIA GPU 或驱动，使用 CPU')
    adapters = display_adapters()
    result['adapters'] = [desc for _, desc in adapters]
    try:
        drv = ct.WinDLL('nvcuda.dll',winmode=0x800)
        device,version = ct.c_int(),ct.c_int()
        if drv.cuInit(0) or drv.cuDeviceGet(ct.byref(device),0):
            raise RuntimeError('CUDA init')
        name,mem=ct.create_string_buffer(256),ct.c_size_t()
        if drv.cuDeviceGetName(name,256,device) or drv.cuDeviceTotalMem_v2(ct.byref(mem),device):
            raise RuntimeError('CUDA device')
        result.update(name=name.value.decode(errors='replace'),vram=mem.value//1048576,vendor='nvidia')
        if drv.cuDriverGetVersion(ct.byref(version)) or version.value<12000:
            result['state']='oldDriver'
            result['reason']='请更新 NVIDIA 驱动以支持 CUDA 12'
            return result
        result.update(driverOK=True,driver=version.value,state='driver',reason='正在检查程序内的运行库')
    except (OSError,RuntimeError,ValueError,AttributeError):
        adapter=nvidia_adapter()
        if adapter:
            result.update(name=adapter,vendor='nvidia',state='driverMissing',reason='检测到 NVIDIA 显卡，驱动未安装或不可用')
        elif adapters:
            vendor, desc = next(((v, d) for v, d in adapters if v == 'amd'), adapters[0])
            result.update(name=desc,vendor=vendor,state='cpu',
                          reason=('检测到 AMD 显卡，暂不支持 CUDA 加速，已使用 CPU INT8' if vendor == 'amd'
                                  else '检测到 Intel 核显/显卡，使用 CPU INT8 识别'))
    return result


def gpu_info(cfg):
    if CPU_ONLY:
        status = dict(available=False, installed=False, reason='当前架构使用 CPU 识别')
        return dict(name='', vram=0, vendor='none', adapters=[], available=False,
                    driverOK=False, state='cpu', reason=ARCH+' · CPU', amd=status,
                    vulkan=status, **gpu_runtime.check(verify=not cfg.get('quick')))
    result=driver_info()
    import vulkan_runtime
    result['vulkan']=vulkan_runtime.status(not cfg.get('quick'))
    result['amd']=amd_info(not cfg.get('quick'))
    if result.get('vendor')=='amd' and result['amd'].get('available'):
        result['reason']='AMD 组件已安装，识别时验证 GPU'
    try:
        quick=cfg.get('quick') is True
        import local_assets
        extra={'search':list(local_assets.package_roots(cfg)) if cfg.get('reuseLocal') is not False else None}
        result.update(gpu_runtime.check(verify=not quick,with_cuda=result['driverOK'],**extra))
        if result['missing']:
            result['reason']='待安装或修复 · '+str(len(result['missing']))+' 个组件'
            return result
        if not result['driverOK']:
            return result
        if quick:
            result.update(available=True,state='detected',reason='GPU 组件已找到，首次使用时校验')
            return result
        gpu_runtime.require_core()
        load_cuda(cfg)
        import ctranslate2
        if 'float16' not in ctranslate2.get_supported_compute_types('cuda'):
            result['state']='unsupported'
            result['reason']='当前设备不支持 FP16，使用 CPU'
            return result
        result.update(available=True,state='verified',reason='独立运行库已校验 · CUDA FP16')
    except (OSError,RuntimeError,ValueError,AttributeError,ImportError,UserError):
        result['state']='loadError'
        result['reason']='CUDA 运行环境不可用，请检查显卡驱动与目录权限'
    return result


def load_cuda(cfg):
    gpu_runtime.load()


def laptop_power():
    # No WMI subprocess or polling. Unknown/no battery is a desktop fallback.
    try:
        status=(ct.c_ubyte*12)()
        if ct.windll.kernel32.GetSystemPowerStatus(ct.byref(status)):
            return status[1] not in (128,255) or status[3]==1
    except (AttributeError, OSError):
        pass
    return False


def memory():
    class Status(ct.Structure):
        _fields_=[('length',ct.c_uint32),('load',ct.c_uint32)]+[(k,ct.c_uint64) for k in
                    ('total','free','page','avail','virtual','available','ext')]
    data=Status()
    data.length=ct.sizeof(data)
    if not ct.windll.kernel32.GlobalMemoryStatusEx(ct.byref(data)):
        return 0,0
    return data.total//1048576,data.free//1048576


def devices(audio,wasapi):
    result={'system':[],'mic':[]}
    api = audio.get_host_api_info_by_type(wasapi)['index']
    for info in audio.get_device_info_generator():
        if info['hostApi']!=api or info['maxInputChannels']<1:
            continue
        kind='system' if info.get('isLoopbackDevice') else 'mic'
        name=info['name'].strip()
        # PortAudio indices may change after unplug/replug. Never trust a
        # remembered index for a different endpoint.
        sig=json.dumps([kind,name,info['maxInputChannels'],info['defaultSampleRate']],ensure_ascii=False)
        key=hashlib.sha256(sig.encode()).hexdigest()
        result[kind].append(dict(id=key,name=name[:240],index=info['index']))
    return result


def select_device(rows, key):
    match=[r['index'] for r in rows if r['id']==key]
    if len(match)!=1:
        raise UserError('音频设备已断开或有重名设备，请刷新设备后重新选择或改用系统默认')
    return match[0]


def prerequisites():
    # No imports of optional packages or execution of media tools at startup.
    from importlib.util import find_spec
    def present(module,asset=None):
        spec=find_spec(module)
        if not spec or not spec.origin:
            return False
        return not asset or any(f.is_file() and f.stat().st_size>0 for f in Path(spec.origin).parent.glob(asset))
    bundled_vad=Path(__file__).resolve().parents[1]/'runtime/bundled/Silero/silero_vad_16k_op15.onnx'
    vad=bundled_vad.is_file() or present('faster_whisper','assets/silero_vad_v6.onnx')
    return dict(vad=vad and present('onnxruntime') and present('numpy') and (CPU_ONLY or present('soxr')),
                speech=present('_pywhispercpp') if ARCH=='x86' else present('av') and present('tokenizers'),
                text=present('sentencepiece'),ffmpeg=present('imageio_ffmpeg','binaries/'+FFMPEG),
                stream=present('yt_dlp'),audio=present('soundcard' if ARCH=='arm64' else 'pyaudiowpatch'))


def inspect(cfg):
    import winreg
    cpu='处理器'
    try:
        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,r'HARDWARE\DESCRIPTION\System\CentralProcessor\0') as key:
            cpu=winreg.QueryValueEx(key,'ProcessorNameString')[0].strip()
    except OSError:
        pass
    total,free=memory()
    import local_assets
    data=dict(arch=ARCH,ollamaLocal=local_assets.ollama_models(cfg),laptopPower=laptop_power(),localAssets=local_assets.inspect(cfg),cpu=cpu,threads=os.cpu_count() or 1,ram=total,free=free,gpu=gpu_info(cfg),checks=prerequisites(),
              devices={'system':[],'mic':[]})
    try:
        import asr_extra
        data['extensionReady']=asr_extra.ready()
    except (ImportError,ValueError,OSError):
        data['extensionReady']=False
    try:
        if ARCH == 'arm64':
            from cpu_platform import audio_endpoints
            data['devices'] = audio_endpoints()[0]
        else:
            import pyaudiowpatch as pa
            with pa.PyAudio() as audio:
                data['devices']=devices(audio,pa.paWASAPI)
    except (ImportError,ValueError,RuntimeError,OSError):
        data['deviceError']=True
    return data


def private_mib(handle=-1):
    class Stats(ct.Structure):
        _fields_=[('size',ct.c_uint32),('faults',ct.c_uint32),('counters',ct.c_size_t*9)]
    stats=Stats()
    stats.size=ct.sizeof(stats)
    if ct.windll.psapi.GetProcessMemoryInfo(ct.c_void_p(handle),ct.byref(stats),stats.size):
        return round(stats.counters[8]/1048576)
    return None


def benchmark(cfg,load,progress,recognize):
    import numpy as np
    from cpu_platform import resample
    sample=Path(__file__).with_name('benchmark.wav')
    if not sample.is_file():
        raise UserError('缺少随附的基准语音样本，请检查 engine 目录')
    with wave.open(str(sample),'rb') as f:
        rate=f.getframerate()
        if f.getnchannels()!=1 or f.getsampwidth()!=2 or not 8000<=rate<=48000:
            raise UserError('基准语音格式错误')
        samples=np.frombuffer(f.readframes(rate*8),dtype='<i2').astype('float32')/32768
    pcm=resample(samples,rate,16000) if rate!=16000 else samples
    progress('正在载入模型，使用随附语音样本…')
    start=time.perf_counter()
    model=load(cfg)
    loaded=time.perf_counter()-start
    elapsed=[]
    for n in range(3):
        progress('正在测试本地识别 · '+str(n+1)+' / 3')
        start=time.perf_counter()
        model,text,_=recognize(cfg,model,pcm,language='en',beam_size=cfg.get('beam',1),temperature=0,
                               condition_on_previous_text=False,without_timestamps=True)
        if not text.strip():
            raise UserError('未识别出基准语音，无法计算分数')
        elapsed.append(time.perf_counter()-start)
    seconds=len(pcm)/16000
    mean=sum(elapsed[1:])/2
    memory=private_mib()
    if model.model.device in ('amd','vulkan'):
        child=private_mib(int(model.proc._handle))
        memory=memory+child if memory is not None and child is not None else None
    return dict(mode=cfg['mode'],device=model.model.device,precision=model.model.compute_type,seconds=round(seconds,2),
                load=round(loaded*1000),first=round(elapsed[0]*1000),average=round(mean*1000),
                speed=round(seconds/max(mean,1e-6),2),memory=memory,
                beam=cfg.get('beam',1),threads=cfg.get('threads',0))
