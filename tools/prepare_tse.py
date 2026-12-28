"""Install the optional TSE ONNX files into a Trelis preview. No hub Python code."""
import argparse
import hashlib
from pathlib import Path
import shutil
import sys
import tempfile
import urllib.request

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'engine'))
from target_speaker import FILES

EXTRACTOR = 'Scicom-intl/voice-isolator-cpu/resolve/e5799ee4a33539658cc349a6d1b063694e382e87/'
VERIFIER = 'Wespeaker/wespeaker-voxceleb-resnet34-LM/resolve/f0c48c298fd835726c27956a5d617bad7115627e/'
SOURCES = {
    **{name:(EXTRACTOR if name in ('step.onnx','enroll.onnx') else VERIFIER,name,*spec)
       for name,spec in FILES.items()},
    'LICENSE':(EXTRACTOR,'LICENSE',11358,'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30'),
    'WeSpeaker.md':(VERIFIER,'README.md',3152,'af2f6592a73d1333b872f75c6047f24bd1bb53346c0597edc1544140aa9c7e73'),
}


def valid(path,size,digest):
    if not path.is_file() or path.stat().st_size!=size:
        return False
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()==digest


def install(app):
    if not (app/'Extensions/Trelis/separator.py').is_file():
        raise SystemExit('Choose the root of a preview with the Trelis extension')
    folder=app/'Extensions/TSE'
    folder.mkdir(exist_ok=True)
    for name,(repo,source,size,digest) in SOURCES.items():
        dest=folder/name
        if dest.exists():
            if not valid(dest,size,digest):
                raise ValueError(f'Existing file differs. Left untouched: {dest}')
            continue
        with tempfile.TemporaryDirectory(dir=folder) as tmp:
            path=Path(tmp)/name
            with urllib.request.urlopen('https://huggingface.co/'+repo+source+'?download=true',
                                        timeout=90) as response, path.open('xb') as out:
                shutil.copyfileobj(response,out)
            if not valid(path,size,digest):
                raise ValueError(f'Invalid download: {source}')
            path.rename(dest)
    print('TSE models verified')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('app',type=Path)
    install(parser.parse_args().app.resolve())
