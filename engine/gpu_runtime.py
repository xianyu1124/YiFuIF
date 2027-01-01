"""App-private, version-pinned GPU runtime for the packaged Windows x64 worker.

No pip/installers, imports from a Python environment, shell commands, PATH
changes or registry writes. Never install kernel drivers here.
"""
import ctypes as ct
from functools import lru_cache
import hashlib
import os
from pathlib import Path
import shutil
import tempfile
import zipfile

import model_store
from cpu_platform import CPU_ONLY, core_files
from model_store import UserError

APP = Path(__file__).resolve().parents[1]
VERSION = '12.8.4.1'
LITE = Path(__file__).with_name('lite.flag').is_file()
ROOT = APP/'GPU'
BIN = ROOT/('cuBLAS-'+VERSION)
CT = APP/'runtime'/'Lib'/'site-packages'/'ctranslate2'
MSVCP = 'msvcp140.dll'
MSVCP_HASH = 'a4c2229bdc2a2a630acdc095b4d86008e5c3e3bc7773174354f3da4f5beb9cde'
LIBS = ('cublasLt64_12.dll','cublas64_12.dll')
# Source: developer.download.nvidia.com/compute/cuda/redist/redistrib_12.8.1.json
CUDA = {
    'archive': 'libcublas-12.8.4.1.zip',
    'url': 'https://developer.download.nvidia.com/compute/cuda/redist/libcublas/windows-x86_64/libcublas-windows-x86_64-12.8.4.1-archive.zip',
    'size': 563660944,
    'digest': '57a470112cec7e112c95253dde8b3c7184d795dbd92b0bde77a4cb7f8c94c8aa',
    'prefix': 'libcublas-windows-x86_64-12.8.4.1-archive/',
    'files': {
        'bin/cublasLt64_12.dll': (674667520,'b199d1ff892a81b7fd3d57ba1781549609b41500b36008fef326038393ad46c7'),
        'bin/cublas64_12.dll': (113716224,'9513540e4ec4c51ee9e7304138c2cc255c29a8c181f9e80c38efa25738becd99'),
        'LICENSE': (63021,'e2c71babfd18a8e69542dd7e9ca018f9caa438094001a58e6bc4d8c999bf0d07'),
    },
}
# Only repair files shipped by this build of CTranslate2. Other wheel entries
# (Python code, scripts, executable entry points) are never extracted.
CORE = {
    'archive': 'ctranslate2-4.9.4.zip',
    'url': 'https://files.pythonhosted.org/packages/d4/2b/f2338098f354b32a9bca0992af32c6746975da2f7246b3bcb01fab3aa4f8/ctranslate2-4.9.4-cp312-cp312-win_amd64.whl',
    'size': 23574107,
    'digest': 'df1bec3e2f3d675e1e3606bbc6be12f69bfb0c060a9c583227758ad2b364f8b0',
    'prefix': 'ctranslate2/',
    'files': {
        'ctranslate2.dll':(66382336,'fb99f5ae84ede59e62cff80b0e75f77dd65a56606557b7abd60b9f952d7728a8'),
        'libiomp5md.dll':(1614192,'982233366b0afcda1e0f55a0b134097e35b779613f54ddb69e685e6cd06b755f'),
        '_ext.cp312-win_amd64.pyd':(814080,'d6e24f10b7c5b651f529af9356a12c43b14dacdd19d1e3e5682466d9f36ece28'),
        'cudnn64_9.dll':(266288,'9edbcdff73b0af070eb160b2ce66e59feca04aa017351d8eedcc5e8e149967d2'),
    },
}
# This CTranslate2 build can run Whisper on CPU or cuBLAS without the optional
# cuDNN loader. Never add that loader when repairing a Lite installation.
if LITE:
    del CORE['files']['cudnn64_9.dll']
_handles=[]


def local(path):
    """Refuse reparse points, even in existing subdirectories of the app."""
    if not path.is_relative_to(APP) or '..' in path.parts:
        return False
    for item in [path,*path.parents]:
        if item==APP:
            break
        if item.is_symlink() or item.is_junction():
            return False
    return True


def file_ok(path, size, digest, deep):
    return (local(path) and path.is_file() and path.stat().st_size==size and
            (not deep or not digest or model_store.verified(path,size,digest)))


def broken(package,directory,deep=True):
    if deep and package.get('url') and package.get('url')==CUDA.get('url') and directory.is_dir() and (os.cpu_count() or 1)>=6:
        # Validate cuBLAS and cuBLASLt concurrently only on multi-core hosts.
        # Do not cache a successful hash between launches.
        from concurrent.futures import ThreadPoolExecutor
        def check_entry(entry):
            key,(size,digest)=entry
            return file_ok(directory/Path(key).name,size,digest,True)
        files=package['files']
        with ThreadPoolExecutor(2) as pool:
            return [Path(k).name for k,ok in zip(files,pool.map(check_entry,files.items())) if not ok]
    return [Path(key).name for key,(size,digest) in package['files'].items()
            if not file_ok(directory/Path(key).name,size,digest,deep)]


def cuda_files(verify=True):
    # Never combine DLLs from two installations. The optional GPU directory
    # remains available for existing installations and one-click repairs.
    bundled=APP/'runtime'/'bundled'/BIN.name
    if not broken(CUDA,bundled,verify):
        return bundled,[]
    # Standalone toolkit bin directories may not include the SDK license.
    pair = dict(CUDA, files={k:v for k,v in CUDA['files'].items() if k != 'LICENSE'})
    return BIN,broken(pair,BIN,verify)


def default_roots():
    yield ROOT
    yield APP
    for key in ('YIFU_HOST_CUDA','YIFU_HOST_CUDA_HOME','CUDA_PATH_V12_8','CUDA_PATH','CUDA_HOME'):
        if value := os.environ.get(key):
            yield Path(value)
    if base := os.environ.get('ProgramFiles'):
        yield Path(base)/'NVIDIA GPU Computing Toolkit'/'CUDA'/'v12.8'
    yield Path.home()/'Downloads'


def cuda_source(selected=None, *, deep=True, search=()):
    # Look only at known names. Never load or execute anything in these folders.
    from local_assets import local as safe_path
    native = CUDA['url'].rsplit('/',1)[-1]
    unpacked = CUDA['prefix'].rstrip('/')
    if search is None and not selected:
        return '',None
    roots = [Path(selected)] if selected else [*default_roots(), *map(Path,search)]
    seen=set()
    for base in roots:
        if base in seen or not safe_path(base):
            continue
        seen.add(base)
        try:
            if base.is_file():
                if not selected or base.suffix.lower()!='.zip':
                    continue
                archives=(base,)
            elif base.is_dir():
                for directory in (base,base/'bin',base/unpacked/'bin',base/BIN.name,
                                  base/'GPU'/BIN.name,base/'runtime'/'bundled'/BIN.name):
                    if directory==BIN or directory==APP/'runtime'/'bundled'/BIN.name:
                        continue
                    if not safe_path(directory) or not directory.is_dir():
                        continue
                    if all(safe_path(directory/name) and (directory/name).is_file() and
                           (directory/name).stat().st_size==CUDA['files']['bin/'+name][0] and
                           (not deep or model_store.verified(directory/name,*CUDA['files']['bin/'+name]))
                           for name in LIBS):
                        return 'folder',directory
                archives=(base/native,base/CUDA['archive'])
            else:
                continue
            for archive in archives:
                if (safe_path(archive) and archive.is_file() and archive.stat().st_size==CUDA['size']
                        and (not deep or model_store.verified(archive,CUDA['size'],CUDA['digest']))):
                    return 'zip',archive
        except (OSError,ValueError,RuntimeError):
            continue
    return '',None


def import_cuda(source, progress):
    kind,origin=source
    if not kind:
        raise UserError('未找到完整的 cuBLAS 12.8.4.1，请选择官方 ZIP 或包含两份 DLL 的文件夹。')
    if not local(ROOT) or not local(BIN):
        raise UserError('请在普通本地目录安装，GPU 路径不能包含链接')
    ROOT.mkdir(exist_ok=True)
    if shutil.disk_usage(ROOT).free<sum(s for s,_ in CUDA['files'].values())+32*1024**2:
        raise UserError('导入 cuBLAS 需在程序所在磁盘预留 830 MB。')
    progress('正在校验并导入本地 cuBLAS…')
    with tempfile.TemporaryDirectory(dir=ROOT,prefix='.import-') as tmp:
        temp=Path(tmp)
        if kind=='zip':
            files=stage(origin,CUDA,temp)
        else:
            files=[]
            for name in LIBS:
                target=temp/name
                shutil.copyfile(origin/name,target)
                if not file_ok(target,*CUDA['files']['bin/'+name],True):
                    raise UserError('本地 cuBLAS 文件校验失败，未安装。')
                files.append(target)
        BIN.mkdir(exist_ok=True)
        publish(files,BIN,temp)


def check(verify=True, *, with_cuda=True, search=()):
    if CPU_ONLY:
        missing = core_files(APP, verify)
        return dict(missing=missing, coreMissing=missing, cudaMissing=[], lite=True,
                    localCuda='', downloadBytes=0, coreBytes=0, version='')
    runtime=APP/'runtime'
    core=broken(CORE,CT,verify) if runtime.is_dir() else []
    vc=[MSVCP] if runtime.is_dir() and not file_ok(runtime/MSVCP,575056,MSVCP_HASH,verify) else []
    cuda=cuda_files(verify)[1] if with_cuda else []
    size=(CUDA['size'] if cuda else 0)+(CORE['size'] if core else 0)
    source=cuda_source(deep=verify,search=search)[0] if cuda else ''
    return dict(missing=vc+core+cuda,coreMissing=vc+core,cudaMissing=cuda,
                lite=LITE,localCuda=source,
                downloadBytes=size,coreBytes=CORE['size'] if core else 0,version=VERSION)


@lru_cache(maxsize=1)
def require_core():
    if check(with_cuda=False)['missing']:
        if CPU_ONLY:
            raise UserError('本地 CPU 组件不完整，请重新解压同架构的便携包')
        raise UserError('本地推理组件缺失或损坏，请到「设置 → 硬件与 GPU」一键修复')
    if (APP/'runtime').is_dir():
        # Load dependencies only from the packaged interpreter and System32.
        return ct.WinDLL(str(APP/'runtime'/MSVCP),winmode=0x900)


def restore_cpp(runtime):
    """Use the unchanged signed Microsoft DLL already bundled in the pinned wheels."""
    if not local(runtime):
        raise UserError('运行目录不能包含链接')
    target=runtime/MSVCP
    if file_ok(target,575056,MSVCP_HASH,True):
        return
    for name in ('numpy','soxr','sentencepiece'):
        src=runtime/'Lib'/'site-packages'/(name+'.libs')/('msvcp140-'+MSVCP_HASH[:32]+'.dll')
        if file_ok(src,575056,MSVCP_HASH,True):
            with tempfile.TemporaryDirectory(dir=runtime,prefix='.repair-') as tmp:
                staged=Path(tmp)/MSVCP
                shutil.copyfile(src,staged)
                if not file_ok(staged,575056,MSVCP_HASH,True):
                    raise UserError('C++ 组件校验失败，请重新解压完整程序')
                publish([staged],runtime,Path(tmp))
            return
    raise UserError('随包 C++ 组件缺失，请重新解压完整程序')


def load():
    if _handles:
        return
    directory,missing=cuda_files()
    if missing:
        raise UserError('cuBLAS 文件缺失或损坏，请在「硬件与 GPU」中修复')
    libs=[]
    for name in LIBS:
        # Resolve dependencies from System32 and already loaded DLLs only.
        libs.append(ct.WinDLL(str(directory/name),winmode=0x800))
    _handles.extend(libs)


def stage(archive,package,temp):
    files=[]
    with zipfile.ZipFile(archive) as z:
        for member,(size,digest) in package['files'].items():
            entry=z.getinfo(package['prefix']+member)
            if entry.file_size!=size or entry.is_dir():
                raise UserError('运行库文件长度异常，已取消安装')
            file=temp/Path(member).name
            sha=hashlib.sha256()
            with z.open(entry) as src,file.open('xb') as dst:
                for chunk in iter(lambda:src.read(1024*1024),b''):
                    sha.update(chunk)
                    dst.write(chunk)
            if file.stat().st_size!=size or (digest and sha.hexdigest()!=digest):
                raise UserError('运行库组件校验失败，未加载该文件')
            files.append(file)
    return files


def publish(files,dest,temp):
    applied=[]
    try:
        for source in files:
            out=dest/source.name
            if not local(out) or (out.exists() and (not out.is_file() or out.stat().st_nlink!=1)):
                raise UserError('目标路径含链接或非普通文件，已停止安装')
            backup=temp/(source.name+'.old') if out.exists() else None
            if backup:
                out.replace(backup)
            applied.append((out,backup))
            source.replace(out)
    except BaseException:
        for out,backup in reversed(applied):
            if backup:
                backup.replace(out)
            else:
                out.unlink(missing_ok=True)
        raise


def install_component(package,dest,progress,search=()):
    if not local(ROOT) or not local(dest):
        raise UserError('请在普通本地目录安装，GPU 路径不能包含链接')
    ROOT.mkdir(exist_ok=True)
    archive=ROOT/package['archive']
    if not local(archive) or (archive.exists() and (not archive.is_file() or archive.stat().st_nlink!=1)):
        raise UserError('安装包路径异常，请检查 GPU 文件夹')
    size=package['size']
    cached=model_store.verified(archive,size,package['digest'])
    external=None
    if not cached and search:
        import local_assets
        external=local_assets.component_package(search,[package['archive'],package['url'].rsplit('/',1)[-1]],
                                                size,package['digest'])
    part=archive.with_suffix(archive.suffix+'.luma-part')
    already=min(size,part.stat().st_size) if local(part) and part.is_file() else 0
    needed=sum(s for s,_ in package['files'].values())+(0 if cached or external else size-already)
    if shutil.disk_usage(ROOT).free<needed+32*1024*1024:
        raise UserError(f'程序所在磁盘空间不足，请至少预留 {needed/1e9+.04:.2f} GB')
    label='cuBLAS' if package is CUDA else 'CTranslate2'
    if not cached and not external:
        previous=-1
        def report(done):
            nonlocal previous
            percent=100*done//size
            if previous!=percent:
                previous=percent
                progress(f'下载 {label} · {percent}% · {done/1e6:.1f} / {size/1e6:.1f} MB')
        report(0)
        model_store.download(package['url'],archive,size,package['digest'],report,block_size=1024**2)
    progress(f'校验并解压 {label}…')
    # Keep the staged files and backups on the destination volume. Only
    # use the manifest basenames. No ZIP member can choose a destination.
    with tempfile.TemporaryDirectory(dir=ROOT,prefix='.install-') as tmp:
        files=stage(external or archive,package,Path(tmp))
        dest.mkdir(parents=True,exist_ok=True)
        progress(f'正在安装 {label}…')
        publish(files,dest,Path(tmp))
    if not external:
        archive.unlink(missing_ok=True)


def install(progress, *, with_cuda=True, selected=None, offline=False, search=()):
    if CPU_ONLY:
        raise UserError('请重新解压同架构便携包，不可安装 x64 组件')
    try:
        progress('正在检查程序目录与依赖…')
        if (APP/'runtime').is_dir():
            restore_cpp(APP/'runtime')
            if broken(CORE,CT):
                if offline:
                    raise UserError('请先修复本地推理组件，再导入 cuBLAS。')
                install_component(CORE,CT,progress,search)
            require_core.cache_clear()
            require_core()
        if not with_cuda:
            return
        if cuda_files()[1]:
            progress('正在查找本地 cuBLAS 组件…')
            source=cuda_source(selected,search=search)
            if source[0] or selected or offline:
                import_cuda(source,progress)
            else:
                install_component(CUDA,BIN,progress)
        progress('正在验证 GPU 运行库…')
        load()
    except PermissionError:
        raise UserError('目录不可写或库文件正被占用。请停止任务，或将程序解压到可写目录后重试') from None
    except (zipfile.BadZipFile,KeyError,ValueError):
        raise UserError('安装包结构异常，已停止安装') from None
    except OSError as exc:
        if getattr(exc,'winerror',None) in (126,127,193):
            raise UserError('GPU 库载入失败，请检查 NVIDIA 驱动及 64 位运行环境') from None
        raise UserError('运行库安装失败，请检查网络、代理与剩余空间。重试可续传') from None
