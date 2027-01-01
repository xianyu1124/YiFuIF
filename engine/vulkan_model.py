"""Local conversion of pinned Faster-Whisper weights for whisper.cpp. No network."""
import hashlib
import json
from pathlib import Path
import re
import shutil
import struct
import tempfile

import gpu_runtime
import model_store
from model_store import UserError

CACHE=gpu_runtime.ROOT/'Vulkan-Models'
SUPPORTED=('tiny','tiny.en','base','base.en','small','small.en','medium','medium.en','large-v2','large-v3','turbo')


def tensors(path):
    """Yield the floating-point arrays in a CT2 v6 WhisperSpec file."""
    import numpy as np
    with path.open('rb') as f:
        def number(t='I'):
            return struct.unpack('<'+t,f.read(struct.calcsize(t)))[0]
        def name():
            return f.read(number('H')).rstrip(b'\0').decode()
        if number()!=6 or name()!='WhisperSpec' or number()!=3:
            raise ValueError('CT2 revision')
        for _ in range(number()):
            key=name()
            shape=tuple(number() for _ in range(number('B')))
            typ,size=number('B'),number()
            if not shape:
                f.seek(size,1)
                continue
            if typ not in (0,4) or size>256*1024**2:
                raise ValueError('CT2 precision')
            value=np.fromfile(f,dtype='<f2' if typ==4 else '<f4',count=size//(2 if typ==4 else 4))
            yield key,value.reshape(shape)


def remap(key,data):
    import numpy as np
    part,*path=key.split('/')
    suffix={'gamma':'weight','beta':'bias'}.get(path[-1],path[-1])
    if path[0]=='position_encodings':
        yield part+'.positional_embedding',data
    elif path[0]=='embeddings':
        yield 'decoder.token_embedding.weight',data
    elif path[0]=='layer_norm':
        yield ('encoder.ln_post.' if part=='encoder' else 'decoder.ln.')+suffix,data
    elif path[0] in ('conv1','conv2'):
        yield 'encoder.'+path[0]+'.'+suffix,data if suffix=='weight' else data[:,None]
    elif re.fullmatch('layer_[0-9]+',path[0]):
        base=part+'.blocks.'+path[0][6:]+'.'
        sub={'self_attention':'attn','attention':'cross_attn','ffn':'mlp'}[path[1]]
        if path[2]=='layer_norm':
            yield base+sub+'_ln.'+suffix,data
        elif sub=='mlp':
            yield base+'mlp.'+('0' if path[2]=='linear_0' else '2')+'.'+suffix,data
        else:
            pieces=({'linear_0':('query','key','value'),'linear_1':('out',)} if sub=='attn' else
                    {'linear_0':('query',),'linear_1':('key','value'),'linear_2':('out',)})[path[2]]
            for tag,chunk in zip(pieces,np.split(data,len(pieces))):
                if tag!='key' or suffix!='bias':
                    yield base+sub+'.'+tag+'.'+suffix,chunk


def convert(folder,file,*,cpu=False):
    # Use the bundled feature extractor and the byte-level BPE vocabulary.
    import numpy as np
    vocab=json.loads((folder/'tokenizer.json').read_text('utf8'))['model']['vocab']
    base=list(range(33,127))+list(range(161,173))+list(range(174,256))
    codec={chr(b):b for b in base}
    codec.update({chr(256+i):b for i,b in enumerate(b for b in range(256) if b not in base)})
    tokens=sorted(vocab,key=vocab.get)
    count=vocab['<|endoftext|>']
    if count not in (50256,50257):
        raise ValueError('tokenizer')
    with file.open('wb') as out:
        def ints(*args):
            out.write(struct.pack('<'+'i'*len(args),*args))
        # Reserve the fixed header and mel bank before streaming the weights.
        mel=128 if (folder/'preprocessor_config.json').is_file() and json.loads(
            (folder/'preprocessor_config.json').read_text('utf8')).get('feature_size')==128 else 80
        if cpu:
            assets = Path(__file__).parent/'stream_translator_gpt/simul_streaming/simul_whisper/whisper/assets'
            with np.load(assets/'mel_filters.npz', allow_pickle=False) as bank:
                filters=bank['mel_'+str(mel)].astype('<f4')
        else:
            from faster_whisper.feature_extractor import FeatureExtractor
            filters=FeatureExtractor.get_mel_filters(16000,400,mel).astype('<f4')
        ints(*([0]*12),*filters.shape)
        out.write(filters.tobytes())
        ints(count)
        for token in tokens[:count]:
            raw=bytes(codec[c] for c in token)
            ints(len(raw))
            out.write(raw)
        layers={'encoder':0,'decoder':0}
        n_vocab=width=0
        for key,data in tensors(folder/'model.bin'):
            if key=='decoder/embeddings/weight':
                n_vocab,width=data.shape
            if key=='encoder/conv1/weight' and data.shape[1]!=mel:
                raise ValueError('mel')
            if key.endswith('/self_attention/linear_0/weight'):
                layers[key.split('/')[0]]+=1
            for name,val in remap(key,data):
                half=val.ndim>1 and not name.endswith(('positional_embedding','conv1.bias','conv2.bias'))
                raw=name.encode()
                ints(val.ndim,len(raw),int(half),*reversed(val.shape))
                out.write(raw)
                val.astype('<f2' if half else '<f4',copy=False).tofile(out)
        if not width or not min(layers.values()):
            raise ValueError('model')
        out.seek(0)
        ints(0x67676d6c,n_vocab,1500,width,width//64,layers['encoder'],448,width,width//64,layers['decoder'],mel,1)


def prepare(cfg,folder,progress,*,cpu=False):
    label = 'Whisper CPU' if cpu else 'Vulkan'
    cache = gpu_runtime.ROOT/'CPU-Models' if cpu else CACHE
    mode=cfg['mode']
    if mode not in SUPPORTED or mode not in model_store.CATALOG:
        raise UserError(label+' 需要受支持的内置目录模型')
    spec=model_store.CATALOG[mode]
    if not gpu_runtime.local(cache):
        raise UserError(label+' 模型目录异常')
    cache.mkdir(parents=True,exist_ok=True)
    size,sha=spec['files']['model.bin']
    name='whisper-'+mode+'-'+sha[:12]
    file=cache/(name+'.bin')
    meta=cache/(name+'.json')
    try:
        if gpu_runtime.local(file) and gpu_runtime.local(meta) and meta.is_file() and meta.stat().st_size<512:
            entry=json.loads(meta.read_text('utf8'))
            if model_store.verified(file,entry['bytes'],entry['sha256']):
                return file
    except (OSError,ValueError,TypeError,KeyError):
        pass
    if shutil.disk_usage(cache).free<size+64*1024**2:
        raise UserError(label+' 模型转换空间不足，已保留原模型')
    progress('首次为 '+label+' 转换本地模型，原文件保持不变…')
    import local_assets
    local_assets.checked(folder,spec)
    with tempfile.TemporaryDirectory(dir=cache) as tmp:
        target=Path(tmp)/'converted.bin'
        convert(folder,target,cpu=cpu)
        with target.open('rb') as f:
            entry={'bytes':target.stat().st_size,'sha256':hashlib.file_digest(f,'sha256').hexdigest()}
        record=Path(tmp)/'info.json'
        record.write_text(json.dumps(entry),encoding='utf8')
        target.replace(file)
        record.replace(meta)
    return file
