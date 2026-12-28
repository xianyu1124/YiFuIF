"""Compare ordinary TSE with multi-stage separation. Offline analysis only.

The live engine never reads reference microphones or annotations. The
optional controlled test remixes the user's local SMASH A recording.
"""
import argparse
import json
import os
from pathlib import Path
import sys

import numpy as np

from acoustic_tse import power, windows
from prepare_speaker_games import RATE, save
from score_overlap import summary
from score_tse import GAMES, TSE, read_run, report, sources
from score_voice import stats

CASCADE = 'large-v3-trelis-cascade'


def challenge(folder,archives,verify=False):
    """Four controlled collisions. Reuse utterances at two relative levels.

    Preserve three distinct voices and use separate enrollment speech.
    Keep local reference text in the test folder only.
    """
    p1,p2,cast = sources(archives,'jaMatch')
    lines = json.loads((folder/'jaMatch.json').read_text('utf8'))['speakerOnly']
    out = np.zeros(43*RATE,'f')
    parts = {k:np.zeros_like(out) for k in ('P1','P2','cast')}
    ref = []
    def place(wave,who,t,a,b,line,db=0):
        start = round(t*RATE)
        piece = wave[round(a*RATE):round(b*RATE)].copy()
        ramp = np.linspace(0,1,160)
        piece[:160] *= ramp
        piece[-160:] *= ramp[::-1]
        piece *= 10**(db/20)/piece.std()
        out[start:start+len(piece)] += piece
        parts[who][start:start+len(piece)] += piece
        ref.append([t,t+len(piece)/RATE,who,line])
    def commentary(t,n):
        a,b,who,line = lines[n]
        place(cast,who,t,a,b,line)
    commentary(.25,0)
    place(p1,'P1',6.2,1.9,3.44,'ドガーンって')
    place(p2,'P2',8.6,3.8,5.84,'なんか逆にいるの変な感じしますよ')
    commentary(11.5,1)
    commentary(20.2,2)
    commentary(29,4)
    commentary(36,5)
    # dB relative to the RMS of the whole corresponding commentary sentence.
    for t,drop in [(13.,3),(22.,6),(31.,6),(37.,3)]:
        if t in (13.,31.):
            place(p1,'P1',t,20.81,22.3,'あーそう',-drop)
            place(p2,'P2',t+.25,13.32,14.21,'よしよし',-drop-3)
        else:
            place(p1,'P1',t,23.27,25.01,'これが一番強いんですよ',-drop-3)
            place(p2,'P2',t+.24,17.32,18.47,'何ができるの',-drop)
    if not verify:
        save(folder,'jaDuel',out,sorted(ref))
        return
    import wave
    with wave.open(str(folder/'jaDuel.wav')) as f:
        if f.readframes(f.getnframes())!=np.int16(out/np.max(abs(out))*30000).tobytes():
            raise ValueError('Unexpected challenge audio')
    levels=[]
    for a in sorted(ref):
        for b in ref:
            if a[2]!='P1' or b[2]!='P2' or min(a[1],b[1])<=max(a[0],b[0]):
                continue
            start,end=max(a[0],b[0]),min(a[1],b[1])
            span=slice(round(start*RATE),round(end*RATE))
            levels.append(dict(startMs=round(start*1000),endMs=round(end*1000),
                vsCommentaryDb=[round(float(20*np.log10(parts[k][span].std()/
                                parts['cast'][span].std())),2) for k in ('P1','P2')]))
    return levels


def collisions(ref,run):
    """Score the two weaker players only, holding the mapping fixed.

    Include the solos and commentator when choosing the label permutation,
    then exclude them from the character totals. A phrase cannot score twice.
    """
    from itertools import permutations
    from score_overlap import align, intersect, normalized
    hyp=[(r['start']/1000,r['end']/1000,r.get('speaker','?').rstrip('+'),r['a'])
         for r in run['rows']]
    keys=('cast','P1','P2')
    names=sorted({r[2] for r in hyp}-{'?'})
    while len(names)<len(keys):
        names.append(None)
    grid={(key,name):align([(i,r) for i,r in enumerate(ref) if r[2]==key],
                           [(j,h) for j,h in enumerate(hyp) if h[2]==name])
          for key in keys for name in names}
    mapping=dict(zip(keys,max(permutations(names,len(keys)),key=lambda p:sum(
        grid[k][0] for k in zip(keys,p)))))
    events=[]
    for i,a in enumerate(ref):
        if a[2]!='P1':
            continue
        for j,b in enumerate(ref):
            if b[2]!='P2' or intersect(a,b)<.16:
                continue
            hits=[]
            chars=[]
            foreign=[]
            for index,line in ((i,a),(j,b)):
                key=line[2]
                name=mapping[key]
                refs=normalized(line[3])
                chars.append(len(refs))
                hits.append(grid[key,name][1].get(index,[]))
                other=mapping['P1' if key=='P2' else 'P2']
                foreign.append(any(refs[k:k+3] in normalized(row[3])
                    for row in hyp if row[2]==other and intersect(row,line)>0
                    for k in range(len(refs)-2)))
            overlap=(max(a[0],b[0]),min(a[1],b[1]))
            same_time=any(intersect(overlap,(max(hyp[x][0],hyp[y][0]),
                min(hyp[x][1],hyp[y][1])))>=.16 for x in set(hits[0]) for y in set(hits[1]))
            splits=[s for s in run['splits'] if intersect(overlap,
                     (s['separationStart']/1000,s['separationEnd']/1000))>=.16]
            events.append(dict(startMs=round(overlap[0]*1000),matched=list(map(len,hits)),
                characters=chars,bothHalf=same_time and all(2*len(h)>=n for h,n in zip(hits,chars)),
                threeSlots=any(s['separationSlots']==3 for s in splits),
                secondStage=any(s.get('tseStage2') for s in splits),
                crossPlayerTrigrams=foreign))
    return dict(events=events,matched=sum(sum(e['matched']) for e in events),
                characters=sum(sum(e['characters']) for e in events),
                bothHalf=sum(e['bothHalf'] for e in events),
                foreign=sum(sum(e['crossPlayerTrigrams']) for e in events),
                threeSlots=sum(e['threeSlots'] for e in events),
                secondStage=sum(e['secondStage'] for e in events))


def other_player(pairs,signals):
    """Share of output energy in bins dominated by the opposite player mic.

    Fixed SMASH A/B replay labels only. Exclude bins dominated by commentary
    or ambiguous bins. The two mics are leaky. This is not a true SIR.
    """
    p1,p2,cast=signals
    rows=[]
    for i,j,base,now,kind,name in pairs:
        if name not in ('B','C'):
            raise ValueError('Unexpected assignment in SMASH replay')
        own,other=(p1,p2) if name=='B' else (p2,p1)
        a,b,c=(power(w[i:j]) for w in (own,other,cast))
        valid=(a+b+c)>.0001*(a+b+c).max()
        own_bins=(a>4*(b+c))&valid
        rival_bins=(b>4*(a+c))&valid
        def share(y):
            if y.std()<.001 or min(own_bins.sum(),rival_bins.sum())<20:
                return None
            z=power(y)
            foreign=z[rival_bins].sum()
            return round(float(100*foreign/(foreign+z[own_bins].sum()+1e-15)),2)
        rows.append(dict(startMs=i//16,endMs=j//16,mode=kind,speaker=name,
                         tse=share(base),cascade=share(now)))
    return rows


def activity_checks(app,folder):
    from score_overlap import activity,player_checks,intersect
    app=app.resolve()
    os.environ['LUMA_HOME']=str(app/'Data')
    out={}
    for clip in (*GAMES,'jaLong','jaDuel'):
        if not (folder/(clip+'.wav')).exists():
            continue
        ref=json.loads((folder/(clip+'.json')).read_text('utf8'))
        if clip=='jaDuel':
            spans=[(max(a[0],b[0]),min(a[1],b[1])) for a in ref for b in ref
                   if a[2]=='P1' and b[2]=='P2' and intersect(a,b)>=.16]
        else:
            spans=[(a,b) for a,b,_,_ in player_checks(folder,clip,ref['speakerOnly'])]
        counts=activity(folder,clip,app,counts=True)
        out[clip]=[]
        for a,b in spans:
            q=counts[round(a/.032):round(b/.032)]
            out[clip].append(dict(startMs=round(a*1000),frames=len(q),
                                  twoOrMore=int(sum(q>=2)),threeOrMore=int(sum(q>=3))))
    return out


def acoustic(app,folder,archives):
    app=app.resolve()
    os.environ['LUMA_HOME']=str(app/'Data')
    os.environ['CUDA_CACHE_PATH']=str(app/'Data/CudaCache')
    sys.path.insert(0,str(app/'engine'))
    import run
    import trelis
    import target_speaker
    cfg=dict(accelerator='cuda',mode='large-v3',voiceReference=True,**{'from':'ja'})
    whisper=run.whisper(cfg)
    net=trelis.load(cfg,lambda *a,**kw:None)
    models=target_speaker.load().models
    result={}
    for clip in GAMES:
        pairs=windows(folder,clip,net,models,cascade=True)
        result[clip]=other_player(pairs,sources(archives,clip))
    return result


def player_phrases(run):
    """Exploratory listening check on A, 13–27 s, including both target slots.

    These are selected audible fragments, not a full transcript. Mapping is
    fixed across both versions, including phrases omitted by a recognizer.
    """
    from score_overlap import align, normalized
    ref=[
        (13.37,14.25,'C','よしよし'),(15.55,16.03,'B','にゃー'),
        (16.05,17.33,'C','なんかルイージって'),(17.33,18.49,'C','何ができるの'),
        (18.91,20.3,'C','掃除機出すやつ'),(20.82,21.85,'B','あーそう'),
        (23.32,25.01,'B','これが一番強いんですよ'),(25.01,25.81,'C','そうなんですね'),
        (26.18,26.97,'B','これが')]
    hyp=[(r['start']/1000,r['end']/1000,r.get('speaker','?').rstrip('+'),r['a'])
         for r in run['rows']]
    hits={}
    for key in ('B','C'):
        _,values=align([(i,x) for i,x in enumerate(ref) if x[2]==key],
                       [(i,x) for i,x in enumerate(hyp) if x[2]==key])
        hits.update(values)
    return [dict(startMs=round(a*1000),speaker=k,characters=len(normalized(text)),
                 matched=len(hits.get(i,[]))) for i,(a,b,k,text) in enumerate(ref)]


def stages(run):
    events=[s for s in run['splits'] if s.get('tseStage2')]
    chunks=[cut for s in events for cuts in s['tseChunks'].values() for cut in cuts]
    return dict(passes=len(events),spectral=sum(s['tseStage2']=='spectral' for s in events),
                ms=[s['tseStageMs'] for s in events],
                branches=sum(len(s['tseChunks']) for s in events),
                turns=len(chunks),rechecks=sum(s['tseRechecks'] for s in events),
                vetoes=sum(s['tseVeto'] for s in events))


def compare(folder,archives):
    data=report(folder,archives,TSE,CASCADE)
    data['phrases']={tag:player_phrases(read_run(folder,'jaMatch',tag)) for tag in (TSE,CASCADE)}
    data['stages']={}
    for clip in (*GAMES,'jaLong','jaMatchFx','jaCross4','jaCast3','jaDuel'):
        if not (folder/f'{clip}-{CASCADE}.results.json').exists():
            continue
        data['stages'][clip]=stages(read_run(folder,clip,CASCADE))
        if clip=='jaDuel':
            ref=json.loads((folder/'jaDuel.json').read_text('utf8'))
            data['duelLevels']=challenge(folder,archives,verify=True)
            data['duel']={}
            for tag in (TSE,CASCADE):
                info=summary(folder,folder/f'{clip}-{tag}.results.json')
                info['players']=collisions(ref,read_run(folder,clip,tag))
                data['duel'][tag]=info
    data['stageMs']=stats(x for clip in GAMES for x in data['stages'][clip]['ms'])
    return data


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('archives',type=Path)
    parser.add_argument('--prepare-duel',action='store_true')
    parser.add_argument('--acoustic',type=Path,metavar='APP')
    parser.add_argument('--activity',type=Path,metavar='APP')
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    if args.prepare_duel:
        challenge(args.folder,args.archives)
    else:
        data=compare(args.folder,args.archives)
        if args.acoustic:
            data['acoustic']=acoustic(args.acoustic,args.folder,args.archives)
        if args.activity:
            data['activity']=activity_checks(args.activity,args.folder)
        content=json.dumps(data,ensure_ascii=False,indent=2)
        if args.out:
            args.out.write_text(content+'\n','utf8')
        else:
            print(content)
