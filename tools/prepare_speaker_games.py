"""Recreate local SMASH controls for bench_speakers.py. No downloads or redistribution.

See https://ss-takashi.sakura.ne.jp/corpus/smash/index.html and NEMOTRON.zh.md.
Yuki Saito, Shinnosuke Takamichi, Hiroshi Saruwatari, SMASH corpus, LREC 2020.
"""
import argparse
import csv
import io
import json
from pathlib import Path
import wave
from zipfile import ZipFile

import numpy as np

RATE = 16000


def read(archive, path, stop):
    with wave.open(io.BytesIO(archive.read(path))) as f:
        if f.getnchannels()!=1 or f.getframerate()!=RATE or f.getsampwidth()!=2:
            raise ValueError('Expected the original 16 kHz mono PCM recordings')
        return np.frombuffer(f.readframes(stop), '<i2').astype(np.float32)/32768


def save(folder, name, audio, ref):
    output = folder / (name+'.wav')
    if output.exists() or output.with_suffix('.json').exists():
        raise FileExistsError('Use an empty test directory: '+str(folder))
    with wave.open(str(output),'wb') as f:
        f.setparams((1,2,RATE,len(audio),'NONE',''))
        f.writeframes(np.int16(audio/np.max(abs(audio))*30000).tobytes())
    output.with_suffix('.json').write_text(json.dumps(ref,ensure_ascii=False),'utf8')


def effects(mix):
    """Original, deterministic noise bursts and low impacts. Overall speech-to-noise +10 dB."""
    rng=np.random.default_rng(1337)
    noise=np.zeros(len(mix))
    for _ in range(58):
        start=rng.integers(0,len(mix)-9000)
        length=int(rng.integers(1600,9000))
        t=np.arange(length)/RATE
        impact=rng.normal(size=length)*.45 + np.sin(2*np.pi*(90*t+4*(1-np.exp(-t*100))))
        noise[start:start+length]+=impact*np.exp(-t*rng.uniform(9,27))
    noisy=mix.astype(np.float32)
    noisy+=noise*(np.std(noisy)/np.std(noise)*10**(-10/20))
    return noisy


def prepare(players, commentary, out, save_mics=False):
    for game,name,limit in [('MF1/match1','jaMatch',40.5),('FF/match1','jaMatchFF',40.1)]:
        base='smash_corpus_ver1/'
        player=base+'player_conversation/singles/'+game+'/'
        cast=base+'audio_commentary/singles/'+game+'/'
        stop=round(limit*RATE)
        voices=[read(players,player+key+'.wav',stop) for key in ('player1','player2')]
        voices.append(read(commentary,cast+'audio_commentary.wav',stop))
        rows=csv.DictReader(io.StringIO(commentary.read(cast+'audio_commentary_annotations.csv').decode('utf8')))
        lines=[[float(s['start_time_sec']),float(s['end_time_sec']),'cast',s['transcription']]
               for s in rows if float(s['end_time_sec'])<limit]
        ref=dict(speakerOnly=lines)
        if save_mics:
            for i,track in enumerate(voices[:2]):
                save(out,name+str(i),track,[])
        mix=sum(x/np.std(x) for x in voices)
        save(out,name,mix,ref)
        if name=='jaMatch':
            save(out,name+'Clean',voices[-1],lines)
            pcm=np.int16(mix/np.max(abs(mix))*30000)
            save(out,name+'Fx',effects(pcm),ref)


def extended(folder, archives):
    game='singles/FF/match1/'
    path='smash_corpus_ver1/'
    with ZipFile(archives/'smash_corpus_ver1_player_conversation.zip') as players, ZipFile(
        archives/'smash_corpus_ver1_audio_commentary.zip') as cast:
        stop=120*RATE
        lines=csv.DictReader(io.StringIO(cast.read(path+'audio_commentary/'+game+'audio_commentary_annotations.csv').decode('utf8')))
        ref=[[float(r['start_time_sec']),float(r['end_time_sec']),'cast',r['transcription']]
             for r in lines if float(r['end_time_sec'])<120]
        sources=[read(players,path+'player_conversation/'+game+f'player{i}.wav',stop) for i in (1,2)]
        for i,x in enumerate(sources):
            save(folder,'jaLong'+str(i),x,[])
        sources.append(read(cast,path+'audio_commentary/'+game+'audio_commentary.wav',stop))
        assert all(len(x)==stop for x in sources)
        save(folder,'jaLong',sum(x/x.std() for x in sources),dict(speakerOnly=ref))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archives',type=Path)
    parser.add_argument('out',type=Path)
    parser.add_argument('--mics',action='store_true',help='Keep local player controls for score_overlap.py')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with ZipFile(args.archives/'smash_corpus_ver1_player_conversation.zip') as players, \
         ZipFile(args.archives/'smash_corpus_ver1_audio_commentary.zip') as commentary:
        prepare(players,commentary,args.out,args.mics)
