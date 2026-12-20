import platform
import queue
import sys

import subprocess
import os
import numpy as np
import soxr

from .common import SAMPLE_RATE, SAMPLES_PER_FRAME, LoopWorkerBase, INFO, WARNING


def _log_abnormal_process_exit(name, process):
    returncode = process.poll()
    if returncode not in (None, 0):
        raise RuntimeError(f'{name} exited with code {returncode}.')


def _read_ffmpeg_loop(ffmpeg_process, byte_size: int, output_queue):
    while True:
        in_bytes = ffmpeg_process.stdout.read(byte_size)
        if not in_bytes:
            break
        if len(in_bytes) != byte_size:
            in_bytes = in_bytes.ljust(byte_size, b'\0')
        audio = np.frombuffer(in_bytes, np.float32)
        output_queue.put(audio)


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
        from .stream_source import run_yt_dlp

        def read_audio(process):
            self.ffmpeg_process = process
            _read_ffmpeg_loop(process, self.byte_size, output_queue)
            process.wait()
            _log_abnormal_process_exit('ffmpeg', process)

        print(f'{INFO}Opening stream')
        result = run_yt_dlp(self.url,
                   self.cookies,
                   self.proxy,
                   format=self.format,
                   read_audio=read_audio,
                   manifest_proxy_interval=self.manifest_proxy_interval)
        if result:
            raise RuntimeError("stream unavailable")
        output_queue.put(None)


class LocalFileAudioGetter(LoopWorkerBase):

    def __init__(self, file_path: str) -> None:
        self.file_path = file_path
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

        _read_ffmpeg_loop(self.ffmpeg_process, self.byte_size, output_queue)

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
                        audio = soxr.resample(audio, native_rate, SAMPLE_RATE, quality='MQ')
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
