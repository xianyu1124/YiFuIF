"""Offline diagnostic for SMASH A/B, using only the mixture for inference.

With a YiFuIF-TSE runtime, pass APP CLIPS ARCHIVES. Re-run both separators
on the windows logged by the original Trelis 1x replay. The archive is opened
only when measuring the already produced outputs. Never persist audio here.
"""
import argparse
import json
import os
from pathlib import Path
import queue
import sys
import wave

import numpy as np

from score_tse import BASE, read_run, sources


def power(x):
    frames=np.lib.stride_tricks.sliding_window_view(x,512)[::160]*np.hanning(512)
    return np.abs(np.fft.rfft(frames))[:,3:130]**2


def energy_share(output,cast,players):
    # Only use bins dominated by one side by a factor of four in power.
    # This is not an acoustic leakage rate or a source-to-distortion ratio.
    z=power(output)
    valid=cast+players>.0001*(cast+players).max()
    strong=z[(cast>4*players)&valid].sum()
    weak=z[(players>4*cast)&valid].sum()
    return round(float(100*strong/(strong+weak+1e-15)),2)


def inspect_pairs(pairs,signals):
    p1,p2,cast=signals
    result=[]
    for i,j,prior,now,action,slot in pairs:
        if j-i<16*512 or min(prior.std(),now.std())<.001:
            continue
        a,b=power(cast[i:j]),power((p1+p2)[i:j])
        result.append(dict(startMs=i//16,endMs=j//16,slot=slot,action=action,
                           original=energy_share(prior,a,b),tse=energy_share(now,a,b)))
    return result


def windows(folder,clip,net,models,cascade=False):
    import speakers
    import target_speaker
    from stream_translator_gpt.audio_slicer import VAD
    router=target_speaker.Targets(models,VAD())
    if cascade:
        second=target_speaker.Targets(models,VAD(),True)
    with wave.open(str(folder/(clip+'.wav'))) as f:
        x=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype('f')/32768
    frames=queue.Queue()
    for i in range(0,len(x)-511,512):
        frames.put((i,x[i:i+512]))
    frames.put(None)
    diarizer=speakers.Nemotron(speakers.model_path({}))
    p=np.asarray([q for _,_,q,_ in diarizer.packets(frames,None)])
    pairs=[]
    for split in read_run(folder,clip,BASE)['splits']:
        a=round(split['separationStart']/32)
        b=min(len(p),round(split['separationEnd']/32))
        for i in range(router.clock,b):
            router.observe(x[i*512:(i+1)*512],p[i])
            if cascade:
                second.observe(x[i*512:(i+1)*512],p[i])
        net.reset()
        for i in range(b):
            net.append(i,x[i*512:(i+1)*512],p[i])
        active=p[a:b]>.5
        slots=np.flatnonzero(active.sum(0)>=5)
        joint=int(np.argmax(active.sum(1)>1))
        prompts=net.voices.prompts(slots,b-a,joint,net.network.encode)
        k=max(0,b-250,a-94)
        tracks=net.network(x[k*512:b*512],p[k:b][:,slots],prompts if any(
            z is not None for z in prompts) else None)[:,-(b-a)*512:]
        raw=tracks
        out,stats=router.refine(x[a*512:b*512],active[:,slots],slots,raw)
        if cascade:
            tracks=out
            out,stats=second.refine(x[a*512:b*512],active[:,slots],slots,
                                    raw,p[a:b][:,slots])
            if stats.get('tseStageFailed'):
                raise ValueError('Second stage failed in acoustic replay')
        for idx,slot in enumerate(slots):
            # Only these fixed SMASH A/B replays: A was the commentary track
            # in both runs. Never use that convention in the live router.
            if slot==0:
                continue
            ticks=np.flatnonzero(active[:,slot])
            i,j=int(ticks[0])*512,(int(ticks[-1])+1)*512
            name=chr(65+slot)
            if cascade:
                cuts=stats.get('tseChunks',{}).get(name)
                if not cuts:
                    continue
                # Compare both ASR inputs on a common clock, including pauses.
                # Outside of an actual crop, the decoder receives no signal.
                before=np.zeros_like(tracks[idx])
                now=np.zeros_like(out[idx])
                first=max(0,i-4*512)
                before[first:j]=tracks[idx,first:j]
                for _,_,left,right in cuts:
                    now[left*512:right*512]=out[idx,left*512:right*512]
                i=min(first,cuts[0][2]*512)
                j=max(j,cuts[-1][3]*512)
                pairs.append((a*512+i,a*512+j,before[i:j],now[i:j],stats['tseStage2'],name))
                continue
            action=('residual' if name in stats['tseResidual'] else
                    'direct' if name in stats['tseDirect'] else 'kept')
            pairs.append((a*512+i,a*512+j,tracks[idx,i:j],out[idx,i:j],action,name))
    return pairs


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ('app','clips','archives'):
        parser.add_argument(arg,type=Path)
    args=parser.parse_args()
    app=args.app.resolve()
    os.environ['LUMA_HOME']=str(app/'Data')
    os.environ['CUDA_CACHE_PATH']=str(app/'Data/CudaCache')
    sys.path.insert(0,str(app/'engine'))
    import run
    import trelis
    import target_speaker
    cfg=dict(accelerator='cuda',mode='large-v3',voiceReference=True,**{'from':'ja'})
    # Use the same CUDA DLL resolution order as the local Whisper worker.
    whisper=run.whisper(cfg)
    net=trelis.load(cfg,lambda *a,**kw:None)
    models=target_speaker.load().models
    for clip in ('jaMatch','jaMatchFF'):
        pairs=windows(args.clips,clip,net,models)
        print(json.dumps({clip:inspect_pairs(pairs,sources(args.archives,clip))}))
