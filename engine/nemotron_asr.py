"""Opt-in streaming RNNT for speaker-tagged live captions. See NOTICE.md."""

import json
from collections import deque

import numpy as np

import model_store
from model_store import UserError
from stream_translator_gpt.common import FRAME_DURATION, StreamGap, TranslationTask

MODEL = 'nemotron35'
STEP = 32   # 320 ms in 10 ms mel frames
LEFT = 9    # pre-encoder context
SILENCE = np.float32(np.log(2**-24))


def load(cfg):
    path = model_store.folder(dict(cfg, mode=MODEL))
    files = model_store.CATALOG[MODEL]['files']
    if not all(model_store.verified(path / name, *spec) for name, spec in files.items()):
        raise UserError('请下载或修复 Nemotron 3.5 ASR 模型')
    try:
        return Network(path)
    except Exception as exc:
        raise UserError('Nemotron 3.5 ASR 加载失败，请校验模型或切回 Whisper') from exc


class Network:
    """Model sessions shared across streams. All state lives in individual Track instances."""
    def __init__(self, path):
        import onnxruntime as ort

        def graph(name, threads):
            opts = ort.SessionOptions()
            opts.intra_op_num_threads = threads
            opts.add_session_config_entry('session.intra_op.allow_spinning', '0')
            session = ort.InferenceSession(str(path / (name+'.int8.onnx')), opts,
                                           providers=['CPUExecutionProvider'])
            keys = [v.name for v in session.get_inputs()]
            def forward(*inputs):
                try:
                    return session.run(None, dict(zip(keys, inputs, strict=True)))
                except Exception as exc:
                    raise UserError('Nemotron 3.5 ASR 识别失败，请校验模型或切回 Whisper') from exc
            return session, forward

        enc, self.encoder = graph('encoder', 4)
        _, self.decoder = graph('decoder', 1)
        _, self.joiner = graph('joiner', 1)
        meta = enc.get_modelmeta().custom_metadata_map
        self.prompts = json.loads(meta['prompt_dictionary'])
        self.tokens = [line.rsplit(' ', 1)[0] for line in
                       (path / 'tokens.txt').read_text('utf8').splitlines()]
        self.blank = int(meta['vocab_size'])
        if (int(meta['chunk_shift']) != STEP or int(meta['window_size']) != LEFT+STEP
                or len(self.tokens) != self.blank+1 or self.tokens[-1] != '<blk>'):
            raise ValueError('Invalid streaming model metadata')

    def predict(self, token, states):
        out, _, h, c = self.decoder(np.array([[token]], np.int32), np.ones(1, np.int32), *states)
        return out, (h,c)


class Track:
    def __init__(self, network, language):
        self.net = network
        self.prompt = np.array([network.prompts[{'ja':'ja-JP', 'en':'en-US'}[language]]], np.int64)
        self.context = np.full((LEFT,128), SILENCE, np.float32)
        self.cache = (np.zeros((1,24,56,1024), np.float32), np.zeros((1,24,1024,8), np.float32),
                      np.zeros(1,np.int64))
        self.pred, self.states = network.predict(network.blank, [np.zeros((2,1,640),np.float32)]*2)

    def advance(self, features):
        block = np.vstack((self.context, features))
        self.context = block[-LEFT:].copy()
        encoded, length, *self.cache = self.net.encoder(
            np.ascontiguousarray(block.T[None]), np.array([len(block)], np.int64),
            *self.cache, self.prompt)
        tokens = []
        for i in range(min(encoded.shape[2], int(length[0]))):
            vector = np.ascontiguousarray(encoded[:,:,i:i+1])
            for _ in range(10):
                index = int(self.net.joiner(vector, self.pred)[0].argmax())
                if index == self.net.blank:
                    break
                token = self.net.tokens[index]
                if not token.startswith('<'):
                    tokens.append(token)
                self.pred, self.states = self.net.predict(index, self.states)
        return ''.join(tokens).replace('▁', ' ')


class Utterance:
    """An activity-gated RNNT stream. Never pass another person's solo frames."""
    def __init__(self, track, start, speaker):
        self.track = track
        self.start = start
        self.speaker = speaker
        self.mels = np.full((STEP,128), SILENCE, np.float32)
        self.offset = self.quiet = self.voiced = self.overlap = 0
        self.words = []
        self.replay = []

    def feed(self, mels, end, stamp, shared):
        if mels is not None:
            self.quiet = 0
            self.voiced += 1
            self.overlap += int(shared)
            self.end, self.stamp = end, stamp
            self.mels[self.offset:self.offset+len(mels)] = mels
        else:
            self.quiet += 1
        self.offset += 8
        if self.offset == STEP:
            self.decode()

    def decode(self):
        self.words.append(self.track.advance(self.mels))
        self.mels.fill(SILENCE)
        self.offset = 0

    def finish(self):
        if self.offset:
            self.decode()
        if self.quiet < 4:
            self.decode()
        text = ''.join(self.words).strip()
        if not text or self.voiced < 2:
            return
        task = TranslationTask(None, (self.start, self.end))
        task.final_frame_ns = self.stamp
        task.speaker = chr(65+self.speaker)
        task.overlap = self.overlap >= 2
        task.transcript = text
        if self.replay:
            import review as cue_review
            cue_review.capture(task, np.concatenate(self.replay)[:round((self.end-self.start)*16000)])
        return task


def turns(frames, timeout, diarizer, network, cfg, on_speech, emit, review=None):
    """Mask 80 ms feature groups independently. Two or more masks can be on.

    This is a local adaptation of the NeMo masked ASR method, not source
    separation: overlapping frames still contain the original mixture.
    """
    pace = cfg['pace']
    pause, limit = {'fast':(.24,3.), 'normal':(.4,5.), 'long':(.64,8.),
                    'manual':(cfg.get('silence',.4),cfg.get('maxAudio',5.))}[pace]
    tracks = {}
    caches = {}
    recent = deque(maxlen=16)
    clock = 0.
    first = True

    def finish(index):
        task = tracks.pop(index).finish()
        if task:
            # Suppress a duplicate only if the same words were decoded over
            # almost the same interval. Repeated replies in sequence survive.
            a,b = task.time_range
            key = ''.join(c for c in task.transcript.casefold() if c.isalnum())
            if len(key) >= 2 and any(k == key and s != index and
                    min(b,y)-max(a,x) >= .7*max(b-a,y-x) for k,s,x,y in recent):
                return
            recent.append((key,index,a,b))
            yield task

    for batch, probs in diarizer.batches(frames, timeout):
        if batch is None:
            for k in list(tracks):
                yield from finish(k)
            recent.clear()
            caches.clear()
            if isinstance(probs, StreamGap):
                clock += probs.seconds
            continue
        if first:
            emit('inputReady', frames=True)
            first = False
        duration = len(batch)*FRAME_DURATION
        raw = np.concatenate([pcm for _,pcm in batch]) if review and review.audio else None
        count = min(len(diarizer.features), int(round(duration*100, 5)))
        for a in range(0, count, 8):
            b = min(a+8,count)
            active = probs[a:b].mean(0) > .5
            shared = active.sum() > 1
            stamp = batch[min((b*10-1)//32,len(batch)-1)][0]
            if active.any() and on_speech:
                emit('speechReady')
                on_speech()
                on_speech = None
            for i, speaking in enumerate(active):
                if i not in tracks:
                    if not speaking:
                        continue
                    # Gate inactive speakers without losing RNNT state on
                    # every short reply. At most eight live caches.
                    if i not in caches:
                        caches[i] = Track(network, cfg['from'])
                    tracks[i] = Utterance(caches[i], clock+a*.01, i)
                track = tracks[i]
                if raw is not None and track.replay is not None:
                    track.replay.append(raw[a*160:b*160])
                else:
                    track.replay = None
                end = clock+b*.01
                track.feed(diarizer.features[a:b] if speaking else None, end, stamp, shared)
                if track.quiet*.08 >= pause or end-track.start >= limit:
                    yield from finish(i)
        clock += duration
    for k in list(tracks):
        yield from finish(k)


def split(frames, tasks, timeout, diarizer, network, cfg, on_speech, emit, review=None):
    try:
        for seq, task in enumerate(turns(frames, timeout, diarizer, network, cfg, on_speech, emit, review)):
            task.seq = seq
            tasks.put(task)
        tasks.put(None)
    except Exception as exc:
        tasks.put(exc)
