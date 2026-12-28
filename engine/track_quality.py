"""Local checks for a single Trelis turn. No reference text or saved samples."""
import numpy as np

from stream_translator_gpt.common import SAMPLES_PER_FRAME


def measure(vad, pcm):
    # Do not let the first voice's Silero state leak into the next one.
    vad.reset_states()
    frames = pcm.reshape(-1, SAMPLES_PER_FRAME)
    speech = np.asarray([vad.get_speech_prob(x) for x in frames])
    if not np.isfinite(speech).all():
        raise ValueError('Invalid VAD output')
    return dict(level=float(np.std(pcm)), peak=float(speech.max()),
                coverage=float((speech >= .35).mean()))


def duplicate(weak, strong):
    """Reject only a nearly complete, time-aligned copy. Polarity may differ."""
    i, x = weak
    j, y = strong
    start, end = max(i,j), min(i+len(x),j+len(y))
    if end-start < max(5*SAMPLES_PER_FRAME,.9*len(x)):
        return False
    a = x[start-i:end-i]
    b = y[start-j:end-j]
    a = a-a.mean()
    b = b-b.mean()
    denominator = np.linalg.norm(a)*np.linalg.norm(b)
    return abs(np.dot(a,b)) > .92*max(1e-10,denominator)


def inspect(vad, tracks):
    """Each entry is a sample offset and unpadded waveform in the same window."""
    stats = [measure(vad,x) for _,x in tracks]
    keep = []
    for i in sorted(range(len(stats)),key=lambda i:-stats[i]['level']):
        if any(duplicate(tracks[i],tracks[j]) for j in keep):
            stats[i]['duplicate'] = True
        else:
            keep.append(i)
    return stats


def reject(q):
    """One soft signal alone (especially a short answer) cannot veto speech."""
    if q.get('duplicate'):
        return 'bleed'
    weak = q['level'] < .002
    sparse = q['coverage'] < .1
    uncertain = q.get('logprob',0) < -1.
    silent = q.get('noSpeech',0)
    if q['peak'] < .35 and (weak or uncertain or silent > .5):
        return 'low-speech'
    if weak and (uncertain or silent > .5 or sparse):
        return 'low-level'
    if silent > .8 and (sparse or q.get('logprob',0) < -.6):
        return 'no-speech'
    # Long overlapping turns often include intentional pauses. Low coverage
    # alone must not erase a clear interjection inside such a turn.
    if q.get('cascade') and q.get('logprob',0)<-1.1 and (silent>.5 or q['peak']<.8):
        return 'unstable'
    if uncertain and sparse:
        return 'unstable'
    return None
