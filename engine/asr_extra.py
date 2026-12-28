"""Opt-in CPU backends. Keep large Python packages and weights out of the portable archive."""
import hashlib
import local_assets
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile
import urllib.parse
from model_store import UserError,download,verified

APP=Path(__file__).resolve().parent.parent
LOCK=Path(__file__).with_name('asr_wheels.json').read_bytes()
SPEC=json.loads(LOCK)
ROOT=APP/'Extensions'
SITE=ROOT/('asr-'+hashlib.sha256(LOCK).hexdigest()[:12])
WEIGHTS=ROOT/'speech-models'
ENGINES=('native','simul','hf')
HF_FILES=['*.json','*.txt','*.model','*.safetensors']
MODELS=('tiny','tiny.en','base','base.en','small','small.en','medium','medium.en','large-v1','large-v2','large-v3','turbo')

def model_name(cfg):
    if cfg.get('asr')=='hf':
        value=(cfg.get('hfModel') or '').strip()
        if not re.fullmatch(r'[\w-][\w.-]*/[\w-][\w.-]*',value,re.ASCII) or '..' in value or value.endswith('.'):
            raise UserError('请输入 Hugging Face 模型 ID，例如 openai/whisper-tiny')
        return value
    value=cfg.get('whisperModel','tiny')
    if value not in MODELS:
        raise UserError('请选择有效的 Whisper 模型')
    return value

def ready():
    try:
        for location in [ROOT,SITE,SITE/'complete']:
            safe(location)
        marker=SITE/'complete'
        if not marker.is_file() or marker.stat().st_size!=64 or marker.read_bytes()!=hashlib.sha256(LOCK).hexdigest().encode():
            return False
        for name in ('whisper','torch','transformers'):
            safe(SITE/name)
            init=SITE/name/'__init__.py'
            safe(init)
            if not init.is_file():
                return False
        return True
    except (OSError,UserError):
        return False

def safe(path):
    if path.is_symlink() or path.is_junction() or not path.resolve().is_relative_to(APP):
        raise UserError('扩展目录不支持符号链接或目录联接')

def unpack(path,stage):
    import zipfile,tarfile
    def copy(name,src):
        parts=name.split('/')
        if not name or any(p in ('','.','..') or '\\' in p or ':' in p for p in parts):
            raise UserError('扩展包内路径异常')
        target=stage.joinpath(*parts)
        target.parent.mkdir(parents=True,exist_ok=True)
        with target.open('xb') as dst:
            shutil.copyfileobj(src,dst)
    if path.suffix=='.whl':
        with zipfile.ZipFile(path) as z:
            for row in z.infolist():
                if row.is_dir() or '.data/' in row.filename:
                    continue
                with z.open(row) as f:
                    copy(row.filename,f)
    else:
        with tarfile.open(path,'r:gz') as tf:
            for row in tf:
                name=row.name.partition('/')[2]
                if row.isfile() and (name.startswith('whisper/') or name=='LICENSE'):
                    with tf.extractfile(row) as f:
                        copy('whisper/LICENSE' if name=='LICENSE' else name,f)

def install(report, cfg):
    safe(ROOT)
    ROOT.mkdir(exist_ok=True)
    safe(SITE)
    if ready():
        return
    if SITE.exists():
        raise UserError('扩展目录不完整，请先在程序目录中移走受损版本再安装')
    if shutil.disk_usage(ROOT).free<1_650_000_000:
        raise UserError('识别扩展安装至少需要 1.65 GB 可用空间，另需模型空间')
    cache=ROOT/'packages'
    safe(cache)
    cache.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=ROOT,prefix='install-') as temp:
        stage=Path(temp)/'site'
        sources=list(local_assets.package_roots(cfg))
        for i,spec in enumerate(SPEC):
            url=spec['url']
            if not re.fullmatch(r'https://files\.pythonhosted\.org/packages/[a-zA-Z0-9_./+-]+',url) or '..' in url:
                raise UserError('扩展下载地址无效')
            file=cache/Path(urllib.parse.urlsplit(url).path).name
            safe(file)
            size,digest=spec['size'],spec['sha256']
            prefix=f'识别扩展 {i+1}/{len(SPEC)} · '+file.name.split('-')[0]
            report(prefix)
            if not verified(file,size,digest):
                found=local_assets.component_package(sources,[file.name],size,digest)
                if found:
                    report('复用本地扩展包 · '+file.name.split('-')[0])
                    file=found
                else:
                    download(url,file,size,digest,lambda n:report(prefix+f' · {n*100//size}%'),block_size=8*1024*1024)
            if not verified(file,size,digest):
                raise UserError('扩展校验失败')
            unpack(file,stage)
        (stage/'complete').write_text(hashlib.sha256(LOCK).hexdigest(),encoding='ascii')
        stage.rename(SITE)
    for spec in SPEC:
        file=cache/Path(spec['url']).name
        safe(file)
        file.unlink(missing_ok=True)

def remove():
    # The extension and the user's weights live in separate sibling directories.
    if SITE != ROOT/('asr-'+hashlib.sha256(LOCK).hexdigest()[:12]) or not ready():
        raise UserError('识别扩展目录不完整，未执行移除')
    try:
        for item in SITE.rglob('*'):
            safe(item)
        shutil.rmtree(SITE)
    except OSError:
        raise UserError('无法移除识别扩展，请检查文件占用') from None


def activate():
    safe(ROOT)
    safe(SITE)
    safe(WEIGHTS)
    if not ready():
        raise UserError('请先在识别设置中安装识别扩展并试载模型')
    os.environ['XDG_CACHE_HOME']=str(WEIGHTS)
    os.environ['HF_HUB_DISABLE_IMPLICIT_TOKEN']='1'
    os.environ['HF_HUB_DISABLE_TELEMETRY']='1'
    os.environ['HF_HUB_DISABLE_XET']='1'
    os.environ['NUMBA_CACHE_DIR']=str(ROOT/'numba')
    if str(SITE) not in sys.path:
        sys.path.insert(0,str(SITE))
    import torch
    torch.set_num_threads(min(4,os.cpu_count() or 1))

def hf_snapshot(cfg,name):
    # Select only the requested repo's main snapshot, never an arbitrary
    # transformers directory or custom Python code. No request to the Hub.
    candidates=[WEIGHTS/'hf']
    for root in local_assets.roots(cfg):
        candidates.extend((root,root/'hub',root/'hf',root/'Extensions/speech-models/hf'))
    for root in dict.fromkeys(candidates):
        folder=root/('models--'+name.replace('/','--'))
        ref=folder/'refs/main'
        try:
            if not local_assets.local(ref) or not ref.is_file() or ref.stat().st_size>64:
                continue
            revision=ref.read_text('ascii').strip()
            if not re.fullmatch('[0-9a-f]{40}',revision):
                continue
            path=folder/'snapshots'/revision
            if not local_assets.local(path) or not path.is_dir():
                continue
            files=[p.name for p in path.iterdir() if p.suffix in ('.json','.txt','.model','.safetensors')]
            if ('config.json' not in files or 'preprocessor_config.json' not in files
                    or not any(n.endswith('.safetensors') for n in files)
                    or len(files)>1024 or not local_assets.readable(path,files)):
                continue
            if any(p.suffix in ('.py','.bin','.pt','.pkl') for p in path.iterdir()):
                continue
            return str(path)
        except (OSError,ValueError,RuntimeError):
            continue
    return None


def configure_hub(cfg):
    # Use the installed Hub transport (httpx or httpx2), including its hooks.
    # This worker is scoped to the current model download.
    if cfg.get('proxyMode','system') == 'system':
        return
    from huggingface_hub import set_client_factory
    from huggingface_hub.utils import _http
    sample = _http.default_client_factory()
    client = type(sample)
    sample.close()
    options = dict(follow_redirects=True, timeout=None, trust_env=False)
    if cfg.get('_proxy'):
        options['proxy'] = cfg['_proxy']
    if hasattr(_http, 'hf_request_event_hook'):
        options['event_hooks'] = {'request': [_http.hf_request_event_hook]}
    set_client_factory(lambda: client(**options))


def prepare(cfg,report):
    name=model_name(cfg)
    install(report, cfg)
    activate()
    report('正在准备识别模型 · '+name)
    if cfg['asr']=='hf':
        safe(WEIGHTS/'hf')
        from huggingface_hub import snapshot_download
        if not hf_snapshot(cfg,name):
            configure_hub(cfg)
            snapshot_download(repo_id=name,cache_dir=str(WEIGHTS/'hf'),token=False,
                              allow_patterns=HF_FILES,max_workers=2)
    else:
        import whisper
        url=whisper._MODELS[name]
        if not url.startswith('https://'):
            raise UserError('模型地址无效')
        folder=WEIGHTS/'whisper'
        safe(folder)
        folder.mkdir(exist_ok=True,parents=True)
        target=folder/Path(url).name
        safe(target)
        try:
            verify_whisper(name)
        except UserError:
            candidate=local_assets.file(cfg,target.name,url.split('/')[-2],('','whisper','speech-models/whisper','Extensions/speech-models/whisper'))
            if candidate:
                report('已校验并复用本地模型')
                with tempfile.NamedTemporaryFile(dir=folder,delete_on_close=False) as tmp:
                    with candidate.open('rb') as src:
                        shutil.copyfileobj(src,tmp,1024*1024)
                    tmp.close()
                    if not verified(Path(tmp.name),candidate.stat().st_size,url.split('/')[-2]):
                        raise UserError('扩展校验失败')
                    Path(tmp.name).replace(target)
            else:
                fetch_whisper(url,target,report)
        if cfg['asr']=='simul' and cfg.get('simulFaster'):
            import model_store
            if name not in model_store.CATALOG:
                raise UserError('该型号没有对应的 Faster-Whisper 编码器，请关闭混合编码')
            model_store.prepare(dict(cfg,mode=name),report)
    report('正在试载识别扩展…')
    return Backend(cfg)


def fetch_whisper(url,target,report):
    import urllib.request
    with urllib.request.urlopen(urllib.request.Request(url,method='HEAD'),timeout=60) as res:
        size=int(res.headers.get('Content-Length') or 0)
    if not 0<size<=4_000_000_000:
        raise UserError('未能获取识别模型大小，请检查下载连接')
    download(url,target,size,url.split('/')[-2],lambda n:report(f'Whisper · {n*100//size}%'),block_size=8*1024*1024)

def verify_whisper(name):
    import whisper
    url=whisper._MODELS[name]
    path=WEIGHTS/'whisper'/Path(url).name
    safe(path)
    if path.is_file():
        with path.open('rb') as stream:
            if hashlib.file_digest(stream,'sha256').hexdigest()==url.split('/')[-2]:
                return path
    raise UserError('请先下载或修复 Whisper 模型')

class Backend:
    def __init__(self,cfg):
        activate()
        self.engine=cfg['asr']
        name=model_name(cfg)
        self.language=cfg.get('from','auto')
        self.beam=cfg.get('beam',1)
        if self.engine=='hf':
            from transformers import pipeline
            safe(WEIGHTS/'hf')
            folder=hf_snapshot(cfg,name)
            if not folder:
                raise UserError('HF 模型需要本地 safetensors 权重')
            # Prevent dynamic class resolution and any network access after installation.
            os.environ['HF_HUB_OFFLINE']='1'
            self.pipe=pipeline('automatic-speech-recognition',model=folder,device=-1,
                               trust_remote_code=False,model_kwargs={'use_safetensors':True})
            return
        import whisper
        path=verify_whisper(name)
        if self.engine=='native':
            self.pipe=whisper.load_model(str(path),device='cpu')
            return
        from stream_translator_gpt.simul_streaming.simulstreaming_whisper import SimulWhisperASR,SimulWhisperOnline
        encoder=None
        if cfg.get('simulFaster'):
            import model_store
            from faster_whisper import WhisperModel
            options=dict(cfg,mode=name)
            model_store.check_folder(options)
            encoder=WhisperModel(str(model_store.folder(options)),device='cpu',compute_type='int8',cpu_threads=4)
        self.pipe=SimulWhisperOnline(SimulWhisperASR(
            language=self.language,model=name,cif_ckpt_path=None,frame_threshold=25,
            audio_max_len=10.,audio_min_len=0.,segment_length=.5,task='transcribe',
            beams=1,decoder_type='greedy',never_fire=False,init_prompt=cfg.get('keywords') or None,
            static_init_prompt=None,max_context_tokens=50,logdir=None,fw_encoder=encoder))

    def transcribe(self,audio,prompt=''):
        lang=None if self.language=='auto' else self.language
        if self.engine=='native':
            data=self.pipe.transcribe(audio,language=lang,fp16=False,beam_size=self.beam,
                initial_prompt=prompt or None,condition_on_previous_text=False,verbose=None)
            return data['text'],data.get('language') or lang
        if self.engine=='hf':
            opts={}
            if lang and getattr(self.pipe.model.config,'model_type','')=='whisper':
                opts['generate_kwargs']={'language':lang,'task':'transcribe'}
            return self.pipe(audio,**opts)['text'],lang
        pieces=[]
        for pos in range(0,len(audio),8000):
            self.pipe.insert_audio_chunk(audio[pos:pos+8000])
            result=self.pipe.process_iter(is_last=pos+8000>=len(audio))
            pieces.append(result.get('text',''))
        return ''.join(pieces),lang or getattr(self.pipe.model,'detected_language',None)
