"""Fetch only the Windows CPython 3.12 wheel and the HIP/rocBLAS runtime slices."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib
import io
import os
import shutil
import tempfile
import time
import urllib.request
import zipfile
import zlib

import amd_runtime as amd
import gpu_runtime
import model_store
from model_store import UserError

SDK = 'https://repo.radeon.com/rocm/windows/rocm-rel-7.2/rocm_sdk_{}-7.2.0.dev0-py3-none-win_amd64.whl'
CT = 'https://github.com/OpenNMT/CTranslate2/releases/download/v4.9.4/rocm-python-wheels-Windows.zip'
WHEEL = 'e6be2430ac20c5bc43eca3fd5638bcd1804499b05b46a85ee3c5ea6abe974ca3'
# Half-open offsets in immutable upstream ZIPs. Never extract an entire wheel.
SOURCES = {
    'ct': (CT,195513642,[(42974424,64463948)]),
    'core': (SDK.format('core'),636833391,[(0,53501000),(636720000,636833391)]),
    'libraries_custom': (SDK.format('libraries_custom'),492439790,[(62298527,81176000),(120166278,175732130),(458222307,492439790)]),
}
DLLS = {
    'core': {'amd_comgr0702.dll','amdhip64_7.dll','hiprtc-builtins0702.dll',
             'hiprtc0702.dll','rocm-openblas.dll'},
    'libraries_custom': {'hipblas.dll','libhipblaslt.dll','rocblas.dll','rocsolver.dll'},
}
# Validate compressed windows BEFORE reading ZIP metadata or DEFLATE streams.
DIGESTS = {
    42974424: '8e281a3bab40e08f65f77cde48ac2117b4e7743b7fd641bc8de5ddd18a0e37c1',
    0: '7a5a674a69bd28c851d195c8d9a3075d4b8cbe7e92a3a98cf4e3d813fd6c2677',
    636720000: '8d40bfb4c8642a462ec2299b6445d55ed4dc190f368ee9aab6162d652c819b18',
    62298527: 'cb0cf7dd12a2485c424df3afcb4368e838a77c9c2046bb07743103a69d124a9a',
    120166278: '732176c7bd575b5d46f39b825f7276f356ac368f5c34cf06aac9fb9843f8d838',
    458222307: '76160c6ae0e6c15bc52e413650d76425b4ef4c637ab246ba12437042ce1fcb87',
}
BLOCK = 2*1024*1024
TOTAL = sum(b-a for _,_,ranges in SOURCES.values() for a,b in ranges)


def fetch(key,start,end):
    url,size,_=SOURCES[key]
    req=urllib.request.Request(url,headers={'Range':f'bytes={start}-{end-1}',
        'Accept-Encoding':'identity','User-Agent':model_store.USER_AGENT})
    for attempt in range(3):
        try:
            with urllib.request.build_opener(model_store.HttpsRedirect).open(req,timeout=45) as res:
                if res.status!=206 or res.headers.get('Content-Range')!=f'bytes {start}-{end-1}/{size}':
                    raise UserError('AMD 组件下载范围不符，请检查代理是否支持分段下载')
                data=res.read(end-start+1)
                if len(data)==end-start:
                    return data
        except (OSError,EOFError):
            pass
        time.sleep(attempt+1)
    raise UserError('下载 AMD 组件失败，请检查网络或代理后重试')


class Slices:
    """Expose the original ZIP offsets without allocating a multi-GB sparse file."""
    def __init__(self,key,folder):
        self.key=key
        self.folder=folder
        _,self.size,self.ranges=SOURCES[key]
        self.pos=0

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self,offset,whence=0):
        self.pos=(0,self.pos,self.size)[whence]+offset
        if self.pos<0:
            raise OSError
        return self.pos

    def read(self,n=-1):
        if self.pos>=self.size:
            return b''
        for start,end in self.ranges:
            if start<=self.pos<end:
                if n<0:
                    n=self.size-self.pos
                n=min(n,self.size-self.pos)
                if n>4*1024*1024 or self.pos+n>end:
                    raise ValueError('range')
                with (self.folder/f'{self.key}-{start}').open('rb') as f:
                    f.seek(self.pos-start)
                    data=f.read(n)
                self.pos+=len(data)
                return data
        raise ValueError('offset')


def copy_range(sources,url,size,start,end,dest):
    """Read the same pinned ranges from an existing SDK archive, without extracting it."""
    import local_assets
    for package in local_assets.component_files(sources,[url.rsplit('/',1)[-1]],size):
        try:
            with package.open('rb') as src, dest.open('wb') as out:
                src.seek(start)
                for i in range(start,end,BLOCK):
                    out.write(src.read(min(BLOCK,end-i)))
            if model_store.verified(dest,end-start,DIGESTS[start]):
                return True
        except OSError:
            pass
        dest.unlink(missing_ok=True)
    return False


def download(folder,transfer,sources=()):
    received=0
    # Keep at most three requests and three bounded blocks outstanding.
    with ThreadPoolExecutor(3) as pool:
        for key,(url,size,ranges) in SOURCES.items():
            for start,end in ranges:
                dest=folder/f'{key}-{start}'
                if copy_range(sources,url,size,start,end,dest):
                    received+=end-start
                    transfer('AMD ROCm',received,TOTAL)
                    continue
                with dest.open('xb') as f:
                    for group in range(start,end,3*BLOCK):
                        jobs=[pool.submit(fetch,key,i,min(i+BLOCK,end))
                              for i in range(group,min(group+3*BLOCK,end),BLOCK)]
                        for job in jobs:
                            data=job.result()
                            f.write(data)
                            received+=len(data)
                            transfer('AMD ROCm',received,TOTAL)


def extract(folder,dest):
    for key,(_,_,ranges) in SOURCES.items():
        for start,end in ranges:
            if not model_store.verified(folder/f'{key}-{start}',end-start,DIGESTS[start]):
                raise UserError('AMD 下载内容校验失败，已取消安装')
    compressed=(folder/'ct-42974424').read_bytes()
    inflater=zlib.decompressobj(-15)
    wheel=inflater.decompress(compressed,22050729)
    if not inflater.eof or hashlib.sha256(wheel).hexdigest()!=WHEEL:
        raise UserError('AMD 识别组件校验失败')
    # Only copy the selected modules. No setup.py, pip, .pth or scripts.
    with zipfile.ZipFile(io.BytesIO(wheel)) as z:
        for name in z.namelist():
            if name.startswith('ctranslate2/') or 'LICENSE' in name:
                z.extract(name,dest)
    del wheel,compressed
    for key,dlls in DLLS.items():
        prefix='_rocm_sdk_'+key+'/'
        with zipfile.ZipFile(Slices(key,folder)) as z:
            for member in z.infolist():
                name=member.filename
                if not name.startswith(prefix):
                    continue
                sub=name[len(prefix):]
                # Use native rocBLAS kernels, not the separate hipBLASLt kernel pack.
                if not (sub in {'bin/'+f for f in dlls} or sub.startswith('bin/rocblas/library/')
                        or sub=='share/doc/amd_comgr/LICENSE.txt'):
                    continue
                target=dest/name
                if (not target.is_relative_to(dest) or '..' in target.parts or ':' in name or '\\' in name
                        or member.file_size>250*1024*1024 or member.is_dir()):
                    raise ValueError
                target.parent.mkdir(parents=True,exist_ok=True)
                with z.open(member) as src,target.open('xb') as out:
                    shutil.copyfileobj(src,out,1024*1024)


def install(status,progress,transfer,sources=()):
    if status.get('state') not in ('missing','repair','installed'):
        raise UserError('当前 AMD 显卡、系统或驱动不兼容，使用 CPU 即可')
    gpu_runtime.require_core()
    root=amd.ROOT
    if not gpu_runtime.local(root):
        raise UserError('AMD 组件目录异常')
    root.parent.mkdir(parents=True,exist_ok=True)
    if shutil.disk_usage(root.parent).free < TOTAL+amd.DISK_BYTES+128*1024*1024:
        raise UserError('AMD 组件安装空间不足，请清理程序所在磁盘')
    try:
        with tempfile.TemporaryDirectory(dir=root.parent,prefix='.amd-') as scratch:
            tmp=Path(scratch)
            dest=tmp/'runtime'
            progress('正在按需下载 AMD 识别组件…')
            download(tmp,transfer,sources)
            progress('正在校验 AMD 运行库和识别引擎…')
            extract(tmp,dest)
            if not amd.verify(dest):
                raise UserError('AMD 组件完整性校验失败，已保留原组件')
            progress('正在用 Tiny 验证 AMD 推理…')
            test=amd.Session(dest,model_store.check_folder({'mode':'tiny'}),1,'en')
            try:
                import numpy as np
                test.transcribe(np.zeros(16000,dtype='float32'),language='en',beam_size=1)
            finally:
                test.close()
            previous=tmp/'previous'
            if root.exists():
                root.rename(previous)
            try:
                dest.rename(root)
            except OSError:
                if previous.exists():
                    previous.rename(root)
                raise
    except UserError:
        raise
    except (OSError,ValueError,KeyError,RuntimeError,zipfile.BadZipFile,zlib.error):
        raise UserError('AMD 组件安装或推理验证失败，请检查驱动和显存，可继续使用 CPU') from None
