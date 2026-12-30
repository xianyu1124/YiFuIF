"""Single-use loopback transport for a tab selected in the user's browser."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import secrets
import threading
import time

import numpy as np
from model_store import UserError


class TabAudio:
    on_ready = None

    def __init__(self, notify, opener=None):
        self.notify = notify
        self.opener = opener or os.startfile

    def loop(self, frames):
        token = secrets.token_urlsafe(32)
        nonce = secrets.token_urlsafe(18)
        page = Path(__file__).with_name('tab_capture.html').read_bytes().replace(b'NONCE_VALUE',nonce.encode())
        owner = self
        stopped = threading.Event()
        started = False
        next_seq = 0
        last = time.monotonic()
        guard = threading.Lock()

        class Handler(BaseHTTPRequestHandler):
            timeout = 3

            def log_message(self, *args):
                pass

            def reply(self, code, body=b''):
                self.send_response(code)
                self.send_header('Content-Length',str(len(body)))
                self.send_header('Content-Type','text/html; charset=utf-8')
                self.send_header('Cache-Control','no-store')
                self.send_header('Referrer-Policy','no-referrer')
                self.send_header('X-Content-Type-Options','nosniff')
                self.send_header('Content-Security-Policy',
                    f"default-src 'none'; frame-ancestors 'none'; script-src 'nonce-{nonce}' blob:; "
                    "style-src 'unsafe-inline'; connect-src 'self'; worker-src blob:; base-uri 'none'")
                self.end_headers()
                if body:
                    self.wfile.write(body)

            def do_GET(self):
                if self.headers.get('Host') != address or self.path != '/':
                    return self.reply(404)
                self.reply(200,page)

            def do_POST(self):
                nonlocal started, last, next_seq
                if (self.headers.get('Host') != address or self.headers.get('Origin') != origin
                        or not secrets.compare_digest(self.headers.get('X-Tab','').encode(),token.encode())):
                    return self.reply(403)
                with guard:
                    if stopped.is_set():
                        return self.reply(410)
                    if self.path == '/end':
                        stopped.set()
                        return self.reply(204)
                    if self.path != '/pcm' or self.headers.get('X-Frame') != str(next_seq):
                        return self.reply(409)
                    size = self.headers.get('Content-Length','')
                    if self.headers.get('Transfer-Encoding') or size != '4096':
                        return self.reply(400)
                    data = self.rfile.read(4096)
                    if len(data) != 4096:
                        return self.reply(400)
                    if not started:
                        started = True
                        if owner.on_ready:
                            owner.on_ready()
                    pcm = np.frombuffer(data,dtype='<i2').astype('float32')/32768.
                    for i in range(0,len(pcm),512):
                        frames.put(pcm[i:i+512])
                    next_seq += 1
                    last = time.monotonic()
                    self.reply(204)

        with ThreadingHTTPServer(('127.0.0.1',0), Handler) as server:
            address = '127.0.0.1:'+str(server.server_port)
            origin = 'http://'+address
            server.timeout = .25
            self.notify('请在浏览器选择一个标签页，并勾选共享标签页音频')
            try:
                self.opener(origin+'/#'+token)
            except OSError:
                raise UserError('无法打开默认浏览器，请检查浏览器设置') from None
            while not stopped.is_set():
                server.handle_request()
                if time.monotonic()-last > (10 if started else 120):
                    raise UserError('标签页音频已中断' if started else '未选择标签页，请重新开始')
        frames.put(None)
