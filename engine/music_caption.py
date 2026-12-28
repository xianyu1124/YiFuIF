"""Music detection is local. Song lookup is separate, opt-in, and asynchronous."""
from collections import deque
import base64
import bisect
import hashlib
import io
import json
from pathlib import Path
import re
import threading
import urllib.parse
import urllib.request
import wave

import numpy as np

from stream_translator_gpt.common import StreamGap, TranslationTask

MODEL_HASH = '844ee869ca5426d12c6aa1876280c40099487bda74827da1ccbeeaffbe7143dd'
RATE = 16000


def parse_lrc(text):
    # Keep multiple timestamps on a line and paired translations at equal times.
    stamps = re.compile(r'\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]')
    lines = {}
    for raw in text.splitlines()[:3000]:
        content = stamps.sub('', raw).strip()
        if not content or len(content) > 500:
            continue
        for mins, seconds, fraction in stamps.findall(raw)[:10]:
            start = int(mins)*60 + int(seconds) + int((fraction or '0').ljust(3, '0'))/1000
            group = lines.setdefault(start, [])
            if content not in group and len(group) < 2:
                group.append(content)
    return sorted((t, *pair, *([''] if len(pair)==1 else [])) for t,pair in lines.items())


class Direct(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(url, body=None):
    # Never follow redirects with the recognition token or audio.
    req = urllib.request.Request(url, data=body, headers={'User-Agent':'YiFuIF/1.0 (https://github.com/xianyu1124/YiFuIF)'})
    with urllib.request.build_opener(Direct()).open(req, timeout=8) as response:
        return json.loads(response.read(1024*1024))


def recognize_song(audio, key):
    buf = io.BytesIO()
    with wave.open(buf,'wb') as handle:
        handle.setparams((1,2,RATE,0,'NONE','NONE'))
        handle.writeframes((np.clip(audio,-1,1)*32767).astype('<i2').tobytes())
    payload = urllib.parse.urlencode({'api_token':key,'audio':base64.b64encode(buf.getvalue())}).encode()
    reply = fetch('https://api.audd.io/', payload)
    if reply.get('status')!='success':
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


def lyrics(artist,title):
    query = urllib.parse.urlencode({'track_name':title,'artist_name':artist})
    rows = fetch('https://lrclib.net/api/search?'+query)
    exact = {r['syncedLyrics'] for r in rows if r.get('syncedLyrics')
             and (r.get('artistName') or '').casefold()==artist.casefold()
             and (r.get('trackName') or '').casefold()==title.casefold()}
    return parse_lrc(exact.pop()) if len(exact)==1 else []


class MusicFrames:
    """Observe the capture queue without pausing the file clock or waiting for network I/O."""
    def __init__(self, frames, tasks, cfg, emit):
        import onnxruntime as ort
        path = Path(__file__).resolve().parents[1]/'models'/'yamnet'/'yamnet.onnx'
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
        self.key=(cfg.get('auddKey') or '').strip() if (cfg.get('songLookup') and
            cfg.get('source') in ('file','url','system') and not cfg.get('dualChannel')) else ''
        self.marker=cfg.get('musicMarker',False)
        self.sync=bool(cfg.get('songLyrics'))
        self.history=deque(maxlen=250 if self.key else 30)
        self.intervals=deque(maxlen=256)
        self.clock=self.run=self.quiet=self.tick=0
        self.generation=self.serial=0
        self.active=self.failed=False
        self.result=self.job=self.song=self.seen_result=None
        self.next_probe=0
        self.seen=None
        self.lines=[]
        self.times=[]
        self.epoch=0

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
            self.emit('diagnostic',text='音乐检测已暂停，继续语音识别')
        return item

    def reset(self):
        self.active=False
        self.run=self.quiet=0
        self.history.clear()
        self.generation+=1
        self.result=self.seen=self.song=None
        self.lines=[];self.times=[]

    def is_music(self, audio):
        if len(audio)<6400 or np.max(np.abs(audio))<.002:
            return False
        scores=self.model.run([self.output],{self.input:np.asarray(audio,dtype=np.float32)})[0]
        speech=np.max(scores[:,:4],axis=1)
        song=np.maximum(scores[:,132],np.max(scores[:,24:33],axis=1))
        return bool(np.mean(song)>.52 and np.mean(speech)<.21 and np.max(speech)<.65)

    def suppress(self, task):
        if self.failed or getattr(task,'music',None):
            return False
        if task.audio is None:
            # Streaming ASR can emit a transcript without retaining raw audio.
            start,end=task.time_range
            return any(a<=start+.12 and b>=end-.12 for a,b in self.intervals.copy())
        try:
            return self.is_music(task.audio)
        except Exception:
            self.failed=True
            self.emit('diagnostic',text='音乐检测已暂停，继续语音识别')
            return False

    def enqueue(self, stamp, text, end, kind='tag', translated=''):
        self.serial+=1
        now=self.clock/RATE
        task=TranslationTask(None,(now,max(now+.1,end)))
        task.final_frame_ns=stamp
        task.seq=1000000000+self.serial
        task.music=kind
        task.transcript=text
        task.translation=translated
        self.tasks.put(task)

    def identify(self,generation,audio,start):
        try:
            match=recognize_song(audio,self.key)
            if not match or generation!=self.generation:
                return
            artist,title,offset=match
            self.result=(generation,artist,title,None,[])
            if self.sync and offset is not None:
                lines=lyrics(artist,title)
                self.result=(generation,artist,title,start-offset,lines)
        except Exception:
            self.emit('diagnostic',text='歌曲或歌词未能匹配，继续本地听译')

    def observe(self,frame,stamp):
        self.clock+=len(frame)
        self.history.append(frame)
        self.tick+=1
        now=self.clock/RATE
        if self.tick%15==0 and len(self.history)>=30:
            detected=self.is_music(np.concatenate(list(self.history)[-30:]))
            self.run=self.run+1 if detected else 0
            self.quiet=0 if detected else self.quiet+1
            if self.active and self.quiet>=3:
                self.reset()
                return
            if self.active and detected:
                self.intervals[-1]=(self.intervals[-1][0],now)
            if not self.active and self.run>=3:
                self.active=True
                self.intervals.append((now-1.92,now))
                if self.marker:
                    self.enqueue(stamp,'🎵',now+1.9)
            if self.key and self.run>=17 and now>=self.next_probe and len(self.history)==250 and (
                    not self.job or not self.job.is_alive()):
                self.next_probe=now+45
                self.job=threading.Thread(target=self.identify,args=(self.generation,np.concatenate(self.history),now-8),daemon=True)
                self.job.start()
        if not self.active or self.quiet:
            return
        result=self.result
        if result is not None and result[0]==self.generation and result is not self.seen_result:
            self.seen_result=result
            _,artist,title,epoch,lines=result
            if (artist,title)!=self.song:
                self.song=(artist,title)
                self.enqueue(stamp,'🎵 '+title+' · '+artist,now+2.5)
                self.lines=[];self.times=[]
                self.seen=None
            if lines:
                self.lines=lines
                self.times=[row[0] for row in lines]
                self.epoch=epoch
        if self.times:
            t=now-self.epoch
            i=bisect.bisect_right(self.times,t)-1
            if i>=0 and self.seen!=i:
                self.seen=i
                start,line,translated=self.lines[i]
                end=min(start+8,self.times[i+1] if i+1<len(self.times) else start+5)
                if t<end-.12:
                    self.enqueue(stamp,line,self.epoch+end,'lyric',translated)
