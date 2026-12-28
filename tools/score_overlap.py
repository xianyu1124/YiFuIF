"""Additional JA overlap metrics for bench_speakers.py. Run from the test folder.

No audio or transcripts are included in the output. Player checks are weak
proxies. Only the controlled mix has complete timed reference transcripts.
"""
import argparse
from collections import defaultdict
from itertools import permutations
import json
import math
import os
from pathlib import Path
import sys
import unicodedata
import wave

import numpy as np

from bench_speakers import ordered_matches


def transcribe_mics(folder,app,clips=('jaMatch','jaMatchFF')):
    """Run only on the separate microphones for reference preparation, never on a test mix."""
    sys.path.insert(0,str(app/'engine'))
    os.environ['LUMA_HOME']=str(app/'Data')
    import run
    model=run.whisper(dict(mode='large-v3',accelerator='cuda',**{'from':'ja'}))
    for clip in clips:
        rows=[]
        for n in range(2):
            with wave.open(str(folder/f'{clip}{n}.wav')) as f:
                x=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype('f')/32768
            segments,_=model.transcribe(x,language='ja',beam_size=5,condition_on_previous_text=False,
                word_timestamps=True,vad_filter=True,vad_parameters=dict(min_silence_duration_ms=300),
                no_repeat_ngram_size=10)
            rows.extend([s.start,s.end,n,s.text] for s in segments)
        (folder/(clip+'.players.json')).write_text(json.dumps(rows,ensure_ascii=False),'utf8')


def normalized(text):
    return ''.join(c for c in unicodedata.normalize('NFKC',text).casefold() if c.isalnum())


def intersect(a,b):
    return min(a[1],b[1])-max(a[0],b[0])


def activity(folder,clip,app,counts=False):
    """Diagnostic only. Do not use the reference to influence online routing."""
    import queue
    sys.path.insert(0,str(app/'engine'))
    import speakers
    with wave.open(str(folder/(clip+'.wav'))) as f:
        x=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype('f')/32768
    model=speakers.Nemotron(speakers.model_path(dict(modelCache=str(app/'Data/models'))))
    frames=queue.Queue()
    for pos in range(0,len(x)-511,512):
        frames.put((pos/16000,x[pos:pos+512]))
    frames.put(None)
    active=np.asarray([(p>.5).sum() for _,_,p,_ in model.packets(frames,None)])
    return active if counts else active>=2


def player_checks(folder, name, cast):
    """Check player text only where both microphones agree on a short utterance.
    Require a dominant mic and an overlapping commentator. Never equate two
    mic transcripts with two independently labeled human references.
    """
    raw=json.loads((folder/(name+'.players.json')).read_text('utf8'))
    audio=[]
    for mic in (0,1):
        with wave.open(str(folder/f'{name}{mic}.wav')) as f:
            x=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype(float)
            audio.append(x/x.std())
    checks=[]
    for a in raw:
        if a[2]!=0:
            continue
        pairs=[b for b in raw if b[2]==1 and intersect(a,b)>=.5*max(a[1]-a[0],b[1]-b[0])]
        if not pairs:
            continue
        b=max(pairs,key=lambda row:intersect(a,row))
        x,y=normalized(a[3]),normalized(b[3])
        if min(len(x),len(y))<2 or ordered_matches(x,y)<.75*max(len(x),len(y)):
            continue
        begin,end=max(a[0],b[0]),min(a[1],b[1])
        rms=[v[round(begin*16000):round(end*16000)].std()+1e-9 for v in audio]
        diff=20*np.log10(rms[0]/rms[1])
        if abs(diff)<4 or max(intersect((begin,end),r) for r in cast)<.16:
            continue
        label,word=('P1',x) if diff>0 else ('P2',y)
        checks.append([begin,end,label,word])
    return checks


def align(truth,pred):
    """Backtrace a timed, one-use character alignment for a single speaker."""
    ref=[(i,r,c) for i,r in truth for c in normalized(r[3])]
    hyp=[(j,h,c) for j,h in pred for c in normalized(h[3])]
    table=[[0]*(len(hyp)+1)]
    for i,r,c in ref:
        prev=table[-1]
        row=[0]
        for k,(_,h,d) in enumerate(hyp):
            row.append(1+prev[k] if c==d and intersect(r,h)>0 else max(row[-1],prev[k+1]))
        table.append(row)
    x,y=len(ref),len(hyp)
    hits=defaultdict(list)
    while x and y:
        if table[x][y]==table[x-1][y]:
            x-=1
        elif table[x][y]==table[x][y-1]:
            y-=1
        else:
            x-=1
            y-=1
            hits[ref[x][0]].append(hyp[y][0])
    return table[-1][-1],dict(hits)


def paired(ref,rows,proxy=False,activity_mask=None):
    """Globally assign IDs once. Both texts must be present on different tracks."""
    pred=[(r['start']/1000,r['end']/1000,(r.get('speaker') or '?').rstrip('+'),r['a']) for r in rows]
    def group(items):
        out=defaultdict(list)
        for i,r in enumerate(items):
            if r[2]!='?':
                out[r[2]].append((i,r))
        return out
    expected,actual=group(ref),group(pred)
    # With fewer labels than voices, pad the mapping with empty tracks.
    names=list(actual)+[None]*max(0,len(expected)-len(actual))
    grid={(u,v):align(items,actual.get(v,[])) for u,items in expected.items() for v in names}
    assignment=max(permutations(names,len(expected)),key=lambda p:sum(
        grid[k][0] for k in zip(expected,p)))
    hits=defaultdict(list)
    for k in zip(expected,assignment):
        hits.update(grid[k][1])
    counts=[len(normalized(r[3])) for r in ref]
    pairs=both=full=flagged=0
    eligible=set()
    interruptions=set()
    detected=set()
    recovered=set()
    covered=set()
    for i,a in enumerate(ref):
        for j,b in enumerate(ref[:i]):
            if a[2]==b[2] or intersect(a,b)<.16 or not min(counts[i],counts[j]):
                continue
            if proxy and 'cast' not in (a[2],b[2]):
                continue
            pairs+=1
            # One player response can straddle two commentary sentences.
            # Report the number of distinct interruptions as well as pairs.
            event=(i if a[2]!='cast' else j) if proxy else (j,i)
            interruptions.add(event)
            if activity_mask is not None:
                x,y=round(max(a[0],b[0])/.032),round(min(a[1],b[1])/.032)
                if activity_mask[x:y].sum()>=5:
                    flagged+=1
                    detected.add(event)
            eligible.update((i,j))
            ratio=min(len(hits[i])/counts[i],len(hits[j])/counts[j])
            # At least one matched character per side must come from two
            # captions sharing 160 ms inside this actual interruption.
            if ratio>=.5 and any(min(a[1],b[1],pred[s][1],pred[t][1])-
                                max(a[0],b[0],pred[s][0],pred[t][0])>=.16
                                for s in set(hits[i]) for t in set(hits[j])):
                both+=1
                recovered.add(event)
                if ratio==1:
                    covered.add(event)
                full+=ratio==1
    speakers={}
    for name,items in expected.items():
        ids=[i for i,_ in items if i in eligible]
        if ids:
            speakers[name]={'matched':sum(len(hits[i]) for i in ids),
                            'ref':sum(counts[i] for i in ids),
                            'turns':len(ids),'half':sum(2*len(hits[i])>=counts[i] for i in ids)}
    detail = {}
    if proxy:
        # Preserve the global mapping and the one-use text alignment for every
        # event. No microphone audio or text is included in the exported data.
        detail['playerEvents'] = [
            dict(startMs=round(ref[i][0]*1000),voice=ref[i][2],characters=counts[i],
                 matched=len(hits[i]),bothHalf=i in recovered,bothAll=i in covered)
            for i in sorted(interruptions,key=lambda i:ref[i][0])]
    return dict(proxy=proxy,pairs=pairs,bothHalf=both,bothAllChars=full,voices=speakers,**detail,
                interruptions=len(interruptions),eventsHalf=len(recovered),eventsAllChars=len(covered),
                eventsDetected=len(detected) if activity_mask is not None else None,
                detectedOverlap=flagged if activity_mask is not None else None)


def summary(folder, path, activity_mask=None):
    data=json.loads(path.read_text('utf8'))
    out=data['summary']
    rows=data['rows']
    clip=out['tag'].split('-')[0]
    ref=json.loads((folder/(clip+'.json')).read_text('utf8'))
    if isinstance(ref,dict):
        ref=ref['speakerOnly']
        name=clip.removesuffix('Fx')
        if (folder/(name+'.players.json')).exists():
            checks=player_checks(folder,name,ref)
            out['paired']=paired(ref+checks,rows,True,activity_mask)
    elif all(r[0] is not None for r in ref):
        out['paired']=paired(ref,rows,activity_mask=activity_mask)
    def stats(times):
        times=sorted(times)
        if times:
            return dict(n=len(times),p50=times[math.ceil(len(times)*.5)-1],
                        p95=times[math.ceil(len(times)*.95)-1],max=max(times))
    out.update(overlapMs=stats(r['latencyMs'] for r in rows if r.get('speaker','').endswith('+')),
               separatedMs=stats(r['latencyMs'] for r in rows if r.get('separated')),
               separationComputeMs=stats(s['separationMs'] for s in data.get('splits',[]) if 'separationMs' in s))
    return out


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('--mics',type=Path,metavar='APP',help='Generate local player controls and exit')
    parser.add_argument('--activity',type=Path,metavar='APP',help='Also run the local diarizer on timed clips')
    parser.add_argument('--long-only',action='store_true',help='With --mics, only transcribe the 120 s control')
    args=parser.parse_args()
    if args.mics:
        transcribe_mics(args.folder,args.mics.resolve(),('jaLong',) if args.long_only else ('jaMatch','jaMatchFF'))
        sys.exit(0)
    masks={}
    results=[]
    for p in sorted(args.folder.glob('ja*.results.json')):
        clip=p.name.split('-')[0]
        if args.activity and clip not in masks:
            masks[clip]=activity(args.folder,clip,args.activity.resolve())
        results.append(summary(args.folder,p,masks.get(clip)))
    print(json.dumps(results,ensure_ascii=False,indent=2))
