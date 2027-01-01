"""Local Whisper inference for the Win32 worker. No network model resolver."""
import ctypes
import math
from types import SimpleNamespace

from model_store import UserError


def check_mode(mode):
    if mode not in ('tiny', 'tiny.en', 'base', 'base.en'):
        raise UserError('32 位地址空间有限，请选 Tiny 或 Base，使用大模型请改用 64 位版')
    # These wheels require AVX2. Fail before loading native code on older PCs.
    if not ctypes.windll.kernel32.IsProcessorFeaturePresent(40):
        raise UserError('当前 32 位识别组件需要 AVX2，请改用接口识别')


class Session:
    def __init__(self, cfg, folder, threads, progress):
        check_mode(cfg['mode'])
        import vulkan_model
        import _pywhispercpp as w
        self.w = w
        self.threads = min(max(1, threads), 8)
        self.model = SimpleNamespace(device='cpu', compute_type='whisper.cpp',
                                     is_multilingual=not cfg['mode'].endswith('.en'))
        path = vulkan_model.prepare(cfg, folder, progress, cpu=True)
        options = w.whisper_context_default_params()
        options.use_gpu = False
        self.ctx = w.whisper_init_from_file_with_params(str(path), options)
        if self.ctx is None:
            raise UserError('无法初始化 32 位 Whisper，请切回 Tiny')

    def release_segment(self):
        # Unlike CTranslate2, whisper.cpp retains only its reusable context.
        pass

    def close(self):
        ctx, self.ctx = self.ctx, None
        if ctx is not None:
            self.w.whisper_free(ctx)

    def __del__(self):
        if getattr(self, 'ctx', None) is not None:
            self.close()

    def transcribe(self, audio, *, language=None, task='transcribe', beam_size=1,
                   initial_prompt=None, max_new_tokens=0, **kwargs):
        import numpy as np
        w, ctx = self.w, self.ctx
        strategy = w.whisper_sampling_strategy
        p = w.whisper_full_default_params(strategy.WHISPER_SAMPLING_BEAM_SEARCH
                                          if beam_size > 1 else strategy.WHISPER_SAMPLING_GREEDY)
        p.print_progress = p.print_realtime = p.print_timestamps = False
        p.n_threads = self.threads
        p.no_context = p.no_timestamps = True
        if task != 'transcribe':
            raise UserError('32 位版请选择翻译接口或 Ollama')
        p.translate = False
        p.language = (language or 'auto') if self.model.is_multilingual else 'en'
        p.temperature = p.temperature_inc = 0.0
        if beam_size > 1:
            p.beam_search = {'beam_size': min(beam_size, 5), 'patience': -1.0}
        else:
            p.greedy = {'best_of': 1}
        if initial_prompt:
            p.initial_prompt = initial_prompt
        if max_new_tokens:
            p.max_tokens = max_new_tokens
        samples = np.ascontiguousarray(audio, dtype=np.float32)
        if w.whisper_full(ctx, p, samples, len(samples)) != 0:
            raise UserError('32 位语音识别失败，请检查内存或切换 Tiny')
        detected = w.whisper_full_lang_id(ctx)
        spoken = w.whisper_lang_str(detected) if detected >= 0 else language or 'auto'
        segments = []
        for i in range(w.whisper_full_n_segments(ctx)):
            raw = w.whisper_full_get_segment_text(ctx, i)
            n = w.whisper_full_n_tokens(ctx, i)
            avg = sum(math.log(max(w.whisper_full_get_token_p(ctx,i,j), 1e-9))
                      for j in range(n)) / max(1, n)
            segments.append(SimpleNamespace(text=raw.decode('utf8', errors='replace'), avg_logprob=avg))
        return segments, SimpleNamespace(language=spoken)
