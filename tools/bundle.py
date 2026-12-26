"""Build the app-private runtime. Never package the user's GPU or StreamTools folders."""
import hashlib
import json
import subprocess
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZipFile

DENO = ('https://files.pythonhosted.org/packages/5a/aa/f8f76843188ee0d77fc1e22b1aa0951f03cf736f16438a63456b71311fd9/deno-2.9.9-py3-none-win_amd64.whl',
        '76e2b0446b16010c93a6e21c7f690d6111056e9f072bcb2dc21731fe1654d22b')
EJS = 'https://files.pythonhosted.org/packages/96/5b/283da7401a1450e3da44781dc95c6877ffb66769094e4cccf2a3f5443a66/yt_dlp_ejs-0.9.0-py3-none-any.whl'
DENO_LICENSE = '330b2ce4819b8a7b8e7db913d36bea02771f9c81630331a54acbae8aff660f8a'
EJS_LICENSE = 'b5065838cbac452dfc855ba6e6e031481ad2c68406f70d21ead9321374653e6c'


SILERO = 'https://raw.githubusercontent.com/snakers4/silero-vad/63d4a2a7bfce8cd9bb39ed8fa0afcb5236d73e01/'
VAD_FILES = {
    'Silero/silero_vad_16k_op15.onnx': ('src/silero_vad/data/silero_vad_16k_op15.onnx',
        '59892301a48e373121ff29ef512598b4e5ff7ebba1a461e05d490fb3c21b354b'),
    'Silero/LICENSE': ('LICENSE', '2e63e9a38b6e8fc0c7bc37ce174caca1862870856c6daf5697cfb785e925520b'),
}


def manifest(lite=False):
    import gpu_runtime as gpu
    import stream_tools as tools
    files = {gpu.BIN.name+'/'+Path(name).name: digest for name, (_,digest) in gpu.CUDA['files'].items()}
    if lite:
        files.clear()
    files.update({'YouTube/'+tools.FILENAMES[k]: v['sha256'] for k,v in tools.BUILTIN.items()})
    files.update({'YouTube/LICENSE-deno.txt':DENO_LICENSE, 'YouTube/LICENSE-ejs.txt':EJS_LICENSE})
    files.update({name: digest for name, (_, digest) in VAD_FILES.items()})
    return files


def matches(path, digest):
    if not path.is_file():
        return False
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest() == digest


def verify(out,lite=False):
    folder = out/'runtime'/'bundled'
    allowed = set()
    for name,digest in manifest(lite).items():
        path = folder/name
        if path.resolve() != path or not matches(path,digest):
            raise RuntimeError('Missing or invalid bundled component: '+name)
        allowed.add(path.relative_to(out).as_posix())
    return allowed


def verify_youtube(out):
    import stream_tools as tools
    code = tools.PROBE + "\nassert tools.ffmpeg_path() and 'deno' in rows\n"
    rows = {key:dict(row,bundled=True) for key,row in tools.BUILTIN.items()}
    subprocess.run([out/'runtime'/'python.exe', '-I', '-B', '-c', code,
                    str(out/'engine'), json.dumps(rows)], check=True, timeout=40,
                   stdin=subprocess.DEVNULL, creationflags=subprocess.CREATE_NO_WINDOW)


def prepare(out, fetch, lite=False):
    """Pin the archives and verify every file, including the original licenses."""
    import gpu_runtime as gpu
    import stream_tools as tools
    folder = out/'runtime'/'bundled'
    manifest_files = manifest(lite)
    def needed(prefix):
        return any(not matches(folder/name,digest) for name,digest in manifest_files.items()
                   if name.startswith(prefix))
    for name in manifest_files:
        if (folder/name).resolve() != folder/name:
            raise RuntimeError('Component path contains a link: '+name)
    with TemporaryDirectory(dir=out.parent, prefix='.bundle-') as tmp:
        stage = Path(tmp)
        def publish(path, name):
            if not matches(path,manifest_files[name]):
                raise RuntimeError('Component checksum mismatch: '+name)
            target = folder/name
            target.parent.mkdir(parents=True,exist_ok=True)
            path.replace(target)

        def unpack(archive, member, name):
            path = stage/Path(name).name
            with ZipFile(archive) as z, z.open(member) as src, path.open('xb') as dst:
                shutil.copyfileobj(src, dst, length=1024**2)
            publish(path,name)

        for name, (suffix, digest) in VAD_FILES.items():
            if not matches(folder/name, digest):
                path = stage/Path(name).name
                fetch(SILERO+suffix, path, digest)
                publish(path, name)
        if needed(gpu.BIN.name+'/'):
            print('Preparing bundled cuBLAS '+gpu.VERSION,flush=True)
            archive = stage/gpu.CUDA['archive']
            fetch(gpu.CUDA['url'],archive,gpu.CUDA['digest'])
            for path in gpu.stage(archive,gpu.CUDA,stage):
                publish(path,gpu.BIN.name+'/'+path.name)
        if needed('YouTube/'):
            print('Preparing bundled Deno and EJS',flush=True)
            wheel = stage/'deno.whl'
            fetch(DENO[0],wheel,DENO[1])
            prefix = 'deno-'+tools.BUILTIN['deno']['version']
            unpack(wheel,prefix+'.data/scripts/deno.exe','YouTube/deno.exe')
            unpack(wheel,prefix+'.dist-info/licenses/LICENSE','YouTube/LICENSE-deno.txt')
            wheel = stage/'ejs.whl'
            fetch(EJS,wheel,tools.BUILTIN['ejs']['sha256'])
            prefix = 'yt_dlp_ejs-'+tools.BUILTIN['ejs']['version']
            unpack(wheel,prefix+'.dist-info/licenses/LICENSE','YouTube/LICENSE-ejs.txt')
            publish(wheel,'YouTube/yt_dlp_ejs.whl')
    verify(out,lite)
