"""On-device Trelis Speaker Separation 1 for final Whisper turns only.

The optional extension is built separately. No downloaded Python code is
executed from the model cache. The rolling window only lives in this session.
"""
from collections import deque
import hashlib
import json
import os
from pathlib import Path
import sys
import time

import numpy as np

import model_store
from model_store import UserError
from stream_translator_gpt.common import FRAME_DURATION, SAMPLES_PER_FRAME, TranslationTask

EXT = model_store.ROOT / 'Extensions' / 'Trelis'
# Apache-2.0 reference modules from the official Space, pinned at build time.
SOURCE = {
    'separator.py': 'af92dd58a7c7a268031c2d016e25a79195e21b5f969c3a6a8db860d0d139fc1d',
    'audiovae.py': '694f58b6619429180f208aa27528b1f89a71e076afca6c659b94972d2084b8e5',
}
MAX_FRAMES = 250  # 8 seconds including past context
TRIGGER = 5       # 160 ms of joint activity in a single turn


def load(cfg, notify):
    for name, sha in SOURCE.items():
        module = EXT / name
        if (not module.is_file() or module.stat().st_size > 65536
                or hashlib.sha256(module.read_bytes()).hexdigest() != sha):
            raise UserError('请使用含 Trelis 运行库的试用版，或关闭人声分离')
    path = model_store.folder(dict(cfg, mode='trelis'))
    files = model_store.CATALOG['trelis']['files']
    if not all(model_store.verified(path / name, *spec) for name, spec in files.items()):
        raise UserError('请下载或修复 Trelis 人声分离模型')
    # Keep imports isolated from the Whisper-only path and the user's Python.
    os.environ['HF_HUB_OFFLINE'] = '1'
    os.environ['HF_HUB_DISABLE_TELEMETRY'] = '1'
    sys.path.append(str(EXT))
    targets = None
    if cfg.get('targetSpeaker') is True:
        import target_speaker
        targets = target_speaker.load(cfg.get('multiStage') is True)
    try:
        references = cfg.get('voiceReference') is True
        network = Network(path, references)
        if references and network.voice is None:
            references = False
            notify('diagnostic', text='声音参考不可用，已恢复普通分离', referenceFailed=True)
        # A cold CUDA launch can block the diarizer longer than the entire
        # live capture queue. Prime with synthetic silence before opening it.
        start = time.perf_counter()
        silence = np.zeros(30*SAMPLES_PER_FRAME, np.float32)
        probabilities = np.full((30,2), .6, np.float32)
        network(silence, probabilities)
        network.torch.cuda.empty_cache()
        if references:
            try:
                # Prime the reference convolution and prompt layers *before*
                # live capture. Leave room for the long-window decoder and ASR.
                if network.torch.cuda.mem_get_info()[0] >= 1536*2**20:
                    network.voice.cuda()
                network(silence, probabilities, [network.encode(silence), None])
            except Exception:
                references = False
                network.voice = None
                notify('diagnostic', text='声音参考不可用，已恢复普通分离', referenceFailed=True)
            network.torch.cuda.empty_cache()
        device = next(network.voice.parameters()).device.type if references else None
        notify('diagnostic', text='Trelis · CUDA'+(' · ref '+device.upper() if device else ''),
               referenceDevice=device,
               warmSeparationMs=round((time.perf_counter()-start)*1000))
        return Router(network, notify, references, cfg.get('trackQuality') is True, targets)
    except ImportError as exc:
        raise UserError('请使用含 Trelis 运行库的试用版，或关闭人声分离') from exc
    except Exception as exc:
        raise UserError('Trelis 加载失败，请检查 NVIDIA 显存和运行库，或关闭人声分离') from exc


class Network:
    def __init__(self, path, references=False):
        import torch
        from safetensors.torch import load_file
        from transformers import SeamlessM4TFeatureExtractor
        import separator
        import audiovae

        self.torch = torch
        self.stno = separator.stno_from_probs
        if not torch.cuda.is_available():
            raise RuntimeError('CUDA unavailable')
        torch.set_num_threads(2)
        self.fe = SeamlessM4TFeatureExtractor(feature_size=80, num_mel_bins=80,
            sampling_rate=16000, stride=2, padding_value=1, return_attention_mask=True)
        cfg = json.loads((path / 'config.json').read_text('utf8'))
        vae_cfg = audiovae.AudioVAEConfig(**json.loads((path / 'audiovae_config.json').read_text('utf8')))
        # Materialize the 639M weights once. No random large CPU model first.
        with torch.device('meta'):
            model = separator.SpeakerSeparator(cfg)
            vae = audiovae.AudioVAE(vae_cfg)
            decoder = vae.decoder
        self.voice = None
        if references:
            try:
                import voice_reference
                self.voice = voice_reference.voice_encoder(vae.encoder,path / 'audiovae.safetensors')
            except Exception:
                # Missing/unsupported reference weights must not disable separation.
                self.voice = None
        result = model.load_state_dict(load_file(path / 'model.safetensors'), strict=False, assign=True)
        if result.missing_keys or set(result.unexpected_keys) - {'encoder.ssl.masked_spec_embed'}:
            raise ValueError(result)
        decoder.load_state_dict({k[8:]: v for k,v in load_file(path / 'audiovae.safetensors').items()
                                 if k.startswith('decoder.')}, assign=True)
        for layer in decoder.modules():
            if hasattr(layer, 'weight_g'):
                torch.nn.utils.remove_weight_norm(layer)
        self.model = model.eval().to('cuda', dtype=torch.bfloat16)
        self.decoder = decoder.eval().to('cuda', dtype=torch.float32)
        self.rate = torch.tensor([48000], device='cuda', dtype=torch.int32)

    def encode(self, pcm):
        import voice_reference
        return voice_reference.encode_voice(self, pcm)

    def __call__(self, audio, probabilities, prompts=None):
        import soxr
        torch = self.torch
        with torch.inference_mode():
            # Pad the last 80 ms bin instead of losing the end of a word.
            # Average exactly 5 x 32 ms into two adjacent 80 ms bins.
            p = np.pad(probabilities, ((0, -len(probabilities) % 5), (0,0)))
            p = np.repeat(p, 2, axis=0).reshape(-1,5,p.shape[1]).mean(1)
            stno = self.stno(torch.from_numpy(p)).cuda()
            x = audio * (.9 / max(1e-5, np.max(np.abs(audio))))
            features = self.fe(x, sampling_rate=16000, return_tensors='pt')['input_features']
            if prompts is None:
                latents = self.model.separate(features.cuda(), stno, steps=4, seed=0)
            else:
                import voice_reference
                latents = voice_reference.conditioned(self, features.cuda(), stno, prompts)
            decoded = self.decoder(latents.float(), self.rate)[:,0].clamp(-1,1).cpu().numpy()
            # Whisper expects 16 kHz. Use bandlimited resampling, not decimation.
            tracks = soxr.resample(np.ascontiguousarray(decoded.T), 48000, 16000).T
            if not np.isfinite(tracks).all():
                raise ValueError('Invalid Trelis audio')
            return np.pad(tracks, ((0,0),(0,max(0,len(x)-tracks.shape[1]))))[:, :len(x)]


class Router:
    def __init__(self, network, notify, references=False, quality=False, targets=None):
        self.network = network
        self.notify = notify
        self.window = deque(maxlen=MAX_FRAMES)
        self.failed = False
        self.voices = None
        self.quality = quality
        self.targets = targets
        self.vad = None
        if references:
            from voice_reference import Voices
            self.voices = Voices(MAX_FRAMES)

    def reset(self):
        self.window.clear()
        if self.targets:
            self.targets.reset()
        if self.voices:
            self.voices.clear()

    def append(self, stamp, audio, activity):
        self.window.append((stamp, audio, activity))
        if self.voices:
            self.voices.observe(audio, activity)
        if self.targets:
            try:
                self.targets.observe(audio,activity)
            except Exception:
                self.disable_targets()

    def disable_targets(self):
        self.targets = None
        self.notify('diagnostic', text='目标说话人提取不可用，已保留 Trelis 分离', tseFailed=True)

    def disable_references(self):
        self.voices.clear()
        self.voices = None
        if isinstance(self.network, Network):
            self.network.voice = None
        self.notify('diagnostic', text='声音参考不可用，已恢复普通分离', referenceFailed=True)

    def route(self, task):
        """Fallback is the exact original Whisper task. Never send a partial set on error."""
        if not task.overlap or self.failed:
            return [task]
        start,end = task.time_range
        n = round((end-start)/FRAME_DURATION)
        if n > len(self.window) or n < TRIGGER:
            return [task]
        frames = list(self.window)[-min(MAX_FRAMES,n+94):]
        activity = np.asarray([v for _,_,v in frames], np.float32)
        active = activity[-n:] > .5
        joint = active & (active.sum(axis=1) >= 2)[:,None]
        if (joint.sum(axis=0) >= TRIGGER).sum() < 2:
            return [task]
        slots = np.flatnonzero(active.sum(axis=0) >= TRIGGER)
        # Bound worst-case GPU work. Never silently drop a fourth participant.
        if len(slots) > 3:
            return [task]
        begin = time.perf_counter()
        try:
            audio = np.concatenate([pcm for _,pcm,_ in frames])
            prompts = None
            if self.voices:
                try:
                    first_joint = int(np.flatnonzero(joint.any(axis=1))[0])
                    prompts = self.voices.prompts(slots,n,first_joint,self.network.encode)
                except Exception:
                    self.disable_references()
            used = sum(p is not None for p in prompts) if prompts else 0
            if used:
                try:
                    tracks = self.network(audio,activity[:,slots],prompts)
                except Exception:
                    self.disable_references()
                    prompts = None
                    used = 0
            if not used:
                tracks = self.network(audio, activity[:,slots])
            tse = {}
            if self.targets:
                try:
                    tracks,tse = self.targets.refine(audio,active[:,slots],slots,tracks,
                                                     activity[-n:,slots])
                except Exception:
                    self.disable_targets()
            rows = []
            signals = []
            first = len(frames)-n

            def append_cut(name,a,b,left,pcm,short,second=False):
                if not len(pcm) or np.std(pcm)<.001:
                    return
                row = TranslationTask(np.pad(pcm,(1600,3200)),
                    (start+a*FRAME_DURATION,start+b*FRAME_DURATION))
                row.final_frame_ns = frames[first+b-1][0]
                row.speaker = name
                row.overlap = row.separated = True
                row.cascade = short
                row.redetected = second
                rows.append(row)
                signals.append(((first+left)*SAMPLES_PER_FRAME,pcm))

            for slot, track in zip(slots, tracks, strict=True):
                ticks = np.flatnonzero(active[:,slot])
                a,b = int(ticks[0]), int(ticks[-1])+1
                name = chr(65+slot)
                if name in tse.get('tseSecondPair',[]):
                    continue
                cuts = tse.get('tseChunks',{}).get(name)
                for a,b,left,right in cuts or [(a,b,max(0,a-4),b)]:
                    i,j = (first+left)*SAMPLES_PER_FRAME,(first+right)*SAMPLES_PER_FRAME
                    append_cut(name,a,b,left,track[i:j],bool(cuts))
            if tse.get('tseSecondPair') or tse.get('tseSecondExtra'):
                for name,a,b,left,right,pcm in self.targets.second_cuts:
                    append_cut(name,a,b,left,pcm,True,True)
                self.targets.second_cuts = []
            distinct = len({row.speaker for row in rows})
            if self.quality and distinct >= 2:
                try:
                    from stream_translator_gpt.audio_slicer import VAD
                    from track_quality import inspect
                    if self.vad is None:
                        self.vad = VAD()
                    for row, stats in zip(rows, inspect(self.vad,signals), strict=True):
                        if row.cascade:
                            stats['cascade'] = True
                        row.track_quality = stats
                except Exception:
                    self.quality = False
                    self.notify('diagnostic', text='语音质量检测不可用，已保留分离结果', qualityFailed=True)
            elapsed = round((time.perf_counter()-begin)*1000)
            names = [chr(65+k) for k,p in zip(slots,prompts or []) if p is not None]
            status = f'Trelis · {distinct} / {len(slots)}'
            if self.voices:
                status += ' · ref '+(','.join(names) or '–')
            if tse:
                accepted = ','.join(tse['tseDirect']+tse['tseResidual']) or '–'
                status += f' · TSE {accepted}'
            if tse.get('tseStage2'):
                status += ' · ×2 '+(','.join(tse['tseChunks']) or '–')
            elif tse.get('tseStageFailed'):
                status += ' · ×2 → TSE'
            if 'tseSecondMs' in tse:
                ids = tse['tseSecondPair']+tse['tseSecondExtra']
                status += ' · N3² '+(','.join(ids) or '–')
            if tse.get('tseSecondFailed'):
                status += ' · N3² → ×2'
            self.notify('diagnostic', text=f'{status} · {elapsed} ms', **tse,
                        separationReferenceIds=names,
                        separationReferences=used,separationSlots=len(slots),
                        separationMs=elapsed,
                        separationTracks=len(rows), separationStart=round(start*1000),
                        separationEnd=round(end*1000))
            if distinct >= 2:
                return sorted(rows, key=lambda row: row.time_range[1])
        except Exception:
            self.failed = True
            self.network = None
            self.reset()
            self.targets = None
            self.voices = None
            self.notify('diagnostic', text='Trelis 分离失败，本次会话已切回 Whisper 主讲人模式')
        if self.failed and 'torch' in sys.modules:
            # The exception traceback has released its GPU temporaries.
            sys.modules['torch'].cuda.empty_cache()
        return [task]
