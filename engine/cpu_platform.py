"""Windows worker ABI and audio adapters for the native CPU editions."""
import hashlib
import json
import sysconfig
from functools import lru_cache

ARCH = {'win32':'x86', 'win-arm64':'arm64'}.get(sysconfig.get_platform(), 'x64')
CPU_ONLY = ARCH in ('arm64', 'x86')
FFMPEG = {'arm64':'ffmpeg-win-aarch64-*.exe', 'x86':'ffmpeg-win32-*.exe',
          'x64':'ffmpeg-win-x86_64-*.exe'}[ARCH]


def core_files(app, verify):
    """Check the packaged CPU libraries without trying to repair them from x64 wheels."""
    from gpu_runtime import local
    manifest = app/'engine/cpu-libraries.json'
    try:
        entries = json.loads(manifest.read_bytes())
        if not isinstance(entries, dict) or 'runtime/msvcp140.dll' not in entries:
            return [manifest.name]
        missing = []
        for rel, sha in entries.items():
            file = app/rel
            if not local(file) or not file.is_file():
                missing.append(file.name)
            elif verify:
                with file.open('rb') as f:
                    if hashlib.file_digest(f, 'sha256').hexdigest() != sha:
                        missing.append(file.name)
        return missing
    except (OSError, ValueError, TypeError):
        return [manifest.name]


@lru_cache(maxsize=12)
def _kernel(source, target):
    import numpy as np
    half = max(24, round(12 * source / target))
    cutoff = .9 * target / source
    kernel = np.sinc(cutoff * np.arange(-half, half+1)) * np.kaiser(2*half+1, 7.5)
    return (kernel / kernel.sum()).astype(np.float32)


def resample(samples, source, target, **kwargs):
    if not CPU_ONLY:
        import soxr
        return soxr.resample(samples, source, target, **kwargs)
    import numpy as np
    pcm = np.asarray(samples, dtype=np.float32)
    if not len(pcm) or source == target:
        return pcm
    if source > target:
        # Low-pass before decimation. Keep even the shortest final chunk in sync.
        kernel = _kernel(source, target)
        pcm = np.convolve(np.pad(pcm, len(kernel)//2, mode='edge'), kernel, 'valid')
        if source % target == 0:
            return pcm[::source//target].copy()
    x = np.arange(round(len(pcm)*target/source)) * (source/target)
    return np.interp(x, np.arange(len(pcm)), pcm).astype(np.float32)


def audio_endpoints():
    import soundcard as sc
    rows = {'system':[], 'mic':[]}
    devices = list(sc.all_microphones(include_loopback=True))
    for i, mic in enumerate(devices):
        kind = 'system' if mic.isloopback else 'mic'
        key = hashlib.sha256((kind + mic.id).encode('utf8')).hexdigest()
        rows[kind].append(dict(id=key, name=mic.name[:240], index=i))
    return rows, devices


class WasapiInput:
    """WASAPI via native CFFI on ARM64. Resolve endpoints on the capture thread."""
    def __init__(self, use_mic, interval, selected_device):
        # SoundCard initializes COM at import. Do that once on the owner thread,
        # before each audio thread initializes its own COM apartment.
        import soundcard
        self.kind = 'mic' if use_mic else 'system'
        self.interval = interval
        self.selected = selected_device

    def loop(self, output):
        import ctypes
        ole = ctypes.OleDLL('ole32', winmode=0x800)
        ole.CoInitializeEx(None, 0)
        try:
            self._read(output)
        finally:
            ole.CoUninitialize()

    def _read(self, output):
        import soundcard as sc
        import numpy as np
        from hardware import select_device
        from stream_translator_gpt.common import SAMPLE_RATE, SAMPLES_PER_FRAME
        if self.selected and self.selected != 'default':
            rows, mics = audio_endpoints()
            mic = mics[select_device(rows[self.kind], self.selected)]
        elif self.kind == 'mic':
            mic = sc.default_microphone()
        else:
            mic = sc.get_microphone(sc.default_speaker().id, include_loopback=True)
        if mic.isloopback != (self.kind == 'system'):
            raise RuntimeError('Audio endpoint changed')
        count = max(1, round(self.interval * SAMPLE_RATE / SAMPLES_PER_FRAME))
        with mic.recorder(samplerate=48000) as stream:
            if hasattr(self, 'on_ready'):
                self.on_ready()
            while True:
                frames = stream.record(numframes=count * SAMPLES_PER_FRAME * 3)
                mono = np.mean(frames, axis=1, dtype=np.float32)
                for chunk in resample(mono, 48000, SAMPLE_RATE).reshape(-1, SAMPLES_PER_FRAME):
                    output.put(chunk)
