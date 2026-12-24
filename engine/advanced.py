"""Advanced desktop options. No optional ML imports during normal startup."""
import json
import queue
import re
import threading
import urllib.error
import urllib.parse
import urllib.request
from model_store import UserError

def number(cfg,key,default,low,high):
    value=cfg.get(key,default)
    if type(value) not in (int,float) or not low<=value<=high:
        raise UserError('请检查音频参数 · '+key)
    return value

def slicing(cfg):
    lo=number(cfg,'minAudio',.5,.032,30)
    hi=number(cfg,'maxAudio',30,.1,60)
    target=number(cfg,'targetAudio',5,.1,60)
    if not lo<=target<=hi:
        raise UserError('分段长度需满足最短 ≤ 目标 ≤ 最长')
    return (lo,hi,target,number(cfg,'silence',1,.032,10),cfg.get('dynamicSilence',True),
            number(cfg,'prefix',.5,0,5),number(cfg,'vad',.35,0,1),cfg.get('dynamicVad',True))

def formats(cfg,cookie):
    from yt_dlp import YoutubeDL
    from stream_tools import RUNTIMES, ffmpeg_path
    from stream_translator_gpt.stream_source import HINTS, StreamMonitor, failure_kind
    monitor = StreamMonitor(lambda text: None)
    options=dict(js_runtimes=dict(RUNTIMES),ffmpeg_location=ffmpeg_path(),logger=monitor,cookiefile=cookie,cachedir=False,noplaylist=True,playlistend=1,quiet=True,
                 socket_timeout=12,retries=1,extractor_retries=1,enable_file_urls=False,
                 skip_download=True)
    if cfg.get('_proxy') is not None:
        options['proxy']=cfg['_proxy']
    try:
        with YoutubeDL(options) as ydl:
            info=ydl.extract_info(cfg['url'].strip(),download=False)
        if 'entries' in info:
            info=next(iter(info['entries']))
        result={}
        for row in info.get('formats',[]):
            key=str(row.get('format_id',''))
            if not re.fullmatch(r'[a-zA-Z0-9._-]{1,80}',key) or row.get('acodec')=='none':
                continue
            parts=[key,row.get('ext'),row.get('acodec'),row.get('language')]
            if row.get('abr'):
                parts.append(str(round(row['abr']))+' kbps')
            result[key]=' · '.join(str(p)[:48] for p in parts if p)
            if len(result)>=300:
                break
        if not result:
            raise ValueError
        return result
    except Exception as exc:
        kind = monitor.category or failure_kind(exc)
        if kind in ('network', 'format') and monitor.needs_tools:
            kind = 'tools'
        raise UserError(HINTS[kind] if kind != 'network' else '未找到音频格式，请检查链接、访问权限和代理') from None

def extra_params(cfg):
    params={}
    for key,api,choices in (
        ('reasoning','reasoning_effort',('none','minimal','low','medium','high','xhigh','max')),
        ('verbosity','verbosity',('low','medium','high')),
        ('serviceTier','service_tier',('auto','default','flex','priority'))):
        v=cfg.get(key)
        if v:
            if v not in choices:
                raise UserError('请检查模型高级参数')
            params[api]=v
    cache=(cfg.get('cacheKey') or '').strip()
    if cache:
        params['prompt_cache_key']=cache
    raw=(cfg.get('extraBody') or '').strip()
    if raw:
        try:
            def check_fields(obj):
                for field in obj:
                    key=re.sub('[^a-z0-9]','',field.lower())
                    if key in ('headers','extraheaders','apikey','authorization','cookie','password','secret',
                               'accesstoken','refreshtoken','bearer','token','proxy','baseurl',
                               'webhook','tools','toolchoice','functions','functioncall','custompipeline'):
                        raise ValueError
                return obj
            extra=json.loads(raw,object_hook=check_fields)
            if not isinstance(extra,dict) or len(raw.encode())>8192:
                raise ValueError
            json.dumps(extra,allow_nan=False)
        except (ValueError,RecursionError):
            raise UserError('扩展请求体必须是有效的 JSON 对象') from None
        reserved={'messages','input','instructions','model','stream','tools','functions','response_format',
                  'headers','api_key','authorization','base_url','extra_headers','extra_query','proxy',
                  'reasoning_effort','verbosity','service_tier','prompt_cache_key','top_p','temperature'}
        if any(k.lower() in reserved for k in extra):
            raise UserError('扩展请求体含保留字段，请改用对应的设置项')
        params.update(extra)
    return params

def output_text(cfg,src,dst,start,end):
    lines=[]
    if cfg.get('outputTime',True):
        def stamp(ms):
            return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02}.{ms%1000:03}'
        lines.append(stamp(start)+' --> '+stamp(end))
    only_b=bool(cfg.get('translationOnly') and cfg.get('service')!='off')
    only_a=bool(cfg.get('sourceOnly') and not only_b)
    if not only_b:
        lines.append(src)
    if dst and not only_a:
        lines.append(dst)
    return '\n'.join(lines) if (not only_b or dst) else ''

def channels(cfg,endpoint):
    routes=[]
    if cfg.get('sendCq'):
        raw=cfg.get('cqUrl') or ''
        base,_,query=raw.partition('?')
        url=endpoint(base)
        try:
            fields=dict(urllib.parse.parse_qsl(query,strict_parsing=True,max_num_fields=4))
        except ValueError:
            raise UserError('请检查 CQHTTP 会话参数') from None
        if any(k not in ('user_id','group_id','message_type') or
               (v not in ('private','group') if k=='message_type' else not re.fullmatch(r'[0-9]{1,20}',v))
               for k,v in fields.items()):
            raise UserError('CQHTTP 仅支持 user_id、group_id 和 message_type')
        token=(cfg.get('cqToken') or '').strip()
        if token and (not token.isascii() or not token.isprintable()):
            raise UserError('请检查 CQHTTP 令牌')
        routes.append(('CQHTTP',url,{'Authorization':'Bearer '+token} if token else {},fields))
    if cfg.get('sendDiscord'):
        url=cfg.get('discordHook') or ''
        if not re.fullmatch(r'https://(?:(?:ptb|canary)\.)?discord(?:app)?\.com/api/(?:v\d+/)?webhooks/\d+/[\w.-]+',url,re.ASCII):
            raise UserError('请填写有效的 Discord Webhook')
        routes.append(('Discord',url,{},dict(allowed_mentions={'parse':[]})))
    if cfg.get('sendTelegram'):
        token=cfg.get('telegramToken') or ''
        chat=cfg.get('chatId') or ''
        if not re.fullmatch(r'[0-9]+:[A-Za-z0-9_-]+',token) or not re.fullmatch(r'-?\d+|@[A-Za-z0-9_]+',chat):
            raise UserError('请检查 Telegram 令牌和会话 ID')
        routes.append(('Telegram','https://api.telegram.org/bot'+token+'/sendMessage',{},
                       dict(chat_id=chat,disable_web_page_preview=True)))
    return routes

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None

def post(route,text):
    name,url,headers,base=route
    field={'CQHTTP':'message','Discord':'content','Telegram':'text'}[name]
    for pos in range(0,len(text),1000):
        body={**base,field:text[pos:pos+1000]}
        if name=='CQHTTP':
            body['auto_escape']=True
        req=urllib.request.Request(url,json.dumps(body).encode(),{**headers,'Content-Type':'application/json'})
        handlers=[NoRedirect]
        if urllib.parse.urlsplit(url).hostname in ('127.0.0.1','localhost','::1'):
            handlers.append(urllib.request.ProxyHandler({}))
        with urllib.request.build_opener(*handlers).open(req,timeout=6) as resp:
            result=resp.read(65537)
            if result and name!='Discord':
                try:
                    data=json.loads(result)
                except ValueError:
                    if name=='Telegram':
                        raise
                else:
                    if isinstance(data,dict) and (data.get('ok') is False or data.get('status')=='failed' or data.get('retcode',0)!=0):
                        raise ValueError

class Publisher:
    """Separate bounded queues so a stalled destination cannot block ASR."""
    def __init__(self,cfg,endpoint,emit):
        self.cfg=cfg
        self.emit=emit
        self.jobs=[]
        for target in channels(cfg,endpoint):
            q=queue.Queue(24)
            t=threading.Thread(target=self._send,args=(q,target),daemon=True)
            self.jobs.append((q,t))
            t.start()

    def _send(self,q,target):
        while (text:=q.get()) is not None:
            try:
                post(target,text)
            except Exception:
                self.emit('diagnostic',text=target[0]+' 推送失败，请检查地址、权限或代理')

    def send(self,*args):
        if not self.jobs:
            return
        text=output_text(self.cfg,*args)
        if not text:
            return
        for q,_ in self.jobs:
            try:
                q.put_nowait(text)
            except queue.Full:
                self.emit('diagnostic',text='推送队列已满，已跳过本句')

    def close(self):
        import time
        deadline=time.monotonic()+7
        for q,t in self.jobs:
            try:
                q.put(None,timeout=.05)
            except queue.Full:
                pass
        for _,t in self.jobs:
            t.join(max(0,deadline-time.monotonic()))
            if t.is_alive():
                self.emit('diagnostic',text='部分消息未能在结束前送达')
