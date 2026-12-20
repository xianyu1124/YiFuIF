"""Measure idle recognition with an artificial, silent WAV, without recording a device."""
from pathlib import Path
import json,os,sys,subprocess,time,wave
import ctypes as ct

ROOT=Path(__file__).resolve().parents[1]
package=ROOT/'dist/LumaCaption'
checks=ROOT/'.checks'

def child():
    sys.path.insert(0,str(Path(sys.argv[1])/'engine'))
    import run
    sys.stdout=sys.stderr
    run.MODELS=package/'models'
    cfg=dict(source='file',file=str(checks/'silence.wav'),service='local',mode='tiny',pace='normal',
             asr='local',to='zh')
    cfg['from']='en'
    run.run(cfg)

def bench(folder):
    start=time.monotonic()
    env=dict(os.environ,OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',OMP_WAIT_POLICY='PASSIVE',KMP_BLOCKTIME='0')
    proc=subprocess.Popen([package/'runtime/python.exe','-E','-s','-B','-u','-X','utf8',__file__,folder],
        stdout=subprocess.PIPE,text=True,encoding='utf8',creationflags=subprocess.CREATE_NO_WINDOW,env=env)
    started=None
    for line in proc.stdout:
        if not line.startswith('{'):continue
        data=json.loads(line)
        assert data['kind']!='caption'
        if data.get('text')=='正在识别':
            started=time.monotonic()-start
            time.sleep(2)
            buf=(ct.c_size_t*12)()
            buf[0]=ct.sizeof(buf)
            ok=ct.windll.psapi.GetProcessMemoryInfo(ct.c_void_p(int(proc._handle)),ct.byref(buf),ct.sizeof(buf))
            if not ok:raise ct.WinError()
            # DWORD cb + DWORD page faults, then 9 SIZE_Ts on Windows x64.
            print(folder.name, 'ready s',round(started,3),'private MiB',round(buf[9]/1048576,1),
                  'working MiB',round(buf[2]/1048576,1),flush=True)
    assert proc.wait()==0 and started is not None

if __name__=='__main__':
    if len(sys.argv)>1:
        child()
    else:
        checks.mkdir(exist_ok=True)
        with wave.open(str(checks/'silence.wav'),'wb') as f:
            f.setparams((1,2,16000,0,'NONE','NONE'))
            f.writeframes(bytes(16000*2*4))
        if (checks/'v1/engine/run.py').exists():bench(checks/'v1')
        bench(package)
