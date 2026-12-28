"""Local re-diarization of a verified speaker's residual. No cross-session state."""
from itertools import permutations
import time

import numpy as np

from cascade import regions
from stream_translator_gpt.common import SAMPLES_PER_FRAME as FRAME
from track_quality import measure


def intervals(mask):
    return np.flatnonzero(np.diff(np.r_[False,mask,False])).reshape(-1,2)


def name(k):
    return chr(65+int(k))


def cosine(x,y):
    return float(x@y)/max(1.e-8,float(np.linalg.norm(x)*np.linalg.norm(y)))


def temporal_map(local,original,players):
    """Only link local slots with an unambiguous temporal match.

    A speaker can be silent in the first pass. Never assume that the order
    of appearance in the residual matches the original slot numbers.
    """
    links = {}
    for j in range(local.shape[1]):
        hits = local[:,j]>.5
        if hits.sum()<5:
            continue
        scores = sorted(((cosine(hits.astype('f'),(original[:,i]>.5).astype('f')),k)
                         for i,k in players),reverse=True)
        if scores and scores[0][0]>=.5 and (len(scores)==1 or scores[0][0]>scores[1][0]+.12):
            links[j] = scores[0][1]
    return links


def clean_voice(bank,pcm,short=False):
    if len(pcm)<8000 or not np.isfinite(pcm).all() or pcm.std()<.001:
        return False
    q = measure(bank.vad,pcm)
    # On a confirmed sub-second interjection, two positive VAD frames
    # may be all that survives. Keep the independent ASR confidence gate.
    voiced = round(q['coverage']*len(pcm)/FRAME)
    return q['peak']>=.35 and (q['coverage']>=.08 or (short and voiced>=2))


def extra_reply(bank,residual,local,probs,lead,players,profiles,stats):
    """A separate response outside every original player crop, at most one."""
    links = temporal_map(local,probs,players)
    main = np.delete(probs,lead,axis=1).max(1)>.5
    any_voice = local.max(1)
    for a,b in regions(any_voice):
        if b-a<12 or any_voice[a:b].max()<.75 or main[a:b].any():
            continue
        if np.any(main[:a]) and np.any(main[b:]):
            continue
        left,right = max(0,a-11),min(len(local),b+3)
        # The first-pass cuts can include nine frames of onset context
        # and two of release. Do not submit those samples twice.
        if main[max(0,left-2):right+9].any() or ((local[a:b]>.5).sum(1)>1).sum()>=5:
            continue
        j = int(local[a:b].sum(0).argmax())
        k = links.get(j)
        pcm = residual[left*FRAME:right*FRAME]
        if not clean_voice(bank,pcm,short=(b-a<=25 and any_voice[a:b].max()>=.8)):
            continue
        vec = bank.models.verify(pcm)
        scores = sorted(((float(p.vector()@vec),s) for s,p in profiles.items()),reverse=True)
        stats['tseSecondChecks'] += 1
        if scores and scores[0][0]>=.28 and (len(scores)==1 or scores[0][0]>scores[1][0]+.08):
            k = scores[0][1]
        if k is None or k not in {v for _,v in players} or bank.rival(k,vec)>.21:
            continue
        if k in profiles and float(profiles[k].vector()@vec)<.14:
            continue
        # Keep the primary cut intact. No overlapping intervals for the same ID.
        return [(name(k),a,b,left,right,pcm.copy())]
    return []


def focus(probs,local,lead):
    """Find one short collision. Require support from both passes."""
    first = np.delete(probs,lead,axis=1)
    both = ((local>.5).sum(1)>=2) & (first.max(1)>.5)
    if both.sum()<5:
        return None
    gaps = np.flatnonzero(both)
    groups = np.split(gaps,np.flatnonzero(np.diff(gaps)>12)+1)
    best = max(groups,key=len)
    if len(best)<5:
        return None
    a,b = int(best[0]),int(best[-1])+1
    support = first.max(1)>.5
    while a>0 and support[a-1]:
        a-=1
    while b<len(support) and support[b]:
        b+=1
    if b-a<12 or b-a>84:
        return None
    return a,b,max(0,a-12),min(len(probs),b+4)


def assign(bank,waves,keys,profiles):
    """Resolve arbitrary source order, including a possibly missing player."""
    if len(keys)!=2 or len(waves)!=2 or len(set(keys))!=2:
        return None
    if any(not np.isfinite(t).all() for t in waves) or abs(cosine(*waves))>.9:
        return None
    scores = []
    for wave in waves:
        if not clean_voice(bank,wave):
            return None
        v = bank.models.verify(wave)
        scores.append({k:float(v@p.vector()) for k,p in profiles.items()})
    def score(order):
        return sum(row.get(k,0.) for row,k in zip(scores,order))
    best,alt = sorted(permutations(keys),key=score,reverse=True)
    if score(best)<score(alt)+.08:
        return None
    for row,k in zip(scores,best):
        rival = max((v for j,v in row.items() if j!=k),default=-1.)
        if k in profiles:
            if row[k]<.16 or row[k]<rival+.06:
                return None
        elif rival>=.26:
            return None
    return best


class SecondPass:
    def __init__(self,diarizer):
        self.diarizer = diarizer

    def pair(self,bank,residual,region,keys,profiles,stats):
        a,b,left,right = region
        # Use the original enrollment, never a self-conditioned extraction.
        # Limit CPU work to the collision plus a small amount of past context.
        first = max(0,left-25)
        x = residual[first*FRAME:right*FRAME]
        anchor = max((k for k in keys if k in profiles),
                     key=lambda k:len(profiles[k].items))
        target = bank.models.extract(x,profiles[anchor].vector(3))
        stats['tseSecondTargets'] += 1
        off = (left-first)*FRAME
        other = next(k for k in keys if k!=anchor)
        if other in profiles:
            remaining = bank.models.extract(x,profiles[other].vector(3))
            stats['tseSecondTargets'] += 1
        else:
            remaining = x-target
        waves = [target[off:],remaining[off:]]
        stats['tseSecondChecks'] += 2
        order = assign(bank,waves,keys,profiles)
        if order and order[0]==anchor:
            return list(zip(order,waves))
        return []

    def run(self,bank,current,loud,lead,slots,probs,stats):
        start = time.perf_counter()
        residual = current-loud
        if (np.std(loud)<max(.001,.8*np.std(residual)) or
                np.mean(probs[:,lead]>.5)<.45 or np.std(residual)<.001):
            return [],{}
        local = self.diarizer.residual_activity(residual)
        players = [(i,int(k)) for i,k in enumerate(slots) if i!=lead]
        profiles = {int(k):p for k,p in bank.profiles.items() if p.trusted()}
        host = int(slots[lead])
        detail = dict(tseSecondDetectMs=round(1000*(time.perf_counter()-start)),
                      tseSecondChecks=0,tseSecondTargets=0,tseSecondPair=[],
                      tseSecondHost=name(host),tseSecondExtra=[])
        # Rounded frame spans are diagnostic evidence, not voiceprints.
        for key,mask in [('Single',local.max(1)>.5),('Joint',(local>.5).sum(1)>=2),
                         ('Original',(np.delete(probs,lead,axis=1)>.5).sum(1)>=2)]:
            detail['tseSecond'+key] = intervals(mask).tolist()
        added = extra_reply(bank,residual,local,probs,lead,players,profiles,detail)
        keys = [k for i,k in players]
        where = focus(probs,local,lead)
        if len(keys)==1:
            # Only a previously known player can receive a newly recovered slot.
            absent = [k for k in profiles if k not in slots]
            if len(absent)==1:
                keys.extend(absent)
        # Do not replace an already resolved exchange of short replies.
        if (where and len(keys)==2 and any(k in profiles for k in keys)
                and not added and stats.get('tseStage2')!='spectral'):
            a,b,left,right = where
            inside = np.delete(probs,lead,axis=1).max(1)>.5
            if inside[:left].sum()+inside[right:].sum()<5:
                pair = self.pair(bank,residual,where,keys,profiles,detail)
                for k,wave in pair:
                    added.append((name(k),a,b,left,right,wave))
                    detail['tseSecondPair'].append(name(k))
        if not detail['tseSecondPair']:
            detail['tseSecondExtra'] = [row[0] for row in added]
        detail['tseSecondMs'] = round(1000*(time.perf_counter()-start))
        return added,detail
