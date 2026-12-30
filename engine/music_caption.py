"""Music detection is local. Song lookup is separate, opt-in, and asynchronous."""
from collections import deque
import hashlib
import http.client
import io
import json
from pathlib import Path
from queue import Empty, Full, LifoQueue
import re
import subprocess
import threading
import time
import uuid
import urllib.parse
import urllib.request
import wave

import numpy as np

from lyric_sync import Timeline, VocalProbe, duration, from_file, local_lines, parse_lrc
from stream_translator_gpt.common import StreamGap, TranslationTask

MODEL_HASH = '844ee869ca5426d12c6aa1876280c40099487bda74827da1ccbeeaffbe7143dd'
RATE = 16000


class Direct(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


_text_connections = LifoQueue(maxsize=3)


def _catalogue(path, headers):
    """Pool direct connections to the fixed catalogue host only. No redirects."""
    try:
        used, conn = _text_connections.get_nowait()
        if time.monotonic()-used > 24:
            conn.close()
            conn = None
    except Empty:
        conn = None
    for attempt in range(2):
        reused = conn is not None
        if not reused:
            conn = http.client.HTTPSConnection('music.163.com', timeout=4)
        try:
            conn.request('GET', path, headers=headers)
            with conn.getresponse() as response:
                if response.status != 200:
                    raise ValueError('catalogue unavailable')
                data = response.read(1024*1024+1)
                if len(data) > 1024*1024:
                    raise ValueError('oversized catalogue entry')
                if not response.will_close:
                    try:
                        _text_connections.put_nowait((time.monotonic(),conn))
                        conn = None
                    except Full:
                        pass
            return json.loads(data)
        except (http.client.RemoteDisconnected, ConnectionResetError, BrokenPipeError):
            if not reused or attempt:
                raise
        finally:
            if conn is not None:
                conn.close()
                conn = None


def fetch(url, body=None, content_type=None):
    # Never follow redirects with the recognition token or audio.
    req = urllib.request.Request(url, data=body, headers={'User-Agent':'YiFuIF/1.0 (https://github.com/xianyu1124/YiFuIF)'})
    if content_type:
        req.add_header("Content-Type", content_type)
    catalogue = url.startswith('https://music.163.com/api/') and body is None
    if catalogue:
        req.add_header('Referer','https://music.163.com/')
        if not urllib.request.getproxies().get('https') or urllib.request.proxy_bypass(req.host):
            return _catalogue(req.selector, dict(req.header_items()))
    timeout = 4 if catalogue or url.startswith('https://lrclib.net/api/') else 8
    with urllib.request.build_opener(Direct()).open(req, timeout=timeout) as response:
        return json.loads(response.read(1024*1024))


def recognize_song(audio, key):
    buf = io.BytesIO()
    with wave.open(buf,'wb') as handle:
        handle.setparams((1,2,RATE,0,'NONE','NONE'))
        handle.writeframes((np.clip(audio,-1,1)*32767).astype('<i2').tobytes())
    boundary = uuid.uuid4().hex
    token = (f'--{boundary}\r\nContent-Disposition: form-data; name="api_token"\r\n\r\n'
             f'{key}\r\n--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="clip.wav"\r\n'
             'Content-Type: audio/wav\r\n\r\n').encode()
    payload = token + buf.getvalue() + f'\r\n--{boundary}--\r\n'.encode()
    reply = fetch('https://api.audd.io/', payload, 'multipart/form-data; boundary='+boundary)
    if reply.get('status')!='success':
        # Silence or an unsuitable clip is not a service/quota failure.
        if str((reply.get('error') or {}).get('error_code'))=='300':
            return None
        raise ValueError('recognition failed')
    result = reply.get('result') or {}
    artist, title = [str(result.get(k) or '').strip() for k in ('artist','title')]
    if not all(x and len(x)<=160 and x.isprintable() for x in (artist,title)):
        return None
    timecode = result.get('timecode') or ''
    offset = None
    if re.fullmatch(r'\d{1,3}:[0-5]\d',timecode):
        mins,sec=timecode.split(':')
        offset = int(mins)*60+int(sec)
    return artist,title,offset


def song_source(cfg):
    if not cfg.get('songLookup') or cfg.get('dualChannel') or cfg.get('source') not in ('file','url','system'):
        return None
    source = cfg.get('songProvider', 'audd' if cfg.get('auddKey') else 'player')
    if source == 'cover':
        return source
    if source == 'sidecar' and cfg.get('source') == 'file' and cfg.get('file'):
        return 'sidecar'
    if source == 'player' and cfg.get('source') == 'system' and cfg.get('appExe'):
        return 'player'
    if source == 'trial' or (source == 'audd' and (cfg.get('auddKey') or '').strip()):
        return source
    return None


def player_song(exe, capture_app):
    # Read only system media metadata. A selected capture process must match the player.
    result = subprocess.run([exe, '--now-playing'], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                            stderr=subprocess.DEVNULL, timeout=3, creationflags=subprocess.CREATE_NO_WINDOW)
    if result.returncode or not result.stdout:
        return None
    item = json.loads(result.stdout)
    if not item or (capture_app is not None and capture_app != item['player']):
        return None
    artist, title = item['artist'].strip(), item['title'].strip()
    if not all(x and len(x)<=160 and x.isprintable() for x in (artist,title)):
        return None
    return artist,title,item.get("position"),item.get("rate",1.)


def lyrics(artist,title,target='zh'):
    query = urllib.parse.urlencode({'track_name':title,'artist_name':artist})
    rows = fetch('https://lrclib.net/api/search?'+query)
    exact = {r['syncedLyrics'] for r in rows if r.get('syncedLyrics')
             and (r.get('artistName') or '').casefold()==artist.casefold()
             and (r.get('trackName') or '').casefold()==title.casefold()}
    return parse_lrc(exact.pop(),target) if len(exact)==1 else []


class MusicFrames:
    """Observe the capture queue without pausing the file clock or waiting for network I/O."""
    def __init__(self, frames, tasks, cfg, emit):
        import onnxruntime as ort
        engine = Path(__file__).resolve().parent
        path = engine/'yamnet'/'yamnet.onnx'
        if not path.is_file():
            path = engine.parent/'models'/'yamnet'/'yamnet.onnx'
        if not path.is_file() or path.stat().st_size!=16093406:
            raise ValueError('missing classifier')
        data=path.read_bytes()
        if hashlib.sha256(data).hexdigest()!=MODEL_HASH:
            raise ValueError('invalid classifier')
        opts=ort.SessionOptions()
        opts.intra_op_num_threads=1
        opts.inter_op_num_threads=1
        self.model=ort.InferenceSession(data,opts,providers=['CPUExecutionProvider'])
        self.input=self.model.get_inputs()[0].name
        self.output=self.model.get_outputs()[0].name
        self.frames,self.tasks,self.emit=frames,tasks,emit
        self.provider=song_source(cfg)
        self.exe=cfg.get('appExe')
        self.capture_app=(Path(cfg.get('captureAppName') or '').stem.casefold()
                          if cfg.get('captureAppPid') else None)
        self.key='test' if self.provider=='trial' else ((cfg.get('auddKey') or '').strip()
                                                        if self.provider=='audd' else '')
        self.trials=0
        self.marker=cfg.get('musicMarker',False)
        self.sidecar=self.provider=='sidecar'
        cover=self.provider=='cover'
        self.sync=bool(self.provider and (cover or self.sidecar or cfg.get('songLyrics')))
        self.online=(cfg.get('playerLyricOnline',False) if self.provider=='player' else
                     bool(self.key) and cfg.get('lyricOnline',True))
        self.target=cfg['to'] if cfg.get('service')!='off' and 'to' in cfg else ''
        self.auto_translate=cfg.get('lyricTranslate',True) and bool(self.target) and not cfg.get('sourceOnly')
        self.lead=max(0,min(1500,cfg.get('lyricLeadMs',500)))/1000
        self.language=cfg.get('from') or 'auto'
        self.listen=VocalProbe() if self.sync and not (cover or self.sidecar) and cfg.get('lyricAlign',True) else None
        self.voice_job=self.voice_result=self.timeline=None
        self.next_voice=0
        self.sidecar_file=Path(cfg['file']).with_suffix('.lrc') if self.sidecar else None
        self.duration=duration(cfg['file']) if self.sync and cfg.get('source')=='file' and cfg.get('file') else None
        self.history=deque(maxlen=250 if self.key or self.listen or cover else 30)
        self.intervals=deque(maxlen=256)
        self.cover_cues=deque(maxlen=8)
        self.clock=self.run=self.quiet=self.tick=0
        self.generation=self.serial=0
        self.active=self.failed=False
        self.result=self.job=self.song=self.seen_result=None
        self.next_probe=0
        self.cover=None
        self.stay_visible=False
        if cover:
            from cover_session import CoverSession
            self.cover=CoverSession(self,cfg,fetch,lambda a,t: lyrics(a,t,self.target))
            self.keep_visible(True)
        if self.sidecar:
            rows=from_file(self.sidecar_file,self.target)
            if rows:
                self.timeline=Timeline(rows,self.lead)
                self.timeline.set_time(0,0)
                self.keep_visible(True)
                self.emit('diagnostic',text='已读取同名 LRC 歌词')
            else:
                self.emit('diagnostic',text='未找到有效的同名 LRC，继续语音识别')

    def keep_visible(self, active):
        if self.stay_visible != active:
            self.stay_visible=active
            self.emit('songActivity',active=active)

    def qsize(self):
        return self.frames.qsize()

    def empty(self):
        return self.frames.empty()

    def get(self,*args,**kwargs):
        item=self.frames.get(*args,**kwargs)
        if item is None or isinstance(item,Exception) or self.failed:
            return item
        stamp,frame=item
        if isinstance(frame,StreamGap):
            self.clock+=round(frame.seconds*RATE)
            self.reset()
            return item
        try:
            self.observe(frame,stamp)
        except Exception:
            self.failed=True
            self.keep_visible(False)
            self.emit('diagnostic',text='音乐检测已暂停，继续语音识别')
        return item

    def reset(self):
        self.active=False
        self.run=self.quiet=0
        self.history.clear()
        self.generation+=1
        self.cover_cues.clear()
        self.result=self.song=self.seen_result=self.voice_result=None
        if self.provider=='player':
            self.next_probe=0
        if not self.sidecar:
            self.timeline=None
        if self.cover:
            self.cover.reset()
        elif not self.sidecar:
            self.keep_visible(False)

    def is_music(self, audio):
        if len(audio)<6400 or np.max(np.abs(audio))<.002:
            return False
        scores=self.model.run([self.output],{self.input:np.asarray(audio,dtype=np.float32)})[0]
        speech=np.max(scores[:,:4],axis=1)
        song=np.maximum(scores[:,132],np.max(scores[:,24:33],axis=1))
        return bool(np.mean(song)>.52 and np.mean(speech)<.21 and np.max(speech)<.65)

    def stale_vocal(self, task):
        # A VAD segment may finish after the next synchronized cue is
        # already on screen. Do not send it to ASR/translation again.
        if not self.cover or not self.active or getattr(task,'music',None):
            return False
        spans = self.cover_cues.copy()
        if not spans:
            return False
        start, end = task.time_range
        if start >= spans[-1][0] or end > spans[-1][1]+.25:
            return False
        overlap = sum(max(0.,min(b,end)-max(a,start)) for a,b in spans)
        return overlap >= max(.12,(end-start)*.6)

    def suppress(self, task):
        if self.failed or getattr(task,'music',None):
            return False
        if (self.sidecar and self.timeline) or self.stale_vocal(task):
            return True
        if task.audio is None:
            # Streaming ASR can emit a transcript without retaining raw audio.
            start,end=task.time_range
            return any(a<=start+.12 and b>=end-.12 for a,b in self.intervals.copy())
        try:
            return self.is_music(task.audio)
        except Exception:
            self.failed=True
            self.keep_visible(False)
            self.emit('diagnostic',text='音乐检测已暂停，继续语音识别')
            return False

    def in_target(self, timeline, index):
        return self.target == 'en' and index in timeline.english_lines

    def enqueue(self, stamp, text, end, kind='tag', translated='', start=None, same_language=False):
        self.serial+=1
        now=self.clock/RATE
        begin=now if start is None else max(0., start)
        end=max(begin+.1,end)
        if self.duration is not None:
            if begin>=self.duration:
                return
            end=min(self.duration,end)
        task=TranslationTask(None,(begin,end))
        task.final_frame_ns=stamp
        task.seq=1000000000+self.serial
        task.music=kind
        task.transcript=text
        task.translation=translated
        if kind=='lyric':
            if self.cover:
                self.cover_cues.append((begin,end))
            # The overlay must not wait behind model inference or a network request.
            task.pretranslated=same_language or bool(translated) or not self.auto_translate
            self.emit('partial',seq=task.seq,a=text,b=translated,draft=False,lyric=True,
                      singleLyric=task.pretranslated and not translated)
        self.tasks.put(task)

    def identify(self,generation,audio,start,current):
        local=self.provider=='player'
        try:
            match=(player_song(self.exe,self.capture_app) if local else recognize_song(audio,self.key))
        except Exception:
            if generation==self.generation:
                if self.provider=='trial':
                    self.trials=10
                    self.emit('diagnostic',text='免费识曲暂不可用，本次听译已停止在线识曲')
                else:
                    self.emit('diagnostic',text='歌曲或歌词未能匹配，继续本地听译')
            return
        if generation!=self.generation:
            return
        if not match:
            if local and current:
                self.result=(generation,None,None,None,None,1.,[])
            return
        artist,title,position,*speed=match
        rate=speed[0] if speed else 1.
        # AudD timecode belongs to the captured fragment, not the HTTP response.
        point=self.clock/RATE if local else start
        header=(generation,artist,title,point,position,rate)
        self.result=(*header,None)
        if not self.sync or current==(artist,title):
            return
        lines=[]
        try:
            lines=local_lines(artist,title,self.target)
            if not lines and self.online:
                lines=local_lines(artist,title,self.target,synced=lyrics(artist,title,self.target))
            if generation==self.generation:
                if lines:
                    self.emit('diagnostic',text='已匹配同步歌词' if position is not None else '已匹配歌词，等待定位')
                    self.result=(*header,lines)
                else:
                    self.emit('diagnostic',text='未匹配到唯一的同步歌词，仅显示歌名')
        except Exception:
            if generation==self.generation:
                self.emit('diagnostic',text='歌曲或歌词未能匹配，继续本地听译')

    def vocal_probe(self,probe,timeline,audio,point):
        try:
            words=probe.words(audio,point,'en' if timeline.english_sheet else self.language)
            if timeline is self.timeline:
                self.voice_result=(timeline,words)
        except Exception:
            self.listen=None
            self.emit('diagnostic',text='本机歌词校准不可用，保留已有时间轴')

    def schedule(self,stamp,now):
        timeline=self.timeline
        if not timeline:
            return
        result=self.voice_result
        if result is not None:
            self.voice_result=None
            if result[0] is timeline:
                timeline.follow(result[1])
        if (self.listen and now>=self.next_voice and len(self.history)>=180
                and (not self.voice_job or not self.voice_job.is_alive())):
            self.next_voice=now+3.6
            audio=np.concatenate(list(self.history)[-200:])
            self.voice_job=threading.Thread(target=self.vocal_probe,
                args=(self.listen,timeline,audio,now-len(audio)/RATE),daemon=True)
            self.voice_job.start()
        cue=timeline.next_line(now)
        if cue:
            begin,end,text,translated=cue
            same_language = self.in_target(timeline, timeline.last)
            if same_language:
                translated = ''
            if self.cover:
                original_pair=bool(translated)
                if not same_language:
                    translated=translated or self.cover.translation(timeline.last)
                self.cover.sent+=1
                if self.cover.sent<=3 or self.cover.sent%5==0:
                    source=('英语原文' if same_language else '已有对译' if original_pair else
                            '本地预译' if translated else '待翻译' if self.auto_translate else '仅原文')
                    self.cover.trace(f'悬浮窗送显 {self.cover.sent} · {source} · 提前 {round((begin-now)*1000)} ms')
            self.enqueue(stamp,text,end,'lyric',translated,begin,same_language)

    def observe(self,frame,stamp):
        self.clock+=len(frame)
        self.history.append(frame)
        self.tick+=1
        now=self.clock/RATE
        if self.sidecar and self.timeline:
            if self.tick==1:
                self.enqueue(stamp,'🎵 '+self.sidecar_file.stem[:320],now+2.5)
            self.schedule(stamp,now)
            return
        if self.tick%15==0 and len(self.history)>=30:
            detected=self.is_music(np.concatenate(list(self.history)[-30:]))
            self.run=self.run+1 if detected else 0
            self.quiet=0 if detected else self.quiet+1
            # A change in the speech/music classifier is not a seek. Preserve
            # in-flight replies and the position through a short spoken break.
            limit = 30 if self.cover and self.timeline else 16 if self.cover else 7 if self.timeline else 3
            if self.active and self.quiet>=limit:
                if self.cover:
                    self.cover.trace('音乐中断 · 结束本段跟随')
                self.reset()
                return
            if self.active and detected:
                self.intervals[-1]=(self.intervals[-1][0],now)
            if not self.active and self.run>=3:
                self.active=True
                if self.sync:
                    self.keep_visible(True)
                self.intervals.append((now-1.92,now))
                if self.marker:
                    self.enqueue(stamp,'🎵',now+1.9)
            local=self.provider=='player'
            ready=(local and self.run>=3) or (self.key and self.run>=17 and len(self.history)==250)
            trial=self.provider=='trial'
            if trial and (self.trials>=10 or self.song):
                ready=False
            if ready and now>=self.next_probe and (not self.job or not self.job.is_alive()):
                if trial:
                    self.trials+=1
                self.next_probe=now+((4 if self.sync else 8) if local else 90 if trial else 45)
                audio=None if local else np.concatenate(self.history)
                self.job=threading.Thread(target=self.identify,args=(self.generation,audio,now-8,self.song if self.timeline else None),daemon=True)
                self.job.start()
        if not self.active:
            return
        if self.cover:
            # A brief low score between sung phrases must not pause cue delivery.
            if self.quiet <= 5:
                self.cover.tick(stamp,now)
            return
        if self.quiet:
            return
        result=self.result
        if result is not None and result[0]==self.generation and result is not self.seen_result:
            self.seen_result=result
            _,artist,title,point,position,rate,lines=result
            if not artist:
                self.song=self.timeline=None
                return
            if (artist,title)!=self.song:
                self.song=(artist,title)
                self.timeline=None
                self.enqueue(stamp,'🎵 '+title+' · '+artist,now+2.5)
            if lines:
                self.timeline=Timeline(lines,self.lead)
            if self.timeline:
                self.timeline.set_time(point,position,rate,self.provider=='player')
        self.schedule(stamp,now)
