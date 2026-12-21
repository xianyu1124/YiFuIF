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
from urllib.parse import urljoin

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
    'tools': 'YouTube 解析失败，请安装直播组件并检查 yt-dlp 更新',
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

    def debug(self, _message):
        pass

    def warning(self, message):
        if re.search(r'(?:skipping|missing|unable to download).*fragment|fragment.*not found', message, re.I):
            self.warn('检测到直播缺片，部分字幕可能不完整')
        elif failure_kind(message) == 'tools':
            self.needs_tools = True
            self.warn('YouTube 解析受限，请在直播设置中检查组件')

    def error(self, message):
        self.failed = True
        kind = failure_kind(message)
        if self.needs_tools and kind == 'format':
            kind = 'tools'
        if not self.category or kind not in ('network', 'format'):
            self.category = kind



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
            new_manifest = None
            new_error = None
            try:
                with ydl.urlopen(Request(url, headers=headers)) as response:
                    data = response.read(4194305)
                    if len(data)>4194304:
                        raise ValueError('oversized manifest')
                    if monitor:
                        monitor.manifest(data)
                    new_manifest = _absolute_urls(data, response.url)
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
            if stop_event.wait(interval):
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
    if protocol in ('m3u8', 'm3u8_native') and interval > 0:
        relay = _relay(ydl, url, headers, interval, ydl.params.get('logger'))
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
            with _open_stream(self._downloader, info, manifest_proxy_interval) as process:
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

    try:
        with YoutubeDL(options) as ydl:
            if read_audio:
                ydl.add_post_processor(AudioPP(), when='before_dl')
            return ydl.download([url])
    except DownloadError as error:
        monitor.error(error)
        return 1
    except KeyboardInterrupt:
        return 130
