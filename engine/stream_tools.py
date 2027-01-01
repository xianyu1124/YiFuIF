"""Bundled YouTube tools with verified app-local overrides. Never run pip, PATH tools or package installers."""
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile

from packaging.requirements import Requirement
from packaging.specifiers import SpecifierSet
from packaging.version import Version
from model_store import UserError
from cpu_platform import CPU_ONLY, FFMPEG

HOME = Path(__file__).resolve().parents[1] / 'StreamTools'
BUNDLE = Path(__file__).resolve().parents[1] / 'runtime' / 'bundled' / 'YouTube'
BUILTIN = {
    'deno': dict(version='2.9.9', sha256='0c4af03c7512cd49fb3133539a75d4df13359ea4dc60fbf0029c8303ec061b88'),
    'ejs': dict(version='0.9.0', sha256='26645e3c6ef8cf9fe1ecd99fbbc56c4e2571ee00d0e405bf042b8ceeed55659b'),
}
FILENAMES = {'deno':'deno.exe', 'ejs':'yt_dlp_ejs.whl'}
PACKAGES = {'yt': 'yt-dlp', 'ejs': 'yt-dlp-ejs', 'deno': 'deno'}
TASKS = ('streamInfo', 'streamCheck', 'streamUpdate', 'streamInstall', 'streamRemove', 'streamReset')
NUMBER = r'[0-9]{1,5}(?:\.[0-9]{1,5}){1,3}'
RUNTIMES = {}
INVALID = '直播组件校验失败，请修复组件或恢复内置版'


def ffmpeg_path():
    import imageio_ffmpeg
    binary = Path(imageio_ffmpeg.__file__).parent / 'binaries'
    exe = next(binary.glob(FFMPEG), None)
    if exe is None:
        raise UserError('找不到随程序附带的 FFmpeg')
    return str(exe.resolve())


def local(path):
    if path.is_symlink() or path.is_junction():
        raise UserError('直播组件目录包含链接，请检查程序目录')
    return path


def digest(path):
    with path.open('rb') as file:
        return hashlib.file_digest(file, 'sha256').hexdigest()


def artifact(key, row):
    if row.get('bundled'):
        if key not in BUILTIN or row != dict(BUILTIN[key], bundled=True):
            raise ValueError
        local(BUNDLE.parent.parent)
        local(BUNDLE.parent)
        return local(local(BUNDLE) / FILENAMES[key])
    sha = row['sha256']
    if not re.fullmatch('[a-f0-9]{64}', sha) or not re.fullmatch(NUMBER, row['version']):
        raise ValueError
    return local(HOME / (key + '-' + sha + ('.exe' if key == 'deno' else '.whl')))


def bundled():
    if CPU_ONLY:
        return {}
    # Always verify the entire pair before using either executable payload.
    rows = {k: dict(v, bundled=True) for k,v in BUILTIN.items()}
    try:
        if all(digest(artifact(k,row)) == row['sha256'] for k,row in rows.items()):
            return rows
    except (OSError, UserError, ValueError):
        pass
    return {}


def with_defaults(rows, base):
    if 'deno' in rows or not base:
        return rows
    if 'yt' in rows:
        # An earlier independent upgrade may have installed only a yt-dlp wheel.
        # Respect that wheel's declared dependencies without contacting PyPI.
        try:
            from email.parser import BytesParser
            with zipfile.ZipFile(artifact('yt', rows['yt'])) as wheel:
                meta = [item for item in wheel.infolist() if item.filename.endswith('.dist-info/METADATA')]
                if len(meta) != 1 or meta[0].file_size > 2 << 20:
                    return rows
                info = BytesParser().parsebytes(wheel.read(meta[0]), headersonly=True)
            specs = dependencies(info.get_all('Requires-Dist', []))
            if any(not req.contains(base[k]['version']) for k,req in specs.items()):
                return rows
        except (OSError, KeyError, ValueError, zipfile.BadZipFile, UserError):
            return rows
    return {**base, **rows}


def installed():
    state = local(local(HOME) / 'current.json')
    if not state.exists():
        return {}, False
    try:
        if state.stat().st_size > 4096:
            raise ValueError
        rows = json.loads(state.read_bytes())
        if not isinstance(rows, dict) or not rows.keys() <= PACKAGES.keys():
            raise ValueError
        if ('deno' in rows) != ('ejs' in rows):
            raise ValueError
        for key, row in rows.items():
            if not isinstance(row, dict) or digest(artifact(key, row)) != row['sha256']:
                raise ValueError
        return rows, False
    except (OSError, KeyError, TypeError, ValueError, RecursionError):
        return {}, True


def configure(rows):
    os.environ['YTDLP_NO_PLUGINS'] = '1'
    for key in ('yt', 'ejs'):
        if key in rows:
            sys.path.insert(0, str(artifact(key, rows[key])))
    RUNTIMES.clear()
    if 'deno' in rows:
        os.environ.update(DENO_DIR=str(local(HOME / 'cache')), DENO_NO_UPDATE_CHECK='1', DENO_NO_PROMPT='1')
        RUNTIMES['deno'] = {'path': str(artifact('deno', rows['deno']))}


def activate(notify):
    if CPU_ONLY:
        notify('当前架构使用内置 yt-dlp，不带 Deno，部分直播链接请改用浏览器单标签页收音')
        configure({})
        return
    rows, bad = installed()
    if bad:
        notify(INVALID)
    active = rows if 'deno' in rows else with_defaults(rows, bundled())
    if not active and not bad:
        notify(INVALID)
    configure(active)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def fetch(url):
    addr = urllib.parse.urlsplit(url)
    if addr.scheme != 'https' or addr.netloc not in ('pypi.org', 'files.pythonhosted.org'):
        raise UserError(INVALID)
    return urllib.request.build_opener(NoRedirect).open(url, timeout=25)


def release(key, version=''):
    name = PACKAGES[key]
    if version and not re.fullmatch(NUMBER, version):
        raise UserError(INVALID)
    suffix = '/' + version if version else ''
    with fetch(f'https://pypi.org/pypi/{name}{suffix}/json') as response:
        data = json.loads(response.read(8 << 20))
    info = data['info']
    ver = info['version']
    if (info['name'].lower().replace('_', '-') != name or not re.fullmatch(NUMBER, ver)
            or version and Version(ver) != Version(version) or info.get('yanked')):
        raise UserError(INVALID)
    platform = 'win_amd64' if key == 'deno' else 'any'
    for row in data['urls']:
        if row['filename'] != f'{name.replace("-", "_")}-{ver}-py3-none-{platform}.whl' or row['yanked']:
            continue
        if not SpecifierSet(row.get('requires_python') or info.get('requires_python') or '').contains(sys.version.split()[0]):
            break
        if (urllib.parse.urlsplit(row['url']).netloc != 'files.pythonhosted.org' or
                not re.fullmatch('[a-f0-9]{64}', row['digests']['sha256']) or not 0 < row['size'] <= 100 << 20):
            raise UserError(INVALID)
        return ver, row, info.get('requires_dist') or []
    raise UserError('没有兼容当前运行库的稳定版，请检查软件更新')


def dependencies(requirements):
    specs = {'deno': SpecifierSet('>=2.9.8')}
    for line in requirements:
        req = Requirement(line)
        name = req.name.lower().replace('_', '-')
        if name == 'yt-dlp-ejs' and (not req.marker or req.marker.evaluate({'extra':'default'})):
            specs['ejs'] = req.specifier
        if name == 'deno' and (not req.marker or req.marker.evaluate({'extra':'deno'})):
            specs['deno'] &= req.specifier
    if 'ejs' not in specs:
        raise UserError('未找到匹配的 YouTube 组件，请检查软件更新')
    return specs


def obtain(key, spec, report):
    version, wheel, _ = spec
    size = wheel['size']
    if key == 'deno' and shutil.disk_usage(HOME).free < size + (240 << 20):
        raise UserError('程序目录空间不足，请清理后重试')
    with tempfile.NamedTemporaryFile(dir=HOME, prefix='.part-', delete_on_close=False) as temp:
        done = last = 0
        report(PACKAGES[key], 0, size)
        with fetch(wheel['url']) as src:
            while block := src.read(256 << 10):
                done += len(block)
                if done > size:
                    raise UserError(INVALID)
                temp.write(block)
                if time.monotonic() - last > .35 or done == size:
                    report(PACKAGES[key], done, size)
                    last = time.monotonic()
        temp.flush()
        os.fsync(temp.fileno())
        temp.close()
        path = Path(temp.name)
        if done != size or digest(path) != wheel['digests']['sha256']:
            raise UserError(INVALID)
        def save(file):
            row = dict(version=version, sha256=digest(file))
            dest = artifact(key, row)
            if not dest.exists() or digest(dest) != row['sha256']:
                os.replace(file, dest)
            return row
        if key != 'deno':
            return save(path)
        with zipfile.ZipFile(path) as archive:
            entries = [item for item in archive.infolist() if item.filename.split('/')[-1] == 'deno.exe']
            if len(entries) != 1 or not 0 < entries[0].file_size < 240 << 20:
                raise UserError(INVALID)
            with tempfile.NamedTemporaryFile(dir=HOME, prefix='.part-', delete_on_close=False) as exe:
                with archive.open(entries[0]) as src:
                    while block := src.read(1 << 20):
                        exe.write(block)
                exe.flush()
                os.fsync(exe.fileno())
                exe.close()
                return save(Path(exe.name))


PROBE = """
import sys,json
sys.path.insert(0,sys.argv[1])
import stream_tools as tools
from packaging.version import Version
rows=json.loads(sys.argv[2])
tools.configure(rows)
from stream_translator_gpt.stream_source import YoutubeDL
import yt_dlp.version
if 'yt' in rows and Version(yt_dlp.version.__version__) != Version(rows['yt']['version']):
    sys.exit(2)
with YoutubeDL({'js_runtimes':tools.RUNTIMES,'cachedir':False,'quiet':True}) as ydl:
    if 'deno' in rows:
        from yt_dlp_ejs.yt.solver import core,lib
        if not core() or not lib() or not ydl._js_runtimes['deno'].info.supported:
            sys.exit(3)
"""


def commit(rows):
    if rows:
        subprocess.run([sys.executable, '-I', '-B', '-c', PROBE, str(Path(__file__).parent), json.dumps(rows)],
                       stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                       check=True, timeout=35, creationflags=subprocess.CREATE_NO_WINDOW)
    with tempfile.NamedTemporaryFile(dir=HOME, prefix='.part-', delete_on_close=False) as temp:
        temp.write(json.dumps(rows).encode())
        temp.flush()
        os.fsync(temp.fileno())
        temp.close()
        os.replace(temp.name, local(HOME / 'current.json'))


def cleanup(active):
    keep = {artifact(k, v) for k, v in active.items()}
    for file in HOME.iterdir():
        if (file not in keep and not file.is_symlink() and file.is_file()
                and re.fullmatch(r'(?:(?:yt|ejs)-[a-f0-9]{64}\.whl|deno-[a-f0-9]{64}\.exe|\.part-[a-z0-9_]{8})', file.name)):
            try:
                file.unlink()
            except OSError:
                pass


def manage(task, notify, report):
    builtin = importlib.metadata.version('yt-dlp')
    if CPU_ONLY:
        if task != 'streamInfo':
            raise UserError('当前架构仅提供内置 yt-dlp，无法安装 x64 直播组件')
        return '内置 yt-dlp', dict(current=builtin, latest='', builtin=builtin, external=False,
                               available=False, damaged=False, size=0, bundled=False, deno='', ejs='')
    rows, bad = installed()
    base = bundled() if 'deno' not in rows or task in ('streamUpdate','streamReset','streamRemove','streamInstall') else {}
    current = rows.get('yt', {}).get('version', builtin)
    latest = ''
    text = '直播组件状态已刷新'
    if task in ('streamCheck', 'streamUpdate', 'streamInstall'):
        notify('正在检查直播组件…')
        spec = release('yt')
        latest = spec[0]
        text = '发现新版 yt-dlp' if Version(latest) > Version(current) else 'yt-dlp 已是最新版本'
    if task in ('streamUpdate', 'streamInstall', 'streamReset', 'streamRemove'):
        local(HOME).mkdir(exist_ok=True)
        new = rows.copy()
        try:
            if task == 'streamRemove':
                new = {k:v for k,v in new.items() if k == 'yt'}
                text = '已移除独立组件'
            elif task == 'streamReset':
                new = {}
                text = '已恢复内置版'
            else:
                if task == 'streamUpdate' and Version(latest) > Version(current):
                    new['yt'] = obtain('yt', spec, report)
                    current = latest
                    text = 'yt-dlp 更新完成'
                if task == 'streamInstall' or 'yt' in new or 'deno' in new:
                    if Version(current) != Version(latest):
                        spec = release('yt', current)
                    for key, constraint in dependencies(spec[2]).items():
                        if key in new and constraint.contains(new[key]['version']):
                            continue
                        if key in base and constraint.contains(base[key]['version']):
                            new[key] = base[key]
                            continue
                        pinned = next((s.version for s in constraint if s.operator == '=='), '')
                        component = release(key, pinned)
                        if not constraint.contains(component[0]):
                            raise UserError(INVALID)
                        new[key] = obtain(key, component, report)
                    if task == 'streamInstall':
                        text = 'YouTube 组件已就绪'
            if new == base:
                new = {}
            if new != rows or bad:
                notify('正在验证直播组件…')
                commit(new)
                rows, bad = new, False
        finally:
            cleanup(rows)
    current = rows.get('yt', {}).get('version', builtin)
    active = with_defaults(rows, base)
    size = sum(artifact(k, v).stat().st_size for k, v in rows.items() if not v.get('bundled'))
    included = bool(active.get('deno', {}).get('bundled') and active.get('ejs', {}).get('bundled'))
    if 'deno' not in active and task in ('streamReset','streamRemove'):
        text = '请修复 YouTube 组件'
    return INVALID if bad else text, dict(current=current, latest=latest, builtin=builtin, external='yt' in rows,
        available=bool(latest and Version(latest) > Version(current)), damaged=bad, size=size,
        bundled=included, deno=active.get('deno', {}).get('version', ''), ejs=active.get('ejs', {}).get('version', ''))


def task(name, notify, report):
    try:
        return manage(name, notify, report)
    except UserError:
        raise
    except (subprocess.SubprocessError, zipfile.BadZipFile, ValueError, KeyError, TypeError):
        raise UserError(INVALID) from None
    except (urllib.error.URLError, TimeoutError, ConnectionError):
        raise UserError('直播组件下载失败，请检查网络和代理后重试') from None
    except OSError:
        raise UserError('无法读写直播组件，请检查程序目录权限、可用空间及文件占用') from None
