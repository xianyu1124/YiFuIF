"""Read-only lookup in known caches. No recursive disk scan or imports from these paths."""
from pathlib import Path
import os
from functools import lru_cache

APP = Path(__file__).resolve().parents[1]


def local(path):
    if not path.is_absolute() or '..' in path.parts or path.drive.startswith('\\\\'):
        return False
    try:
        return not any(p.is_symlink() or p.is_junction() for p in reversed((path,*path.parents)))
    except (OSError,RuntimeError):
        return False


def roots(cfg):
    if cfg.get('reuseLocal') is False:
        return
    home = Path.home()
    paths = [*(cfg.get('searchDirs') or [])[:8], APP/'models', APP/'Extensions'/'speech-models',
             APP/'Data'/'models', home/'.cache'/'huggingface'/'hub', home/'.cache'/'whisper',
             home/'.local'/'share'/'argos-translate'/'packages']
    if os.getenv('HF_HOME'):
        paths.append(Path(os.environ['HF_HOME']))
    for env in ('YIFU_HOST_HUB','YIFU_HOST_CACHE','HF_HUB_CACHE','HUGGINGFACE_HUB_CACHE','XDG_CACHE_HOME'):
        if value := os.getenv(env):
            paths.append(Path(value))
    if os.getenv('XDG_DATA_HOME'):
        paths.append(Path(os.environ['XDG_DATA_HOME'])/'argos-translate'/'packages')
    seen = set()
    for raw in paths:
        if not isinstance(raw,(str,Path)):
            continue
        path = Path(raw)
        try:
            if path in seen or not local(path) or not path.is_dir():
                continue
        except (OSError,ValueError,RuntimeError):
            continue
        seen.add(path)
        yield path


def candidates(root, spec):
    yield root
    if 'folder' in spec:
        for sub in ('','translations','models','models/translations','Data/models/translations'):
            yield root/sub/spec['folder']
    if 'repo' in spec:
        repo = 'models--'+spec['repo'].replace('/','--')
        yield root/spec['repo'].split('/')[-1]
        yield root/'snapshots'/spec['revision']
        for sub in ('','hub','hf','models','Data/models','huggingface/hub'):
            yield root/sub/repo/'snapshots'/spec['revision']


def readable(directory, names):
    if not directory.is_dir() or not local(directory):
        return False
    for name in names:
        f = directory/name
        if f.parent != directory and not local(f.parent):
            return False
        if f.is_symlink():
            # Only the standard HF snapshot -> blobs/<digest> layout is eligible.
            if directory.parent.name != 'snapshots':
                return False
            blobs = directory.parent.parent/'blobs'
            if not local(blobs) or f.resolve(strict=True).parent != blobs:
                return False
        if not f.is_file():
            return False
    return True


def find(cfg, spec, own, *, sources=None):
    files = spec['files']
    for root in roots(cfg) if sources is None else sources:
        for directory in candidates(root,spec):
            if directory == own:
                continue
            try:
                if not directory.is_dir() or not local(directory):
                    continue
                if (all((directory/n).stat().st_size==size for n,(size,_) in files.items())
                        and readable(directory,files)):
                    return directory
            except (ValueError, RuntimeError, OSError):
                continue


@lru_cache(maxsize=128)
def verified_weight(path, size, digest, identity):
    from model_store import verified
    return verified(path,size,digest)


def check_one(path, size, digest):
    meta = path.stat()
    return verified_weight(path, size, digest, (meta.st_ino, meta.st_size, meta.st_mtime_ns, meta.st_ctime_ns))


def checked(directory, spec):
    from model_store import UserError
    try:
        if readable(directory,spec['files']) and all(check_one(directory/n,s,h)
                for n,(s,h) in spec['files'].items()):
            return directory
    except (OSError,ValueError,RuntimeError):
        pass
    raise UserError('本地模型校验失败，请更换目录或关闭优先复用后下载')


def inspect(cfg):
    import model_store as speech
    import translation_store as translation
    sources = list(roots(cfg))
    groups = {'speech':{}, 'translation':{}}
    if not sources:
        return groups
    for key,spec in speech.CATALOG.items():
        if key != 'tiny':
            own = speech.cache_folder(dict(cfg,mode=key))
            if not speech.complete(own,spec):
                path = find(cfg,spec,own,sources=sources)
                if path:
                    groups['speech'][key] = str(path)
    for key,spec in translation.PACKS.items():
        try:
            if not translation.ready(cfg,key):
                folder,legacy = translation.location(cfg,key)
                path = find(cfg,spec,folder if legacy or translation.managed(folder) else None,sources=sources)
                if path:
                    groups['translation'][key] = str(path)
        except (OSError, speech.UserError):
            continue
    return groups


def file(cfg, name, digest, subdirs, size=None):
    from model_store import verified
    for root in roots(cfg):
        for sub in subdirs:
            path = root/sub/name
            try:
                if local(path) and path.is_file() and verified(path,size or path.stat().st_size,digest):
                    return path
            except OSError:
                continue
