"""Estimate quiet player recall and compare local Trelis and TSE 1x replays.

Only the scoring process can see the isolated microphones. No recordings or
words are exported. Also supports the optional two-minute game B control.
"""
import argparse
from pathlib import Path
import json
from zipfile import ZipFile
import numpy as np

from prepare_speaker_games import read, RATE
from score_overlap import player_checks, summary
from score_voice import comparison, stats

BASE = 'large-v3-trelis-both'
TSE = 'large-v3-trelis-tse'
GAMES = ('jaMatch','jaMatchFF')


def sources(archives, clip):
    game='singles/'+('MF1' if clip=='jaMatch' else 'FF')+'/match1/'
    path='smash_corpus_ver1/'
    stop=round({'jaMatch':40.5,'jaMatchFF':40.1,'jaLong':120}[clip]*RATE)
    with ZipFile(archives/'smash_corpus_ver1_player_conversation.zip') as players, ZipFile(
            archives/'smash_corpus_ver1_audio_commentary.zip') as cast:
        sources=[read(players,path+'player_conversation/'+game+f'player{i}.wav',stop) for i in (1,2)]
        sources.append(read(cast,path+'audio_commentary/'+game+'audio_commentary.wav',stop))
    return [x/x.std() for x in sources]


def levels(folder, archives, clip):
    signals=sources(archives,clip)
    ref=json.loads((folder/(clip+'.json')).read_text('utf8'))['speakerOnly']
    for a,b,role,text in sorted(player_checks(folder,clip,ref)):
        rms=[float(x[round(a*RATE):round(b*RATE)].std())+1e-8 for x in signals]
        yield round(a*1000), role, float(20*np.log10(rms[int(role[-1])-1]/rms[-1]))


def quiet_summary(events, since=0):
    rows = [e for e in events if e['startMs']>=since]
    return dict(events=len(rows),matched=sum(r['matched'] for r in rows),
                characters=sum(r['characters'] for r in rows),
                bothHalf=sum(r['bothHalf'] for r in rows),
                bothAll=sum(r['bothAll'] for r in rows))


def read_run(folder,clip,suffix):
    data=json.loads((folder/f'{clip}-{suffix}.results.json').read_text('utf8'))
    if any(data['summary'].get(k) for k in ('failed','referenceFailed','qualityFailed','tseFailed')):
        raise ValueError('Benchmark fell back: '+clip+' '+suffix)
    if any(s.get('tseStageFailed') for s in data.get('splits',[])):
        raise ValueError('Second stage failed: '+clip+' '+suffix)
    return data


def delay_pair(old,new):
    def times(data):
        return {(r['start'],r['end'],r['speaker']):r['latencyMs']
                for r in data['rows'] if r.get('speaker','').endswith('+')}
    x,y=times(old),times(new)
    return [(x[k],y[k]) for k in x.keys() & y.keys()]


def evaluate(folder,archives,clips,base=BASE,current=TSE):
    inputs = {clip:{(a,k):db for a,k,db in levels(folder,archives,clip)} for clip in clips}
    out = {}
    times = []
    for suffix in (base,current):
        result = comparison(folder,[(c,suffix) for c in clips])
        quiet,all_events,costs = [],[],[]
        for clip,info in zip(clips,result['clips'],strict=True):
            run=read_run(folder,clip,suffix)
            if suffix==current:
                times.extend(delay_pair(read_run(folder,clip,base),run))
                costs.extend(s['tseMs'] for s in run['splits'] if s.get('tseCalls'))
                info['activeTargets'] = sum(len(s.get('tseKnown',[])) for s in run['splits'])
                info['softUpdates'] = sum(len(s.get('tseUpdates',[])) for s in run['splits'])
                info['voiceRejections'] = sum(len(s.get('tseReject',[])) for s in run['splits'])
                info['leadOnly'] = sum(s.get('tseKnown')==['A'] for s in run['splits'])
            for row in info['paired']['playerEvents']:
                db=inputs[clip][row['startMs'],row['voice']]
                row.update(vsCommentaryDb=round(db,2),quiet=db<=-3)
                if row['quiet']:
                    quiet.append(row)
                all_events.append(row)
        result['quiet'] = quiet_summary(quiet)
        if clips==('jaLong',):
            result['after40s'] = quiet_summary(all_events,40100)
        if costs:
            result['targetMs'] = stats(costs)
        out[suffix]=result
    out['sameOverlapMs']=dict(original=stats(a for a,b in times),current=stats(b for a,b in times),
                              delta=stats(b-a for a,b in times))
    return out


def report(folder,archives,base=BASE,current=TSE):
    data = dict(games=evaluate(folder,archives,GAMES,base,current))
    def exists(clip):
        return all((folder/f'{clip}-{tag}.results.json').exists() for tag in (base,current))
    if exists('jaLong'):
        data['extended']=evaluate(folder,archives,('jaLong',),base,current)
    data['controls']=[]
    for clip in ('jaMatchFx','jaCross4','jaCast3'):
        if exists(clip):
            for suffix in (base,current):
                read_run(folder,clip,suffix)
                data['controls'].append(summary(folder,folder/f'{clip}-{suffix}.results.json'))
    return data


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('archives',type=Path)
    parser.add_argument('--prepare-long',action='store_true')
    args=parser.parse_args()
    if args.prepare_long:
        from prepare_speaker_games import extended
        extended(args.folder,args.archives)
    else:
        print(json.dumps(report(args.folder,args.archives),ensure_ascii=False,indent=2))
