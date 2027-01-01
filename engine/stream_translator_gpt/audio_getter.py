import io
import threading
import time
import platform
import queue
import sys

import subprocess
import os
import numpy as np
from cpu_platform import resample

from .common import SAMPLE_RATE, SAMPLES_PER_FRAME, LoopWorkerBase, INFO, WARNING


def _log_abnormal_process_exit(name, process):
    returncode = process.poll()
    if returncode not in (None, 0):
        raise RuntimeError(f'{name} exited with code {returncode}.')


def _read_ffmpeg_loop(ffmpeg_process, byte_size: int, put):
    while True:
        in_bytes = ffmpeg_process.stdout.read(byte_size)
        if not in_bytes:
            break
        if len(in_bytes) != byte_size:
            in_bytes = in_bytes.ljust(byte_size, b'\0')
        put(np.frombuffer(in_bytes, np.float32))


class StreamAudioGetter(LoopWorkerBase):

    def __init__(self, url: str, format: str, cookies: str, proxy: str, manifest_proxy_interval: float = 2.0) -> None:
        self.url = url
        self.format = format
        self.cookies = cookies
        self.proxy = proxy
        self.manifest_proxy_interval = manifest_proxy_interval
        self.ffmpeg_process = None
        self.byte_size = SAMPLES_PER_FRAME * 4

    def _exit_handler(self, signum, frame):
        if self.ffmpeg_process:
            self.ffmpeg_process.kill()
        sys.exit(0)

    def loop(self, output_queue: queue.SimpleQueue[np.ndarray]):
        from model_store import UserError
        from .stream_source import HINTS, StreamMonitor, run_yt_dlp
        from .common import FRAME_DURATION, StreamGap

        notify = getattr(self, 'notify', lambda text: None)
        delays = (1, 2, 4, 8, 16) if getattr(self, 'reconnect', True) else ()
        attempts = 0
        last_frame = resume = None
        while True:
            monitor = StreamMonitor(notify, recovering=last_frame is not None)
            monitor.resume = resume
            monitor.retrying = attempts > 0
            monitor.allow_retry = bool(delays)
            frames = 0
            stalled = False
            def read_audio(process):
                nonlocal frames, last_frame, attempts, stalled
                self.ffmpeg_process = process
                stop = threading.Event()
                tick = time.monotonic()

                def watch():
                    nonlocal stalled, tick
                    while not stop.wait(2):
                        if output_queue.full():
                            tick = time.monotonic()
                        elif time.monotonic() - tick >= (12 if monitor.quick_start and not frames else 30):
                            if not frames:
                                monitor.warn('等待首个音频分片超时')
                            stalled = True
                            process.kill()
                            return

                def put(audio):
                    nonlocal frames, last_frame, attempts, tick
                    # A killed decoder can release a final, padded partial read.
                    # It belongs to the old stream, not the end of the outage.
                    if stalled:
                        return
                    tick = time.monotonic()
                    if not frames and attempts:
                        if last_frame is not None:
                            output_queue.put(StreamGap(max(0, tick - last_frame - FRAME_DURATION)))
                        notify('直播已恢复，正在识别')
                    frames += 1
                    if frames * FRAME_DURATION >= 30:
                        attempts = 0
                    if frames % 32 == 0 and output_queue.qsize() * FRAME_DURATION >= 3:
                        monitor.warn('音频积压超过 3 秒，建议切换轻量模型')
                    last_frame = tick
                    output_queue.put(audio)

                threading.Thread(target=watch, daemon=True).start()
                try:
                    _read_ffmpeg_loop(process, self.byte_size, put)
                    if process.wait():
                        monitor.failed = True
                finally:
                    stop.set()
                    self.ffmpeg_process = None

            if not attempts:
                monitor.warn('正在解析直播地址…')
            elif last_frame is None:
                monitor.warn('正在重新解析直播地址…')
            cookies = io.StringIO(self.cookies.getvalue()) if isinstance(self.cookies, io.StringIO) else self.cookies
            try:
                code = run_yt_dlp(self.url, cookies, self.proxy, format=self.format, read_audio=read_audio,
                                  manifest_proxy_interval=self.manifest_proxy_interval, monitor=monitor)
            except (OSError, ValueError, RuntimeError) as exc:
                monitor.error(exc)
                code = 1
            if monitor.category == 'offline' and last_frame is not None:
                break
            if not code and not monitor.failed and not stalled and (monitor.ended or (frames and not monitor.live)):
                break
            # Never replay a file or VOD once frames have reached the recognizer.
            # A known working proxy can return 502/503 while the network is down.
            # Still fail promptly on invalid setup or explicit authentication errors.
            permanent = monitor.category in ('session', 'region', 'invalid', 'offline', 'format')
            # A reduced metadata response may not list every audio format.
            # Retry once with the complete extractor, never on an access denial.
            if monitor.quick_start and not frames and monitor.category == 'format':
                permanent = False
            if monitor.category == 'proxy' and (last_frame is None or monitor.proxy_auth):
                permanent = True
            if permanent or (frames and not monitor.live) or monitor.ended or attempts >= len(delays):
                kind = monitor.category if monitor.failed else None
                raise UserError(HINTS[kind or ('decode' if frames and not monitor.live else 'network')])
            if monitor.failed and monitor.category == 'tools' and not frames and not monitor.quick_start:
                raise UserError(HINTS['tools'])
            # Re-open a previously playing HLS stream after a stall. An expired
            # link or decoder failure falls back to fresh extraction. Always
            # reserve the final retry for resolving the original URL.
            resume = None
            if self.cookies is None and attempts + 1 < len(delays):
                if stalled and frames and monitor.live:
                    resume = monitor.live_input
                elif monitor.retry_manifest:
                    resume = monitor.resume
            delay = delays[attempts]
            attempts += 1
            notify(f'直播连接中断，{delay} 秒后重试 · {attempts}/{len(delays)}')
            time.sleep(delay)
        output_queue.put(None)


class LocalFileAudioGetter(LoopWorkerBase):

    def __init__(self, file_path: str, *, timed_lyrics=False) -> None:
        self.file_path = file_path
        self.timed_lyrics = timed_lyrics
        self.ffmpeg_process = None
        self.byte_size = round(SAMPLES_PER_FRAME * 4)  # Factor 4 comes from float32 (4 bytes per sample)

    def _exit_handler(self, signum, frame):
        if self.ffmpeg_process:
            self.ffmpeg_process.kill()
        sys.exit(0)

    def loop(self, output_queue: queue.SimpleQueue[np.ndarray]):
        print(f'{INFO}Opening local file')
        self.ffmpeg_process = subprocess.Popen(
            [os.environ["LUMA_FFMPEG"], "-nostdin", "-loglevel", "error", "-re",
             "-protocol_whitelist", "file,crypto", "-i", self.file_path, "-vn", "-f", "f32le", "-ac", "1", "-ar", str(SAMPLE_RATE), "pipe:1"],
            stdout=subprocess.PIPE, creationflags=subprocess.CREATE_NO_WINDOW)

        # Even with -re, FFmpeg can burst the first half-second. Pace lyric
        # sessions by decoded samples, without accumulating per-frame jitter.
        origin = None
        samples = 0
        def paced(audio):
            nonlocal origin, samples
            if origin is None:
                origin = time.monotonic()
            samples += len(audio)
            remaining = origin + samples/SAMPLE_RATE - time.monotonic()
            if remaining > 0:
                time.sleep(remaining)
            output_queue.put(audio)

        _read_ffmpeg_loop(self.ffmpeg_process, self.byte_size, paced if self.timed_lyrics else output_queue.put)

        self.ffmpeg_process.wait()
        _log_abnormal_process_exit('ffmpeg', self.ffmpeg_process)
        output_queue.put(None)


class DeviceAudioGetter(LoopWorkerBase):

    def __init__(self, device_index: int, use_mic: bool, interval: float = 0.5, selected_device=None) -> None:
        if platform.system() == 'Windows':
            import pyaudiowpatch as pyaudio
        else:
            try:
                import pyaudio
            except ImportError as e:
                raise RuntimeError("PyAudio is not installed. Please install it to use device capture.\n"
                                   "Debian/Ubuntu/Colab: apt install portaudio19-dev && pip install pyaudio") from e

        self.pyaudio = pyaudio.PyAudio()
        self.pyaudio_module = pyaudio
        self.device_index = device_index
        self.use_mic = use_mic
        self.interval = interval
        self.stream = None
        if selected_device:
            import hardware
            try:
                group='mic' if use_mic else 'system'
                self.device_index=hardware.select_device(hardware.devices(self.pyaudio,pyaudio.paWASAPI)[group],selected_device)
            except Exception:
                self.pyaudio.terminate()
                raise

        if use_mic:
            if self.device_index is None:
                default_device = self.pyaudio.get_default_input_device_info()
                self.device_index = default_device['index']
        else:
            if platform.system() == 'Windows':
                if self.device_index is None:
                    try:
                        wasapi_info = self.pyaudio.get_host_api_info_by_type(pyaudio.paWASAPI)
                        default_speakers = self.pyaudio.get_device_info_by_index(wasapi_info["defaultOutputDevice"])
                        if not default_speakers["isLoopbackDevice"]:
                            for loopback in self.pyaudio.get_loopback_device_info_generator():
                                if default_speakers["name"] in loopback["name"]:
                                    self.device_index = loopback["index"]
                                    break
                            else:
                                self.device_index = self.pyaudio.get_default_wasapi_loopback()['index']
                        else:
                            self.device_index = default_speakers["index"]
                    except (OSError, ValueError):
                        try:
                            loopback = next(self.pyaudio.get_loopback_device_info_generator())
                            self.device_index = loopback['index']
                        except StopIteration:
                            raise RuntimeError("No loopback device found.")
            else:
                if self.device_index is None:
                    for i in range(self.pyaudio.get_device_count()):
                        info = self.pyaudio.get_device_info_by_index(i)
                        if 'monitor' in info['name'].lower() and info['maxInputChannels'] > 0:
                            self.device_index = info['index']
                            break
                    else:
                        raise RuntimeError("No monitor device found for loopback capture.")

        self.device_name = self.pyaudio.get_device_info_by_index(self.device_index)['name']

    def _exit_handler(self, signum, frame):
        if self.stream:
            self.stream.stop_stream()
            self.stream.close()
        self.pyaudio.terminate()
        sys.exit(0)

    def loop(self, output_queue: queue.SimpleQueue[np.ndarray]):
        print(f'{INFO}Recording device: {self.device_name} ({"Input" if self.use_mic else "Output"})')

        try:
            device_info = self.pyaudio.get_device_info_by_index(self.device_index)
            native_rate = int(device_info['defaultSampleRate'])
            try:
                native_channels = int(device_info['maxInputChannels'])
            except Exception:
                native_channels = 1
            if native_channels < 1:
                native_channels = 2

            read_size = int(native_rate * self.interval)
            self.stream = self.pyaudio.open(format=self.pyaudio_module.paFloat32,
                                            channels=native_channels,
                                            rate=native_rate,
                                            input=True,
                                            input_device_index=self.device_index,
                                            frames_per_buffer=read_size)
            self.stream.start_stream()
            if hasattr(self,'on_ready'):
                self.on_ready()
            buffer = np.array([], dtype=np.float32)

            while self.stream.is_active():
                try:
                    in_data = self.stream.read(read_size, exception_on_overflow=False)
                    audio: np.ndarray = np.frombuffer(in_data, dtype=np.float32)
                    if native_channels > 1:
                        audio = audio.reshape(-1, native_channels).mean(axis=1)
                    if native_rate != SAMPLE_RATE:
                        audio = resample(audio, native_rate, SAMPLE_RATE, quality='MQ')
                    buffer = np.concatenate([buffer, audio])
                    while len(buffer) >= SAMPLES_PER_FRAME:
                        chunk = buffer[:SAMPLES_PER_FRAME]
                        buffer = buffer[SAMPLES_PER_FRAME:]
                        output_queue.put(chunk)
                except OSError as e:
                    raise RuntimeError('device read error') from e
        except Exception as e:
            raise RuntimeError('device capture error') from e
        finally:
            if self.stream:
                self.stream.stop_stream()
                self.stream.close()
            self.pyaudio.terminate()
        output_queue.put(None)


def _read_exact(stream, size: int) -> bytes:
    buf = bytearray()
    while len(buf) < size:
        chunk = stream.read(size - len(buf))
        if not chunk:
            break
        buf.extend(chunk)
    return bytes(buf)


class ProcessLoopbackAudioGetter(LoopWorkerBase):
    """Per-application WASAPI process loopback powered by YiFuIF.exe --capture-pid."""

    def __init__(self, exe_path: str, pid: int, app_name: str = '') -> None:
        self.exe_path = exe_path
        self.pid = int(pid)
        self.app_name = app_name
        self.process = None

    def _exit_handler(self, signum, frame):
        if self.process:
            self.process.kill()
        sys.exit(0)

    def loop(self, output_queue: queue.SimpleQueue[np.ndarray]):
        import struct
        flags = getattr(subprocess, 'CREATE_NO_WINDOW', 0)
        self.process = subprocess.Popen(
            [self.exe_path, '--capture-pid', str(self.pid)],
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            creationflags=flags,
        )
        frames_emitted = 0
        try:
            header = _read_exact(self.process.stdout, 16)
            if len(header) != 16 or header[:4] != b'YFAU':
                raise RuntimeError('process loopback header invalid')
            sample_rate, channels, bits, is_float = struct.unpack('<IHHI', header[4:16])
            if not (8000 <= sample_rate <= 192000) or not (1 <= channels <= 8) or bits not in (16, 32):
                raise RuntimeError('process loopback format invalid')
            bytes_per_sample = bits // 8
            frame_bytes = channels * bytes_per_sample
            chunk_frames = max(256, int(sample_rate * 0.08))
            read_bytes = chunk_frames * frame_bytes
            if hasattr(self, 'on_ready'):
                self.on_ready()
            buffer = np.array([], dtype=np.float32)
            while True:
                raw = self.process.stdout.read(read_bytes)
                if not raw:
                    break
                usable = len(raw) - (len(raw) % frame_bytes)
                if usable <= 0:
                    continue
                raw = raw[:usable]
                if is_float and bits == 32:
                    audio = np.frombuffer(raw, dtype='<f4').astype(np.float32, copy=False)
                else:
                    audio = np.frombuffer(raw, dtype='<i2').astype(np.float32) / 32768.0
                if channels > 1:
                    audio = audio.reshape(-1, channels).mean(axis=1)
                if sample_rate != SAMPLE_RATE:
                    audio = resample(audio, sample_rate, SAMPLE_RATE, quality='MQ')
                buffer = np.concatenate([buffer, audio])
                while len(buffer) >= SAMPLES_PER_FRAME:
                    output_queue.put(buffer[:SAMPLES_PER_FRAME])
                    buffer = buffer[SAMPLES_PER_FRAME:]
                    frames_emitted += 1
        finally:
            if self.process:
                try:
                    self.process.kill()
                    self.process.wait(timeout=2)
                except Exception:
                    pass
                self.process = None
        if frames_emitted == 0:
            raise RuntimeError('process loopback produced no audio')
        output_queue.put(None)


class ResilientProcessAudioGetter(LoopWorkerBase):
    """Uses per-app loopback when available, falling back smoothly to system loopback."""

    def __init__(self, exe_path: str, pid: int, app_name: str, fallback_factory, notify=None) -> None:
        self.exe_path = exe_path
        self.pid = int(pid)
        self.app_name = app_name
        self.fallback_factory = fallback_factory
        self.notify = notify or (lambda text: None)
        self.active = None

    def loop(self, output_queue: queue.SimpleQueue[np.ndarray]):
        primary = ProcessLoopbackAudioGetter(self.exe_path, self.pid, self.app_name)
        ready_fired = False
        if hasattr(self, 'on_ready'):
            def mark_ready():
                nonlocal ready_fired
                ready_fired = True
                self.on_ready()
            primary.on_ready = mark_ready
        self.active = primary
        try:
            primary.loop(output_queue)
            return
        except Exception:
            if ready_fired:
                # Target app exited after streaming audio — surface normal end.
                output_queue.put(None)
                return
        label = self.app_name or f'PID {self.pid}'
        self.notify(f'单应用音频捕获不可用（{label}），已自动回退至全部电脑声音')
        fallback = self.fallback_factory()
        if hasattr(self, 'on_ready'):
            fallback.on_ready = self.on_ready
        self.active = fallback
        fallback.loop(output_queue)
