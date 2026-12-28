"""CPU models for bounded target extraction. No external Python modules or audio I/O.

Scicom voice-isolator-cpu (Apache-2.0). Adapted from its onnx_stream.py:
use one causal pass over the final turn, explicit enrollment and no history.
WeSpeaker ResNet34-LM (CC BY 4.0) independently checks the resulting voice.
"""
import numpy as np


def session(path, threads):
    import onnxruntime as ort
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = threads
    opts.inter_op_num_threads = 1
    opts.add_session_config_entry('session.intra_op.allow_spinning','0')
    return ort.InferenceSession(str(path),opts,providers=['CPUExecutionProvider'])


def normalize(v):
    norm = np.linalg.norm(v)
    if not np.isfinite(norm) or norm < 1e-8:
        raise ValueError('Empty speaker embedding')
    return v / norm


class Models:
    def __init__(self, folder):
        self.enroll = session(folder/'enroll.onnx', 1)
        self.step = session(folder/'step.onnx', 3)
        self.speaker = session(folder/'voxceleb_resnet34_LM.onnx', 2)
        # One shared, read-only zero KV ring. No previous speaker's keys or values.
        self.zeros = {}
        for node in self.step.get_inputs():
            if node.name not in ('re','im','emb','cos','sin','bias'):
                self.zeros[node.name] = np.zeros(node.shape, np.float32)
        self.win = np.sqrt(np.hanning(321)[:-1]).astype('f')
        self.freq = 10000.**(-np.arange(0,64,2)/64.)
        # WeSpeaker uses 80 Kaldi log mel bins at 16 kHz with mean subtraction.
        self.povey = (np.hanning(400)**.85).astype('f')
        mel = np.log1p(np.arange(256)*(16000/512)/700)
        edges = np.linspace(np.log1p(20/700),np.log1p(8000/700),82)
        self.bank = np.maximum(0,1-np.abs((mel[:,None]-edges[1:-1])/(edges[1]-edges[0]))).astype('f')

    def verify(self, pcm):
        if len(pcm) < 8000:
            raise ValueError('Speaker sample too short')
        frames = np.lib.stride_tricks.sliding_window_view(pcm,400)[::160].copy()*32768
        frames -= frames.mean(1,keepdims=True)
        frames[:,1:] -= .97*frames[:,:-1]
        frames[:,0] *= .03
        power = np.abs(np.fft.rfft(frames*self.povey,512))[:,:256]**2
        mel = np.log(np.maximum(power @ self.bank, np.finfo('f').eps)).astype('f')
        mel -= mel.mean(0)
        x = self.speaker.run(None,{self.speaker.get_inputs()[0].name:mel[None]})[-1]
        return normalize(x[0])

    def spectrum(self, pcm):
        x = np.pad(pcm,(160,160+(-len(pcm))%160))
        frames = np.lib.stride_tricks.sliding_window_view(x,320)[::160]
        return np.fft.rfft(frames*self.win)

    def encode(self, pcm):
        power = np.log(np.abs(self.spectrum(pcm))**2+1e-8).astype('f')
        mask = np.arange(len(power)) < len(pcm)//160
        return self.enroll.run(None,{'logpow':power[None], 'mask':mask[None].astype('f')})[0]

    def extract(self, pcm, embedding):
        # Same 10 ms hop and square-root Hann analysis/synthesis as upstream.
        # Crop the leading receptive field, preserving the original sample clock.
        if not 0 < len(pcm) <= 128000:
            raise ValueError('TSE turn outside 8 second limit')
        z = self.spectrum(pcm)
        ticks = np.arange(len(z))
        angles = np.remainder(ticks[:,None]*self.freq,2*np.pi)
        bias = np.full((len(z),999+len(z)),-1e9,'f')
        bias[:,999:] = np.where(ticks[:,None]>=ticks,0.,-1e9)
        args = dict(self.zeros, re=z.real[None].astype('f'), im=z.imag[None].astype('f'),
                    emb=embedding, cos=np.cos(angles).astype('f'), sin=np.sin(angles).astype('f'),
                    bias=bias[None,None])
        yre,yim = self.step.run([node.name for node in self.step.get_outputs()[:2]],args)
        blocks = np.fft.irfft(yre[0]+1j*yim[0]).astype('f')*self.win
        out = (blocks[:-1,160:]+blocks[1:,:160]).ravel()[:len(pcm)]
        if len(out)!=len(pcm) or not np.isfinite(out).all():
            raise ValueError('Invalid TSE output')
        return out
