"""Cross-package the Windows CPU editions using a verified 1.0 Lite asset seed.

Supply the matching Microsoft VC143 CRT directory, and the target-specific
Rust executable. The cache holds the Python NuGet package and pinned wheels.
No host site-packages, model directories, user settings or test data are copied.
"""
import argparse
import json
from pathlib import Path
import struct
import tempfile
from urllib.request import urlopen
from zipfile import ZipFile, ZIP_DEFLATED

if __package__:
    from . import package as pkg
else:
    import package as pkg

PINS = json.loads(Path(__file__).with_name('cpu-runtime.json').read_text('utf8'))
MACHINE = {'arm64': 0xaa64, 'x86': 0x14c}
SEED = '06acf7392606a8986d70e8a114e1c7be1f72b1f231c893b2f0d7329a6c88cca2'
PURE = {'anyio','click','colorama','filelock','flatbuffers','fsspec','h11','httpcore2',
        'httpx2','huggingface_hub','idna','janome','packaging','tqdm','truststore',
        'typing_extensions','yt_dlp','faster_whisper'}
ASSETS = ('models/whisper-tiny/', 'engine/yamnet/', 'runtime/bundled/Silero/')


def verify(path, digest):
    if not path.is_file() or pkg.checksum(path) != digest:
        raise ValueError(f'Incorrect or missing build input: {path}')
    return path


def inputs(arch, cache):
    pins = PINS[arch]
    name = 'python' + arch
    python = cache / (name + '.nupkg')
    if not python.exists():
        pkg.fetch(f'https://api.nuget.org/v3-flatcontainer/{name}/3.12.10/{name}.3.12.10.nupkg',
                  python, pins['python'])
    yield verify(python, pins['python'])
    for filename, digest in pins['wheels'].items():
        path = cache / 'wheels' / arch / filename
        if not path.exists():
            module, version = filename.split('-')[:2]
            with urlopen(f'https://pypi.org/pypi/{module}/{version}/json', timeout=40) as r:
                item, = [f for f in json.load(r)['urls'] if f['filename'] == filename]
            if not item['url'].startswith('https://files.pythonhosted.org/packages/'):
                raise ValueError('Unexpected PyPI host')
            pkg.fetch(item['url'], path, digest)
        yield verify(path, digest)


def write(folder, name, data):
    dst = folder / name
    if not dst.resolve().is_relative_to(folder.resolve()):
        raise ValueError(name)
    dst.parent.mkdir(parents=True, exist_ok=True)
    with dst.open('xb') as out:
        out.write(data)


def target_runtime(out, arch, cache, redist):
    rt = out / 'runtime'
    site = rt / 'Lib/site-packages'
    python, *wheels = inputs(arch, cache)
    with ZipFile(python) as archive:
        for f in archive.namelist():
            path = f.removeprefix('tools/')
            if f.endswith('/') or path == f or path.startswith(('Lib/site-packages/', 'Lib/ensurepip/')):
                continue
            if path.startswith(('DLLs/', 'Lib/')) or path in ('python.exe','python312.dll','python3.dll','LICENSE.txt'):
                write(rt, path, archive.read(f))
    for name, digest in PINS[arch]['crt'].items():
        write(rt, name, verify(redist / name, digest).read_bytes())
    for wheel in wheels:
        with ZipFile(wheel) as archive:
            for f in archive.namelist():
                if f.endswith(('/', '.lib', '.pdb', '.pyc')) or {'test','tests','__pycache__','examples'} & set(f.split('/')):
                    continue
                path = f
                if '.data/' in f:
                    kind, _, path = f.split('.data/',1)[1].partition('/')
                    if kind not in ('platlib','purelib'):
                        continue
                write(site, path, archive.read(f))


def assets(out, seed, arch):
    engine_files = set()
    with ZipFile(verify(seed, SEED)) as archive:
        for f in archive.namelist():
            path = f.removeprefix('YiFuIF/')
            if f.endswith('/') or path == f:
                continue
            if path.startswith('engine/') and not path.startswith('engine/yamnet/') and path not in (
                    'engine/benchmark.wav','engine/lite.flag'):
                engine_files.add(path)
                continue
            if path.startswith('runtime/Lib/site-packages/'):
                module = path.split('/')[3].split('-')[0].removesuffix('.py').lower()
                if module not in PURE or (arch == 'x86' and module == 'faster_whisper'):
                    continue
            elif not (path.startswith(ASSETS) or path in ('engine/benchmark.wav','engine/lite.flag')):
                continue
            write(out, path, archive.read(f))
    return engine_files


def readme(arch):
    if arch == 'arm64':
        details = """Windows 11 ARM64 · CPU
ARM64 原生界面、Python、CTranslate2 和 ONNX Runtime。尚未在 ARM64 实机验证收音和听译。
Native ARM64 build. Audio capture and inference still need on-device testing.
ARM64 ネイティブ版です。実機での録音と翻訳は未検証です。"""
    else:
        details = """Windows x86 · 32-bit · CPU
本地识别使用 whisper.cpp，需 AVX2 和 Tiny 或 Base。首次转换会生成独立缓存，保留原模型。
翻译请选择自定义接口、云端服务或 Ollama。也可以选择仅转写。本版不支持 CTranslate2 翻译包。
Local speech recognition requires AVX2 and Tiny or Base. Use a translation API or Ollama for bilingual captions.
ローカル音声認識には AVX2 と Tiny または Base が必要です。翻訳には API または Ollama を選択してください。"""
    return (f"译浮if {pkg.APP_VERSION} · Compatibility preview\n\n{details}\n\n"
            "请完整解压到新目录，运行 YiFuIF.exe。请勿覆盖旧版、Data 或模型目录。\n"
            "使用系统 WebView2。此版不含 Deno，不支持 x64 加速组件或自动更新。直播可用浏览器标签页收音。\n"
            "下方通用文档中的 x64 下载入口和显卡组件仅适用于 Intel / AMD 64 位系统。\n"
            "Extract to a new folder. WebView2 is required. No Deno, x64 add-ons or automatic updates.\n"
            "新しいフォルダーに展開してください。WebView2 が必要です。Deno、x64 拡張、自動更新は利用できません。\n")


def machine(file):
    with file.open('rb') as f:
        if f.read(2) != b'MZ':
            raise ValueError(file)
        f.seek(60)
        f.seek(struct.unpack('<I', f.read(4))[0])
        if f.read(4) != b'PE\0\0':
            raise ValueError(file)
        return struct.unpack('<H', f.read(2))[0]


def validate(out, arch):
    native = {}
    for file in sorted(out.rglob('*')):
        if file.suffix.lower() not in ('.dll','.exe','.pyd') or not file.is_file():
            continue
        # Microsoft's ARM64X CRT uses an AMD64 PE header. Only accept the
        # exact ARM64X redist payload, never an arbitrary AMD64 binary.
        hybrid = (arch == 'arm64' and file == out/'runtime/vcruntime140_1.dll'
                  and pkg.checksum(file) == PINS[arch]['crt'][file.name])
        if machine(file) != MACHINE[arch] and not hybrid:
            raise ValueError(f'Wrong CPU architecture for {file}')
        native[file.relative_to(out).as_posix()] = pkg.checksum(file)
    for key in ('YiFuIF.exe','runtime/python.exe','runtime/python312.dll','runtime/msvcp140.dll'):
        if key not in native:
            raise ValueError('Missing binary: ' + key)
    for key in ('onnxruntime_pybind11_state','_multiarray_umath','ffmpeg-win',
                '_pywhispercpp' if arch == 'x86' else 'ctranslate2.dll'):
        if not any(Path(p).name.startswith(key) for p in native):
            raise ValueError('Missing CPU library: ' + key)
    return native


def build(args, out):
    arch = args.arch
    if machine(args.exe) != MACHINE[arch]:
        raise ValueError('Compile LumaCaption.exe for the selected architecture first')
    pkg.verify_brand(args.exe)
    target_runtime(out, arch, args.cache, args.crt)
    engine_files = assets(out, args.seed, arch)
    write(out, 'START-HERE.txt', readme(arch).encode('utf-8-sig'))
    write(out, pkg.PROGRAM, args.exe.read_bytes())
    write(out, pkg.icon_path(), pkg.ICON.read_bytes())
    for name in (*pkg.DOCUMENTS, *pkg.SITE_FILES):
        source = pkg.ROOT / name
        if source.is_file() or name == 'docs/README.zh.md':
            data = pkg.document_bytes(source)
            if source.name.startswith('README'):
                intro = '> **'+arch+' · CPU preview** — [START-HERE]('+('../' if name.startswith('docs/') else '')+'START-HERE.txt)\n\n'
                data = intro.encode('utf8') + data
            write(out, name, data)
    engine_files.add('engine/cpu_platform.py')
    if arch == 'x86':
        engine_files.add('engine/x86_whisper.py')
    for name in sorted(engine_files):
        write(out, name, (pkg.ROOT / name).read_bytes())
    native = validate(out, arch)
    hashes = {p: h for p,h in native.items() if p.startswith('runtime/') and
              (p.count('/') == 1 or 'ctranslate2/' in p or '_pywhispercpp.' in p or
               '/whisper-' in p or '/ggml-' in p)}
    write(out, 'engine/cpu-libraries.json', json.dumps(hashes, sort_keys=True).encode('ascii'))
    print(arch, len(native), 'native files checked', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--arch', choices=tuple(MACHINE), required=True)
    for arg in ('exe','seed','cache','crt','dest'):
        parser.add_argument('--'+arg, type=Path, required=True)
    args = parser.parse_args()
    args.dest.mkdir(parents=True, exist_ok=True)
    target = args.dest / pkg.portable_name(pkg.APP_VERSION, True, args.arch)
    with tempfile.TemporaryDirectory(dir=args.dest) as work:
        out = Path(work) / 'YiFuIF'
        build(args, out)
        path = Path(work) / target.name
        with ZipFile(path, 'x', ZIP_DEFLATED, compresslevel=5) as archive:
            for file in sorted(out.rglob('*')):
                if file.is_file():
                    archive.write(file, file.relative_to(work).as_posix())
        with ZipFile(path) as archive:
            bad = archive.testzip()
            if bad:
                raise ValueError(bad)
        path.replace(target)
    print(target, pkg.checksum(target))


if __name__ == '__main__':
    main()
