"""Optional timing reference for local accompaniment. No recording, cache files or I/O URLs."""
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

RATE, HOP, SIZE = 16000, 512, 1024
WINDOW = np.hanning(SIZE).astype('f')
BINS = np.unique(np.geomspace(5, 467, 62).round().astype('i'))


def features(x):
    if len(x) < RATE*2 or not np.isfinite(x).all() or np.max(np.abs(x)) < .0001:
        return None
    # Limit FFT scratch space even for a long reference.
    frames = sliding_window_view(x, SIZE)[::HOP]
    bands = []
    for i in range(0, len(frames), 512):
        power = np.abs(np.fft.rfft(frames[i:i+512]*WINDOW, axis=1))**2
        bands.append(np.add.reduceat(power, BINS, axis=1)[:, :-1])
    m = np.log(np.maximum(np.concatenate(bands), 1e-7))
    trend = np.cumsum(np.pad(m, ((12,13),(0,0)),mode='edge'), axis=0, dtype='float64')
    m -= (trend[25:]-trend[:-25])/25
    m -= np.mean(m, axis=1, keepdims=True)
    m /= np.maximum(.5, np.linalg.norm(m, axis=1, keepdims=True))
    return np.ascontiguousarray(m.T, dtype='float32')


def read_reference(path):
    # Only explicit same-stem MP3s in the user's lyric folder are eligible.
    import av
    resample = av.AudioResampler(format='flt', layout='mono', rate=RATE)
    parts, samples = [], 0
    with path.open('rb') as data, av.open(data, format='mp3', options={'protocol_whitelist':'file'}) as media:
        for frame in media.decode(audio=0):
            for out in resample.resample(frame):
                samples += out.samples
                if samples > RATE*480:
                    return None
                parts.append(out.to_ndarray().ravel())
    return features(np.concatenate(parts)) if samples >= RATE*10 else None


class ReferenceBank:
    def __init__(self):
        self.entries = []
        self.checked = 0

    def add(self, song, lrc):
        if self.checked >= 3:
            return
        path = lrc.with_suffix('.mp3')
        try:
            if not path.is_file() or path.is_symlink() or path.stat().st_size > 32*1024*1024:
                return
            self.checked += 1
            ref = read_reference(path)
            if ref is not None:
                self.entries.append((song,ref))
        except Exception:
            # An unsupported local file must never disable matching by text.
            return

    def match(self, audio):
        if not self.entries or len(audio) < RATE*5:
            return None
        q = features(audio)
        if q is None:
            return None
        best = []
        for song, ref in self.entries:
            if ref.shape[1] < q.shape[1]:
                continue
            similarity = sum(np.correlate(r,t,mode='valid') for r,t in zip(ref,q))/q.shape[1]
            index = int(similarity.argmax())
            score = float(similarity[index])
            similarity[max(0,index-20):index+21] = -1
            best.append((score, float(similarity.max()), song, index))
        best.sort(key=lambda item: item[0], reverse=True)
        if not best:
            return None
        score, other, song, index = best[0]
        if score < .42 or score-other < .06 or len(best)>1 and score-best[1][0] < .08:
            return None
        return song, index*HOP/RATE
