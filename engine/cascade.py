"""One optional, bounded residual separation pass on the two remaining voices.

The mixture and speaker evidence never leave the worker. Neither the
second pass nor decoded speech is used to enroll future speakers.
"""
import time
import numpy as np

from stream_translator_gpt.common import SAMPLES_PER_FRAME as FRAME


def regions(prob):
    """Build short utterances without adding samples from the next window."""
    edges = np.flatnonzero(np.diff(np.r_[False,prob>.5,False])).reshape(-1,2)
    groups = []
    for a,b in edges:
        if b-a<5 or (b-a<=12 and prob[a:b].max()<.6):
            continue
        if groups and a-groups[-1][1]<=14:
            groups[-1][1] = int(b)
        else:
            groups.append([int(a),int(b)])
    return groups


def weights(magnitude, frames, probs):
    """Soft masks with one local spectral dictionary per remaining voice.

    Nonnegative least squares via multiplicative updates on fixed exemplars.
    Learn only from single-player intervals in the residual. Keep phase and
    use the same denominator for both players, including simultaneous speech.
    """
    activity = np.zeros_like(probs)
    for i in range(2):
        for a,b in regions(probs[:,i]):
            activity[max(0,a-9):min(len(probs),b+2),i] = 1
    prior = activity[frames]*(.1+probs[frames]**2)
    bases = []
    for i in range(2):
        own = (probs[frames,i]>.6)&(probs[frames,1-i]<.28)
        subset = magnitude[own]
        if len(subset)<12:
            break
        # At most 16 exemplars per player regardless of turn length.
        basis = subset[np.linspace(0,len(subset)-1,min(len(subset),16),dtype=int)]
        bases.append(basis/(np.linalg.norm(basis,axis=1,keepdims=True)+1e-8))
    if len(bases)==2:
        dictionary = np.concatenate(bases)
        proj = magnitude @ dictionary.T
        gram = dictionary @ dictionary.T
        coeff = proj.copy()
        for _ in range(6):
            coeff *= proj/(coeff @ gram+1e-8)
        k = len(bases[0])
        parts = np.stack([coeff[:,:k]@bases[0],coeff[:,k:]@bases[1]],axis=1)
        # Preserve quieter or locally unseen phonemes even with a weak fit.
        likelihood = (parts+.15*magnitude[:,None,:])**2
    else:
        # No independent examples: do not copy a joint span onto both tracks.
        prior[prior.min(axis=1)>0] = 0
        likelihood = 1.
    score = prior[:,:,None]*likelihood
    return score/(score.sum(axis=1,keepdims=True)+1e-12),len(bases)==2


def separate(models, residual, loud, probs):
    z = models.spectrum(residual)
    mag = np.abs(z)
    frames = np.minimum(len(probs)-1,np.arange(len(z))*160//FRAME)
    masks,learned = weights(mag,frames,probs)
    # Soften leakage in bins where the removed voice is still much louder.
    gain = mag/np.sqrt(mag**2+.01*np.abs(models.spectrum(loud))**2+1e-12)
    waves = []
    for i in range(2):
        blocks = np.fft.irfft(z*gain*masks[:,i]).astype('f')*models.win
        waves.append((blocks[:-1,160:]+blocks[1:,:160]).ravel()[:len(residual)])
    return waves,learned


def refine(bank, current, loud, lead, slots, probs, known, result, stats):
    """Replace only checked branches. Fail atomically back to ordinary TSE."""
    from track_quality import measure
    start = time.perf_counter()
    residual = current-loud
    if (len(slots)!=3 or np.std(loud)<max(.001,.8*np.std(residual))
            or np.mean(probs[:,lead]>.5)<.45):
        return result,{}
    others = [i for i in range(3) if i!=lead]
    remaining = probs[:,others]
    waves,learned = separate(bank.models,residual,loud,remaining)
    output = result.copy()
    chunks = {}
    checks = veto = 0
    for index,i in enumerate(others):
        slot = slots[i]
        name = chr(65+slot)
        if name in stats['tseReject']:
            continue
        wave = waves[index]
        if not np.isfinite(wave).all():
            raise ValueError('Invalid residual separation')
        keep = []
        groups = regions(probs[:,i])
        voiced = []
        for a,b in groups:
            # A brief, clearly delimited reply needs less padding than a
            # hesitant turn. Wide left context can reintroduce the lead.
            core = probs[a:b,i]
            tight = core.min()>.5 and core.max()>=.8
            left = max(0,a-(5 if tight else 9))
            right = min(len(probs),b+(0 if tight else 2))
            clip = wave[left*FRAME:right*FRAME]
            if np.std(clip)<.001:
                continue
            q = measure(bank.vad,clip)
            if q['peak']<.4 or q['coverage']<.12:
                continue
            # A short reply can disprove a match to the lead, but cannot
            # establish a new identity. Never enroll this signal.
            if len(clip)<8000:
                continue
            voiced.append((a,b,left,right))
        if len(voiced)>2:
            # Bound verification and decoding without dropping later words.
            continue
        for a,b,left,right in voiced:
            v = bank.models.verify(wave[left*FRAME:right*FRAME])
            checks += 1
            rival = bank.rival(slot,v)
            own = float(known[i].vector()@v) if i in known else None
            if (rival>=.26 and (own is None or own<rival+.06)) or (
                    own is not None and own<-.16):
                veto += 1
                continue
            keep.append([a,b,left,right])
        if keep:
            output[i,-len(current):] = wave
            chunks[name] = keep
    # Do not pair an unmodified residual with a new cut taken from
    # the same samples: that would send one player's words to both ASRs.
    for i in others:
        name = chr(65+slots[i])
        if name in stats['tseResidual'] and name not in chunks:
            ticks = np.flatnonzero(probs[:,i]>.5)
            if any(right>ticks[0]-4 and left<=ticks[-1] for group in chunks.values()
                   for _,_,left,right in group):
                output,chunks = result,{}
    return output,dict(tseStage2='spectral' if learned else 'temporal',
                       tseLead=chr(65+slots[lead]),tseChunks=chunks,
                       tseRechecks=checks,tseVeto=veto,
                       tseStageMs=round((time.perf_counter()-start)*1000))
