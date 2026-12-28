"""Replay a labeled WAV at 1x through the Windows worker. No device/audio uploads.

python tools/bench_speakers.py APP_DIR clips/en4.wav clips/ja3.wav --model small
Each adjacent .json is an array of [start_s, end_s, reference_id, text].
Use null for both times if the reference provides only a speaker transcript.
For a single annotated commentator in a mix, use {"speakerOnly": [rows...]}.
EN is scored in words, JA in characters. Keep all source data outside the repo.
"""
import argparse
import ctypes as ct
from ctypes import wintypes
from functools import lru_cache
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import threading
import unicodedata


class Memory(ct.Structure):
    _fields_ = [('cb', wintypes.DWORD), ('faults', wintypes.DWORD)] + [
        (name, ct.c_size_t) for name in 'peak current peakPaged paged peakPool pool swapPeak swap private'.split()]


class BoardMemory:
    """Whole-board NVIDIA readings, kept separate from WDDM process counters."""
    def __init__(self):
        self.baseline = self.peak = None
        self.stop = threading.Event()
        try:
            self.lib = ct.WinDLL('nvml.dll', winmode=0x800)
            self.handle = ct.c_void_p()
            if self.lib.nvmlInit_v2() or self.lib.nvmlDeviceGetHandleByIndex_v2(0,ct.byref(self.handle)):
                return
            self.baseline = self.peak = self.read()
            threading.Thread(target=self.watch,daemon=True).start()
        except (OSError,AttributeError):
            pass

    def read(self):
        values = (ct.c_uint64*3)()
        if not self.lib.nvmlDeviceGetMemoryInfo(self.handle,ct.byref(values)):
            return round(values[2]/2**20)

    def watch(self):
        while not self.stop.wait(.1):
            self.peak = max(self.peak or 0, self.read() or 0)
        self.lib.nvmlShutdown()


def edit(a, b):
    row = list(range(len(b)+1))
    for i, x in enumerate(a, 1):
        new = [i]
        for j, y in enumerate(b):
            new.append(min(row[j]+(x != y), row[j+1]+1, new[-1]+1))
        row = new
    return row[-1]


def ordered_matches(left, right, timed=False):
    """Longest common subsequence, preserving duplicates and token order."""
    row = [0]*(len(right)+1)
    for x in left:
        new = [0]
        for j,y in enumerate(right):
            hit = (x[0]==y[0] and x[1]<y[2] and x[2]>y[1]) if timed else x == y
            new.append(row[j]+1 if hit else max(row[j+1],new[-1]))
        row = new
    return row[-1]


def parallel_pairs(captions):
    """Inspect published rows, not raw model activity or discarded hypotheses."""
    pairs = contained = 0
    normalized = []
    for row in captions:
        speaker = (row.get('speaker') or '?').rstrip('+')
        if speaker == '?':
            continue
        start,end = row['start'],row['end']
        text = ''.join(c for c in row['a'].casefold() if c.isalnum())
        for a,b,who,other in normalized:
            if speaker != who and min(b,end)-max(a,start) >= 160:
                pairs += 1
                if min(len(text),len(other)) >= 3 and (text in other or other in text):
                    contained += 1
        normalized.append((start,end,speaker,text))
    return dict(parallelPairs=pairs,shorterContained=contained)


def score(ref, captions, lang):
    def tokens(text):
        text = unicodedata.normalize('NFKC', text).lower()
        return re.findall(r"[a-z0-9]+(?:'[a-z]+)?", text) if lang == 'en' else [c for c in text if c.isalnum()]
    hyp = [(r['start']/1000, r['end']/1000, (r.get('speaker') or '?').rstrip('+'), r['a']) for r in captions]
    def transcript(rows):
        return [t for *_, text in rows for t in tokens(text)]
    isolated = isinstance(ref,dict) and 'speakerOnly' in ref
    if isolated:
        ref = ref['speakerOnly']
    truth = transcript(ref)
    labels = sorted(set(k for _,_,k,_ in ref))
    pred = sorted(set(k for _,_,k,_ in hyp) - {'?'})
    def pct(v,n):
        return round(100*v/n,1) if n else None

    def optimal(weights):
        @lru_cache(None)
        def match(i, mask):
            if i == len(labels):
                return 0
            return max([match(i+1,mask)] + [w+match(i+1,mask | 1<<j)
                       for j,w in enumerate(weights[i]) if not mask & (1<<j)])
        assignment = {}
        mask = 0
        for i,k in enumerate(labels):
            for j,w in enumerate(weights[i]):
                if w and not mask & (1<<j) and w+match(i+1,mask | 1<<j) == match(i,mask):
                    assignment[k]=pred[j]
                    mask |= 1<<j
                    break
        return match(0,0),assignment

    # Concatenate per speaker, then find the permutation minimizing total
    # edit distance. Unattributed text is charged as insertions.
    def by_speaker(rows, name):
        return transcript(row for row in rows if row[2]==name)
    estimated = transcript(hyp)
    recognition = dict(refSpeakers=len(labels), detected=len(pred),
                       overlapFlagged=sum(r.get('speaker','').endswith('+') for r in captions),
                       errorPct=pct(edit(truth,estimated),len(truth)),cpErrorPct=None)
    if isolated:
        # The players have no reference. Never score them as insertions.
        # Choose one voice for the whole match, with no per-line reassignment.
        scores=[]
        for k in pred:
            output = by_speaker(hyp,k)
            same = ordered_matches(truth,output)
            scores.append((2*same/max(1,len(truth)+len(output)),same,len(output)))
        f1,same,count=max(scores,default=(0,0,0))
        return dict(detected=len(pred),overlapFlagged=recognition['overlapFlagged'],
                    commentatorF1=round(100*f1,1),commentatorRecall=pct(same,len(truth)),
                    matchedCharacters=same,referenceCharacters=len(truth),hypCharacters=count)
    assignment = {}
    if pred:
        expected = [by_speaker(ref,k) for k in labels]
        actual = [by_speaker(hyp,k) for k in pred]
        saves = [[len(x)+len(y)-edit(x,y) for y in actual] for x in expected]
        saved,assignment=optimal(saves)
        recognition['cpErrorPct'] = pct(len(truth)+len(estimated)-saved,len(truth))
    if any(start is None or end is None for start,end,_,_ in ref):
        return recognition
    # Independent 10 ms bins. Exclude overlaps from the one-label comparison.
    def bins(rows):
        result = {}
        for start, end, speaker, _ in rows:
            for tick in range(round(start*100), round(end*100)):
                result.setdefault(tick,set()).add(speaker)
        return result
    target, observed = bins(ref), bins(hyp)
    if pred:
        # Reference units with >=50% overlap, one global text-based mapping.
        # Only count words/characters from the matched speaker at that time.
        reference = {name:[] for name in labels}
        for start,end,who,line in ref:
            ticks = range(round(start*100),round(end*100))
            if not ticks or 2*sum(len(target[t])>1 for t in ticks) < len(ticks):
                continue
            reference[who].extend((token,start,end) for token in tokens(line))
        correct = eligible = 0
        for who,want in reference.items():
            said = [(token,a,b) for a,b,k,line in hyp if k==assignment.get(who)
                    for token in tokens(line)]
            eligible += len(want)
            correct += ordered_matches(want,said,timed=True)
        recognition.update(overlapMatches=correct,overlapTokens=eligible,
                           overlapRecall=pct(correct,eligible))
    weights = [[0]*len(pred) for _ in labels]
    total = covered = 0
    for t, active in target.items():
        if len(active) != 1:
            continue
        total += 1
        if t in observed:
            covered += 1
            name = next(iter(observed[t])) if len(observed[t]) == 1 else '?'
            if name in pred:
                weights[labels.index(next(iter(active)))][pred.index(name)] += 1

    # Count turns that span >= 200 ms of two distinct solo voices.
    mixed = 0
    for begin,end,_,_ in hyp:
        hits = {}
        for t in range(round(begin*100),round(end*100)):
            if len(target.get(t,())) == 1:
                who = next(iter(target[t]))
                hits[who] = hits.get(who,0)+1
        mixed += sum(v >= 20 for v in hits.values()) >= 2
    return dict(recognition, overlapSec=round((len(target)-total)/100,2),mixed=mixed,
                soloCoverage=pct(covered,total), soloCorrect=pct(optimal(weights)[0],total) if pred else None)


def bench(app, clip, model, multi, accelerator, masked=False, separate=False, pace='normal',
          voice=False, quality=False, target=False, cascade=False, rediar=False):
    from gpu_metrics import DedicatedMemory
    lang = clip.name[:2]
    assert lang in ('ja','en')
    cfg = dict(source='file',file=str(clip.resolve()),to='zh',asr='local',mode=model,
               accelerator=accelerator,pace=pace,service='local',beam=1,multiSpeaker=multi,
               filterRepetition=True,maskedAsr=masked,separateOverlap=separate,
               voiceReference=voice,trackQuality=quality,targetSpeaker=target,multiStage=cascade,
               secondDiarization=rediar, **{'from':lang})
    tag = (f"{clip.stem}-{model}-trelis" if separate else f"{clip.stem}-nemotron35-masked" if masked else
           f"{clip.stem}-{model}-{'multi' if multi else 'plain'}")
    if rediar:
        tag+='-rediar'
    elif cascade:
        tag+='-cascade'
    elif target:
        tag+='-tse'
    elif voice or quality:
        tag+='-both' if voice and quality else '-ref' if voice else '-check'
    if pace!='normal':
        tag+='-'+pace
    print('Running', tag,flush=True)
    board = BoardMemory()
    start = time.monotonic()
    proc = subprocess.Popen([app/'runtime/python.exe','-E','-s','-B','-X','utf8','-u','engine/run.py'],
          cwd=app,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,encoding='utf8',
          creationflags=subprocess.CREATE_NO_WINDOW,
          env=dict(os.environ,LUMA_HOME=str(app/'Data'),LUMA_TEST='1',OMP_NUM_THREADS='1',
                   OPENBLAS_NUM_THREADS='1',CUDA_CACHE_PATH=str(app/'Data'/'CudaCache')))
    proc.stdin.write(json.dumps(cfg))
    proc.stdin.close()
    rows = []
    splits = []
    checks = []
    ref_failed = False
    tse_failed = False
    ref_device = None
    warmup = None
    backend = None
    mem = Memory()
    mem.cb = ct.sizeof(mem)
    handle = wintypes.HANDLE(int(proc._handle))
    with DedicatedMemory(proc.pid) as gpu:
        for line in proc.stdout:
            item = json.loads(line)
            if 'warmSeparationMs' in item:
                warmup=item['warmSeparationMs']
                ref_device=item.get('referenceDevice')
            if 'separationMs' in item:
                splits.append({k:v for k,v in item.items() if k.startswith(('separation','tse'))})
            if 'qualityDrop' in item or item.get('qualityFailed'):
                checks.append({k:v for k,v in item.items() if k.startswith('quality')})
            ref_failed |= bool(item.get('referenceFailed'))
            tse_failed |= bool(item.get('tseFailed') or item.get('tseSecondFailed'))
            if 'Trelis 分离失败' in item.get('text',''):
                print(item,flush=True)
                splits.append({'failure':True})
            if item.get('backend'):
                backend = item['backend']
            if item['kind'] == 'caption':
                rows.append(dict(item,wallS=round(time.monotonic()-start,3)))
            if item['kind'] in ('error','fatal'):
                print(item,flush=True)
            if not ct.windll.psapi.GetProcessMemoryInfo(handle,ct.byref(mem),mem.cb):
                raise ct.WinError()
        if proc.wait() or not rows:
            raise RuntimeError('No successful worker output, check speech and translation models')
    board.stop.set()
    wall = time.monotonic()-start
    times = (ct.c_uint64*4)()
    if not ct.windll.kernel32.GetProcessTimes(handle,*(ct.byref(times,i*8) for i in range(4))):
        raise ct.WinError()
    delays = sorted(r['latencyMs'] for r in rows)
    ref = json.loads(clip.with_suffix('.json').read_text('utf8'))
    result = dict(tag=tag,backend=backend,segments=len(rows),translated=sum(bool(r['b']) for r in rows),
                  p50=delays[math.ceil(.5*len(rows))-1],p95=delays[math.ceil(.95*len(rows))-1],
                  cpuCores=round((times[2]+times[3])/1e7/wall,2),ramMiB=round(mem.peak/2**20),
                  gpuMiB=gpu.peak, boardBeforeMiB=board.baseline,boardPeakMiB=board.peak,
                  firstFinal=rows[0]['wallS'],wall=round(wall,2),
                  **parallel_pairs(rows),**score(ref,rows,lang))
    if separate:
        result.update(splitCalls=len(splits),warmSeparationMs=warmup,failed=any(s.get('failure') for s in splits),
                      separated=sum(bool(r.get('separated')) for r in rows),
                      referenceDevice=ref_device,referenceFailed=ref_failed,
                      qualityFailed=any(c.get('qualityFailed') for c in checks),
                      referenceSlots=sum(s.get('separationReferences',0) for s in splits),
                      trackSlots=sum(s.get('separationSlots',0) for s in splits),
                      tseFailed=tse_failed, tseCalls=sum(s.get('tseCalls',0) for s in splits),
                      tseDirect=sum(len(s.get('tseDirect',[])) for s in splits),
                      tseResidual=sum(len(s.get('tseResidual',[])) for s in splits),
                      tseVerified=sum(s.get('tseVerified',0) for s in splits),
                      tseHistory=max((s.get('tseHistory',0) for s in splits),default=0),
                      qualityDrops=sum(bool(c.get('qualityDrop')) for c in checks))
    print(json.dumps(result,ensure_ascii=False),flush=True)
    (clip.parent/(tag+'.results.json')).write_text(json.dumps(dict(summary=result,rows=rows,splits=splits,checks=checks),
                ensure_ascii=False,indent=2),encoding='utf8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('app',type=Path)
    parser.add_argument('clips',nargs='+',type=Path)
    parser.add_argument('--model',default='small')
    parser.add_argument('--accelerator',default='cuda')
    parser.add_argument('--pace',choices=['normal','fast','long'],default='normal')
    parser.add_argument('--only',choices=['multi','plain','masked','compare','trelis','reference','quality','enhanced','tse','cascade','rediar','all'],
                        help='compare runs the two baselines, all adds Trelis')
    args = parser.parse_args()
    sys.path.insert(0,str(args.app.resolve()/'engine'))
    for clip in args.clips:
        modes = (['multi','masked','trelis'] if args.only=='all' else
                 ['multi','masked'] if args.only=='compare' else [args.only] if args.only else ['multi','plain'])
        for mode in modes:
            bench(args.app.resolve(),clip,args.model,mode!='plain',args.accelerator,
                  mode=='masked',mode in ('trelis','reference','quality','enhanced','tse','cascade','rediar'),args.pace,
                  mode in ('reference','enhanced','tse','cascade','rediar'),
                  mode in ('quality','enhanced','tse','cascade','rediar'),
                  mode in ('tse','cascade','rediar'),mode in ('cascade','rediar'),mode=='rediar')
