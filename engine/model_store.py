"""Only download named, pinned CTranslate2 files on an explicit user action."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import local_assets
import json
import os
from pathlib import Path
import re
import shutil
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads(Path(__file__).with_name('models.json').read_text(encoding='utf8'))
APP_VERSION = os.environ.get("YIFUIF_VERSION", "")
USER_AGENT = (f"YiFuIF/{APP_VERSION}" if re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", APP_VERSION)
              else "YiFuIF") + " (Windows; x64)"


class UserError(Exception):
    pass


def cache_folder(cfg):
    mode = cfg['mode']
    if mode == 'folder':
        path = Path(cfg.get('modelDir') or '')
        if not path.is_absolute() or not path.is_dir():
            raise UserError('请选择本地 Faster-Whisper 模型文件夹')
        return path
    if mode not in CATALOG:
        raise UserError('不支持此识别模型，请重新选择')
    if mode == 'tiny':
        return ROOT / 'models' / 'whisper-tiny'
    spec = CATALOG[mode]
    cache = Path(cfg.get('modelCache') or Path(os.getenv('LUMA_HOME',ROOT/'Data')) / 'models')
    # Read existing HF snapshots from older versions without copying weights.
    return cache / ('models--' + spec['repo'].replace('/', '--')) / 'snapshots' / spec['revision']


def complete(path,spec):
    return all((path/n).is_file() and (path/n).stat().st_size == size
               for n,(size,_) in spec['files'].items())


def folder(cfg):
    own=cache_folder(cfg)
    mode=cfg['mode']
    if mode in ('tiny','folder') or complete(own,CATALOG[mode]):
        return own
    external=local_assets.find(cfg,CATALOG[mode],own)
    return local_assets.checked(external,CATALOG[mode]) if external else own


def check_folder(cfg):
    path = folder(cfg)
    if cfg['mode'] == 'folder':
        if not (all((path / n).is_file() for n in ('config.json', 'model.bin', 'tokenizer.json'))
                and any((path / n).is_file() for n in ('vocabulary.json', 'vocabulary.txt'))):
            raise UserError('模型文件不全，需要 config.json、model.bin、tokenizer.json 和词表')
    elif not all((path / n).is_file() and (path / n).stat().st_size == size
                 for n, (size, _) in CATALOG[cfg['mode']]['files'].items()):
        raise UserError('模型文件缺失或不完整，请在「设置 → 语音识别」下载或修复')
    return path


def verified(file, size, digest):
    if not file.is_file() or file.stat().st_size != size:
        return False
    # The hub reports SHA-256 for LFS, Git blob IDs for small files.
    h = hashlib.sha256() if len(digest) == 64 else hashlib.sha1(f'blob {size}\0'.encode())
    # Reuse a bounded buffer and reduce interpreter hand-offs when hashing
    # large DLLs in parallel with importing the inference engine.
    buf = memoryview(bytearray(min(size, 8 * 1024 * 1024)))
    with file.open('rb') as f:
        while count := f.readinto(buf):
            h.update(buf[:count])
    return h.hexdigest() == digest


ALLOW_UNVERIFIED_HUB=False

class HttpsRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith('https://'):
            raise UserError('模型下载地址无效')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def recover_part(file, size, digest):
    """Commit a fully received file after interruption, without a network job."""
    part = file.with_suffix(file.suffix + '.luma-part')
    if part.is_symlink() or part.is_junction() or (part.exists() and
            (not part.is_file() or part.stat().st_nlink!=1)):
        raise UserError('下载临时文件不是独立文件，请更换缓存目录')
    if verified(part, size, digest):
        part.replace(file)
        return True
    return False


def download(url, file, size, digest, report, *, block_size=None):
    if recover_part(file, size, digest):
        return
    part = file.with_suffix(file.suffix + '.luma-part')
    offset = part.stat().st_size if part.is_file() else 0
    if offset >= size:
        offset = 0
    if shutil.disk_usage(file.parent).free < size - offset:
        raise UserError('模型目录空间不足，请在模型设置更换缓存目录')
    # Bounded range requests keep a slow connection resumable. Store only
    # contiguous bytes. A server ignoring Range falls back to one stream.
    block = block_size or (4 if size > 500_000_000 else 1) * 1024 * 1024
    def request(start, end):
        req = urllib.request.Request(url, headers={'Range':f'bytes={start}-{end}','User-Agent':USER_AGENT})
        handlers=[HttpsRedirect]
        # Only catalog-pinned, hash-checked model files can use the explicit test mode.
        if ALLOW_UNVERIFIED_HUB and url.startswith('https://huggingface.co/') and len(digest) in (40,64):
            import ssl
            handlers.append(urllib.request.HTTPSHandler(context=ssl._create_unverified_context()))
        return urllib.request.build_opener(*handlers).open(req, timeout=75)
    def read_range(resp, start, end):
        if resp.status!=206 or resp.headers.get('Content-Range') != f'bytes {start}-{end}/{size}':
            raise UserError('模型续传范围不符，请检查网络或代理')
        data = resp.read(end - start + 2)
        if len(data) != end - start + 1:
            raise OSError('Incomplete range')
        return data
    def fetch(start):
        end = min(start+block, size)-1
        for attempt in range(3):
            try:
                with request(start,end) as resp:
                    return read_range(resp,start,end)
            except OSError:
                if attempt==2:
                    raise
                time.sleep(1+attempt)
    if offset:
        report(offset)
    first_end = min(offset+block,size)-1
    with request(offset,first_end) as reply:
        if reply.status == 200:
            offset = 0
            last = 0
            with part.open('wb') as out:
                while data := reply.read(128 * 1024):
                    offset += len(data)
                    if offset > size:
                        raise UserError('下载大小异常，已终止')
                    out.write(data)
                    if time.monotonic() - last > .45:
                        report(offset)
                        last = time.monotonic()
            report(offset)
        else:
            data=read_range(reply,offset,first_end)
            with part.open('ab' if offset else 'wb') as out:
                out.write(data)
                offset += len(data)
                report(offset)
    if offset < size and reply.status == 206:
        limit = 6
        with ThreadPoolExecutor(limit) as pool, part.open('ab') as out:
            # Keep at most six blocks buffered even when the first is slow.
            starts = iter(range(offset,size,block))
            work = [pool.submit(fetch,i) for _,i in zip(range(limit),starts)]
            while work:
                data = work.pop(0).result()
                out.write(data)
                offset += len(data)
                report(offset)
                if (start:=next(starts,None)) is not None:
                    work.append(pool.submit(fetch,start))
    if not verified(part, size, digest):
        if offset == size:
            part.unlink()
        raise UserError('文件校验失败，请重试下载')
    part.replace(file)


def transfer_report(key, total, progress, transfer):
    """Report bytes for the whole model, including completed files and resumed ranges."""
    last_bytes, last_time = -1, None
    def report(received):
        nonlocal last_bytes, last_time
        now = time.monotonic()
        if received == last_bytes:
            return
        if last_time is not None and received != total and now-last_time < .25:
            return
        last_bytes, last_time = received, now
        if transfer is not None:
            transfer(key, received, total)
        else:
            progress(f'下载 {key} · {received*100//total}% · {received/1e6:.1f} / {total/1e6:.1f} MB')
    return report


def fetch_files(base, pending, total, key, progress, transfer, *, archive=False, block_size=None):
    """Report whole-model progress, including verified files, only for real transfers."""
    report = transfer_report(key,total,progress,transfer)
    completed = total - sum(size for _,size,_ in pending)
    for file,size,digest in pending:
        if not file.with_suffix(file.suffix + '.luma-part').exists():
            report(completed)
        url = base if archive else base + file.name
        download(url,file,size,digest,lambda n: report(completed+n),block_size=block_size)
        completed += size
        report(completed)


def reuse_weight(cfg, spec, dest, progress):
    """Repair incomplete snapshots without fetching the same weights again."""
    if dest.name != 'model.bin' or cfg.get('reuseLocal') is False:
        return False
    size,digest = spec['files'][dest.name]
    if len(digest)!=64 or dest.is_symlink() or dest.is_junction():
        return False
    # Complete snapshots are opened in place by folder()/external(). Only
    # rebuild a managed copy if other files differ between model revisions.
    import tempfile
    seen = set()
    for root in local_assets.roots(cfg):
        for directory in local_assets.candidates(root,spec):
            file = directory/dest.name
            if file == dest or file in seen:
                continue
            seen.add(file)
            try:
                if (not file.is_file() or not local_assets.local(directory)
                    or file.stat().st_size != size
                    or not local_assets.readable(directory,[dest.name])
                    or not local_assets.check_one(file,size,digest)):
                    continue
            except (OSError,RuntimeError,ValueError):
                continue
            if shutil.disk_usage(dest.parent).free < size:
                raise UserError('模型目录空间不足，请在模型设置更换缓存目录')
            with tempfile.TemporaryDirectory(dir=dest.parent) as temp:
                copied = Path(temp)/dest.name
                shutil.copyfile(file,copied)
                if not verified(copied,size,digest):
                    raise UserError('文件校验失败，请重试下载')
                copied.replace(dest)
            progress('已校验并复用本地模型')
            return True
    return False


def prepare(cfg, progress, *, transfer=None):
    mode = cfg['mode']
    path = folder(cfg)
    if mode == 'folder':
        check_folder(cfg)
        return
    if path != cache_folder(cfg):
        progress('已校验并复用本地模型')
        return
    spec = CATALOG[mode]
    files = spec['files']
    pending = []
    try:
        if mode != 'tiny':
            for component in [path.parents[2],path.parents[1],path.parent,path]:
                if component.is_symlink() or component.is_junction():
                    raise UserError('模型缓存路径包含链接，请选择独立本地目录')
            path.mkdir(parents=True, exist_ok=True)
            # A pre-existing external snapshot is not owned by this application.
            if not any(path.iterdir()):
                (path/'.luma-managed').write_bytes(b'LumaCaption-v1')
        for name, (size, digest) in files.items():
            file = path / name
            progress(f'校验 {mode} · {name}')
            if not verified(file, size, digest):
                if mode == 'tiny':
                    raise UserError('内置 Tiny 文件校验失败，请从完整安装包恢复 models 文件夹')
                if file.is_symlink() or file.is_junction():
                    raise UserError('外部模型链接不支持自动修复，请更换目录')
                if recover_part(file,size,digest) or reuse_weight(cfg,spec,file,progress):
                    continue
                pending.append((file,size,digest))
        if pending:
            fetch_files('https://huggingface.co/{repo}/resolve/{revision}/'.format(**spec),
                        pending,sum(record[0] for record in files.values()),mode,progress,transfer)
    except (OSError, ValueError) as exc:
        raise UserError('下载或校验失败，请检查网络、代理与目录权限，再重试') from exc
    check_folder(cfg)
