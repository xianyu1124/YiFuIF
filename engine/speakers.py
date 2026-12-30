"""Optional local speaker turns. No persistent voice profiles or external code.

Nemotron 3 ONNX graph contract: NealCaren/Nemotron-3-Diarization-ONNX.
Cache scoring follows NVIDIA's streaming configuration and the Transformers
Nemotron3DiarizationSpeakerCache algorithm. See NOTICE.md for references.
Cache algorithm: Copyright 2026 The HuggingFace Inc. team, Apache-2.0.
Adapted here to NumPy with ONNX inference and an in-memory FIFO.
"""
from collections import deque
import queue

import numpy as np

import model_store
from model_store import UserError
from stream_translator_gpt.common import FRAME_DURATION, SAMPLES_PER_FRAME, StreamGap, TranslationTask

MODEL = 'nemotron3'
SLOTS = 8
# 10 encoder frames (800 ms) on a 32 ms capture boundary, 320 ms lookahead.
BLOCK = 25
RIGHT = 10
STRIDE = 1280
IDLE = object()


def retry_japanese(task, language, raw):
    """A short cut through overlapping voices can trigger a stock Whisper outro.

    Add silence only to a rejected decode, never borrow another speaker's audio.
    The caller applies the same filters again, without changing timestamps.
    """
    if (language == 'ja' and getattr(task, 'overlap', False) and task.speaker != '?'
            and raw.strip() and not task.transcript and len(task.audio) < 32000):
        return np.pad(task.audio, (4000, 5120))
    return None


def model_path(cfg):
    path = model_store.folder(dict(cfg, mode=MODEL))
    files = model_store.CATALOG[MODEL]['files']
    if not all(model_store.verified(path / name, *spec) for name, spec in files.items()):
        raise UserError('请在「语音识别」下载或修复 Nemotron 3 说话人模型')
    return path


class Memory:
    """Keep recent frames in order, then retain strong examples of each voice."""
    def __init__(self, silence):
        self.silence = silence
        self.history = np.empty((0, 512), np.float32)
        self.fifo = self.history
        self.stored = None

    def update(self, samples, activity):
        self.fifo = np.concatenate((self.fifo, samples))
        if len(self.fifo) <= 264:
            return
        n = max(222, len(self.fifo) - 264)
        old = len(self.history)
        self.history = np.concatenate((self.history, self.fifo[:n]))
        self.fifo = self.fifo[n:].copy()
        if len(self.history) <= 264:
            return
        pooled = activity[:(old+n)*8].reshape(-1, 8, SLOTS).mean(axis=1)
        if self.stored is not None:
            pooled[:old] = self.stored
        # Favor single-talker frames. Preserve arrival order within each slot.
        quiet = np.log(np.maximum(1 - pooled, .25))
        rank = np.log(np.maximum(pooled, .25)) - quiet + quiet.sum(axis=1, keepdims=True) + np.log(2.)
        rank[pooled <= .5] = -np.inf
        rank[(rank <= 0) & ((rank > 0).sum(axis=0) >= 16)] = -np.inf
        rank[264:] += .05
        for count, boost in ((24, np.log(4.)), (48, np.log(2.))):
            best = np.argpartition(-rank, count, axis=0)[:count]
            rank[best, np.arange(SLOTS)] += boost
        # Reserve one silence embedding per speaker, use it for empty slots too.
        flat = np.c_[rank.T, np.full(SLOTS, np.inf)].ravel()
        take = np.argpartition(-flat, 264)[:264]
        take[flat[take] == -np.inf] = len(flat) - 1
        idx = np.sort(take) % (len(pooled) + 1)
        self.history = np.vstack((self.history, self.silence))[idx]
        self.stored = np.vstack((pooled, np.zeros(SLOTS, np.float32)))[idx]


class Nemotron:
    def __init__(self, path):
        import onnxruntime as ort
        options = ort.SessionOptions()
        options.intra_op_num_threads = 3
        options.add_session_config_entry('session.intra_op.allow_spinning', '0')
        def load(name):
            return ort.InferenceSession(str(path / name), options, providers=['CPUExecutionProvider'])
        self.embed = load('embed.onnx')
        self.step = load('step_int8.onnx')
        self.mel = np.fromfile(path / 'mel_filters.bin', '<f4').reshape(128, 257)
        self.window = np.pad(np.hanning(400).astype(np.float32), 56)
        self.memory = Memory(np.fromfile(path / 'silence_embeds.bin', '<f4'))
        self.left = np.zeros(257, np.float32)

    def infer(self, audio, commit):
        # Retain pre-emphasis and the centered FFT's left context across blocks.
        x = np.concatenate((self.left, audio, np.zeros(256, np.float32)))
        self.left = x[commit:commit+257].copy()
        emphasized = x[1:] - .97 * x[:-1]
        frames = np.lib.stride_tricks.sliding_window_view(emphasized, 512)[::160][:-1]
        power = np.abs(np.fft.rfft(frames * self.window)) ** 2
        features = np.log(power @ self.mel.T + 2**-24).astype(np.float32)
        # The multilingual ASR encoder uses the same 128-bin log-mel input.
        self.features = features
        new = self.embed.run(None, {'features': features[None]})[0][0]
        mem = self.memory
        joined = np.concatenate((mem.history, mem.fifo, new))
        logits = self.step.run(None, {'embeds': joined[None]})[0][0]
        probs = 1 / (1 + np.exp(-np.clip(logits, -50, 50)))
        start = (len(joined) - len(new)) * 8
        mem.update(new[:(commit + STRIDE - 1)//STRIDE], probs)
        return probs[start:]

    def residual_activity(self, pcm):
        """Re-use both ONNX sessions without touching the stream's FIFO or lookahead.

        A completed turn fits into one offline encoder block. Supply silence
        for right context, never real frames from the next turn.
        """
        n,tail = divmod(len(pcm), SAMPLES_PER_FRAME)
        if tail or not 0<n<=250 or not np.isfinite(pcm).all():
            raise ValueError('Invalid residual window')
        import copy
        worker = copy.copy(self)
        worker.memory = Memory(self.memory.silence)
        worker.left = np.zeros_like(self.left)
        x = pcm * (.8/max(.001,np.max(np.abs(pcm))))
        probs = worker.infer(np.pad(x,(0,RIGHT*SAMPLES_PER_FRAME)),len(pcm))
        frames = np.array([probs[i*32//10:(i+1)*32//10].mean(0) for i in range(n)])
        if frames.shape!=(n,SLOTS) or not np.isfinite(frames).all():
            raise ValueError('Invalid residual activity')
        return frames

    def packets(self, frames, timeout):
        """Return each input frame once, with its original capture timestamp."""
        for batch, probs in self.batches(frames, timeout):
            if batch is None:
                yield None, probs, None, None
                continue
            # Average activity over the current and next four capture frames.
            for i, (stamp, pcm) in enumerate(batch):
                a, b = i * 32 // 10, (i + 1) * 32 // 10
                yield stamp, pcm, probs[a:b].mean(0), probs[a:b+13].mean(0)

    def batches(self, frames, timeout):
        """The uncommitted lookahead stays in the queue for the next block."""
        pending = deque()
        while True:
            try:
                item = frames.get(timeout=timeout)
            except queue.Empty:
                item = IDLE
            boundary = (item is None or item is IDLE or isinstance(item, Exception)
                        or isinstance(item[1], StreamGap))
            if not boundary:
                pending.append(item)
                if len(pending) < BLOCK + RIGHT:
                    continue
            if pending:
                n = len(pending) if boundary else BLOCK
                raw = np.concatenate([pcm for _, pcm in pending])
                try:
                    probs = self.infer(raw, n * SAMPLES_PER_FRAME)
                except Exception as exc:
                    raise UserError('多人识别失败，请校验 Nemotron 3 模型或关闭多人模式') from exc
                yield [pending.popleft() for _ in range(n)], probs
            if boundary:
                if isinstance(item, Exception):
                    raise item
                self.left.fill(0)
                if item is None:
                    return
                yield None, IDLE if item is IDLE else item[1]


def leading_voice(activity, future, current):
    # packets() already checks a window of five frames. Requiring another
    # full window of uninterrupted dominance loses brief replies in a mix.
    best = int(future.argmax())
    if future[best] >= .52 and activity[best] >= .4 and (
            current is None or future[best] > future[current] + .22):
        return best
    return current


def split(frames, tasks, pace, slicer, on_speech, timeout, model, ready, notify, seq_gen=None, on_eof=None,
          separator=None):
    """Cut on a stable change of voice BEFORE ASR, translation and glossary use."""
    seq = 0
    current = stamp = None
    votes = np.zeros(SLOTS)
    overlap = 0
    first = True

    def finish():
        nonlocal seq, overlap
        if slicer.speech_count >= 3:
            task = TranslationTask(*slicer.slice())
            task.final_frame_ns = stamp
            task.speaker = chr(65 + int(votes.argmax())) if votes.max() >= 1.5 else '?'
            task.overlap = overlap >= 5
            rows = separator.route(task) if separator else [task]
            for row in rows:
                row.seq = seq_gen() if seq_gen else seq
                tasks.put(row)
                seq += 1
            if len(rows) > 1:
                slicer.prefix_audio_buffer.clear()
        elif slicer.audio_buffer:
            slicer.slice()
        votes.fill(0)
        overlap = 0

    try:
        for timestamp, audio, activity, future in model.packets(frames, timeout):
            if first and timestamp is not None:
                notify('inputReady', frames=True)
                first = False
            if audio is IDLE or isinstance(audio, StreamGap):
                finish()
                if separator:
                    separator.reset()
                current = None
                slicer.prefix_audio_buffer.clear()
                slicer.vad.reset_states()
                if isinstance(audio, StreamGap):
                    slicer.counter += round(audio.seconds / FRAME_DURATION)
                    slicer.last_slice_second = slicer.counter * FRAME_DURATION
                continue
            best = leading_voice(activity, future, current)
            if best != current:
                # Let a confirmed interruption finish with its surrounding
                # speech. The normal VAD / maximum length still bounds it.
                together = separator and (overlap >= 5 or (activity > .5).sum() >= 2)
                if current is not None and best != current and not together:
                    finish()
                    # Never prepend the last speaker's words to the new turn.
                    slicer.prefix_audio_buffer.clear()
                current = best
            stamp = timestamp
            if separator:
                separator.append(timestamp, audio, activity)
            slicer.put(audio)
            if slicer.speech_count:
                votes += activity
                overlap += int((activity > .5).sum() > 1)
            else:
                votes.fill(0)
                overlap = 0
            if on_speech and slicer.speech_count >= 3:
                notify('speechReady')
                on_speech()
                on_speech = None
            if ready(slicer, pace):
                finish()
            if slicer.counter % 9375 == 0:
                slicer.vad.reset_states()
        finish()
        if separator:
            separator.reset()
        if on_eof:
            on_eof()
        else:
            tasks.put(None)
    except Exception as exc:
        if separator:
            separator.reset()
        # Preserve the original input error (e.g. a disconnected device).
        tasks.put(exc)
