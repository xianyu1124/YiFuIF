"""Live-only hints. Final recognition always owns the transcript and its history."""
from collections import deque
import re
import threading
import time
import unicodedata


# Keep Latin words together. A combining mark never starts a new visible tail.
_WORD = re.compile(r"[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*|.", re.S)
_END = re.compile(r'[。！？!?]+[」』”’"\)]*|(?<!\d)\.(?=\s)')
_ABBREVIATION = re.compile(r"(?:\b(?:mr|mrs|ms|dr|prof|st|vs|etc)|\b[A-Za-z])\.$", re.I)


def _safe_end(text, stop):
    if stop >= len(text):
        return stop
    while stop and (unicodedata.category(text[stop]).startswith('M')
                    or text[stop] in '\u200d\ufe0f' or text[stop-1] == '\u200d'):
        stop -= 1
    if stop and text[stop-1].isascii() and text[stop-1].isalnum() and text[stop].isascii() and text[stop].isalnum():
        while stop and text[stop-1].isascii() and text[stop-1].isalnum():
            stop -= 1
    return stop


class DraftLine:
    """Confirm only literal agreement. Never splice a conflicting guess onto old words."""
    def __init__(self, seq):
        self.seq = seq
        self.samples = deque(maxlen=3)
        self.fixed = ''
        self.preview = ''
        self.source = ''
        self.requested = ''
        self.event = None
        self.closed = False
        self.lock = threading.Lock()

    def observe(self, text):
        self.samples.append(text)
        if not text.startswith(self.fixed):
            return self.fixed
        if len(self.samples) == 3:
            end = min(map(len, self.samples))
            for pos in range(len(self.fixed), end):
                if any(s[pos] != text[pos] for s in self.samples):
                    end = pos
                    break
            if end == len(text) and any(len(s) > end for s in self.samples):
                end = max(0, end - 1)
            if not all(s == text for s in self.samples):
                # A growing word and the last two unspaced characters can still change.
                tokens = list(_WORD.finditer(text, 0, end))
                if tokens:
                    keep = 1 if tokens[-1][0].isascii() else 2
                    end = tokens[max(0, len(tokens)-keep)].start()
            end = _safe_end(text, end)
            if end > len(self.fixed):
                self.fixed = text[:end]
        return text

    def sentence(self):
        # A trailing period may be an abbreviation. Require later stable speech.
        for m in reversed(list(_END.finditer(self.fixed))):
            part = self.fixed[:m.end()].strip()
            if (len(part) >= 4 and not _ABBREVIATION.search(part)
                    and any(c.isalnum() for c in self.fixed[m.end():])):
                return part
        return ''

    def update(self, text, cost, speaker, emit, early):
        with self.lock:
            shown = self.observe(text)
            if not shown:
                return ''
            event = dict(seq=self.seq, a=shown, draft=True, stableChars=len(self.fixed))
            if speaker:
                event['speaker'] = speaker
            if self.preview:
                event['b'] = self.preview
            if self.event != event:
                self.event = event
                emit('partial', latencyMs=cost, **event)
            if early and not self.requested:
                sentence = self.sentence()
                if len(sentence) > len(self.source):
                    self.requested = sentence
                    return sentence
            return ''

    def translate(self, render, emit, stamp, skip):
        # Speculation is local only, ordered on the existing translator's one thread.
        with self.lock:
            if self.closed or skip():
                self.requested = ''
                return
            part = self.requested[len(self.source):].strip()
        try:
            translated = ' '.join(render(part).split())
        except Exception:
            translated = ''
        with self.lock:
            requested, self.requested = self.requested, ''
            if self.closed or not translated or len(self.preview)+len(translated)+1 > 8192:
                return
            self.source = requested
            gap = ''
            if self.preview:
                if translated[0].isascii():
                    gap = ' '
                elif self.preview[-1] not in '。！？!?.,，、：；':
                    gap = '。'
            self.preview = self.event['b'] = self.preview+gap+translated
            emit('partial', latencyMs=max(0, (time.monotonic_ns()-stamp)//1_000_000), **self.event)

    def close(self, final=''):
        with self.lock:
            self.closed = True
            if final.startswith(self.source) and self.preview:
                return self.preview
            return ''


class PreviewBudget:
    """A slow decoder or a growing queue should spend its next slot on a final."""
    def __init__(self, quiet):
        self.floor = 1.8 if quiet else .50
        self.interval = max(.65, self.floor)
        self.until = 0.
        self.backoff = 8
        self.busy = False

    def ready(self):
        return not self.busy and time.monotonic() >= self.until

    def finished(self, cost_ms):
        self.interval = min(2.4, max(self.floor, cost_ms * .004))
        if cost_ms > 650:
            self.until = time.monotonic() + self.backoff
            self.backoff = min(120, self.backoff*2)
        else:
            self.backoff = 8
            self.until = 0.
        self.busy = False


class PauseHistory:
    """Remember original timestamps and VAD decisions, without running VAD twice."""
    def __init__(self, slicer, duration):
        self.frame = duration
        self.window = max(4, min(int(1.25/duration), int(slicer.max_audio_length*.25/duration)))
        self.recent = deque(maxlen=max(self.window+2, int(2.5/duration)))

    def add(self, slicer, stamp):
        self.recent.append((stamp, bool(slicer.speech_count and not slicer.continuous_no_speech_count)))

    def cut(self, slicer, stamp, capped, handoff=0):
        length = len(slicer.audio_buffer)
        frames = list(self.recent)[-min(length, len(self.recent) if handoff else self.window+2):]
        back = handoff
        if not back and capped and len(frames) >= 5 and slicer.speech_count >= 6 and frames[-1][1]:
            # Prefer the end of a pause, leaving at least three voiced frames
            # on either side. Do not cut on a single spurious VAD drop.
            for n in range(3, len(frames)-1):
                if not frames[-n-1][1] and not frames[-n-2][1]:
                    back = n
                    break
            if not back and len(frames) >= 8:
                import numpy as np
                energy = np.array([float(np.dot(f, f)) for f in slicer.audio_buffer[-len(frames):]])
                smooth = (energy[:-2]+energy[1:-1]+energy[2:])/3
                low = int(np.argmin(smooth[:-2]))
                if smooth[low] < .08 * np.median(energy):
                    back = len(frames)-low-2
        if back:
            voice = sum(v for _, v in frames[-back:])
            if (back >= len(frames) or voice < 3 or slicer.speech_count-voice < 3
                    or (length-back)*self.frame < slicer.min_audio_length):
                if handoff:
                    return None
                back = 0
        self.recent.clear()
        if not back:
            return (*slicer.slice(), stamp)
        tail = slicer.audio_buffer[-back:]
        del slicer.audio_buffer[-back:]
        slicer.counter -= back
        audio, times = slicer.slice()
        if handoff:
            slicer.prefix_audio_buffer.clear()
        slicer.counter += back
        slicer.audio_buffer.extend(tail)
        slicer.speech_count = voice
        slicer.no_speech_count = back-voice
        slicer.continuous_no_speech_count = next(i for i, (_, v) in enumerate(reversed(frames)) if v)
        self.recent.extend(frames[-back:])
        return audio, times, frames[-back-1][0]


class AsyncLabels:
    """A bounded second reader for the optional, low-latency label-only mode."""
    def __init__(self, model, emit):
        from queue import Queue
        self.emit = emit
        self.frames = Queue(125)
        self.samples = deque(maxlen=2200)  # Covers the maximum manual chunk (60 s).
        self.turns = deque(maxlen=16)
        self.number = 0
        self.done = False
        self.changed = threading.Condition()
        threading.Thread(target=self._read, args=(model,), daemon=True).start()

    def _stop(self, message=None):
        with self.changed:
            self.done = True
            self.changed.notify_all()
        if message:
            self.emit('diagnostic', text=message)

    def _read(self, model):
        from speakers import leading_voice
        owner = None
        try:
            for number, _, scores, future in model.packets(self.frames, .45):
                if self.done:
                    return
                if number is None:
                    owner = None
                    continue
                best = leading_voice(scores, future, owner)
                with self.changed:
                    self.samples.append((number, scores))
                    if owner is not None and best != owner:
                        self.turns.append(number-1)
                    owner = best
                    self.changed.notify_all()
        except Exception:
            self._stop('说话人分析不可用，继续识别和翻译')
        finally:
            self._stop()

    def feed(self, frame):
        from queue import Full
        from stream_translator_gpt.common import StreamGap
        if self.done:
            return
        if frame is not None and not isinstance(frame, StreamGap):
            self.number += 1
        try:
            self.frames.put_nowait(None if frame is None else (self.number, frame))
        except Full:
            self._stop('说话人分析积压，已停用标签并保留字幕')

    def attach(self, task, length, retained):
        end = self.number-retained
        task.label_range = (end-length+1, end)
        task.speaker = '?'

    def handoff(self, length):
        # Never wait for the model. Only use a confirmed turn still inside
        # the uncommitted audio; the rest belongs to the next utterance.
        with self.changed:
            while self.turns:
                back = self.number-self.turns.popleft()
                if 0 < back < length:
                    return back
        return 0

    def available(self, task):
        with self.changed:
            return self.done or bool(self.samples and self.samples[-1][0] >= task.label_range[1])

    def resolve(self, task, deadline):
        import numpy as np
        start, end = task.label_range
        with self.changed:
            while not self.done and (not self.samples or self.samples[-1][0] < end):
                remaining = deadline-time.monotonic()
                if remaining <= 0:
                    return
                self.changed.wait(remaining)
            if not self.samples or self.samples[0][0] > start or self.samples[-1][0] < end:
                return
            scores = [v for i,v in reversed(self.samples) if start <= i <= end]
        if not scores:
            return
        active = np.array(scores)
        votes = np.where(active >= .5, active, 0.).sum(axis=0)
        order = np.argsort(votes)
        top, second = votes[order[-1]], votes[order[-2]]
        task.overlap = int(((active >= .5).sum(axis=1) >= 2).sum()) >= 5
        if top >= 2 and top > second * 1.5 and top-second >= 1.5:
            task.speaker = chr(65+int(order[-1]))
