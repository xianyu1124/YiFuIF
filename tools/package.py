"""Build from the project root using the .runtime Python 3.12 environment."""
import hashlib
import re
from pathlib import Path
import shutil
import struct
import sys
import os
import subprocess
import tomllib
from zipfile import ZipFile, ZIP_DEFLATED
from urllib.request import Request, urlopen

if __package__:
    from . import bundle
else:
    import bundle

ROOT = Path(__file__).resolve().parents[1]
APP_VERSION = tomllib.loads((ROOT/'Cargo.toml').read_text('utf8'))['package']['version']
PRODUCT = 'YiFuIF'
OUT = ROOT/'dist'/PRODUCT
MODEL = ROOT/'models'
PROGRAM = PRODUCT+'.exe'
ICON = ROOT/'ui/Luma.ico'


def portable_name(version, lite=False, arch='x64'):
    if arch not in ('x64', 'arm64', 'x86') or (arch != 'x64' and not lite):
        raise ValueError('Full requires Windows x64. Use Lite for ARM64 or x86.')
    edition='lite' if lite else 'full'
    return f'{PRODUCT}-{version}-{edition}-portable-windows-{arch}.zip'


def icon_path():
    # A new path on artwork changes also invalidates the Windows shortcut cache.
    digest=hashlib.sha256(ICON.read_bytes()).hexdigest()[:12]
    return Path('icons')/f'YiFuIF-{digest}.ico'


def verify_brand(executable):
    data=executable.read_bytes()
    ico=ICON.read_bytes()
    magic,kind,count=struct.unpack_from('<HHH',ico)
    if (magic,kind)!=(0,1) or not count or (ROOT/'ui/icon.svg').read_bytes() not in data:
        raise RuntimeError('Missing icon or header artwork. Rebuild the release.')
    sizes=set()
    for i in range(count):
        width,height,size,offset=struct.unpack_from('<BB6xII',ico,6+i*16)
        if width!=height or not size or offset+size>len(ico) or ico[offset:offset+size] not in data:
            raise RuntimeError('The executable and the packaged icon differ. Rebuild the release.')
        sizes.add(width or 256)
    if not {16,20,24,32,40,48,64,96,128,256}<=sizes:
        raise RuntimeError('Incomplete Windows icon sizes')
SKIP = shutil.ignore_patterns('__pycache__','*.pyc','*.pyo','*.pdb','_virtualenv*','direct_url.json',
                              'tests','test','idlelib','turtledemo','ensurepip','tkinter','_tkinter.pyd',
                              'tk86t.dll','tcl86t.dll','site-packages')
WHISPER = 'https://huggingface.co/Systran/faster-whisper-tiny/resolve/d90ca5fe260221311c53c58e660288d3deb8d356/'
WEIGHTS = {
    'config.json':'a73a28cdfe1c43ccc7202fa333d1f89c202477271407ae9a7f19afa52039cac8',
    'vocabulary.txt':'34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913',
    'tokenizer.json':'fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab',
    'model.bin':'dcb76c6586fc06cbdac6dd21f14cfd129cc4cdd9dce19bf4ffa62e59cbe6e6d1'
}


def checksum(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()


def fetch(url, target, digest):
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists():
        part = target.with_suffix('.part')
        with urlopen(Request(url,headers={'User-Agent':f'YiFuIF/{APP_VERSION} (Windows; x64)'}),timeout=180) as src, part.open('wb') as dst:
            shutil.copyfileobj(src,dst)
        if checksum(part)!=digest:
            raise ValueError(f'Incomplete download: {target}')
        part.replace(target)
    if checksum(target)!=digest:
        raise ValueError(f'Checksum mismatch: {target}')


def models():
    for name,digest in WEIGHTS.items():
        fetch(WHISPER+name,MODEL/'whisper-tiny'/name,digest)
    copy(MODEL/'whisper-tiny',OUT/'models'/'whisper-tiny')


def bundled_classifier():
    # Legacy updaters only accept the original Tiny files under models/.
    # Ship the fixed classifier as part of the replaceable engine instead.
    yamnet='https://huggingface.co/mydubber-org/yamnet-onnx/resolve/fc1697c7001385c7aead5a7411cf0474a4812a5d/'
    for file,digest in {
        'yamnet.onnx':'844ee869ca5426d12c6aa1876280c40099487bda74827da1ccbeeaffbe7143dd',
        'LICENSE':'4f10acc209addacfad28293315c74c4cd648f771ee1263a748f1781d1e0265e4',
        'README.md':'a0b2a6124ead1d6993a132e2657f0552e31bd90812fefa715fc9518e33440216',
        'yamnet_class_map.csv':'cdf24d193e196d9e95912a2667051ae203e92a2ba09449218ccb40ef787c6df2',
    }.items():
        fetch(yamnet+file,MODEL/'yamnet'/file,digest)
        dest=OUT/'engine'/'yamnet'/file
        dest.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(MODEL/'yamnet'/file,dest)


def copy(src,dst):
    shutil.copytree(src,dst,dirs_exist_ok=True,ignore=SKIP)


def package():
    if sys.version_info[:2]!=(3,12) or sys.prefix==sys.base_prefix:
        raise RuntimeError('Use .runtime/Scripts/python.exe')
    base=Path(sys.base_prefix)
    rt=OUT/'runtime'
    rt.mkdir(parents=True,exist_ok=True)
    for name in ('python.exe','python312.dll','python3.dll','vcruntime140.dll','vcruntime140_1.dll','LICENSE.txt'):
        shutil.copy2(base/name,rt/name)
    for sub in ['DLLs','Lib']:
        copy(base/sub,rt/sub)
    site=Path(sys.prefix)/'Lib/site-packages'
    def skip_libraries(folder,names):
        ignored=SKIP(folder,names)
        if '--lite' in sys.argv:
            ignored.add('cudnn64_9.dll')
        return ignored
    shutil.copytree(site,rt/'Lib/site-packages',dirs_exist_ok=True,ignore=skip_libraries)
    models()


def benchmark_sample():
    # Offline Windows speech synthesis, with no microphone or network access.
    sample=OUT/'engine'/'benchmark.wav'
    if sample.is_file():
        return
    powershell=Path(os.environ['SystemRoot'])/'System32/WindowsPowerShell/v1.0/powershell.exe'
    script="""$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $voice = $s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq 'en' } | Select-Object -First 1
  if($voice){$s.SelectVoice($voice.VoiceInfo.Name)}
  $format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050,16,1)
  $s.SetOutputToWaveFile($env:LUMA_SAMPLE, $format)
  $s.Speak('Hello, welcome to our meeting. The weather is beautiful today.')
} finally { $s.Dispose() }"""
    subprocess.run([str(powershell),'-NoProfile','-NonInteractive','-Command',script],
                   check=True,timeout=30,env=dict(os.environ,LUMA_SAMPLE=str(sample)))


DOCUMENTS = ('CHANGELOG.md','CHANGELOG.en.md','CHANGELOG.ja.md','LICENSES.md','README.md','README.en.md','README.ja.md','GUIDE.zh.md','GUIDE.en.md','GUIDE.ja.md',
             'NOTICE.md','UPSTREAM.md','LICENSE','NOTICE','TERMS.md','SECURITY.md')
# Clients through v0.4.0 reject unknown top-level update files. Keep the
# Chinese README under docs in portable builds, with links relative to it.
SITE_FILES = ['docs/README.zh.md']
SITE_FILES += ['docs/'+name for name in ('index.html','guide.html','site.js','guide.js','style.css')]
SITE_FILES += ['docs/assets/'+name for name in ('cat.svg','lake.svg','promo-cover.png','v1-en.png','v1-ja.png','social-preview.png','logs.png','style.png','style-en.png','style-ja.png','logs-en.png','logs-ja.png')]


# Keep the README navigation available offline. Never glob an unreviewed asset directory.
README_ICONS = ('brand','masthead','start','nav','screen','credits','spark','agreement','secure')
README_LINKS = ('guide','build','help','home','changes','download','lite','arm64','x86','updates','models','input','captions','online','export','privacy')
SITE_FILES += [f'docs/assets/readme/{name}.svg' for name in README_ICONS]
for language in ('zh','en','ja'):
    SITE_FILES += [f'docs/assets/readme/{key}-{language}.svg' for key in README_LINKS]
    SITE_FILES += [f'docs/assets/readme/lang-{language}{state}.svg' for state in ('','-active')]


def document_bytes(path):
    """Keep offline links working without shipping the repository's release archive."""
    if path.name in ('index.html','guide.html') and path.parent.name=='docs':
        return path.read_bytes().replace(b'<head>',b'<head>\n<meta name="yifu-portable" content="1">',1)
    if path.name == 'README.zh.md' and path.parent.name == 'docs':
        text=(path.parent.parent/path.name).read_text('utf8')
        def parent_link(match):
            prefix,link=match.groups()
            if link.startswith(('#','/','README.zh.md')) or ':' in link:
                return match[0]
            return prefix+'../'+link
        return re.sub(r'((?:href|src)="|\]\()([^")\s]+)', parent_link, text).encode('utf8')
    if path.name != 'README.zh.md' and path.suffix == '.md':
        text=path.read_text('utf8').replace('README.zh.md','docs/README.zh.md')
        if not path.name.startswith('CHANGELOG'):
            return text.encode('utf8')
    if path.name not in ('CHANGELOG.md','CHANGELOG.en.md','CHANGELOG.ja.md'):
        return path.read_bytes()
    end=text.rindex('<p align="center">')
    head,first,*_=text[:end].split('## <img ')
    if not first.splitlines()[0].endswith(f'**v{APP_VERSION.partition("-")[0]}**'):
        raise ValueError('Check the installed changelog version')
    nav=head.rindex('</p>')+4
    return (head[:nav]+'\n\n## <img '+first+text[end:]).encode('utf8')


def archive(lite=False):
    target=OUT.parent/(portable_name(APP_VERSION,True) if lite else PRODUCT+'.zip')
    icon=icon_path()
    bundled=bundle.verify(OUT,lite)
    with ZipFile(target,'w',compression=ZIP_DEFLATED,compresslevel=5) as z:
        if lite:
            z.writestr(PRODUCT+'/engine/lite.flag', b'Lite\n')
        for p in sorted(OUT.rglob('*')):
            rel=p.relative_to(OUT)
            if lite and rel.parts[0]=='runtime' and p.suffix.lower()=='.dll' and p.name.lower().startswith(
                    ('cudnn','cublas','cudart','nvrtc','nvjitlink','nvcuda')):
                continue
            if rel.parts[:2]==('runtime','bundled') and rel.as_posix() not in bundled:
                continue
            include_engine=rel.parts[0]=="engine" and (p.suffix==".py" or p.name in ("LICENSE","requirements.txt","models.json","translations.json","benchmark.wav","asr_wheels.json","LICENCE.txt","mel_filters.npz","multilingual.tiktoken","gpt2.tiktoken","tab_capture.html"))
            include=(include_engine or rel==icon or rel.parts[0]=='runtime' or
                     (rel.parts[:-1]==('engine','yamnet') and p.name in ('yamnet.onnx','LICENSE','README.md','yamnet_class_map.csv')) or
                     (rel.parts[:2]==('models','whisper-tiny') and p.name in WEIGHTS) or
                     rel.as_posix() in SITE_FILES or rel.as_posix() in DOCUMENTS or str(rel)==PROGRAM)
            if p.is_file() and include and '__pycache__' not in rel.parts:
                z.write(p,PRODUCT+'/'+rel.as_posix())
    with ZipFile(target) as z:
        bad=z.testzip()
        if bad:
            raise RuntimeError(bad)
    with target.open('rb') as f:
        print('archive',target.stat().st_size,'sha256',hashlib.file_digest(f,'sha256').hexdigest())


if __name__=='__main__':
    if any(arg == '--arch' or arg.startswith('--arch=') for arg in sys.argv[1:]):
        import argparse
        parser=argparse.ArgumentParser(add_help=False)
        parser.add_argument('--arch',choices=('x64','amd64','x86','arm64'),required=True)
        options,rest=parser.parse_known_args()
        if options.arch in ('x86','arm64'):
            if __package__:
                from . import package_cpu
            else:
                import package_cpu
            package_cpu.main()
            raise SystemExit(0)
        sys.argv[1:]=rest
    lite='--lite' in sys.argv
    if lite:
        OUT=OUT.with_name(PRODUCT+'-Lite')
    if '--update' not in sys.argv:
        package()
    elif not (OUT/'runtime/python.exe').is_file():
        raise SystemExit(f'Run tools/package.py without --update first to build {OUT.name}.')
    flag=OUT/'engine'/'lite.flag'
    if flag.is_symlink():
        raise RuntimeError('Invalid Lite marker')
    copy(ROOT/'engine',OUT/'engine')
    bundled_classifier()
    if lite:
        flag.write_text('Lite\n',encoding='ascii',newline='\n')
        loader=OUT/'runtime/Lib/site-packages/ctranslate2/cudnn64_9.dll'
        if loader.exists() or any((OUT/'runtime/bundled').glob('cuBLAS-*')):
            raise RuntimeError('Use a clean output folder for Lite')
    elif flag.exists():
        raise RuntimeError('Use a clean build folder for the full edition')
    sys.path.insert(0,str(OUT/'engine'))
    import gpu_runtime
    gpu_runtime.restore_cpp(OUT/'runtime')
    gpu_runtime.require_core()
    bundle.prepare(OUT,fetch,lite)
    bundle.verify_youtube(OUT)
    benchmark_sample()
    executable=ROOT/'target/release/LumaCaption.exe'
    verify_brand(executable)
    installed=OUT/PROGRAM
    icon=OUT/icon_path()
    icon.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(ICON,icon)
    if not installed.exists() or installed.read_bytes()!=executable.read_bytes():
        shutil.copy2(executable,installed)
    # Preserve the previous entry point on upgrades. New ZIPs have one EXE.
    legacy=OUT/'LumaCaption.exe'
    if legacy.is_file() and legacy.read_bytes()!=executable.read_bytes():
        try:
            shutil.copy2(executable,legacy)
        except PermissionError:
            print('Existing LumaCaption.exe is in use. Restart with '+PROGRAM)
    for name in (*DOCUMENTS,*SITE_FILES):
        if name=='docs/README.zh.md' or (ROOT/name).is_file():
            (OUT/name).parent.mkdir(parents=True,exist_ok=True)
            if name.endswith(('.md','.html')):
                (OUT/name).write_bytes(document_bytes(ROOT/name))
            else:
                shutil.copy2(ROOT/name,OUT/name)
    print('folder',sum(p.stat().st_size for p in OUT.rglob('*') if p.is_file()),flush=True)
    if '--zip' in sys.argv:
        archive(lite)
