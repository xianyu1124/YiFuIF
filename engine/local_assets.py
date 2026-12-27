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
    data = Path(os.getenv('LUMA_HOME') or APP/'Data')
    paths = [cfg.get('modelCache'), *(cfg.get('searchDirs') or [])[:8],
             cfg.get('modelDir'), cfg.get('packDir'), data/'models', APP/'Data'/'models',
             APP/'models', APP/'Extensions'/'speech-models', data/'Cache'/'huggingface',
             home/'.cache'/'huggingface'/'hub', home/'.cache'/'whisper',
             home/'.local'/'share'/'argos-translate'/'packages']
    # The desktop host falls back to LOCALAPPDATA for read-only installations.
    # A later update can make the portable Data directory writable again.
    if os.getenv('LOCALAPPDATA'):
        fallback = Path(os.environ['LOCALAPPDATA'])/'LumaCaption'
        paths.extend([fallback/'models',fallback/'Cache'/'huggingface'])
    # Full/Lite and older portable builds may sit side by side. Only check
    # their known model directories, never recursively scan the parent.
    for name in ('YiFuIF','YiFuIF-Lite','LumaCaption'):
        sibling = APP.parent/name
        if sibling != APP and local(sibling) and (sibling/'engine/models.json').is_file():
            paths.extend([sibling/'Data/models',sibling/'models'])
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
        # Revisioned translation folders in an existing model library.
        if 'revision' in spec and spec['folder'].endswith('-'+spec['revision'][:8]):
            prefix = spec['folder'][:-8]
            for base in (root/'translations',root/'models/translations',root/'Data/models/translations',root):
                if base.name != 'translations' or not local(base):
                    continue
                try:
                    from itertools import islice
                    for other in islice(base.glob(prefix+'????????'),16):
                        if other.name!=spec['folder']:
                            yield other
                except OSError:
                    pass
    if 'repo' in spec:
        repo = 'models--'+spec['repo'].replace('/','--')
        leaf=spec['repo'].split('/')[-1]
        for prefix in (root,root/'models',root/'Data/models'):
            yield prefix/leaf
            if leaf.startswith('faster-whisper-'):
                yield prefix/leaf.removeprefix('faster-')
        yield root/'snapshots'/spec['revision']
        for sub in ('','hub','hf','models','Data/models','huggingface/hub'):
            snapshots=root/sub/repo/'snapshots'
            yield snapshots/spec['revision']
            # Same model files may have been committed under a newer revision.
            # File sizes are checked during discovery and hashes before use.
            try:
                if snapshots.is_dir() and local(snapshots):
                    from itertools import islice
                    for other in islice(snapshots.iterdir(),16):
                        if other.name!=spec['revision']:
                            yield other
            except OSError:
                pass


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


def ollama_models(cfg):
    """Find complete tags, never load weights, follow links or start a server."""
    import json
    import re
    from itertools import islice
    if cfg.get('reuseLocal') is False:
        return []
    paths=[Path.home()/'.ollama/models']
    if os.getenv('OLLAMA_MODELS'):
        paths.insert(0,Path(os.environ['OLLAMA_MODELS']))
    for raw in (cfg.get('searchDirs') or [])[:8]:
        if isinstance(raw,str):
            root=Path(raw)
            paths.extend([root,root/'models',root/'ollama-models',root/'.ollama/models'])
    found=set()
    def children(path,limit):
        try:
            if path.is_dir() and local(path):
                yield from islice(path.iterdir(),limit)
        except (ValueError,OSError):
            pass
    def present(layer,blobs):
        if not isinstance(layer,dict):
            return False
        sha=layer.get('digest')
        if not isinstance(sha,str) or not re.fullmatch('sha256:[0-9a-f]{64}',sha):
            return False
        f=blobs/sha.replace(':','-')
        return local(f) and f.is_file() and 0<f.stat().st_size==layer.get('size')
    seen=set()
    inspected=0
    for path in paths:
        if path in seen or not local(path):
            continue
        seen.add(path)
        registry=path/'manifests/registry.ollama.ai'
        for namespace in children(registry,16):
            for model in children(namespace,64):
                for tag in children(model,16):
                    inspected+=1
                    if inspected>256:
                        return sorted(found)
                    name=('' if namespace.name=='library' else namespace.name+'/')+model.name+':'+tag.name
                    try:
                        if (not re.fullmatch(r'[\w./-]{1,120}:[\w.-]{1,64}',name) or not local(tag)
                                or not tag.is_file() or tag.stat().st_size>65536):
                            continue
                        data=json.loads(tag.read_bytes())
                        layers=data['layers']
                        if (isinstance(layers,list) and 0<len(layers)<=128
                                and all(present(item,path/'blobs') for item in [data['config'],*layers])
                                and any(item.get('mediaType')=='application/vnd.ollama.image.model' for item in layers)):
                            found.add(name)
                            if len(found)>=128:
                                return sorted(found)
                    except (ValueError,TypeError,KeyError,RecursionError,OSError):
                        continue
    return sorted(found)
