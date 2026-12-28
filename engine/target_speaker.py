"""Session-local, causal target speaker extraction for the Trelis router."""
from collections import deque
import time

import numpy as np

from tse_models import Models, normalize

FRAME = 512
# 32 ms activity frames. Retain up to five minutes of evidence, never a recording.
LIFETIME = 300000 // 32
MAX_SAMPLES = 12
FILES = {
    'enroll.onnx': (3477116,'7858950a3dc18d03cda7d637837818a0654ff7517e354dbb12862e54636f4b6b'),
    'step.onnx': (85335388,'b3ed7d95b07d3503ad381532360b256c0a40ab398adf2067151d3f4ab2fa4203'),
    'voxceleb_resnet34_LM.onnx': (26530309,'7bb2f06e9df17cdf1ef14ee8a15ab08ed28e8d0ef5054ee135741560df2ec068'),
}


def load(multi_stage=False):
    import model_store
    from stream_translator_gpt.audio_slicer import VAD
    folder = model_store.ROOT/'Extensions'/'TSE'
    if not all(model_store.verified(folder/name,*spec) for name,spec in FILES.items()):
        raise model_store.UserError('请使用含 TSE 模型的试用版，或关闭目标说话人提取')
    try:
        models = Models(folder)
        x = np.zeros(16000,'f')
        models.extract(x,models.encode(x))
        return Targets(models,VAD(),multi_stage)
    except Exception as exc:
        raise model_store.UserError('TSE 模型加载失败，请关闭目标说话人提取后重试') from exc


class Profile:
    """Never let a single mixed fragment become a permanent enrollment."""
    def __init__(self):
        self.items = deque(maxlen=MAX_SAMPLES)

    def expire(self, now):
        while self.items and now-self.items[0][0]>LIFETIME:
            self.items.popleft()

    def trusted(self):
        return any(row[1] for row in self.items) or len(self.items)>=2

    def vector(self, column=2):
        # 2 = WeSpeaker embedding. 3 = extractor enrollment in its native scale.
        vectors = np.stack([row[column] for row in self.items])
        weights = [1. if row[1] else .35 for row in self.items]
        v = np.average(vectors,axis=0,weights=weights).astype('f')
        return normalize(v) if column==2 else v

    def add(self, now, clean, feature, prompt):
        if self.items:
            score = float(feature@self.vector())
            if score < (.18 if clean else .29):
                if not clean or self.trusted():
                    return False
                self.items.clear()  # replace an unconfirmed seed with cleaner evidence
        self.items.append((now,clean,feature,prompt))
        return True


def select(pcm, mask):
    frames = pcm.reshape(-1,FRAME)
    return frames[mask].ravel()


def suppress_other_turns(audio, active, index, lead):
    """After subtraction, prevent a third voice filling gaps in the target's speech.

    Only attenuate gaps containing another active talker. Keep 96 ms of onset
    and 32 ms of release unless that frame belongs to a competing voice.
    """
    target = active[:,index]
    competing = np.delete(active,[index,lead],axis=1).any(1)
    gain = np.ones(len(target),'f')
    # A very short trailing flicker can drag a second of another speaker into
    # the crop. Preserve isolated short replies when there is no earlier turn.
    runs = np.flatnonzero(np.diff(np.r_[False,target,False])).reshape(-1,2)
    if len(runs)>1:
        last,stop = runs[-1]
        end = runs[-2,1]
        if stop-last<5 and last-end>=15 and active[end:last,lead].mean()>.5:
            gain[end+2:] = 0
    edges = np.flatnonzero(np.diff(np.r_[False,~target,False]))
    for a,b in edges.reshape(-1,2):
        if b-a>=5 and competing[a:b].sum()>=3:
            gain[a+1:b-3] = 0
            gain[a:b][competing[a:b]] = 0
    if gain.all():
        return audio
    # A short linear ramp avoids a discontinuity at the mask boundary.
    points = np.arange(len(gain))*FRAME+FRAME//2
    return audio*np.interp(np.arange(len(audio)),points,gain).astype('f')


class Targets:
    def __init__(self, models, vad, multi_stage=False):
        self.multi_stage = multi_stage
        self.second = None
        self.models = models
        self.vad = vad
        self.reset()

    def reset(self):
        self.clock = 0
        self.second_cuts = []
        self.pending = {}
        self.profiles = {}

    def observe(self, audio, probs):
        self.clock += 1
        if self.clock%32==0:
            for p in self.profiles.values():
                p.expire(self.clock)
            for q in self.pending.values():
                while q and self.clock-q[0][0]>LIFETIME:
                    q.popleft()
        slot = int(probs.argmax())
        top = probs[slot]
        other = np.partition(probs,-2)[-2]
        clean = top>.55 and other<.15
        if not clean and not (top>.62 and other<.48 and top-other>.3):
            return
        if np.std(audio)<.001 or np.max(np.abs(audio))>=.999:
            return
        self.pending.setdefault(slot,deque(maxlen=450)).append((self.clock,clean,audio.copy()))

    def learn(self, slot, audio, clean):
        if len(audio)<12800 or np.std(audio)<.001:
            return False
        self.vad.reset_states()
        probs = [self.vad.get_speech_prob(x) for x in audio.reshape(-1,FRAME)]
        if sum(p>.4 for p in probs)<8:
            return False
        vec = self.models.verify(audio)
        # Require separation from every existing competing speaker, including
        # ones currently silent. An uncertain observation never replaces a lock.
        other = self.rival(slot,vec)
        profile = self.profiles.setdefault(slot,Profile())
        same = float(profile.vector()@vec) if profile.items else None
        if other>(.55 if clean else .35) or (
                not clean and same is not None and same < other+.08):
            return False
        return profile.add(self.clock,clean,vec,self.models.encode(audio))

    def rival(self, slot, feature):
        return max((float(p.vector()@feature) for k,p in self.profiles.items()
                    if k!=slot and p.trusted()),default=-1.)

    def prepare(self, cutoff):
        for profile in self.profiles.values():
            profile.expire(self.clock)
        for slot,q in self.pending.items():
            valid = [r for r in q if r[0]<=cutoff and self.clock-r[0]<=LIFETIME]
            # Reject isolated activity flicker from a different talker.
            groups = []
            for row in valid:
                if not groups or row[0]>groups[-1][-1][0]+1:
                    groups.append([])
                groups[-1].append(row)
            rows = [r for group in groups if len(group)>=5 for r in group][-100:]
            if len(rows)<30:
                continue
            clean = [r for r in rows if r[1]]
            use = clean if len(clean)>=30 else rows
            self.learn(slot,np.concatenate([r[2] for r in use]),len(clean)>=30)
            # Consume once, even when rejected. Repeated evidence may not
            # promote the same uncertain snippet twice.
            while q and q[0][0]<=cutoff:
                q.popleft()

    def refine(self, audio, active, slots, tracks, probabilities=None):
        """Compare Trelis with direct TSE and a two-speaker residual, in that order.

        Use the residual only if the other voice has been positively identified.
        The returned audio has the original length, including any left context.
        """
        self.second_cuts = []
        start = time.perf_counter()
        n = len(active)
        first = int(np.argmax(active.sum(1)>=2))
        self.prepare(self.clock-n+first)
        current = audio[-n*FRAME:]
        original = tracks[:,-len(current):]
        known = {i:self.profiles[k] for i,k in enumerate(slots)
                 if k in self.profiles and self.profiles[k].trusted()}
        stats = dict(tseKnown=[chr(65+slots[i]) for i in known],
                     tseHistory=max((len(p.items) for p in known.values()),default=0),
                     tseCalls=0,tseDirect=[],tseResidual=[],tseReject=[],tseUpdates=[],tseVerified=0)
        result = tracks.copy()
        if not known:
            return result,stats

        # Keep the enrollment stable throughout this turn, then update.
        def embedding(y, mask):
            data = select(y,mask)
            if len(data)<8000 or np.std(data)<.0006:
                return None
            return self.models.verify(data)

        def compare(i, vec):
            if vec is None:
                return -1.,-1.
            same = float(known[i].vector()@vec) if i in known else -1.
            return same,self.rival(slots[i],vec)

        vectors = [embedding(y,active[:,i]) for i,y in enumerate(original)]
        scores = [compare(i,v) for i,v in enumerate(vectors)]
        stats['tseVerified'] = sum(v is not None for v in vectors)
        lead = max(known,key=lambda i:(int(active[:,i].sum())*max(0,scores[i][0]+.5)))
        anchor = known[lead]
        lead_track = self.models.extract(current,anchor.vector(3))
        stats['tseCalls'] = 1
        match,other = compare(lead,embedding(lead_track,active[:,lead]))
        confirmed = match>=.32 and match>other+.08
        if confirmed and match>scores[lead][0]+.12:
            result[lead,-len(current):] = lead_track
            stats['tseDirect'].append(chr(65+slots[lead]))

        # Never accept the same residual on multiple simultaneous branches.
        occupied = np.zeros(n,bool)
        updates = []
        order = sorted((i for i in range(len(slots)) if i!=lead),
                       key=lambda i:-int(active[:,i].sum()))
        for i in order:
            slot = slots[i]
            name = chr(65+slot)
            mask = active[:,i]
            pair = mask & active[:,lead] & (active.sum(1)==2)
            a,b = np.flatnonzero(mask)[[0,-1]]
            span = slice(max(0,int(a)-4),int(b)+1)
            old, rival = scores[i]
            # Without an independent duration of speech, don't guess the identity.
            if mask.sum()<16:
                continue
            best = None
            confidence = -1.
            direct = False
            if confirmed and pair.sum()>=10 and not occupied[span].any():
                residual = current-lead_track
                rvec = embedding(residual,mask)
                similarity,competing = compare(i,rvec)
                if rvec is not None and competing<.32:
                    if i in known:
                        if similarity>=.22 and similarity>competing+.06 and similarity>=old-.06:
                            best,confidence = residual,similarity
                    elif pair.sum()>=.48*mask.sum() and competing<.23:
                        # Unknown target: two active talkers and a verified
                        # removed voice. This does not prove target identity.
                        best = residual
            if i in known and stats['tseCalls']<2:
                # One additional target at most. Keep worst-case CPU work bounded.
                candidate = self.models.extract(current,known[i].vector(3))
                stats['tseCalls'] += 1
                similarity,competing = compare(i,embedding(candidate,mask))
                if (similarity>=.28 and similarity>competing+.08
                        and similarity>confidence+.02 and similarity>=old-.03):
                    best,direct = candidate,True
            if best is not None:
                if not direct:
                    best = suppress_other_turns(best,active,i,lead)
                result[i,-len(current):] = best
                stats['tseDirect' if direct else 'tseResidual'].append(name)
                if not direct:
                    occupied[span] = True
            elif i in known and rival>.5 and old<.18:
                # Disagreeing voices: drop a strongly contradicted branch.
                result[i,-len(current):] = 0
                stats['tseReject'].append(name)
            # Only use two-way frames and a verified removed voice to refine
            # a weak target. Never re-enroll a direct self-conditioned output.
            if confirmed and pair.sum()>=25:
                sample = select(current-lead_track,pair)
                updates.append((slot,sample))
        if self.multi_stage and confirmed and len(slots)==3 and probabilities is not None:
            try:
                import cascade
                result,extra = cascade.refine(self,current,lead_track,lead,slots,
                                              probabilities,known,result,stats)
                stats.update(extra)
            except Exception:
                # An optional mask or verification failure must not erase TSE.
                stats['tseStageFailed'] = True
                self.multi_stage = False
        if self.second and self.multi_stage and confirmed and probabilities is not None:
            try:
                self.second_cuts,details = self.second.run(
                    self,current,lead_track,lead,slots,probabilities,stats)
                stats.update(details)
            except Exception:
                # Keep every original cut on failure. Never corrupt enrollment.
                self.second_cuts = []
                stats['tseSecondFailed'] = True
                self.second = None
        for slot, sample in updates:
            if self.learn(slot,sample,False):
                stats['tseUpdates'].append(chr(65+slot))
        stats['tseMs'] = round((time.perf_counter()-start)*1000)
        return result,stats
