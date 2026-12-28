"""Build the optional Windows CPython 3.12 Trelis extension for an existing preview.

Run with a development Python with pip. The desktop worker never installs code.
Supply the original CUDA wheel or let pip fetch the pinned wheel from PyTorch.
Weights belong to the ordinary YiFuIF model catalog and are separate.
"""
import argparse
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
import urllib.request
import zipfile

TORCH = 'torch-2.9.1+cu128-cp312-cp312-win_amd64.whl'
WHEEL_SHA = '3a01f0b64c10a82d444d9fd06b3e8c567b1158b76b2764b8f51bfd8f535064b0'
SPACE = 'https://huggingface.co/spaces/Trelis/speaker-separation-1/resolve/46feb06cda4992f692f14d22f5a9c393c3ff7237/'
MODULES = {'separator.py':'af92dd58a7c7a268031c2d016e25a79195e21b5f969c3a6a8db860d0d139fc1d',
           'audiovae.py':'694f58b6619429180f208aa27528b1f89a71e076afca6c659b94972d2084b8e5'}
# Other dependencies, including numpy, soxr and huggingface-hub, come from runtime.
DEPS = """transformers==5.27.1 safetensors==0.8.0 kernels==0.19.3 tomlkit==0.15.3
regex==2026.12.28 typer==0.30.1 shellingham==1.5.4 rich==15.0.0 markdown-it-py==4.4.0
mdurl==0.1.2 pygments==2.21.1 sympy==1.14.0 mpmath==1.4.1 networkx==3.7
jinja2==3.1.6 markupsafe==3.0.4 pydantic==2.14.4 pydantic-core==2.50.5
annotated-types==0.8.0 typing-inspection==0.4.5 annotated-doc==0.0.7""".split()


def prepare(app, wheel):
    target=app/'Extensions'/'Trelis'
    if not (app/'runtime/python312.dll').is_file() or target.exists():
        raise ValueError('Use a CPython 3.12 preview without an existing Trelis extension')
    target.parent.mkdir(exist_ok=True)
    pip=[sys.executable,'-m','pip']
    flags=['--only-binary=:all:','--python-version','3.12','--platform','win_amd64','--no-deps']
    with tempfile.TemporaryDirectory(dir=target.parent) as temp:
        folder=Path(temp)
        site=folder/'Trelis'
        if wheel is None:
            url='https://download-r2.pytorch.org/whl/cu128/'+TORCH.replace('+','%2B')
            subprocess.run(pip+['download','-d',temp,*flags,url+'#sha256='+WHEEL_SHA],check=True)
            wheel=folder/TORCH
        with wheel.open('rb') as f:
            if hashlib.file_digest(f,'sha256').hexdigest()!=WHEEL_SHA:
                raise ValueError('Incorrect CUDA wheel')
        subprocess.run(pip+['install','--target',str(site),'--no-compile',*flags,*DEPS],check=True)
        with zipfile.ZipFile(wheel) as archive:
            archive.extractall(site)
        for name,digest in MODULES.items():
            with urllib.request.urlopen(SPACE+name,timeout=60) as response:
                content=response.read(65536)
            if hashlib.sha256(content).hexdigest()!=digest:
                raise ValueError('Unexpected Space module '+name)
            (site/name).write_bytes(content)
        site.rename(target)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('app',type=Path)
    parser.add_argument('--wheel',type=Path)
    args=parser.parse_args()
    prepare(args.app.resolve(),args.wheel)
