"""Resolve media with yt-dlp and stream decoded audio from FFmpeg."""

import os
import re
import secrets
import subprocess
import tempfile
import threading
import time
from contextlib import contextmanager, nullcontext
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urljoin, urlsplit

from yt_dlp import YoutubeDL
from yt_dlp.downloader import DashSegmentsFD, HttpFD, get_suitable_downloader
from yt_dlp.networking import Request
from yt_dlp.networking.exceptions import HTTPError, RequestError
from yt_dlp.postprocessor import PostProcessor
from yt_dlp.utils import DownloadError

from .common import SAMPLE_RATE, start_daemon_thread
from stream_tools import RUNTIMES

HINTS = {
    'session': '该内容需要登录或访问权限，请检查网站会话',
    'region': '该内容在当前地区不可用',
    'proxy': '代理连接失败，请检查网络代理设置',
    'tools': 'YouTube 解析失败，请在「直播与 YouTube」检查 yt-dlp 更新或修复组件',
    'format': '音频格式不可用，请重新获取格式或改为自动',
    'invalid': '链接无效或内容已下架，请检查直播地址',
    'network': '无法连接直播，请检查网络和代理后重试',
    'decode': '无法解码音频，请检查链接和音频格式',
    'offline': '直播已结束或尚未开始',
}


def failure_kind(message):
    text = str(message).lower()
    for key, terms in (
        ('region', ('geo-restricted', 'not available in your country', 'not available in your region')),
        ('session', ('sign in', 'login required', 'members-only', 'members only', 'private video',
                     'age-restricted', 'http error 401', 'authentication required')),
        ('proxy', ('proxyerror', 'proxy error', 'cannot connect to proxy', 'tunnel connection failed', '407 proxy')),
        ('offline', ('live event will begin', 'not currently live', 'livestream has ended', 'no longer live')),
        ('invalid', ('unsupported url', 'invalid url', 'has been removed', 'video unavailable', 'video is unavailable', 'http error 404')),
        ('tools', ('javascript runtime', 'challenge solving', 'nsig extraction', 'signature extraction',
                   'js challenge', 'challenge solving failed', 'yt-dlp-ejs', 'unable to extract')),
        ('format', ('requested format is not available', 'no video formats', 'no audio formats')),
    ):
        if any(term in text for term in terms):
            return key
    return 'network'


class StreamMonitor:
    # Extractor errors can contain signed URLs or cookies.
    def __init__(self, notify, recovering=False):
        self.notify = notify
        self.live = self.ended = self.failed = False
        self.recovering = recovering
        self.category = None
        self.needs_tools = False
        self.proxy_auth = False
        self.resume = self.live_input = None
        self.retry_manifest = False
        self.retrying = False
        self.quick_start = False
        self.allow_retry = True
        self.next_sequence = None
        self.last_notice = {}

    def warn(self, message):
        now = time.monotonic()
        if now - self.last_notice.get(message, -60) >= 30:
            self.last_notice[message] = now
            self.notify(message)

    def manifest(self, data):
        if b'#EXT-X-ENDLIST' in data:
            self.ended = True
        elif b'#EXTINF:' in data and b'#EXT-X-PLAYLIST-TYPE:VOD' not in data:
            self.live = True
        start = re.search(rb'(?m)^#EXT-X-MEDIA-SEQUENCE:\s*(\d{1,18})', data)
        gap = b'#EXT-X-GAP' in data
        if start:
            seq = int(start[1])
            gap |= self.next_sequence is not None and seq > self.next_sequence
            self.next_sequence = seq + data.count(b'#EXTINF:')
        if gap:
            self.warn('检测到直播缺片，部分字幕可能不完整')

    def debug(self, message):
        # Forward allowlisted stages only. Extractor messages can include
        # signed playback URLs, request headers or the title of the stream.
        if not isinstance(message, str):
            return
        msg = message[:360].lower()
        if 'downloading webpage' in msg:
            self.warn('正在读取直播页面…')
        elif 'player api json' in msg or 'player response' in msg:
            self.warn('正在获取播放器信息…')
        elif 'downloading player' in msg or 'solving js' in msg:
            self.warn('正在准备直播播放器…')
        elif 'downloading m3u8' in msg or 'downloading mpd' in msg:
            self.warn('正在获取直播分片列表…')
        elif 'retrying' in msg:
            self.warn('直播解析未完成，正在重试…')

    def warning(self, message):
        if re.search(r'(?:skipping|missing|unable to download).*fragment|fragment.*not found', message, re.I):
            self.warn('检测到直播缺片，部分字幕可能不完整')
        elif failure_kind(message) == 'tools':
            self.needs_tools = True
            self.warn('YouTube 解析受限，请在直播设置中检查组件')

    def error(self, message):
        self.failed = True
        if re.search(r'(?i)\b407\b|proxy authentication required', str(message)):
            self.proxy_auth = True
        kind = 'proxy' if self.proxy_auth else failure_kind(message)
        if self.needs_tools and kind == 'format':
            kind = 'tools'
        if not self.category or kind not in ('network', 'format'):
            self.category = kind



MANIFEST_LIMIT = 4 << 20
YOUTUBE_LIMIT = 12 << 20


def _youtube_media(url):
    parts = urlsplit(url)
    host = (parts.hostname or '').lower()
    return parts.scheme == 'https' and (host == 'googlevideo.com' or host.endswith('.googlevideo.com'))


def _live_window(data, keep=18):
    """Keep a short, correctly numbered window of plain rolling YouTube audio.

    Do not cut playlists that may carry state across segment boundaries. In
    particular, a preceding key, map or byte range may be required for decoding.
    """
    first = data.find(b'\n#EXTINF:')
    if first < 0 or first > 16384 or not data.startswith(b'#EXTM3U'):
        return data
    header = data[:first]
    seq = re.search(rb'(?m)^#EXT-X-MEDIA-SEQUENCE:(\d{1,18})\r?$', header)
    if not seq or b'#EXT-X-PLAYLIST-TYPE' in data:
        return data
    count = data.count(b'\n#EXTINF:')
    if count <= keep:
        return data
    # Preserve all non-trivial playlists for the normal demuxer. The only
    # non-segment tags seen in this rolling format describe timed metadata.
    tags = (b'\n#EXT-X-VERSION:', b'\n#EXT-X-TARGETDURATION:', b'\n#EXT-X-MEDIA-SEQUENCE:',
            b'\n#EXT-X-PROGRAM-DATE-TIME:', b'\n#EXT-X-DATERANGE:', b'\n#EXT-X-CUEPOINT:')
    if data.count(b'\n#EXT-X-') != sum(data.count(tag) for tag in tags):
        return data
    start = len(data)
    for _ in range(keep):
        start = data.rfind(b'\n#EXTINF:', first, start)
    number = str(int(seq[1]) + count - keep).encode()
    header = header[:seq.start(1)] + number + header[seq.end(1):]
    # A timestamp for the first discarded fragment is not a clock for the tail.
    header = b'\n'.join(line for line in header.split(b'\n') if not line.startswith(b'#EXT-X-PROGRAM-DATE-TIME:'))
    return header + data[start:]


def _read_playlist(response):
    youtube = _youtube_media(response.url)
    limit = YOUTUBE_LIMIT if youtube else MANIFEST_LIMIT
    data = response.read(limit + 1)
    if len(data) <= limit:
        if youtube and len(data) > 256 * 1024:
            data = _live_window(data)
        if len(data) <= MANIFEST_LIMIT:
            return data
    raise OverflowError('oversized manifest')


def _absolute_urls(data, url):
    # FFmpeg resolves relative segment, key and map URLs against the local relay.
    def resolve(match):
        prefix, path = match.groups()
        return prefix + urljoin(url, path.decode()).encode()

    return re.sub(rb'(?m)(^|URI=")(?!#|https?://)([^"\r\n]+)', resolve, data)


@contextmanager
def _relay(ydl, url, headers, interval, monitor=None):
    lock = threading.Lock()
    stop_event = threading.Event()
    ready_event = threading.Event()
    manifest = None
    manifest_error = None
    route = '/' + secrets.token_urlsafe(24) + '/index.m3u8'

    def update_manifest():
        nonlocal manifest, manifest_error
        while not stop_event.is_set():
            fetch_start = time.monotonic()
            new_manifest = None
            new_error = None
            try:
                with ydl.urlopen(Request(url, headers=headers)) as response:
                    data = _read_playlist(response)
                    if monitor:
                        monitor.manifest(data)
                    new_manifest = _absolute_urls(data, response.url)
            except OverflowError:
                if monitor:
                    monitor.error('requested format is not available')
                new_error = 413
            except HTTPError as error:
                error.close()
                ydl.report_warning(f'HLS manifest request failed with HTTP {error.status}')
                new_error = error.status
            except (RequestError, ValueError, OSError) as error:
                ydl.report_warning(str(error))
                new_error = 502

            with lock:
                if new_manifest is not None:
                    manifest = new_manifest
                    manifest_error = None
                else:
                    manifest_error = new_error
            ready_event.set()
            # Limit successful live polls by request start time. Waiting the
            # full interval *after* a slow proxy response compounds latency.
            delay = interval
            if new_manifest is not None and monitor and monitor.live:
                delay = max(min(interval, .25), interval - (time.monotonic() - fetch_start))
            if stop_event.wait(delay):
                break

    class Handler(BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'

        def log_message(self, *args):
            pass

        def do_GET(self):
            if self.path != route:
                self.send_error(404)
                return

            with lock:
                data = manifest
                error = manifest_error
            if data is None:
                self.send_error(error or 502)
                return

            self.send_response(200)
            self.send_header('Content-Type', 'application/vnd.apple.mpegurl')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)

    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        start_daemon_thread(update_manifest)
        if not ready_event.wait(22):
            stop_event.set()
            raise TimeoutError('manifest unavailable')
        if monitor and monitor.resume and manifest is None:
            stop_event.set()
            monitor.retry_manifest = manifest_error in (502, 503, 504)
            raise OSError('manifest unavailable')
        start_daemon_thread(server.serve_forever)
        try:
            yield f'http://127.0.0.1:{server.server_port}{route}'
        finally:
            stop_event.set()
            server.shutdown()


def _download_to_pipe(ydl, downloader, info, pipe):
    # Keep yt-dlp's native HTTP range requests and fragment handling without redirecting sys.stdout.
    class PipeDownloader(downloader):

        def sanitize_open(self, filename, mode):
            if filename == '-':
                return pipe, filename
            return super().sanitize_open(filename, mode)

        def _download_fragment(self, ctx, *args, **kwargs):
            # Keep yt-dlp's "-FragN" files out of the working directory.
            ctx['tmpfilename'] = os.path.join(directory, 'stream')
            try:
                return super()._download_fragment(ctx, *args, **kwargs)
            finally:
                ctx['tmpfilename'] = '-'

    temp_dir = tempfile.TemporaryDirectory() if downloader is DashSegmentsFD else nullcontext()
    with pipe, temp_dir as directory:
        try:
            ok, _ = PipeDownloader(ydl, ydl.params).download('-', info)
            if not ok:
                ydl.params['logger'].error('stream transfer failed')
        except (DownloadError, OSError, RequestError) as error:
            ydl.params['logger'].error(error)


@contextmanager
def _open_stream(ydl, info, interval):
    # For a combined format such as bestvideo+bestaudio, only the audio input is needed.
    if info.get('requested_formats'):
        formats = info['requested_formats']
        fmt = next((f for f in formats if f.get('acodec') != 'none'), formats[0])
        info = {**info, **fmt}
        del info['requested_formats']

    url = info['url']
    if not re.match(r'^https?://',url,re.I):
        raise ValueError('unsupported stream protocol')
    protocol = info['protocol']
    headers = {k:v for k,v in (info.get('http_headers') or {}).items()
               if k.lower() not in ('cookie','authorization','proxy-authorization')}
    downloader = get_suitable_downloader(info, ydl.params, to_stdout=True)
    cmd = [os.environ['LUMA_FFMPEG'], '-nostdin', '-loglevel', 'error', '-re']
    output = ['-vn', '-f', 'f32le', '-ac', '1', '-ar', str(SAMPLE_RATE), 'pipe:1']
    if downloader in (HttpFD, DashSegmentsFD):
        with subprocess.Popen(cmd + ['-protocol_whitelist','pipe','-i', 'pipe:0'] + output, stdin=subprocess.PIPE, stdout=subprocess.PIPE, creationflags=subprocess.CREATE_NO_WINDOW) as proc:
            start_daemon_thread(_download_to_pipe, ydl, downloader, info, proc.stdin)
            yield proc
        return

    env = os.environ.copy()
    if proxy := ydl.params.get('proxy'):
        env['http_proxy'] = env['HTTP_PROXY'] = proxy
    relay = nullcontext(url)
    monitor = ydl.params.get('logger')
    hls = protocol in ('m3u8', 'm3u8_native')
    if (hls and isinstance(monitor, StreamMonitor) and monitor.live
            and not monitor.recovering and not monitor.retrying
            and info.get('vcodec') == 'none'):
        # Start at the latest complete segment. Allow bounded catch-up
        # only after input stalls. Keep normal pacing for VOD, mixed
        # streams and retries. The bundled FFmpeg supports this option.
        cmd += ['-readrate_catchup', '2.5']
        cmd += ['-live_start_index', '-1', '-analyzeduration', '350000',
                '-probesize', '131072']
    if hls and interval > 0:
        if (isinstance(monitor, StreamMonitor) and monitor.live and not ydl.params.get('cookiefile')
                and _youtube_media(url)):
            # Only the current anonymous live session retains the resolved HLS
            # address, in memory. Never retain the extractor result or cookies.
            monitor.live_input = dict(url=url, protocol=protocol, http_headers=headers,
                                      is_live=True, ext=info.get('ext') or 'mp4')
        relay = _relay(ydl, url, headers, interval, monitor)
        env['no_proxy'] = '127.0.0.1,' + env.get('no_proxy', env.get('NO_PROXY', ''))
        env['NO_PROXY'] = env['no_proxy']
    if url.startswith(('http:', 'https:')):
        if headers:
            cmd += ['-headers', ''.join(f'{k}: {v}\r\n' for k, v in headers.items())]
        # YouTube session cookies stay with the yt-dlp request handler, never in process arguments.
    if protocol == 'http_dash_segments' and 'manifest_stream_number' in info:
        output = ['-map', f"0:{info['manifest_stream_number']}"] + output
    with relay as source, subprocess.Popen(cmd + ['-protocol_whitelist','http,https,tcp,tls,crypto,httpproxy','-i', source] + output, stdout=subprocess.PIPE, env=env, creationflags=subprocess.CREATE_NO_WINDOW) as proc:
        yield proc


def run_yt_dlp(url, cookies, proxy, *, format=None, read_audio=None, manifest_proxy_interval=0, monitor=None):
    monitor = monitor or StreamMonitor(lambda text: None)

    class AudioPP(PostProcessor):

        def run(self, info):
            monitor.live = info.get('is_live') is True or info.get('live_status') == 'is_live'
            if monitor.recovering and not monitor.live and (info.get('duration') or info.get('live_status') in ('was_live', 'post_live', 'not_live')):
                monitor.ended = True
                return [], info
            # Restore the regular timeout for sustained media downloads.
            if monitor.quick_start:
                self._downloader.params.update(socket_timeout=18, retries=1)
            monitor.warn('已选定音频，正在连接媒体服务器…')
            with _open_stream(self._downloader, info, manifest_proxy_interval) as process:
                monitor.warn('正在等待首个音频分片…')
                read_audio(process)
            return [], info

    options = {'cookiefile': cookies or None, 'cachedir':False, 'js_runtimes':dict(RUNTIMES),
               'ffmpeg_location':os.environ.get('LUMA_FFMPEG'), 'logger':monitor}
    if proxy is not None:
        options['proxy']=proxy
    if read_audio is None:
        options['listformats'] = True
    else:
        options.update({
            'format': format,
            'skip_download': True,
            'noplaylist': True,
            'playlistend': 1,
            'enable_file_urls': False,
            'socket_timeout': 18,
            'outtmpl': '-',
            'quiet': True,
            'noprogress': True,
            'retries': 1,
            'extractor_retries': 1,
            'fragment_retries': 1,
        })

    host=(urlsplit(url).hostname or '').lower()
    if (read_audio and cookies is None and format in ('ba/wa*',None)
            and not monitor.recovering and not monitor.retrying and monitor.allow_retry
            and (host in ('youtu.be','youtube.com') or host.endswith('.youtube.com'))):
        # The player response already supplies audio formats. Skip extra
        # page metadata and per-client config requests on anonymous starts.
        # Keep the normal clients, access checks and complete retry path.
        monitor.quick_start = True
        options.update(socket_timeout=9, extractor_retries=0, retries=0,
                       extractor_args={'youtube':{'player_skip':['initial_data','configs']}})
    try:
        with YoutubeDL(options) as ydl:
            if read_audio and monitor.resume:
                monitor.live = True
                with _open_stream(ydl, monitor.resume, manifest_proxy_interval) as process:
                    if monitor.ended:
                        process.kill()
                    else:
                        read_audio(process)
                return 0
            if read_audio:
                ydl.add_post_processor(AudioPP(), when='before_dl')
            return ydl.download([url])
    except DownloadError as error:
        monitor.error(error)
        return 1
    except KeyboardInterrupt:
        return 130
