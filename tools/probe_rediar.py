"""Offline MossFormer2 ablation for the SMASH redetection benchmark.

Run with the preview Python. Uses the same mono input, never the reference
microphones. The fixed diagnostic crops were selected during listening.
Outputs numeric diagnostics and prints local decodes. No enrollment export.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import queue
import sys
import time
import wave

import numpy as np

from score_rediar import SECOND, read_run

# iazShadow/mossformer2-ss-16k-onnx @ 291614c7539242b840e9662f18f8b2d551255461
SHA256='4eee2e8b4bbff1f2af598755a9743b177f5852743abf3b7c0e807948df59e7ff'
# (window offset, crop left and right) in units of 32 ms.
CHECKS={'jaDuel':[(359,43,95),(635,56,109),(907,57,109),(1128,32,83)],
        'jaMatchFF':[(161,38,85),(613,76,106),(881,14,58)],
        'jaMatch':[(699,29,126),(542,96,156)]}


def stems(net,pcm):
    # This particular ONNX export requires T = 2048*k + 8.
    mix=np.pad(pcm,(0,(8-len(pcm))%2048))[None]
    start=time.perf_counter()
    waves=net.run(None,{'mix':mix})[0][0,:,:len(pcm)]
    elapsed=round(1000*(time.perf_counter()-start))
    if waves.shape!=(2,len(pcm)) or not np.isfinite(waves).all():
        raise ValueError('Invalid separator output')
    return waves,elapsed


def residuals(folder,cfg):
    import speakers
    import trelis
    from stream_translator_gpt.common import TranslationTask
    net=trelis.load(cfg,lambda *a,**kw:None)
    class Inspect:
        # Called after lead confirmation, before updating the references.
        def run(self,bank,current,loud,lead,slots,probs,stats):
            if int(slots[lead])!=0:
                raise ValueError('Unexpected primary speaker in benchmark')
            self.audio=current-loud
            self.refs={int(i):p.vector() for i,p in bank.profiles.items() if p.trusted()}
            return [],{}
    inspect=Inspect()
    net.targets.second=inspect
    for clip,checks in CHECKS.items():
        net.reset()
        with wave.open(str(folder/(clip+'.wav'))) as f:
            x=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype('f')/32768
        dia=speakers.Nemotron(speakers.model_path(cfg))
        frames=queue.Queue()
        for i in range(0,len(x)-511,512):
            frames.put((i,x[i:i+512]))
        frames.put(None)
        p=np.array([v for _,_,v,_ in dia.packets(frames,None)])
        crops={a:(i,j) for a,i,j in checks}
        found=set()
        for s in read_run(folder,clip,SECOND)['splits']:
            a=round(s['separationStart']/32)
            b=min(len(p),round(s['separationEnd']/32))
            for i in range(net.targets.clock,b):
                net.append(i,x[i*512:(i+1)*512],p[i])
            turn=TranslationTask(x[a*512:b*512],(a*.032,b*.032))
            turn.overlap=True
            inspect.audio=None
            net.route(turn)
            if net.failed or not net.targets:
                raise ValueError('First-stage replay failed')
            if a in crops:
                i,j=crops[a]
                if inspect.audio is None:
                    raise ValueError('No confirmed primary speaker')
                found.add(a)
                yield clip,a,i,j,inspect.audio[i*512:j*512],inspect.refs
        if found!=set(crops):
            raise ValueError('Unexpected benchmark boundaries')


def cached(folder):
    # Optional local development cache. Never created by the live app.
    for clip,checks in CHECKS.items():
        for a,i,j in checks:
            with np.load(folder/f'{clip}-{a}.res.npz',allow_pickle=False) as z:
                refs={int(k[3:]):z[k] for k in z.files if k.startswith('ref')}
                yield clip,a,i,j,z['rem'][i*512:j*512],refs


def probe(app,folder,model,cached_only):
    with model.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!=SHA256:
            raise ValueError('Unexpected model revision')
    app=app.resolve()
    os.environ.update(LUMA_HOME=str(app/'Data'),OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',
                      CUDA_CACHE_PATH=str(app/'Data/CudaCache'))
    sys.path.insert(0,str(app/'engine'))
    import run
    import target_speaker
    from tse_models import session
    cfg=dict(voiceReference=True,targetSpeaker=True,trackQuality=True,multiStage=True,
             mode='large-v3',accelerator='cuda',**{'from':'ja'})
    whisper=run.whisper(cfg)
    run.warm_recognizer(whisper,'ja')
    verify=target_speaker.load().models.verify
    moss=session(model,6)
    samples=cached(folder) if cached_only else residuals(folder,cfg)
    results=[]
    for clip,a,i,j,pcm,refs in samples:
        waves,ms=stems(moss,pcm)
        row=dict(clip=clip,startMs=(a+i)*32,endMs=(a+j)*32,mossMs=ms,streams=[])
        for w in waves:
            # Restore the peak scale for the Whisper input.
            w=w*(.8/max(.001,np.max(abs(w))))
            vec=verify(w)
            audio=np.pad(w,(1600,3200))
            segments,_=whisper.transcribe(audio,language='ja',beam_size=1,temperature=0,
                condition_on_previous_text=False,without_timestamps=True,
                max_new_tokens=min(192,40+24*(len(audio)//16000)),no_repeat_ngram_size=10)
            parts=list(segments)
            text=''.join(s.text for s in parts)
            values=dict(vsLead=round(float(vec@refs[0]),3),
                        vsPlayer=round(max((float(vec@r) for k,r in refs.items() if k),default=-1.),3),
                        characters=len(text),avgLogprob=round(min((s.avg_logprob for s in parts),default=-10.),3))
            row['streams'].append(values)
            print(clip,a,ms,values,text[:60],flush=True)
        results.append(row)
    return results


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for k in ('app','folder','model','out'):
        parser.add_argument(k,type=Path)
    parser.add_argument('--cached',action='store_true')
    args=parser.parse_args()
    result=probe(args.app,args.folder,args.model,args.cached)
    args.out.write_text(json.dumps(result,indent=2)+'\n','utf8')
