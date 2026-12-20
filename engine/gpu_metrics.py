"""Windows dedicated GPU memory for one process. Used only while benchmarking."""
import ctypes as ct
import os
import threading


class _Value(ct.Structure):
    _fields_=[('name',ct.c_wchar_p),('status',ct.c_uint32),('bytes',ct.c_int64)]


class DedicatedMemory:
    """Sample WDDM per-process counters. None means unavailable, not zero."""
    def __init__(self,pid=None):
        self.prefix=f'pid_{pid or os.getpid()}_'
        self.peak=None
        self.samples=0
        self.query=ct.c_void_p()
        self.counter=ct.c_void_p()
        self.stop=threading.Event()
        self.worker=None
        self.buffer=ct.create_string_buffer(65536)

    def __enter__(self):
        if os.name!='nt':
            return self
        try:
            self.pdh=ct.WinDLL('pdh.dll',winmode=0x800)
            if self.pdh.PdhOpenQueryW(None,None,ct.byref(self.query)):
                return self
            path=r'\GPU Process Memory(*)\Dedicated Usage'
            if self.pdh.PdhAddEnglishCounterW(self.query,path,None,ct.byref(self.counter)):
                return self
            self.worker=threading.Thread(target=self._sample,daemon=True)
            self.worker.start()
        except (OSError,AttributeError):
            pass
        return self

    def read(self):
        if self.pdh.PdhCollectQueryData(self.query):
            return None
        for attempt in range(2):
            size=ct.c_uint32(ct.sizeof(self.buffer))
            count=ct.c_uint32()
            code=self.pdh.PdhGetFormattedCounterArrayW(self.counter,0x400,ct.byref(size),
                                                        ct.byref(count),self.buffer)
            if not code:
                break
            if code&0xffffffff!=0x800007d2 or size.value>4194304 or attempt:
                return None
            self.buffer=ct.create_string_buffer(size.value)
        if count.value*ct.sizeof(_Value)>ct.sizeof(self.buffer):
            return None
        rows=ct.cast(self.buffer,ct.POINTER(_Value))
        values=[rows[i].bytes for i in range(count.value) if rows[i].status in (0,1)
                and rows[i].name and rows[i].name.startswith(self.prefix)]
        if not values:
            return None
        return sum(values)/1048576

    def _sample(self):
        while not self.stop.is_set():
            try:
                value=self.read()
                if value is not None:
                    self.peak=max(self.peak or 0,round(value,1))
                    self.samples+=1
            except OSError:
                return
            self.stop.wait(.10)

    def __exit__(self,*args):
        self.stop.set()
        if self.worker:
            self.worker.join()
        if self.query.value:
            self.pdh.PdhCloseQuery(self.query)
