"""Private x64 binding for the pinned whisper.cpp build. Only used by the isolated worker."""
import ctypes as c
import os

P,I,B,F,S=c.c_void_p,c.c_int,c.c_bool,c.c_float,c.c_char_p


class Context(c.Structure):
    _fields_=[('gpu',B),('flash',B),('index',I),('dtw',B),('preset',I),('top',I),
              ('n_heads',c.c_size_t),('heads',P),('memory',c.c_size_t)]


class Full(c.Structure):
    _fields_=[('strategy',I),('threads',I),('text_ctx',I),('offset',I),('duration',I),
              ('translate',B),('no_context',B),('no_timestamps',B),('single',B),
              ('special',B),('progress',B),('realtime',B),('timestamps',B),('token_ts',B),
              ('pt',F),('ptsum',F),('length',I),('split',B),('tokens',I),('debug',B),
              ('audio_ctx',I),('tdrz',B),('regex',S),('prompt',S),('carry',B),('prompt_tokens',P),
              ('prompt_count',I),('language',S),('detect',B),('blank',B),('non_speech',B),
              ('temperature',F),('initial_ts',F),('penalty',F),('increment',F),('entropy',F),
              ('logprob',F),('no_speech',F),('best',I),('beam',I),('patience',F),
              ('callbacks',P*10),('rules',P),('rule_count',c.c_size_t),('start_rule',c.c_size_t),
              ('grammar_penalty',F),('vad',B),('vad_path',S),('vad_params',I*6)]


def bind(lib,symbol,result,*args):
    fn=getattr(lib,symbol)
    fn.restype=result
    fn.argtypes=args
    return fn


class Native:
    def __init__(self,folder,model,card,threads):
        self.threads=threads
        self.tiny=model.name.startswith('whisper-tiny-')
        os.environ['GGML_VK_VISIBLE_DEVICES']=str(card['index'])
        self.directory=os.add_dll_directory(str(folder))
        self.libs=[c.CDLL(str(folder/(n+'.dll')),winmode=0x900) for n in
                   ('ggml-base-whisper','ggml-cpu-whisper','ggml-vulkan-whisper','ggml-whisper','whisper')]
        vk=self.libs[2]
        if bind(vk,'ggml_backend_vk_get_device_count',I)()!=1:
            raise RuntimeError('Vulkan unavailable')
        desc=c.create_string_buffer(512)
        bind(vk,'ggml_backend_vk_get_device_description',None,I,P,c.c_size_t)(0,desc,512)
        self.name=desc.value.decode('utf8','replace')
        if self.name!=card['name']:
            raise RuntimeError('Vulkan adapter mismatch')
        w=self.libs[-1]
        if bind(w,'whisper_version',S)()!=b'1.9.6-dev':
            raise RuntimeError('Vulkan ABI mismatch')
        self.gpu=False
        self.failed=False
        @c.CFUNCTYPE(None,I,S,P)
        def log(level,text,_):
            if b'using Vulkan0 backend' in text:
                self.gpu=True
            if b'failed to initialize Vulkan' in text:
                self.failed=True
        self.log=log
        bind(w,'whisper_log_set',None,type(log),P)(log,None)
        params=bind(w,'whisper_context_default_params',Context)()
        params.gpu=True
        params.index=0
        self.ctx=bind(w,'whisper_init_from_file_with_params',P,S,Context)(str(model).encode(),params)
        if not self.ctx or not self.gpu or self.failed:
            raise RuntimeError('Vulkan initialization failed')
        self.multi=bool(bind(w,'whisper_is_multilingual',I,P)(self.ctx))
        self.defaults=bind(w,'whisper_full_default_params',Full,I)
        self.full=bind(w,'whisper_full',I,P,Full,P,I)
        self.count=bind(w,'whisper_full_n_segments',I,P)
        self.text=bind(w,'whisper_full_get_segment_text',S,P,I)
        self.lang=bind(w,'whisper_lang_str',S,I)
        self.lang_id=bind(w,'whisper_full_lang_id',I,P)
        self.free=bind(w,'whisper_free',None,P)

    def transcribe(self,data,opts):
        n=len(data)//4
        width=opts.get('beam_size',1)
        p=self.defaults(int(width>1))
        p.threads=self.threads
        p.translate=opts.get('task')=='translate'
        p.no_context=True
        # With Tiny, forcing a single untimed Japanese segment can exhaust
        # the token window repeating the same sentence. Keep the decoder's
        # internal segment boundaries; only join its text below.
        segment_ja=self.tiny and not p.translate and opts.get('language')=='ja' and n<=16000*10
        p.no_timestamps=not segment_ja
        p.single=not segment_ja
        p.special=p.progress=p.realtime=p.timestamps=False
        p.language=(opts.get('language') or 'auto').encode()
        p.prompt=(opts.get('initial_prompt') or '').encode() or None
        p.temperature=p.increment=0.
        p.best=1
        if width>1:
            p.beam=width
        p.tokens=opts.get('max_new_tokens',0)
        # Shorter contexts lost words in Japanese endings. Keep 6.4 seconds
        # minimum and the full context for automatic language detection.
        if opts.get('language') and not p.translate and n<=16000*10:
            p.audio_ctx=max(320,((n+15999)//16000+2)*50)
        if self.full(self.ctx,p,data,n) or self.failed:
            raise RuntimeError('Vulkan inference failed')
        text=b''.join(self.text(self.ctx,j) for j in range(self.count(self.ctx)))
        return text.decode('utf8','replace').strip(),self.lang(self.lang_id(self.ctx)).decode()
