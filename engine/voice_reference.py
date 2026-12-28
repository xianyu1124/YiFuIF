"""Session-only conditioning for Trelis. Only past solo frames may be used."""
from collections import deque
import numpy as np

# Capture frames are 32 ms. Use at most 2.88 seconds per input slot.
# Retain space for the current turn until its first overlap is known.
MIN_SOLO = 30
MAX_SOLO = 90
EXPIRY = 90 * 1000 // 32


class Voices:
    def __init__(self, window):
        self.capacity = window + MAX_SOLO
        self.clear()

    def clear(self):
        self.clips = {}
        self.clock = 0
        self.cache = {}

    def observe(self, pcm, scores):
        self.clock += 1
        best = int(scores.argmax())
        if (scores[best] > .55 and np.count_nonzero(scores >= .15) == 1
                and np.std(pcm) > .001 and np.max(np.abs(pcm)) < .999):
            if best not in self.clips:
                self.clips[best] = deque(maxlen=self.capacity)
            self.clips[best].append((self.clock, pcm.copy()))
        if self.clock % 32 == 0:
            for k,q in self.clips.items():
                while q and self.clock-q[0][0] > EXPIRY:
                    q.popleft()
                if not q or (k in self.cache and self.clock-self.cache[k][0][0] > EXPIRY):
                    self.cache.pop(k,None)

    def past(self, slot, cutoff):
        eligible = [(t,pcm) for t,pcm in self.clips.get(slot,())
                    if t <= cutoff and self.clock-t <= EXPIRY]
        # Exclude brief flicker, especially at a speaker change.
        pieces = []
        begin = 0
        for i in range(1,len(eligible)+1):
            if i == len(eligible) or eligible[i][0] > eligible[i-1][0]+1:
                if i-begin >= 5:
                    pieces.extend(eligible[begin:i])
                begin = i
        return pieces[-MAX_SOLO:]

    def prompts(self, slots, n, first_joint, encode):
        """Exclude everything from the first overlap to the end of this turn."""
        cutoff = self.clock-n+first_joint
        prompts = []
        for slot in slots:
            past = self.past(slot,cutoff)
            if len(past) < MIN_SOLO:
                prompts.append(None)
                continue
            key = (past[0][0],past[-1][0],len(past))
            if slot not in self.cache or self.cache[slot][0] != key:
                self.cache[slot] = key,encode(np.concatenate([pcm for _,pcm in past]))
            prompts.append(self.cache[slot][1])
        return prompts


def voice_encoder(vae, path):
    """Only the 16 kHz encoder weights are needed alongside the existing decoder."""
    from safetensors import safe_open
    from torch.nn.utils import remove_weight_norm
    with safe_open(path, framework='pt', device='cpu') as f:
        vae.load_state_dict({k[8:]:f.get_tensor(k) for k in f.keys() if k.startswith('encoder.')},
                            assign=True)
    for layer in vae.modules():
        if hasattr(layer,'weight_g'):
            remove_weight_norm(layer)
    return vae.eval()


def encode_voice(network, pcm):
    """YiFuIF adaptation. The Space declares the prompt weights but no forward()."""
    torch = network.torch
    F = torch.nn.functional
    model = network.model
    enc = model.bridge.prompt_enc
    with torch.inference_mode():
        x = pcm * (.9/max(float(np.max(np.abs(pcm))),1e-5))
        x = np.pad(x,(0,-len(x)%640))
        pcm_tensor = torch.from_numpy(x).to(next(network.voice.parameters()).device)
        mu = network.voice(pcm_tensor[None,None])['mu'].transpose(1,2)
        z = (mu.to(model.latent_mean)-model.latent_mean)/model.latent_std
        h = enc.in_proj(z)
        y = enc.conv2(F.silu(enc.conv1(h.transpose(1,2))))
        h = enc.norm(h+y.transpose(1,2))
        vec = (h*enc.pool_attn(h).float().softmax(1).to(h)).sum(1)
        mem = F.adaptive_avg_pool1d(h.transpose(1,2),16).transpose(1,2)
        if not torch.isfinite(mem).all() or not torch.isfinite(vec).all():
            raise ValueError('Nonfinite reference')
        return vec[0],mem[0]


def conditioned(network, features, stno, prompts, strength=.5):
    """Use the same four-step flow as the pinned Space, with per-slot prompts.

    Adapted from Trelis Speaker Separation 1 (Apache-2.0). Null prompts
    remain unchanged on slots without sufficient reference audio.
    """
    torch = network.torch
    model = network.model
    enc = model.bridge.prompt_enc
    spk = torch.stack([enc.null_vec if p is None else
                       torch.lerp(enc.null_vec,p[0],strength) for p in prompts])
    mem = torch.stack([enc.null_kv if p is None else
                       torch.lerp(enc.null_kv,p[1],strength) for p in prompts])
    def expand(rate,frames):
        x = stno.repeat_interleave(rate,1)
        if x.shape[1]<frames:
            x = torch.cat((x,x[:,-1:].expand(-1,frames-x.shape[1],-1)),1)
        return x[:,:frames].to(spk)
    h = model.encoder(features.to(spk),expand(4,features.shape[1]),spk)
    ctx = model.bridge.context(h,expand(2,(h.shape[1]+1)//2),mem,spk)
    rng = torch.Generator(device=h.device).manual_seed(0)
    x = torch.randn(*ctx.shape[:2],64,generator=rng,device=h.device,dtype=h.dtype)
    ts = torch.linspace(0,1,5,device=h.device)
    for i in range(4):
        x = x + .25*model.bridge.velocity(x,ts[i:i+1],ctx)
    return (x.float()*model.latent_std+model.latent_mean).transpose(1,2)
