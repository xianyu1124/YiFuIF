"""Opt-in, per-input session recording. The capture thread never does disk I/O."""
from pathlib import Path
import queue
import shutil
import struct
import threading

RATE = 16000
BLOCK = 256
SAMPLES = 505
RESERVE = 256 * 1024 * 1024


def header(samples, size):
    # Windows IMA ADPCM. Publish only complete blocks, including during capture.
    return struct.pack('<4sI4s4sIHHIIHHHH4sII4sI', b'RIFF', size + 52, b'WAVE',
                       b'fmt ', 20, 17, 1, RATE, RATE * BLOCK // SAMPLES,
                       BLOCK, 4, 2, SAMPLES, b'fact', 4, samples, b'data', size)


class Session:
    """Coordinate both writers and acknowledge stop only after both files close."""
    def __init__(self, base, emit, scoped):
        self.base = base
        self.emit = emit
        self.gate = threading.Event() if scoped else None
        self.stop = threading.Event()
        self.lock = threading.Lock()
        self.pending = set()
        self.writers = []

    def attach(self, lane):
        with self.lock:
            if self.stop.is_set():
                return None
            try:
                writer = Recorder(self.base, lane, self.stop, self._report)
                writer.gate = self.gate
                self.pending.add(lane)
                self.writers.append(writer)
                return writer
            except Exception:
                self.stop.set()
                self.emit('recordStatus', lane=lane, state='write', ms=0, finished=not self.pending)

    def _report(self, kind, **event):
        with self.lock:
            if event['state'] != 'writing':
                self.pending.discard(event['lane'])
            self.emit(kind, **event, finished=not self.pending)

    def ready(self, isolated):
        if self.gate is None:
            return
        if isolated:
            self.gate.set()
        else:
            with self.lock:
                self.stop.set()
                self.emit('recordStatus', lane='main', state='fallback', ms=0, finished=not self.pending)

    def end(self):
        with self.lock:
            self.stop.set()
            if not self.pending:
                self.emit('recordStatus', lane='main', state='saved', ms=0, finished=True)

    def finish(self):
        for writer in self.writers:
            writer.finish()


class Recorder:
    def __init__(self, base, lane, stop, emit):
        self.lane = lane
        self.path = Path(base + ('.mic.wav' if lane == 'mic' else '.audio.wav'))
        self.emit = emit
        self.stop = stop
        self.gate = None
        self.queue = queue.Queue(128)
        self.eof = threading.Event()
        self.reason = ''
        self.samples = 0
        self.thread = threading.Thread(target=self._run, daemon=True, name='WAV-' + lane)
        self.thread.start()

    def feed(self, data):
        if self.eof.is_set() or self.stop.is_set():
            return
        if data is None or isinstance(data, Exception):
            self.eof.set()
            return
        try:
            # The input getters pass immutable views or fresh arrays, never
            # reusing the buffer. Copy only the current 32 ms of a larger view.
            self.queue.put_nowait(data.copy() if hasattr(data, 'dtype') else data)
        except queue.Full:
            self.reason = 'slow'
            self.eof.set()

    def finish(self):
        self.eof.set()
        self.thread.join(timeout=1)

    def _status(self, state):
        self.emit('recordStatus', lane=self.lane, state=state, ms=self.samples // 16)

    def _run(self):
        try:
            self._write()
        except Exception:
            self.reason = 'write'
        finally:
            self.eof.set()
            if self.reason:
                self.stop.set()
            self._status(self.reason or 'saved')

    def _write(self):
        import av
        import numpy as np
        from stream_translator_gpt.common import StreamGap

        codec = av.CodecContext.create('adpcm_ima_wav', 'w')
        codec.sample_rate = RATE
        codec.layout = 'mono'
        codec.format = 's16p'
        codec.options = {'block_size': str(BLOCK)}
        codec.open()
        if codec.frame_size != SAMPLES:
            raise ValueError('Unsupported block size')
        block = np.zeros(SAMPLES, dtype='<i2')
        used = size = check = report = 0
        out = None

        def commit(n):
            nonlocal out, size, check, report
            if self.samples + n > 0xffffffff:
                self.reason = 'limit'
                return False
            if self.samples >= check:
                if shutil.disk_usage(self.path.parent).free <= RESERVE:
                    self.reason = 'space'
                    return False
                check = self.samples + 5 * RATE
            if out is None:
                out = self.path.open('xb', buffering=0)
            frame = av.AudioFrame.from_ndarray(block.reshape(1, -1), format='s16p', layout='mono')
            frame.sample_rate = RATE
            packet, = codec.encode(frame)
            raw = bytes(packet)
            out.seek(60 + size)
            if len(raw) != BLOCK or out.write(raw) != BLOCK:
                raise OSError('Incomplete audio block')
            size += BLOCK
            out.seek(0)
            if out.write(header(self.samples + n, size)) != 60:
                raise OSError('Incomplete WAV header')
            self.samples += n
            if self.samples >= report:
                self._status('writing')
                report = self.samples + RATE
            return True

        try:
            while True:
                try:
                    data = self.queue.get(timeout=0 if self.eof.is_set() else .08)
                except queue.Empty:
                    if self.eof.is_set() or self.stop.is_set():
                        break
                    continue
                if self.gate is not None:
                    # Wait for the process capture header before saving either
                    # track. Never record fallback whole-device audio.
                    while not self.gate.wait(.05):
                        if self.stop.is_set() or self.eof.is_set():
                            return
                gap = isinstance(data, StreamGap)
                if gap:
                    # Same quantization as split_audio. Keep reconnects seekable
                    # without allocating a gap-sized float array.
                    count = max(0, round(data.seconds / .032)) * 512
                else:
                    pcm = (np.clip(data, -1, 1) * 32767).astype('<i2').reshape(-1)
                    count = len(pcm)
                pos = 0
                while pos < count:
                    n = min(SAMPLES - used, count - pos)
                    block[used:used + n] = 0 if gap else pcm[pos:pos + n]
                    pos += n
                    used += n
                    if used == SAMPLES:
                        if not commit(used):
                            return
                        used = 0
            if used:
                block[used:] = 0
                commit(used)
        finally:
            if out is not None:
                out.close()
