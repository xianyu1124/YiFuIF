"""Network-free speaker-mode regressions. Optional YIFU_SPEAKER_CACHE enables real ONNX smoke tests."""
import os
from pathlib import Path
import queue
import sys
import tempfile
import unittest
from unittest.mock import patch

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'engine'))
import model_store
import run
import speakers
import nemotron_asr
import trelis
import track_quality
import target_speaker
import voice_reference
import cascade
import rediar
from stream_translator_gpt.audio_slicer import AudioSlicer
from stream_translator_gpt.common import TranslationTask, StreamGap
from stream_translator_gpt.llm_translator import GPTTranslator
from bench_speakers import parallel_pairs, score
from score_overlap import paired
from score_voice import support


class Frames:
    def __init__(self, labels):
        self.labels = labels

    def packets(self, frames, timeout):
        for stamp, label in enumerate(self.labels, 1):
            if isinstance(label, StreamGap) or label is speakers.IDLE:
                yield None, label, None, None
                continue
            p = np.zeros(8)
            for name in label:
                p[ord(name)-65] = .95 if name == label[0] else .65
            yield stamp, np.full(512, stamp, np.float32), p, p


def segment(labels, **kwargs):
    with patch('stream_translator_gpt.audio_slicer.VAD') as vad:
        vad.return_value.get_speech_prob.return_value = 1.
        slicer = AudioSlicer(.48,5.,2.6,.33,True,.16,.45,False)
        tasks = queue.Queue()
        events = []
        speakers.split(None,tasks,'normal',slicer,lambda: events.append('speech'),None,
                       Frames(labels),run.segment_ready,lambda *a,**kw: None,**kwargs)
        return list(tasks.queue), events


class TestSpeakers(unittest.TestCase):
    def test_second_pass_isolated_history_and_finite(self):
        class Recording(speakers.Nemotron):
            def __init__(self):
                self.memory=speakers.Memory(np.zeros(512,'f'))
                self.left=np.ones(257,'f')
                self.features='untouched'
            def infer(self,audio,commit):
                assert not self.left.any()
                assert not self.memory.fifo.size
                self.memory.fifo=np.ones((1,512))
                self.features='new'
                assert len(audio)==commit+512*speakers.RIGHT
                return np.full((len(audio)//160,8),.91,'f')
        dia=Recording()
        dia.memory.fifo=np.ones((18,512),'f')
        for n in (13,155,250):
            self.assertEqual(dia.residual_activity(np.ones(n*512,'f')).shape,(n,8))
            self.assertTrue(dia.left.all())
            self.assertEqual(dia.features,'untouched')
            self.assertEqual(len(dia.memory.fifo),18)
        for pcm in (np.ones(1),np.ones(251*512),np.full(512,np.nan)):
            with self.assertRaises(ValueError):
                dia.residual_activity(pcm)

    def test_second_matches_activity_independently_of_slot_number(self):
        p=np.zeros((80,3),'f')
        p[:40,1]=p[40:,2]=1
        q=np.zeros((80,8),'f')
        q[:40,7]=q[40:,3]=q[:,6]=1
        links=rediar.temporal_map(q,p,[(1,4),(2,6)])
        self.assertEqual(links,{3:6,7:4})
        self.assertIsNone(rediar.focus(p,q*0,0))

    def test_second_rejects_an_ambiguous_pair_and_a_lead_copy(self):
        from types import SimpleNamespace as Obj
        p0,p1,p2=np.eye(3,dtype='f')
        profiles={k:Obj(vector=lambda v=v:v) for k,v in zip((0,2,5),(p0,p1,p2))}
        signal=np.sin(np.arange(16000)*.21)*.03
        for vectors,expected in (([p2,p1],(5,2)),([p1,p1],None),([p2,p0],None)):
            bank=Obj(models=Obj(verify=lambda x:vectors.pop(0)),
                     vad=Obj(reset_states=lambda:None,get_speech_prob=lambda x:.9))
            self.assertEqual(rediar.assign(bank,[signal[:15360],np.cos(np.arange(15360)*.43)*.1],[2,5],profiles),expected)

    def test_second_uses_independent_profiles_and_drops_identical_stems(self):
        from types import SimpleNamespace as Obj
        from unittest.mock import Mock
        x=np.sin(np.arange(512*64,dtype='f')*.13)*.07
        y=np.cos(np.arange(len(x),dtype='f')*.29)*.03
        models=Mock()
        models.extract.side_effect=[x,y]
        bank=Obj(models=models)
        profiles={k:Obj(items=[k],vector=lambda col,v=k:v) for k in (2,4)}
        stats=dict(tseSecondTargets=0,tseSecondChecks=0)
        with patch('rediar.assign',return_value=(2,4)):
            pair=rediar.SecondPass(None).pair(bank,x+y,(4,60,0,64),[2,4],profiles,stats)
        self.assertEqual([r.args[1] for r in models.extract.call_args_list],[2,4])
        self.assertEqual(stats['tseSecondTargets'],2)
        np.testing.assert_array_equal(pair[1][1],y)
        self.assertIsNone(rediar.assign(bank,[x,-x],[2,4],profiles))

    def test_second_pass_adds_only_a_new_reply_without_overwriting_primary(self):
        from types import SimpleNamespace as Obj
        x=np.sin(np.arange(80*512)*.23).astype('f')*.05
        p=np.zeros((80,2),'f')
        p[:,0]=.95
        p[:21,1]=.8
        q=np.zeros((80,8),'f')
        q[:21,5]=q[50:70,5]=.92
        bank=Obj(models=Obj(verify=lambda x:np.ones(2,'f')),rival=lambda k,v:.01,
                 vad=Obj(reset_states=lambda:None,get_speech_prob=lambda x:.91))
        out=rediar.extra_reply(bank,x,q,p,0,[(1,6)],{},dict(tseSecondChecks=0))
        self.assertEqual(len(out),1)
        self.assertEqual(out[0][:5],('G',50,70,39,73))
        np.testing.assert_array_equal(out[0][5],x[39*512:73*512])
        bank.rival=lambda k,v:.65
        self.assertFalse(rediar.extra_reply(bank,x,q,p,0,[(1,6)],{},dict(tseSecondChecks=0)))
        p[51,1]=.9
        self.assertFalse(rediar.extra_reply(bank,x,q,p,0,[(1,6)],{},dict(tseSecondChecks=0)))

    def test_second_pass_route_remaps_two_tracks_atomically(self):
        from unittest.mock import Mock
        bank=Mock()
        def refine(x,p,k,y,q):
            bank.second_cuts=[(key,10,35,6,37,x[6*512:37*512]*gain)
                              for key,gain in (('B',.2),('G',.3))]
            return y,dict(tseDirect=[],tseResidual=[],tseSecondMs=42,
                          tseSecondPair=['B','G'],tseSecondExtra=[])
        bank.refine.side_effect=refine
        router=trelis.Router(lambda x,p:np.stack([x,x*.4]),lambda *a,**kw:None,targets=bank)
        rows,_=segment(['AB']*60,separator=router)
        self.assertEqual([r.speaker for r in rows[:-1]],['B','G','A'])
        self.assertEqual([r.final_frame_ns for r in rows[:-1]],[35,35,60])
        self.assertEqual([r.redetected for r in rows[:-1]],[True,True,False])
        self.assertFalse(bank.second_cuts)

    def test_secondary_failure_is_local_and_cuts_expire(self):
        from types import SimpleNamespace as Obj
        lead=np.array([1.,0.],'f')
        x=np.sin(np.arange(512*32,dtype='f')*.14)*.12
        data=np.stack([x,x*.1])
        probs=np.ones((32,2),'f')
        models=Obj(verify=lambda y:lead,extract=lambda y,e:x*.8)
        bank=target_speaker.Targets(models,Obj(reset_states=lambda:None,get_speech_prob=lambda _:0.),True)
        bank.profiles[1]=target_speaker.Profile()
        bank.profiles[1].add(0,True,lead,lead)
        bank.second=rediar.SecondPass(Obj())
        out,meta=bank.refine(x,probs>.5,[1,3],data,probs)
        self.assertTrue(meta['tseSecondFailed'])
        self.assertIsNone(bank.second)
        self.assertTrue(bank.multi_stage)
        np.testing.assert_array_equal(out,data)
        bank.second_cuts=[object()]
        bank.reset()
        self.assertFalse(bank.second_cuts)

    @unittest.skipUnless(os.getenv('YIFU_SPEAKER_CACHE'),'optional Nemotron model directory')
    def test_real_secondary_onnx_alignment_and_state(self):
        model=speakers.Nemotron(speakers.model_path(dict(modelCache=os.environ['YIFU_SPEAKER_CACHE'])))
        x=np.random.default_rng(43).normal(0,.01,157*512).astype('f')
        out=model.residual_activity(x)
        self.assertTrue(np.isfinite(out).all())
        self.assertEqual(out.shape,(157,8))
        np.testing.assert_allclose(model.residual_activity(x),out,atol=1.e-5)
        self.assertFalse(len(model.memory.fifo))

    def test_cascade_masks_split_a_joint_frame_without_copying_or_shift(self):
        # The first / last bins are independent spectral exemplars. Both
        # speakers are active in the middle, with equal diarization scores.
        mag=np.tile([1.,.001],(100,1))
        mag[35:65]=1.
        mag[65:]=[.001,1.]
        p=np.full((100,2),.95)
        p[:35,1]=p[65:,0]=.01
        weights,learned=cascade.weights(mag,np.arange(100),p)
        self.assertTrue(learned)
        self.assertGreater(weights[48,0,0],.9)
        self.assertGreater(weights[48,1,1],.9)
        self.assertTrue(np.all(weights.sum(1)<=1.000001))
        silent,learned=cascade.weights(mag,np.arange(100),np.ones_like(p))
        self.assertFalse(learned)
        self.assertFalse(silent.any())

    def test_cascade_synthesis_is_aligned_and_finite(self):
        m=target_speaker.Models.__new__(target_speaker.Models)
        m.win=np.sqrt(np.hanning(321)[:-1]).astype('f')
        x=np.random.default_rng(33).normal(0,.05,512*79).astype('f')
        prob=np.zeros((79,2),'f')
        prob[:44,0]=prob[36:,1]=.95
        (a,b),learned=cascade.separate(m,x,np.zeros_like(x),prob)
        self.assertTrue(learned)
        self.assertTrue(np.isfinite(a+b).all())
        np.testing.assert_allclose(a+b,x,atol=1e-5)
        self.assertFalse(b[:20*512].any())
        self.assertFalse(a[-20*512:].any())

    def test_cascade_does_not_replace_lead_or_combine_residual_with_own_audio(self):
        from types import SimpleNamespace as Obj
        loud=np.sin(np.arange(512*42,dtype='f')*.11)*.15
        residual=loud*.25
        probs=np.ones((42,3),'f')
        tracks=np.stack([residual,loud,-residual])
        bank=Obj(models=Obj(verify=lambda x:np.ones(1)),rival=lambda k,v:.55 if k==3 else .01,
                 vad=Obj(reset_states=lambda:None,get_speech_prob=lambda x:.9))
        stats=dict(tseReject=[],tseResidual=[])
        def call(y):
            return cascade.refine(bank,loud+residual,y,1,[3,5,7],probs,{},tracks,stats)
        with patch('cascade.separate',return_value=([residual,residual*.25],True)) as sep:
            unchanged,_=call(loud*.1)
            self.assertIs(unchanged,tracks)
            sep.assert_not_called()
            out,meta=call(loud)
            np.testing.assert_allclose(sep.call_args.args[1],residual,atol=1e-6)
            self.assertEqual(meta['tseLead'],'F')
            self.assertEqual(meta['tseVeto'],1)
            self.assertEqual(list(meta['tseChunks']),['H'])
            np.testing.assert_array_equal(out[:2],tracks[:2])
            stats['tseResidual']=['D']
            out,meta=call(loud)
            self.assertFalse(meta['tseChunks'])
            self.assertIs(out,tracks)

    def test_cascade_two_short_replies_keep_real_frame_times_and_one_speaker_fallback(self):
        from unittest.mock import Mock
        bank=Mock()
        bank.refine.side_effect=lambda x,p,k,y,q:(y,dict(
            tseDirect=[],tseResidual=[],tseStage2='spectral',
            tseChunks={'B':[[1,16,0,16],[36,53,31,53]]}))
        for other in (True,False):
            net=lambda x,p:np.stack([x*other,x,-x*other])
            router=trelis.Router(net,lambda *a,**kw:None,targets=bank)
            rows,_=segment(['ABC']*60,separator=router)
            self.assertFalse(router.failed)
            if not other:
                self.assertEqual(len(rows),2)
                self.assertFalse(getattr(rows[0],'separated',False))
                continue
            replies=[r for r in rows[:-1] if r.cascade]
            self.assertEqual([r.seq for r in rows[:-1]],list(range(4)))
            self.assertEqual([r.final_frame_ns for r in replies],[16,53])
            self.assertEqual([r.speaker for r in replies],['B','B'])
            self.assertAlmostEqual(replies[1].time_range[0],36*.032)
            self.assertEqual(len(replies[1].audio),4800+22*512)
            self.assertEqual(replies[1].audio[1600],32)

    def test_cascade_errors_only_disable_second_pass(self):
        from types import SimpleNamespace as Obj
        lead=np.array([1.,0.],'f')
        x=np.sin(np.arange(512*32,dtype='f')*.14)*.12
        data=np.stack([x,x*.1,-x*.15])
        probs=np.ones((32,3),'f')
        for enabled in (False,True):
            models=Obj(verify=lambda y:lead,extract=lambda y,e:x)
            bank=target_speaker.Targets(models,None,enabled)
            bank.profiles[1]=target_speaker.Profile()
            bank.profiles[1].add(0,True,lead,lead)
            with patch('cascade.refine',side_effect=RuntimeError()) as refine:
                output,meta=bank.refine(x,probs>.5,[1,3,4],data,probs)
                np.testing.assert_array_equal(output,data)
                self.assertEqual(bool(meta.get('tseStageFailed')),enabled)
                self.assertEqual(refine.call_count,int(enabled))
                self.assertFalse(bank.multi_stage)

    def test_cascade_short_quality_guard_is_opt_in(self):
        stats=dict(level=.01,coverage=.4,peak=.6,noSpeech=.2,logprob=-1.4)
        self.assertIsNone(track_quality.reject(stats))
        self.assertEqual(track_quality.reject(dict(stats,cascade=True)),'unstable')
        self.assertIsNone(track_quality.reject(dict(stats,cascade=True,logprob=-.5)))

    def test_cascade_player_score_rejects_missing_person_and_counts_leaked_phrase(self):
        from score_cascade import collisions
        ref=[[0.,2.,'cast','実況'],[.5,1.5,'P1','赤い靴'],[.8,1.8,'P2','青い空']]
        rows=[dict(speaker='D+',start=0,end=2000,a='実況'),
              dict(speaker='B+',start=500,end=1500,a='赤い靴'),
              dict(speaker='C+',start=800,end=1800,a='青い空')]
        run=dict(rows=rows,splits=[])
        good=collisions(ref,run)
        self.assertEqual((good['bothHalf'],good['matched'],good['foreign']),(1,6,0))
        rows[1]['a']+='青い空'
        self.assertEqual(collisions(ref,run)['foreign'],1)
        rows.pop()
        self.assertEqual(collisions(ref,run)['bothHalf'],0)

    def test_cascade_vad_filters_before_enforcing_two_reply_limit(self):
        from types import SimpleNamespace as Obj
        x=np.sin(np.arange(140*512,dtype='f')*.08)*.08
        probs=np.zeros((140,3),'f')
        probs[:,0]=1
        for i in (10,55,100):
            probs[i:i+22,1]=.9
        probs[:20,2]=.9
        bank=Obj(models=Obj(verify=lambda x:np.ones(1)),rival=lambda k,v:0,vad=None)
        tracks=np.stack([x,x*.1,x*.2])
        stats=dict(tseReject=[],tseResidual=[])
        clean=dict(peak=.9,coverage=.7)
        with patch('cascade.separate',return_value=([x,x],True)), patch(
                'track_quality.measure',side_effect=[dict(peak=.2,coverage=.02),clean,clean,clean]):
            _,meta=cascade.refine(bank,1.2*x,x,0,[0,1,2],probs,{},tracks,stats)
        self.assertEqual([r[0] for r in meta['tseChunks']['B']],[55,100])
        self.assertEqual(meta['tseRechecks'],3)

    def test_tse_reference_trust_and_ttl(self):
        p=target_speaker.Profile()
        a=np.array([1.,0.],'f')
        b=np.array([0.,1.],'f')
        self.assertTrue(p.add(1,False,a,a))
        self.assertFalse(p.trusted())
        self.assertFalse(p.add(2,False,b,b))
        self.assertTrue(p.add(3,False,a,a))
        self.assertTrue(p.trusted())
        self.assertFalse(p.add(4,False,b,b))
        for i in range(20):
            p.add(5+i,True,a,a)
        self.assertEqual(len(p.items),target_speaker.MAX_SAMPLES)
        p.expire(26+target_speaker.LIFETIME)
        self.assertFalse(p.items)
        self.assertFalse(p.trusted())

    def test_tse_preoverlap_cutoff_no_self_reinforcement(self):
        from types import SimpleNamespace as Obj
        x=np.linspace(-.02,.02,512,dtype='f')
        a=np.array([1.,0.],'f')
        models=Obj(verify=lambda x:a,encode=lambda x:a)
        vad=Obj(reset_states=lambda:None,get_speech_prob=lambda _:1.)
        bank=target_speaker.Targets(models,vad)
        for _ in range(32):
            bank.observe(x,np.array([.83,.32]))
        bank.prepare(29)
        self.assertFalse(bank.profiles)
        bank.prepare(32)
        self.assertFalse(bank.profiles[0].trusted())
        bank.prepare(32)
        self.assertFalse(bank.profiles[0].trusted())
        for _ in range(32):
            bank.observe(x,np.array([.84,.23]))
        bank.prepare(64)
        self.assertTrue(bank.profiles[0].trusted())
        # Identical voice must not seed a competing mixed slot.
        self.assertFalse(bank.learn(1,np.tile(x,32),False))
        bank.reset()
        self.assertFalse(bank.profiles or bank.pending or bank.clock)

    def test_tse_gap_suppression_without_erasing_short_answers(self):
        active=np.zeros((54,3),bool)
        active[:,0]=True
        active[:12,1]=active[36:,1]=True
        active[17:30,2]=True
        x=np.ones(len(active)*512,'f')
        out=target_speaker.suppress_other_turns(x,active,1,0)
        self.assertTrue((out[19*512:28*512]==0).all())
        self.assertTrue((out[:11*512]==1).all())
        self.assertTrue((out[-16*512:]==1).all())
        active[:,1:]=False
        active[-3:,1]=True
        np.testing.assert_array_equal(target_speaker.suppress_other_turns(x,active,1,0),x)
        active[:12,1]=True
        out=target_speaker.suppress_other_turns(x,active,1,0)
        self.assertFalse(out[15*512:].any())

    def test_tse_residual_needs_verified_lead_and_exclusive_pair(self):
        from types import SimpleNamespace as Obj
        lead=np.array([1.,0.],'f')
        other=np.array([0.,1.],'f')
        samples=np.arange(512*30,dtype='f')
        x=np.sin(samples*.13)*.14
        y=np.sin(samples*.23)*.03
        def identify(pcm):
            return lead if pcm.std()>.08 else other
        models=Obj(verify=identify,encode=identify,extract=lambda pcm,e:x)
        vad=Obj(reset_states=lambda:None,get_speech_prob=lambda _:1.)
        active=np.ones((30,2),bool)
        tracks=np.stack([x,y*.2])
        for confirmed in (True,False):
            bank=target_speaker.Targets(models,vad)
            bank.profiles[2]=target_speaker.Profile()
            key=lead if confirmed else other
            bank.profiles[2].add(0,True,key,key)
            result,stats=bank.refine(x+y,active,[2,5],tracks)
            self.assertEqual(stats['tseResidual'],['F'] if confirmed else [])
            np.testing.assert_allclose(result[1],y if confirmed else y*.2,atol=1e-6)
            np.testing.assert_allclose(tracks[1],y*.2)
        bank=target_speaker.Targets(models,vad)
        bank.profiles[2]=target_speaker.Profile()
        bank.profiles[2].add(0,True,lead,lead)
        _,stats=bank.refine(x+y,np.ones((30,3),bool),[2,5,7],np.stack([x,y,y]))
        self.assertFalse(stats['tseResidual'])

    def test_tse_failure_keeps_ordinary_trelis_tracks(self):
        from unittest.mock import Mock
        target=Mock()
        target.refine.side_effect=ValueError('bad extraction')
        events=[]
        router=trelis.Router(lambda pcm,p:np.stack([pcm,pcm*.2]),
                             lambda *a,**kw:events.append(kw),targets=target)
        rows,_=segment(['AB']*9,separator=router)
        self.assertTrue(events[0]['tseFailed'])
        self.assertIsNone(router.targets)
        self.assertFalse(router.failed)
        self.assertEqual([r.speaker for r in rows[:-1]],['A','B'])

    @unittest.skipUnless(os.getenv('YIFU_TSE_CACHE'),'optional TSE model directory')
    def test_tse_real_onnx_finite_repeat_and_time_alignment(self):
        models=target_speaker.Models(Path(os.environ['YIFU_TSE_CACHE']))
        x=np.random.default_rng(98).normal(0,.03,17341).astype('f')
        v=models.verify(x)
        self.assertEqual(v.shape,(256,))
        self.assertAlmostEqual(float(v@v),1.,places=5)
        e=models.encode(x)
        y=models.extract(x,e)
        self.assertEqual(y.shape,x.shape)
        self.assertTrue(np.isfinite(y).all())
        np.testing.assert_allclose(y,models.extract(x,e),rtol=1e-5,atol=1e-6)

    def test_score_support_excludes_solo_and_detects_wrong_side(self):
        cast=[[0,3,'cast','実況の長い発言です']]
        mics=[[1,2,0,'とても強いです']]
        rows=[dict(start=0,end=3000,speaker='A+',a=cast[0][3]),
              dict(start=1000,end=2000,speaker='C+',a='実況の長い'),
              dict(start=1000,end=2000,speaker='B+',a='うそみたい'),
              dict(start=3100,end=3800,speaker='B',a='初めまして')]
        values=support(rows,cast,mics)
        self.assertEqual((values['checkable'],values['wrongSide'],values['unsupported']),(3,1,1))

    def test_exclude_flicker_and_cache_expiry_with_new_data(self):
        bank=voice_reference.Voices(trelis.MAX_FRAMES)
        x=np.linspace(-.2,.2,512)
        a,b=np.array([.9,.01]),np.array([.9,.7])
        for _ in range(12):
            for _ in range(4):
                bank.observe(x,a)
            bank.observe(x,b)
        self.assertEqual(bank.prompts([0],0,0,len),[None])
        for _ in range(30):
            bank.observe(x,a)
        self.assertEqual(bank.prompts([0],0,0,len),[30*512])
        for _ in range(voice_reference.EXPIRY-5):
            bank.observe(x,b)
        bank.observe(x,a)
        for _ in range(36):
            bank.observe(x,b)
        self.assertTrue(bank.clips[0])
        self.assertFalse(bank.cache)

    def test_solo_past_only_and_expiry(self):
        bank=voice_reference.Voices(trelis.MAX_FRAMES)
        x=np.linspace(-.1,.1,512,dtype=np.float32)
        a,b,mixed=np.array([.9,.05]),np.array([.1,.8]),np.array([.9,.6])
        for _ in range(31):
            bank.observe(x,mixed)
            bank.observe(x,np.array([.9,.16]))
            bank.observe(x*0,a)
            bank.observe(x*11,a)
        self.assertFalse(bank.clips)
        for _ in range(29):
            bank.observe(x,a)
        self.assertEqual(bank.prompts([0,1],0,0,len),[None,None])
        bank.observe(x,a)
        for _ in range(5):
            bank.observe(x,mixed)
        for _ in range(40):
            bank.observe(x,b)
        self.assertEqual(bank.prompts([0,1],46,1,len),[30*512,None])
        self.assertEqual(bank.prompts([0],45,0,self.fail),[30*512])
        self.assertEqual(bank.prompts([1],0,0,len),[40*512])
        for _ in range(500):
            bank.observe(x,b)
        self.assertEqual(bank.prompts([1],0,0,len),[90*512])
        self.assertLessEqual(len(bank.clips[1]),bank.capacity)
        for _ in range(voice_reference.EXPIRY+33):
            bank.observe(x,mixed)
        self.assertEqual(bank.prompts([0,1],0,0,len),[None,None])
        self.assertFalse(bank.cache)

    def test_reference_only_when_needed_and_quality_runs_on_both_tracks(self):
        calls=[]
        events=[]
        class Network:
            def encode(self,pcm):
                calls.append(len(pcm))
                return 'speaker B'
            def __call__(net,pcm,activity,prompts=None):
                self.assertEqual(prompts,[None,'speaker B'])
                return np.stack([pcm,.1*pcm])
        router=trelis.Router(Network(),lambda *a,**kw:events.append(kw),True,True)
        x=np.linspace(-.1,.1,512,dtype=np.float32)
        for i in range(30):
            router.append(i,x,np.array([.05,.97]))
        task=TranslationTask(x,(0,.96))
        task.overlap=False
        self.assertEqual(router.route(task),[task])
        self.assertFalse(calls)
        for i in range(8):
            router.append(30+i,x,np.array([.81,.9]))
        task=TranslationTask(x,(.96,38*.032))
        task.overlap=True
        with patch('stream_translator_gpt.audio_slicer.VAD') as vad:
            vad.return_value.get_speech_prob.return_value=.99
            rows=router.route(task)
        self.assertEqual(calls,[30*512])
        self.assertEqual(events[-1]['separationReferenceIds'],['B'])
        self.assertEqual([track_quality.reject(r.track_quality) for r in rows],[None,'bleed'])
        router.reset()
        self.assertFalse(router.voices.cache)

    def test_reference_per_slot_and_fallback(self):
        seen=[]
        class Net:
            encode=staticmethod(len)
            def __call__(self,pcm,prob,prompts=None):
                seen.append(prompts)
                if prompts:
                    raise RuntimeError('bad prompt')
                return np.stack([pcm,pcm])
        events=[]
        router=trelis.Router(Net(),lambda *a,**kw:events.append(kw),True)
        x=np.linspace(-.1,.1,512,dtype=np.float32)
        for j in range(37):
            router.append(j,x,np.array([.9,.01,.01 if j<30 else .9]))
        task=TranslationTask(x,(.96,37*.032))
        task.overlap=True
        rows=router.route(task)
        self.assertEqual(seen,[[30*512,None],None])
        self.assertEqual([r.speaker for r in rows],['A','C'])
        self.assertTrue(events[0]['referenceFailed'])
        self.assertFalse(router.failed)
        self.assertIsNone(router.voices)

    def test_no_clips_after_gap_or_eof(self):
        router=trelis.Router(None,lambda *a,**kw:None,True)
        router.append(1,np.linspace(-.2,.2,512),np.array([.9,.01]))
        self.assertIn(0,router.voices.clips)
        segment(['A']*6+[StreamGap(.8)]+['B']*8,separator=router)
        self.assertFalse(router.window)
        self.assertFalse(router.voices.clips)
        self.assertEqual(router.voices.clock,0)

    def test_track_quality_signal_alignment_and_confidence(self):
        x=np.random.default_rng(123).normal(0,.1,512*13).astype('f')
        with patch('stream_translator_gpt.audio_slicer.VAD') as vad:
            vad.get_speech_prob.return_value=.98
            signals=[(0,x),(512,-x[512:]*.3),(len(x),x*.2)]
            q=track_quality.inspect(vad,signals)
            self.assertEqual(vad.reset_states.call_count,3)
            self.assertEqual(list(map(track_quality.reject,q)),[None,'bleed',None])
        clear=dict(level=.0015,peak=.99,coverage=.7,logprob=-.2,noSpeech=.1)
        self.assertIsNone(track_quality.reject(clear))
        self.assertEqual(track_quality.reject(dict(clear,logprob=-1.3)),'low-level')
        self.assertEqual(track_quality.reject(dict(clear,level=.05,noSpeech=.9,logprob=-.8)),'no-speech')
        self.assertIsNone(track_quality.reject(dict(clear,level=.03,coverage=.3,logprob=-1.1)))

    def test_quality_errors_preserve_separation_and_ordinary_asr(self):
        events=[]
        router=trelis.Router(lambda pcm,p:np.stack([pcm,pcm]),lambda *a,**kw:events.append(kw),
                             quality=True)
        with patch('track_quality.inspect',side_effect=RuntimeError('VAD unavailable')):
            rows,_=segment(['AB']*12,separator=router)
        self.assertTrue(events[0]['qualityFailed'])
        self.assertFalse(router.failed)
        self.assertTrue(all(row.separated and not hasattr(row,'track_quality') for row in rows[:-1]))
        from types import SimpleNamespace as Obj
        def transcribe(audio,language):
            return iter([Obj(text='はい',avg_logprob=-.5,no_speech_prob=.3)]),Obj(language='ja')
        q={}
        _,text,_=run.recognize({},Obj(transcribe=transcribe),None,quality=q,language='ja')
        self.assertEqual((q,text),({'logprob':-.5,'noSpeech':.3},'はい'))

    def test_interruption_score_requires_simultaneous_distinct_text(self):
        ref=[[0,2,'alice','りんご'],[.8,1.8,'bob','お茶']]
        left=dict(start=0,end=2000,a='りんご',speaker='C+')
        right=dict(start=900,end=1800,a='お茶',speaker='B+')
        self.assertEqual(paired(ref,[left,right])['bothAllChars'],1)
        for other in (dict(right,speaker='C+'),dict(right,a='りんご'),
                      dict(right,speaker='?'),dict(right,start=1680)):
            self.assertEqual(paired(ref,[left,other])['bothHalf'],0)

    def test_single_player_turn_crossing_a_caption_boundary_counts_once(self):
        ref=[[0,1,'cast','一'],[1,2,'cast','二'],[.4,1.5,'P1','はい']]
        rows=[dict(start=0,end=2000,a='一二',speaker='A+'),
              dict(start=400,end=1500,a='はい',speaker='B+')]
        result=paired(ref,rows,True,np.ones(65,bool))
        self.assertEqual(result['bothHalf'],2)
        self.assertEqual(result['interruptions'],1)
        self.assertEqual(result['eventsHalf'],1)
        self.assertEqual(result['eventsDetected'],1)
        self.assertEqual(result['playerEvents'],[dict(startMs=400,voice='P1',characters=2,
                                                     matched=2,bothHalf=True,bothAll=True)])

    def test_separator_does_not_replay_history_or_emit_a_silent_branch(self):
        seen=[]
        def network(pcm,prob):
            seen.append((pcm.copy(),prob.copy()))
            return np.stack([pcm,pcm*0])
        router=trelis.Router(network,lambda *a,**kw: None)
        rows,_=segment(['A']*12+['B']*9+['BA']*7,separator=router)
        self.assertEqual(len(seen),1)
        self.assertEqual(seen[0][1].shape,(28,2))
        self.assertEqual(len(rows),3)
        self.assertEqual(rows[1].audio[0],13)
        self.assertEqual(rows[1].speaker,'B')
        self.assertFalse(hasattr(rows[1],'separated'))
        router.network=lambda pcm,prob: np.stack([pcm,pcm])
        rows,_=segment(['A']*12+['B']*9+['BA']*7,separator=router)
        self.assertEqual(len(rows),4)
        self.assertTrue(all(np.min(r.audio[r.audio>0])>=13 for r in rows[1:3]))

    def test_trelis_opt_in_and_backend_isolation(self):
        cfg = dict(asr='local',service='off',mode='small',source='system',pace='normal',
                   multiSpeaker=True,separateOverlap=True,**{'from':'ja','to':'zh'})
        self.assertTrue(run.separate_overlap(cfg))
        for change in ({'multiSpeaker':False},{'asr':'api'},{'maskedAsr':True},{'separateOverlap':1}):
            self.assertFalse(run.separate_overlap(dict(cfg,**change)))
        for change in ({'mode':'trelis'},{'accelerator':'cpu'}):
            with self.assertRaises(model_store.UserError):
                run.preflight(dict(cfg,**change))

    def test_trelis_turns_fallback_and_capture_clock(self):
        calls = []
        def network(pcm,prob):
            calls.append((len(pcm)//512,prob.shape))
            return np.stack([pcm,pcm+.1])
        router=trelis.Router(network,lambda *a,**kw:None)
        rows,_=segment(['A']*6+['AB']*8+['B']*5,separator=router)
        self.assertEqual(calls,[(19,(19,2))])
        self.assertEqual([r.seq for r in rows[:-1]],[0,1])
        self.assertEqual([run.speaker_tag(r) for r in rows[:-1]],['A+','B+'])
        self.assertEqual([r.final_frame_ns for r in rows[:-1]],[14,19])
        self.assertAlmostEqual(rows[0].time_range[1],.448)
        self.assertAlmostEqual(rows[1].time_range[0],.192)
        rows,_=segment(['A']*7+[StreamGap(3.)]+['AB']*6,separator=router)
        self.assertEqual(calls[-1],(6,(6,2)))
        self.assertAlmostEqual(rows[1].time_range[0],(7+round(3/.032))*.032)
        router.network=lambda *_: (_ for _ in ()).throw(RuntimeError())
        rows,_=segment(['AB']*10,separator=router)
        self.assertTrue(router.failed)
        self.assertEqual(len(rows),2)
        self.assertFalse(hasattr(rows[0],'separated'))
        self.assertEqual(rows[0].speaker,'A')

    def test_no_separation_for_short_noise_or_only_one_speaker(self):
        for labels in (['A']*12,['A']*12+['AB']*4,['ABCD']*8):
            router=trelis.Router(lambda *_:self.fail('unexpected separation'),lambda *a,**kw:None)
            rows,_=segment(labels,separator=router)
            self.assertFalse(router.failed)
            self.assertEqual(len(rows),2)
            self.assertIsNone(rows[-1])

    def test_masked_mode_is_explicit_and_skips_whisper(self):
        cfg = dict(asr='local',service='off',mode='folder',source='system',pace='normal',
                   multiSpeaker=True,maskedAsr=True,**{'from':'ja','to':'zh'})
        self.assertTrue(run.masked_asr(cfg))
        with patch('model_store.check_folder', side_effect=AssertionError('unexpected Whisper load')):
            run.preflight(cfg)
            run.preflight(dict(cfg,**{'from':'en'}))
        for change in ({'from':'auto'},{'dualChannel':True},{'from':'fr'}):
            with self.assertRaises(model_store.UserError):
                run.preflight(dict(cfg,**change))
        for change in ({'multiSpeaker':False},{'asr':'api'},{'maskedAsr':False}):
            self.assertFalse(run.masked_asr(dict(cfg,**change)))
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaisesRegex(model_store.UserError,'3.5 ASR'):
                nemotron_asr.load(dict(cfg,modelCache=tmp,reuseLocal=False))

    def masked_rows(self, labels, replies):
        streams = []
        class FakeTrack:
            def __init__(self, network, language):
                self.reply = replies[len(streams)]
                self.batches = []
                streams.append(self)
            def advance(self, features):
                self.batches.append(features.copy())
                return self.reply if np.any(features>0) else ''
        class Blocks:
            def batches(self, frames, timeout):
                counter = 0
                for group in labels:
                    if isinstance(group,StreamGap):
                        yield None,group
                        continue
                    assert len(group)==10
                    self.features=np.repeat(np.arange(1,11,dtype=np.float32),8)[:,None]*np.ones((1,128))
                    activity=np.array([[float(chr(65+j) in s) for j in range(8)] for s in group])
                    yield [(counter+j,None) for j in range(25)],np.repeat(activity,8,axis=0)
                    counter += 25
        tasks=queue.Queue()
        with patch.object(nemotron_asr,'Track',FakeTrack):
            nemotron_asr.split(None,tasks,None,Blocks(),None,
                {'from':'ja','pace':'normal'},None,lambda *args,**kw:None)
        rows=list(tasks.queue)
        if isinstance(rows[-1],Exception):
            raise rows[-1]
        self.assertIsNone(rows.pop())
        return rows,streams

    def test_masked_parallel_voices_receive_only_their_own_frames(self):
        rows,streams=self.masked_rows([['A']*3+['AB']*4+['B']*3],['left','right'])
        self.assertEqual([run.speaker_tag(r) for r in rows],['A+','B+'])
        self.assertEqual([r.seq for r in rows],[0,1])
        self.assertEqual([r.final_frame_ns for r in rows],[17,24])
        self.assertAlmostEqual(rows[0].time_range[1],.56)
        self.assertAlmostEqual(rows[1].time_range[0],.24)
        for stream,want in zip(streams,[list(range(1,8)),list(range(4,11))]):
            seen=np.concatenate(stream.batches)[:,0]
            self.assertEqual(seen[seen>0].tolist(),np.repeat(want,8).tolist())

    def test_dedup_same_interval_and_reset_after_stream_gap(self):
        both=['AB']*5+['']*5
        solo=['A']*5+['']*5
        rows,streams=self.masked_rows([both,solo,StreamGap(2.),solo],['同じ','同じ','別の話'])
        self.assertEqual(len(streams),3)
        self.assertEqual(len(rows),3)
        self.assertEqual([r.speaker for r in rows],['A','A','A'])
        self.assertAlmostEqual(rows[2].time_range[0],3.6)
        self.assertIn('別の話',rows[2].transcript)

    def test_partial_reference_does_not_count_player_text_as_errors(self):
        rows=[dict(speaker='A+',a='game',start=0,end=500),
              dict(speaker='B+',a='other',start=0,end=500)]
        s=score(dict(speakerOnly=[[0,.5,'guest','game']]),rows,'en')
        self.assertNotIn('errorPct',s)
        self.assertEqual(s['commentatorF1'],100)
        s=score([[0,.5,'x','game'],[0,.5,'y','other']],rows,'en')
        self.assertEqual(s['overlapRecall'],100)
        self.assertIsNone(s['soloCorrect'])
        # One hypothesis token may not be reused for two reference words.
        s=score([[0,.2,'x','game'],[.2,.5,'x','game'],[0,.5,'y','other']],rows,'en')
        self.assertEqual(s['overlapMatches'],2)
        self.assertEqual(s['overlapTokens'],3)

    def test_overlapping_text_containment_does_not_count_adjacent_or_same_voice(self):
        rows=[dict(speaker='A+',a='Hello, world!',start=100,end=600),
              dict(speaker='B+',a='world',start=200,end=400),
              dict(speaker='A',a='world',start=400,end=600),
              dict(speaker='B',a='hello',start=600,end=900)]
        self.assertEqual(parallel_pairs(rows),dict(parallelPairs=1,shorterContained=1))

    @unittest.skipUnless(os.getenv('YIFU_NEMO_CACHE'),'set YIFU_NEMO_CACHE for ASR smoke test')
    def test_real_asr_cache_is_private_to_each_speaker(self):
        net=nemotron_asr.load(dict(modelCache=os.environ['YIFU_NEMO_CACHE'],reuseLocal=False))
        one,two=(nemotron_asr.Track(net,lang) for lang in ['en','ja'])
        self.assertNotEqual(one.prompt[0],two.prompt[0])
        self.assertIsInstance(one.advance(np.full((32,128),nemotron_asr.SILENCE,np.float32)),str)
        self.assertGreater(one.cache[-1][0],0)
        self.assertEqual(two.cache[-1][0],0)

    def test_retry_only_rejected_short_overlapping_japanese(self):
        task=segment(['AB']*13)[0][0]
        raw='ご視聴ありがとうございました'
        task.transcript=run.filter_text(raw,'ja',{})
        self.assertFalse(task.transcript)
        padded=speakers.retry_japanese(task,'ja',raw)
        np.testing.assert_array_equal(padded[4000:-5120],task.audio)
        self.assertFalse(np.any(padded[:4000]))
        self.assertFalse(np.any(padded[-5120:]))
        self.assertIsNone(speakers.retry_japanese(task,'en',raw))
        self.assertIsNone(speakers.retry_japanese(task,'ja',''))
        task.transcript='そうだよ'
        self.assertIsNone(speakers.retry_japanese(task,'ja',raw))
        task.transcript=''
        task.overlap=False
        self.assertIsNone(speakers.retry_japanese(task,'ja',raw))

    def test_score_penalizes_wrong_assignment_even_with_perfect_text(self):
        ref = [[None,None,k,v] for k,v in zip('XYX','私は猫')]
        rows = [dict(speaker=k,a=v,start=i*500,end=i*500+500)
                for i,(k,v) in enumerate(zip('BAB','私は猫'))]
        correct = score(ref,rows,'ja')
        self.assertEqual(correct['cpErrorPct'],0.)
        self.assertNotIn('soloCorrect',correct)
        rows[-1]['speaker']='A+'
        wrong = score(ref,rows,'ja')
        self.assertEqual(wrong['errorPct'],0.)
        self.assertEqual(wrong['cpErrorPct'],66.7)
        self.assertEqual(wrong['overlapFlagged'],1)
        timed = [[i*.5,(i+1)*.5,k,v] for i,(_,_,k,v) in enumerate(ref)]
        self.assertEqual(score(timed,rows,'ja')['soloCorrect'],66.7)

    def test_no_pause_three_voices_and_return(self):
        rows, events = segment('A'*10+'B'*15+'C'*8+'A'*10)
        self.assertEqual(events,['speech'])
        self.assertIsNone(rows.pop())
        self.assertEqual([x.speaker for x in rows], list('ABCA'))
        self.assertEqual([x.seq for x in rows], list(range(4)))
        self.assertEqual([x.final_frame_ns for x in rows], [10,25,33,43])
        np.testing.assert_array_equal(np.concatenate([x.audio for x in rows]),
                                      np.repeat(np.arange(1,44),512))
        self.assertEqual(rows[0].time_range[1],rows[1].time_range[0])

    def test_unknown_overlap_gap_and_shared_sequence(self):
        ended=[]
        ids=iter([10,12,15,21])
        labels=['AB']*8+[StreamGap(1.6)]+['']*8+[speakers.IDLE]+['H']*8
        rows,_=segment(labels,seq_gen=lambda: next(ids),on_eof=lambda:ended.append(True))
        self.assertEqual(ended,[True])
        self.assertEqual([run.speaker_tag(x) for x in rows], ['A+','?','H'])
        self.assertEqual([x.seq for x in rows], [10,12,15])
        self.assertAlmostEqual(rows[1].time_range[0]-rows[0].time_range[1],1.6)
        self.assertEqual(rows[-1].audio[0],19)

    def test_live_history_keeps_tags_out_of_current_text(self):
        rows,_=segment('AAAAAABBBBBB')
        first,second=rows[:2]
        first.transcript,second.transcript='見た？','まだ。'
        translator=GPTTranslator(model='test',prompt='Translate',history_size=3,
              use_json_result=False,timeout=5,retry_if_translation_fails=False)
        translator._prepare_context(first)
        translator._prepare_context(second)
        self.assertEqual(second.context_transcripts,['[A] 見た？'])
        self.assertEqual(second.transcript,'まだ。')
        ordinary=TranslationTask(None,None)
        ordinary.speaker='local'
        ordinary.transcript='test'
        translator._prepare_context(ordinary)
        self.assertEqual(translator.recent_transcripts[-1],'test')
        self.assertEqual(run.speaker_tag(ordinary),'local')

    def test_packets_conserve_time_and_flush_tail(self):
        stream=speakers.Nemotron.__new__(speakers.Nemotron)
        stream.left=np.zeros(257)
        def fake(pcm,n):
            return np.zeros((len(pcm)//160,8))
        stream.infer=fake
        q=queue.Queue()
        for i in range(83):
            if i==42:
                q.put((i,StreamGap(3.2)))
            q.put((i,np.zeros(512)))
        q.put(None)
        packets=list(stream.packets(q,None))
        self.assertEqual([i for i,*_ in packets if i is not None],list(range(83)))
        self.assertIsInstance(packets[42][1],StreamGap)
        self.assertTrue(all(np.isfinite(p).all() for _,_,p,_ in packets if p is not None))

    def test_disconnected_input_is_not_reported_as_bad_weights(self):
        model=speakers.Nemotron.__new__(speakers.Nemotron)
        model.left=np.zeros(257)
        frames,tasks=queue.Queue(),queue.Queue()
        error=OSError('device disconnected')
        frames.put(error)
        speakers.split(frames,tasks,'normal',None,None,None,model,None,None)
        self.assertIs(tasks.get_nowait(),error)
        frames.put((1,np.zeros(512)))
        frames.put(None)
        model.infer=lambda *args: (_ for _ in ()).throw(RuntimeError('bad graph'))
        with self.assertRaisesRegex(model_store.UserError,'Nemotron'):
            list(model.packets(frames,None))

    def test_cache_bounded_and_finite(self):
        memory=speakers.Memory(np.zeros(512,np.float32))
        for i in range(800):
            samples=np.full((10,512),i,np.float32)
            n=len(memory.fifo)+len(memory.history)+len(samples)
            probs=np.zeros((n*8,8),np.float32)
            if i>65:
                probs[:,i%3]=.97
            memory.update(samples,probs)
            self.assertLessEqual(len(memory.history),264)
            self.assertLessEqual(len(memory.fifo),264)
        self.assertEqual(memory.history.shape,(264,512))
        self.assertTrue(np.isfinite(memory.stored).all())

    def test_missing_and_tampered_files(self):
        with tempfile.TemporaryDirectory() as folder:
            cfg=dict(mode='small',modelCache=folder,reuseLocal=False)
            with self.assertRaisesRegex(model_store.UserError,'Nemotron'):
                speakers.model_path(cfg)
            spec=dict(repo='test/speaker',revision='0'*40,files={'w':[3,'0'*64]})
            with patch.dict(model_store.CATALOG,{speakers.MODEL:spec}):
                p=model_store.cache_folder(dict(cfg,mode=speakers.MODEL))
                p.mkdir(parents=True)
                (p/'w').write_bytes(b'bad')
                with self.assertRaisesRegex(model_store.UserError,'Nemotron'):
                    speakers.model_path(cfg)
            self.assertEqual(cfg['mode'],'small')

    @unittest.skipUnless(os.getenv('YIFU_SPEAKER_CACHE'),'set YIFU_SPEAKER_CACHE for ONNX smoke test')
    def test_real_onnx_shapes(self):
        model=run.load_speakers(dict(modelCache=os.environ['YIFU_SPEAKER_CACHE']))
        for size in (512,17920,2048,11776):
            probs=model.infer(np.zeros(size,np.float32),size)
            self.assertEqual(probs.shape[1],8)
            self.assertGreaterEqual(len(probs),size//160)
            self.assertTrue(np.isfinite(probs).all())


if __name__=='__main__':
    unittest.main()
