"""Sample the packaged worker with a local test file. No device capture."""
import ctypes
from ctypes import wintypes
import json
import subprocess
from pathlib import Path
import os
import time

class Counters(ctypes.Structure):
    _fields_=[('cb',wintypes.DWORD),('PageFaultCount',wintypes.DWORD)]+[(k,ctypes.c_size_t) for k in
        ['peak','working','peakPaged','paged','peakNonPaged','nonPaged','pagefile','peakPagefile','private']]

ROOT=Path(__file__).resolve().parents[1]
exe=ROOT/'dist/LumaCaption/runtime/python.exe'
cfg={'source':'file','file':str(ROOT/'.checks/speech.wav'),'from':'en','to':'zh',
     'mode':'tiny','service':'local','pace':'normal','asr':'local'}
start=time.perf_counter()
proc=subprocess.Popen([exe,'-E','-s','-B','-X','utf8','-u','engine/run.py'],cwd=exe.parents[1],
    stdin=subprocess.PIPE,stdout=subprocess.PIPE,env=dict(os.environ,OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1'),
    text=True,encoding='utf8',creationflags=subprocess.CREATE_NO_WINDOW)
proc.stdin.write(json.dumps(cfg))
proc.stdin.close()
for line in proc.stdout:
    ev=json.loads(line)
    stats=Counters()
    stats.cb=ctypes.sizeof(stats)
    ok=ctypes.windll.psapi.GetProcessMemoryInfo(wintypes.HANDLE(int(proc._handle)),ctypes.byref(stats),stats.cb)
    if not ok:raise ctypes.WinError()
    print(ev['kind'],round(time.perf_counter()-start,2),'s, private',round(stats.private/1048576,1),'MiB, peak working set',round(stats.peak/1048576,1),'MiB')
assert proc.wait()==0
