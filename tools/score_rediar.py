"""Evaluate the second pass on unchanged local SMASH inputs. No raw exports."""
import argparse
import json
from pathlib import Path

from score_cascade import CASCADE, challenge, collisions, player_phrases
from score_overlap import intersect, summary
from score_tse import GAMES, read_run, report, sources
from score_voice import stats

SECOND = 'large-v3-trelis-rediar'


def passes(run):
    logs=[s for s in run['splits'] if 'tseSecondMs' in s]
    if any(s.get('tseSecondFailed') for s in run['splits']):
        raise ValueError('Second pass failed')
    added=[r for r in run['rows'] if r.get('redetected')]
    return dict(windows=len(logs),detectorMs=[s['tseSecondDetectMs'] for s in logs],
                totalMs=[s['tseSecondMs'] for s in logs],
                targetCalls=sum(s['tseSecondTargets'] for s in logs),
                voiceChecks=sum(s['tseSecondChecks'] for s in logs),
                pairs=sum(bool(s['tseSecondPair']) for s in logs),
                extra=sum(len(s['tseSecondExtra']) for s in logs),
                published=len(added),translated=sum(bool(r['b']) for r in added))


def activity(run,levels):
    """Count each 32 ms frame once, whether or not ASR accepted a caption."""
    def frames(key):
        out=set()
        for s in run['splits']:
            start=round(s['separationStart']/32)
            for a,b in s.get(key,[]):
                out.update(range(start+a,start+b))
        return out
    before=frames('tseSecondOriginal')
    after=frames('tseSecondJoint')
    one=frames('tseSecondSingle')
    details=[]
    for check in levels:
        a,b=check['startMs'],check['endMs']
        block=set(range(round(a/32),round(b/32)))
        details.append(dict(startMs=a,frames=len(block),initialPlayersTogether=len(before&block),
                            secondPlayersTogether=len(after&block),secondActivity=len(one&block)))
    return details


def late_reply(run,archives):
    """Separate word recovery from global speaker continuity in game B.

    Check a kana/kanji variant found during listening. Exclude this post hoc
    check from the unchanged historical 9-event scoring rule.
    """
    import numpy as np
    from score_overlap import normalized
    p1,p2,_=sources(archives,'jaMatchFF')
    rows=[]
    for a,b in ((19.3,20.6),(22.06,22.72),(32.3,34.58)):
        span=slice(round(a*16000),round(b*16000))
        db=float(20*np.log10(p2[span].std()/p1[span].std()))
        candidates=[r for r in run['rows'] if r.get('speaker','').rstrip('+') in ('B','C')
                    and intersect((r['start']/1000,r['end']/1000),(a,b))>=.16]
        rows.append(dict(startMs=round(a*1000),mic2VsMic1Db=round(db,2),
                         slots=[row['speaker'] for row in candidates],
                         hasPhrase=any('なにこれ' in normalized(r['a']).replace('何','なに')
                                       for r in candidates)))
    return rows


def changes(base,current):
    def captions(run):
        return {(r['speaker'],r['start'],r['end'],r['a']) for r in run['rows']}
    old,new=captions(base),captions(current)
    return dict(preserved=len(old&new),removed=len(old-new),added=len(new-old))


def compare(folder,archives):
    data=report(folder,archives,CASCADE,SECOND)
    data['phrases']={tag:player_phrases(read_run(folder,'jaMatch',tag)) for tag in (CASCADE,SECOND)}
    data['lateReply']={tag:late_reply(read_run(folder,'jaMatchFF',tag),archives)
                       for tag in (CASCADE,SECOND)}
    data['second']={}
    data['duelLevels']=challenge(folder,archives,verify=True)
    data['duel']={}
    for clip in (*GAMES,'jaDuel','jaLong','jaMatchFx','jaCross4','jaCast3'):
        if not (folder/f'{clip}-{SECOND}.results.json').exists():
            continue
        old=read_run(folder,clip,CASCADE)
        run=read_run(folder,clip,SECOND)
        extra=passes(run)
        extra['captions']=changes(old,run)
        data['second'][clip]=extra
        if clip=='jaDuel':
            ref=json.loads((folder/'jaDuel.json').read_text('utf8'))
            for tag,item in ((CASCADE,old),(SECOND,run)):
                result=summary(folder,folder/f'{clip}-{tag}.results.json')
                result['players']=collisions(ref,item)
                data['duel'][tag]=result
            data['duelFrames']=activity(run,data['duelLevels'])
    data['costs']={k:stats(x for clip in GAMES for x in data['second'][clip][k])
                   for k in ('detectorMs','totalMs')}
    return data


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('archives',type=Path)
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    data=compare(args.folder,args.archives)
    content=json.dumps(data,ensure_ascii=False,indent=2)
    if args.out:
        args.out.write_text(content+'\n','utf8')
    else:
        print(content)
