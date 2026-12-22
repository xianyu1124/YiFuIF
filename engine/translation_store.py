"""On-demand text translation. Only versioned files from the bundled catalog."""
from pathlib import Path
import json
import os
import shutil
import zipfile

import model_store
import local_assets
from model_store import UserError, verified

APP = Path(__file__).resolve().parents[1]
PACKS = json.loads(Path(__file__).with_name('translations.json').read_text(encoding='utf8'))
MARK = '.yifu-translation'
MAGIC = b'YiFuIF-translation-v1'
ARCHIVE = 'weights.argosmodel'


def spec_for(key):
    if not isinstance(key,str) or key not in PACKS:
        raise UserError('未知翻译模型')
    return PACKS[key]


def location(cfg,key):
    spec = spec_for(key)
    # Keep an existing 0.10 installation usable without copying hundreds of MB.
    old = APP/'models'/spec['folder']
    if 'archive' in spec and any((old/name).exists() for name in spec['files']):
        return old,True
    root=Path(cfg.get('modelCache') or Path(os.getenv('LUMA_HOME',APP/'Data'))/'models')
    if not root.is_absolute():
        raise UserError('模型目录必须是绝对路径')
    return root/'translations'/spec['folder'],False


def guard(path):
    if '..' in path.parts:
        raise UserError('翻译模型路径异常')
    for p in (path,*path.parents):
        if p.is_symlink() or p.is_junction() or (p.exists() and getattr(p.stat(),'st_file_attributes',0)&0x400):
            raise UserError('翻译模型目录不能包含链接')
    if path.exists() and (not path.is_file() or path.stat().st_nlink!=1):
        raise UserError('翻译组件必须是独立文件')


def all_files(spec):
    yield from spec['files']
    if 'archive' in spec:
        yield ARCHIVE


def managed(folder):
    mark=folder/MARK
    guard(mark)
    return mark.is_file() and mark.stat().st_size==len(MAGIC) and mark.read_bytes()==MAGIC


def ready(cfg,key,deep=False):
    spec=spec_for(key)
    folder,legacy=location(cfg,key)
    if not legacy and not managed(folder):
        return False
    for name,(size,digest) in spec['files'].items():
        file=folder/name
        guard(file)
        if not file.is_file() or file.stat().st_size!=size or (deep and not verified(file,size,digest)):
            return False
    return True


def external(cfg,key):
    spec=spec_for(key)
    folder,legacy=location(cfg,key)
    path=local_assets.find(cfg,spec,folder if legacy or managed(folder) else None)
    return local_assets.checked(path,spec) if path else None


def require(cfg,key):
    if not ready(cfg,key):
        found=external(cfg,key)
        if found:
            return found
        raise UserError('请在「翻译服务」下载或修复翻译模型 · '+key)
    return location(cfg,key)[0]


def unpack(archive,folder,spec):
    # Archive digest is pinned, extraction names and expected lengths are
    # independent of the archive. Large weights are streamed, never unpickled.
    with zipfile.ZipFile(archive) as z:
        for name,(size,digest) in spec['files'].items():
            entry=z.getinfo(spec['prefix']+'/'+name)
            if entry.file_size!=size or entry.is_dir():
                raise UserError('翻译组件大小不符')
            dest=folder/name
            tmp=folder/(name+'.installing')
            guard(dest)
            guard(tmp)
            dest.parent.mkdir(parents=True,exist_ok=True)
            if verified(dest,size,digest):
                continue
            tmp.unlink(missing_ok=True)
            with z.open(entry) as src,tmp.open('xb') as out:
                shutil.copyfileobj(src,out,1024**2)
            if not verified(tmp,size,digest):
                raise UserError('翻译模型校验失败')
            tmp.replace(dest)


def install(cfg,key,progress,*,transfer=None):
    spec=spec_for(key)
    folder,legacy=location(cfg,key)
    progress('校验翻译模型 · '+key)
    if ready(cfg,key,True):
        return folder
    found=external(cfg,key)
    if found:
        progress('已校验并复用本地模型')
        return found
    if legacy:
        raise UserError('旧版翻译文件校验失败，请先移走异常目录 · '+spec['folder'])
    mark=folder/MARK
    guard(mark)
    folder.mkdir(parents=True,exist_ok=True)
    if not managed(folder):
        if any(folder.iterdir()):
            raise UserError('已有非托管文件，请更换下载目录')
        with mark.open('xb') as f:
            f.write(MAGIC)
    if 'archive' in spec:
        source='https://argos-net.com/v1/'+spec['folder']+'.argosmodel'
        items={ARCHIVE:spec['archive']}
    else:
        source='https://huggingface.co/'+spec['repo']+'/resolve/'+spec['revision']+'/'
        items=spec['files']
    total=sum(s for s,_ in items.values())
    needed=sum(s for s,_ in spec['files'].values()) if 'archive' in spec else 0
    for name,(size,digest) in items.items():
        dest=folder/name
        part=folder/(name+'.luma-part')
        guard(dest)
        guard(part)
        if not verified(dest,size,digest):
            needed+=max(0,size-(part.stat().st_size if part.exists() else 0))
    if shutil.disk_usage(folder).free<needed+16*1024**2:
        raise UserError('翻译模型目录可用空间不足')
    done=0
    report=model_store.transfer_report(key,total,progress,transfer)
    for name,(size,digest) in items.items():
        dest=folder/name
        if not verified(dest,size,digest):
            url=source if name==ARCHIVE else source+name
            if not (folder/(name+'.luma-part')).exists():
                report(done)
            model_store.download(url,dest,size,digest,lambda n: report(done+n),block_size=1024**2)
        done+=size
        report(done)
    if 'archive' in spec:
        progress('解压翻译模型 · '+key)
        try:
            unpack(folder/ARCHIVE,folder,spec)
        except (KeyError,zipfile.BadZipFile):
            raise UserError('翻译包结构异常') from None
    if not ready(cfg,key,True):
        raise UserError('翻译模型校验失败')
    if 'archive' in spec:
        (folder/ARCHIVE).unlink(missing_ok=True)
    return folder


def remove(cfg,key):
    spec=spec_for(key)
    folder,legacy=location(cfg,key)
    if legacy:
        if not ready(cfg,key,True):
            raise UserError('旧版文件与清单不符，已保留')
    elif not managed(folder):
        raise UserError('无法清理非托管翻译模型')
    paths=[folder/n for n in spec['files']]
    if not legacy:
        if 'archive' in spec:
            paths.append(folder/ARCHIVE)
        paths.extend(folder/(n+suffix) for n in all_files(spec) for suffix in ('.luma-part','.installing'))
    for file in paths:
        guard(file)
    for file in paths:
        if not legacy and not managed(folder):
            raise UserError('缓存路径已变更，停止清理')
        file.unlink(missing_ok=True)
    if not legacy:
        (folder/MARK).unlink(missing_ok=True)
    for directory in [folder/'model',folder]:
        try:
            directory.rmdir()
        except OSError:
            pass  # Preserve unrelated user files.
