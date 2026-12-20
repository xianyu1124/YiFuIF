"""Transient loopback adapter for FFmpeg, urllib and clients without SOCKS support."""
import select
import socket
import socketserver
import ssl
import threading
import urllib.parse

def start(proxy):
    if proxy.scheme=='https':
        context=ssl.create_default_context()
    else:
        from yt_dlp.socks import ProxyType,sockssocket
        kind={'socks4':ProxyType.SOCKS4,'socks4a':ProxyType.SOCKS4A}.get(proxy.scheme,ProxyType.SOCKS5)
    class Relay(socketserver.BaseRequestHandler):
        def handle(self):
            client=self.request
            client.settimeout(12)
            try:
                buf=b''
                while b'\r\n\r\n' not in buf:
                    chunk=client.recv(16384)
                    if not chunk or len(buf)>65536:
                        return
                    buf+=chunk
                first,rest=buf.split(b'\r\n',1)
                method,target,protocol=first.decode('ascii').split()
                if method not in ('CONNECT','GET','HEAD','POST','OPTIONS','PUT'):
                    return
                if proxy.scheme=='https':
                    with socket.create_connection((proxy.hostname,proxy.port),timeout=12) as raw:
                        with context.wrap_socket(raw,server_hostname=proxy.hostname) as remote:
                            remote.sendall(buf)
                            self.forward(client,remote)
                    return
                tunnel=method=='CONNECT'
                dest=urllib.parse.urlsplit('//'+target if tunnel else target)
                if not dest.hostname or dest.username or (not tunnel and dest.scheme!='http'):
                    return
                with sockssocket(socket.AF_INET6 if ':' in proxy.hostname else socket.AF_INET) as remote:
                    remote.settimeout(15)
                    remote.setproxy(kind,proxy.hostname,proxy.port,rdns=proxy.scheme!='socks4')
                    remote.connect((dest.hostname,dest.port or (443 if tunnel else 80)))
                    if tunnel:
                        client.sendall(b'HTTP/1.1 200 Connection established\r\n\r\n')
                        tail=rest.split(b'\r\n\r\n',1)[-1] if b'\r\n\r\n' in rest else rest[2:]
                        if tail:
                            remote.sendall(tail)
                    else:
                        path=urllib.parse.urlunsplit(('','',dest.path or '/',dest.query,''))
                        fields,tail=rest.split(b'\r\n\r\n',1)
                        fields=b'\r\n'.join(x for x in fields.split(b'\r\n') if not x.lower().startswith((b'proxy-',b'connection:')))
                        remote.sendall(f'{method} {path} {protocol}\r\n'.encode()+fields+b'\r\nConnection: close\r\n\r\n'+tail)
                    self.forward(client,remote)
            except (OSError,ValueError):
                return
        def forward(self,a,b):
            while True:
                ready=[b] if isinstance(b,ssl.SSLSocket) and b.pending() else select.select([a,b],[],[],90)[0]
                if not ready:
                    return
                for src in ready:
                    data=src.recv(65536)
                    if not data:
                        return
                    (b if src is a else a).sendall(data)

    class LocalServer(socketserver.ThreadingTCPServer):
        # Bound idle local connections independently of upstream timeouts.
        slots=threading.BoundedSemaphore(32)
        def process_request(self,request,client_address):
            if not self.slots.acquire(blocking=False):
                self.shutdown_request(request)
                return
            try:
                super().process_request(request,client_address)
            except Exception:
                self.slots.release()
                raise
        def process_request_thread(self,request,client_address):
            try:
                super().process_request_thread(request,client_address)
            finally:
                self.slots.release()
    server=LocalServer(('127.0.0.1',0),Relay)
    server.daemon_threads=True
    threading.Thread(target=server.serve_forever,daemon=True).start()
    return 'http://127.0.0.1:'+str(server.server_address[1])
