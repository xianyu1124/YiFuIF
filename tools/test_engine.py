"""Offline contract tests for the desktop worker; no external services involved."""
import io
import json
import tempfile
import hashlib
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import sys
import queue
import unittest
from pathlib import Path
from unittest.mock import patch
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'dist/YiFuIF/engine' if (ROOT/'dist/YiFuIF/engine').exists() else ROOT/'engine'))
import run
import model_store
import translation_store as packs
import gpu_runtime as gpu
from stream_translator_gpt.common import TranslationTask

class ReuseTests(unittest.TestCase):
    def test_external_assets_are_verified_without_mutation(self):
        import local_assets
        with tempfile.TemporaryDirectory() as tmp:
            base=Path(tmp)
            folder=base/'外部模型'
            folder.mkdir()
            model=folder/'model.bin'
            model.write_bytes(b'hello')
            spec={'folder':'supported','files':{'model.bin':(5,hashlib.sha256(b'hello').hexdigest())},
                  'repo':'example/test','revision':'b'*40}
            cfg={'mode':'small','modelCache':str(base/'cache'),'searchDirs':[str(folder)]}
            with patch.dict(model_store.CATALOG,{'small':spec}),patch.dict(packs.PACKS,{'test':spec}), \
                 patch.object(model_store,'download',side_effect=AssertionError):
                self.assertEqual(model_store.check_folder(cfg),folder)
                model_store.prepare(cfg,lambda _:None)
                self.assertEqual(packs.install(cfg,'test',lambda _:None),folder)
                self.assertEqual(packs.require(cfg,'test'),folder)
                self.assertFalse((base/'cache').exists())
                with self.assertRaises(model_store.UserError):
                    packs.remove(cfg,'test')
                self.assertEqual(model.read_bytes(),b'hello')
                self.assertIsNone(local_assets.find(dict(cfg,reuseLocal=False),spec,None))
                model.write_bytes(b'other')
                with self.assertRaises(model_store.UserError):
                    model_store.prepare(cfg,lambda _:None)
                with self.assertRaises(model_store.UserError):
                    packs.require(cfg,'test')
                self.assertEqual(list(folder.iterdir()),[model])

    def test_hub_and_extension_packages_are_scoped(self):
        import local_assets, asr_extra
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            rev='a'*40
            hub=root/'models--test--tiny'
            folder=hub/'snapshots'/rev
            folder.mkdir(parents=True)
            (hub/'refs').mkdir()
            (hub/'refs/main').write_text(rev)
            cfg={'searchDirs':[str(root)]}
            self.assertIsNone(asr_extra.hf_snapshot(cfg,'test/tiny'))
            for name in ('model.safetensors','config.json','preprocessor_config.json'):
                (folder/name).write_bytes(b'{}')
            self.assertEqual(asr_extra.hf_snapshot(cfg,'test/tiny'),str(folder))
            self.assertIsNone(asr_extra.hf_snapshot(dict(cfg,reuseLocal=False),'test/tiny'))
            (folder/'code.py').touch()
            self.assertIsNone(asr_extra.hf_snapshot(cfg,'test/tiny'))
            wheel=root/'test.whl'
            wheel.write_bytes(b'wheel')
            digest=hashlib.sha256(b'wheel').hexdigest()
            self.assertEqual(local_assets.file(cfg,'test.whl',digest,('',),5),wheel)
            self.assertIsNone(local_assets.file(cfg,'test.whl','b'*64,('',),5))
            self.assertIsNone(local_assets.file(dict(cfg,reuseLocal=False),'test.whl',digest,('',),5))
            self.assertFalse(local_assets.local(root/'..'/'other'))


class BoundaryTests(unittest.TestCase):
    def test_yt_opt_in(self):
        from urllib.parse import urlsplit
        from yt_dlp.cookies import YoutubeDLCookieJar
        settings={'useSession':True,'ytExpiry':9999999999,'ytSession':'# Netscape HTTP Cookie File\n.youtube.com\tTRUE\t/\tTRUE\t0\tdemo\tsynthetic\n'}
        self.assertIsNone(run.membership(settings,urlsplit('https://youtube.com.example.test')))
        jar=YoutubeDLCookieJar(run.membership(settings,urlsplit('https://www.youtube.com/')))
        jar.load()
        self.assertEqual(len(jar),1)
        self.assertNotIn('ytSession',settings)
        with self.assertRaises(run.UserError):
            run.membership(dict(settings,ytExpiry=1),urlsplit('https://www.youtube.com/'))

    def test_proxy_modes(self):
        import os
        with patch.dict(os.environ):
            self.assertEqual(run.network({'proxyMode':'manual','proxy':'http://127.0.0.1:7888'}),'http://127.0.0.1:7888')
            self.assertEqual(os.environ['https_proxy'],'http://127.0.0.1:7888')
            self.assertEqual(run.network({'proxyMode':'direct'}),'')
            self.assertEqual(os.environ['no_proxy'],'*')
            with self.assertRaises(run.UserError):
                run.network({'proxyMode':'manual','proxy':'broken'})

    def test_bad_endpoints(self):
        base=dict(service='custom',customModel='test',customKey='example',to='zh')
        for value in ('http://example.org/v1','https://name@example.org/v1',
                      'https://example.org/v1?token=foo','file:///tmp','http://127.0.0.1:abc/v1'):
            with self.assertRaises(run.UserError):
                run.Online(dict(base,endpoint=value))

    def test_http_limits(self):
        with patch.object(run.urllib.request,'build_opener') as opener:
            opener.return_value.open.return_value.__enter__.return_value.read.return_value=b'x'*1048577
            with self.assertRaises(run.UserError):
                run.request('https://example.org/v1',{}, {})
        self.assertIsNone(run.NoRedirect().redirect_request(None,None,None,None,None,None))

    def test_reject_bad_input(self):
        for url in ['not a URL','file:///file.wav','http://user:pass@example.org/']:
            with self.assertRaises(run.UserError):
                run.source({'source':'url','url':url})
        with self.assertRaises(run.UserError):
            run.source({'source':'file','file':'no-such-file.wav'})

    def test_isolated_executable(self):
        import os
        with patch.dict(os.environ,{'IMAGEIO_FFMPEG_EXE':'untrusted.exe'}):
            getter=run.source({'source':'file','file':str(Path(__file__))})
            ffmpeg=Path(os.environ['LUMA_FFMPEG'])
            self.assertTrue(ffmpeg.is_file())
            self.assertEqual(ffmpeg.parent.name,'binaries')
            with patch('subprocess.Popen') as popen:
                popen.return_value.stdout.read.return_value=b''
                popen.return_value.poll.return_value=0
                getter.loop(queue.Queue())
                args=popen.call_args.args[0]
                self.assertEqual(args[args.index('-protocol_whitelist')+1],'file,crypto')


class EngineTests(unittest.TestCase):
    def test_frame_latency(self):
        frames=run.InputFrames()
        with patch.object(run.time,'monotonic_ns',side_effect=[1_000_000, 193_600_000, 0]):
            frames.put(b'pcm')
            frames.put(None)
            ts,pcm=frames.get_nowait()
            self.assertEqual((pcm, run.latency_ms(ts)),(b'pcm',193))
            self.assertEqual(run.latency_ms(ts),0)
            self.assertIsNone(frames.get_nowait())

    def test_gpt_context_and_gemini(self):
        for name in ('gpt','gemini','custom'):
            cfg={'service':name, name+'Key':'example',name+'Model':'test-model','to':'zh',
                 'endpoint':'http://127.0.0.1:11434/v1'}
            reply=({'candidates':[{'content':{'parts':[{'text':'你好'}]}}]} if name=='gemini' else
                   {'choices':[{'message':{'content':'你好'}}]})
            agent=run.Online(cfg)
            task=TranslationTask(None,(0,2))
            with patch.object(run,'request',return_value=reply) as mock:
                task.transcript='Previous sentence'
                agent.translate(task)
                task.transcript='Hello'
                self.assertEqual(agent.translate(task),'你好')
                url,headers,payload=mock.call_args.args
                self.assertNotIn('example',url)
                self.assertIn('Previous sentence',str(payload))
                self.assertIn('Hello',str(payload))
            with self.assertRaises(run.UserError):
                run.Online(dict(cfg,service='custom',customKey='',customModel='m',endpoint='http://example.com/v1'))

    def test_asr_wave(self):
        with patch.object(run,'request',return_value={'text':'test'}) as mock:
            result=run.api_transcribe({'asrModel':'whisper-1','asrKey':'example'},np.zeros(16000),'en')
            self.assertEqual(result,'test')
            url,headers,data=mock.call_args.args
            self.assertIn(b'RIFF',data)
            self.assertIn(b'WAVE',data)
            self.assertNotIn(b'example',data)

    def test_silence(self):
        frames,tasks=run.InputFrames(),queue.Queue()
        for _ in range(100):
            frames.put(np.zeros(512,np.float32))
        frames.put(None)
        run.split_audio(frames,tasks,'normal')
        self.assertIsNone(tasks.get_nowait())
        self.assertTrue(tasks.empty())

    def test_offline(self):
        output=run.EnglishChinese()('The weather is beautiful today.')
        self.assertIn('天气',output)
        fragment=run.EnglishChinese()('The weather is beautiful today')
        self.assertEqual(fragment.count('天气'),1)
        self.assertNotIn('\n',output)


class ModelTests(unittest.TestCase):
    def test_shared_packs_are_direction_specific(self):
        cfg={'from':'ja','to':'zh','mode':'tiny','asr':'local','service':'local',
             'jaZhModel':'nllb','zhJaModel':'m2m'}
        self.assertEqual(run.selected_pack(cfg,'ja-zh'),'nllb')
        self.assertEqual(run.selected_pack(cfg,'zh-ja'),'m2m')
        self.assertEqual(run.selected_pack(cfg,'ja-en'),'ja-en')
        self.assertEqual(run.selected_pack({},'zh-ja'),'zh-ja')
        self.assertEqual(len(run.DIRECT_PAIRS),5)
        with self.assertRaises(run.UserError):
            run.selected_pack(dict(cfg,jaZhModel='../ja-zh'),'ja-zh')
        with patch.object(packs,'require',side_effect=run.UserError('missing')) as require:
            with self.assertRaisesRegex(run.UserError,'missing'):
                run.preflight(cfg)
            require.assert_called_once_with(cfg,'nllb')
        for model in run.MULTILINGUAL:
            spec=packs.spec_for(model)
            self.assertRegex(spec['revision'],r'^[0-9a-f]{40}$')
            for size,digest in spec['files'].values():
                self.assertGreater(size,0)
                self.assertRegex(digest,r'^[0-9a-f]{64}$')

    def test_shared_language_ids_and_fallback(self):
        from unittest.mock import Mock
        for model,tags in run.MULTILINGUAL.items():
            for src,dst in [('zh','ja'),('ja','zh')]:
                t=run.MultilingualTranslator.__new__(run.MultilingualTranslator)
                t.nllb=model=='nllb'
                t.source,t.target,t.tags=src,dst,tags
                t.pieces=Mock()
                t.pieces.encode.return_value=['▁東京']
                t.model=Mock(device='cuda')
                t.model.translate_batch.side_effect=RuntimeError('unavailable')
                cpu=Mock(device='cpu')
                cpu.translate_batch.return_value=[Mock(hypotheses=[[tags[dst],'▁东','京']])]
                t.load=lambda device:setattr(t,'model',cpu)
                self.assertEqual(t('東京'),'东京')
                args,kw=cpu.translate_batch.call_args
                self.assertEqual(args[0],[[tags[src],'▁東京','</s>']])
                self.assertEqual(kw['target_prefix'],[[tags[dst]]])
                cpu.translate_batch.return_value=[Mock(hypotheses=[[tags[src],'▁wrong']])]
                with self.assertRaises(run.UserError):
                    t('東京')

    def test_number_preservation(self):
        self.assertEqual(run.numeric_details('兩張票一共1200日元'),run.numeric_details('2枚のチケットは1,200円'))
        self.assertEqual(run.numeric_details('十一人'),[])
        self.assertNotEqual(run.numeric_details('2枚で1200円'),run.numeric_details('1200円'))
        self.assertEqual(run.numeric_details('1.2 kg × 4'),['1.2','4'])

    def test_installed_shared_models_offline(self):
        tested=[]
        for model in run.MULTILINGUAL:
            if not packs.ready({},model):
                continue
            self.assertTrue(packs.ready({},model,True))
            for key,line,term in [('ja-zh','次の電車は午後3時15分に出発します。','電車=列车'),
                                  ('zh-ja','这家店星期一不营业。','星期一=月曜日')]:
                with self.subTest(model=model,key=key):
                    cfg=dict(jaZhModel=model,zhJaModel=model,terms=term)
                    with patch.object(model_store,'download',side_effect=AssertionError):
                        t=run.translator_for(cfg,key)
                        raw=t(line)
                        self.assertTrue(raw and raw!=line)
                        self.assertRegex(raw,r'[\u3041-\u30fa]' if key=='zh-ja' else r'[\u4e00-\u9fff]')
                        out=run.Glossary(cfg).apply(line,t,key[3:])
                        self.assertIn(term.split('=')[1],out)
                        self.assertNotIn('ZX',out)
                        del t
                    tested.append((model,key))
        if not tested:
            self.skipTest('No optional bilingual models installed in the default folder')

    def test_cold_gpu_file_warmup_never_delays_live_input(self):
        import os
        cfg={'asr':'local','source':'file','service':'local','from':'ja','to':'zh','accelerator':'cuda'}
        with tempfile.TemporaryDirectory() as home:
            cache=Path(home)/'cuda'
            with patch.dict(os.environ,CUDA_CACHE_PATH=str(cache)):
                self.assertTrue(run.needs_file_warmup(cfg))
                for source in ('system','mic','url'):
                    self.assertFalse(run.needs_file_warmup(dict(cfg,source=source)))
                self.assertFalse(run.needs_file_warmup(dict(cfg,accelerator='cpu')))
                self.assertFalse(run.needs_file_warmup(dict(cfg,service='off')))
                self.assertFalse(run.needs_file_warmup(dict(cfg,asr='api')))
                cache.mkdir()
                self.assertTrue(run.needs_file_warmup(cfg))
                (cache/'compiled').touch()
                self.assertFalse(run.needs_file_warmup(cfg))

    def test_natural_holds_short_phrases_and_releases_long_speech(self):
        from types import SimpleNamespace
        s=SimpleNamespace(speech_count=30,continuous_no_speech_count=14,
                          min_audio_length=.48,max_audio_length=5,audio_buffer=[None]*44)
        self.assertFalse(run.segment_ready(s,'normal'))
        self.assertTrue(run.segment_ready(s,'fast'))
        s.continuous_no_speech_count=15
        self.assertTrue(run.segment_ready(s,'normal'))
        s.speech_count=80
        s.audio_buffer=[None]*85
        s.continuous_no_speech_count=4
        self.assertFalse(run.segment_ready(s,'normal'))
        s.continuous_no_speech_count=5
        self.assertTrue(run.segment_ready(s,'normal'))
        s.should_slice=lambda:False
        self.assertFalse(run.segment_ready(s,'long'))
        s.audio_buffer=[None]*157
        s.continuous_no_speech_count=0
        self.assertTrue(run.segment_ready(s,'normal'))

    def test_cjk_routes_do_not_require_english(self):
        for src,dst in [('ja','zh'),('zh','ja')]:
            cfg={'from':src,'to':dst,'asr':'local','mode':'tiny','service':'local'}
            key=src+'-'+dst
            self.assertEqual(run.direct_pack(cfg),key)
            self.assertEqual(run.direct_pack(dict(cfg,**{'from':'auto'}),src),key)
            with patch.object(packs,'require',side_effect=run.UserError('missing')) as require:
                with self.assertRaisesRegex(run.UserError,'missing'):
                    run.preflight(cfg)
                require.assert_called_once_with(cfg,key)
            self.assertIsNone(run.direct_pack(dict(cfg,service='off')))

    def test_cjk_real_model_terms(self):
        for key,source,word in [('ja-zh','キップは2枚で、1200円です','キップ=车票'),('zh-ja','这是车票。','车票=切符')]:
            cfg={'terms':word}
            translator=run.translator_for(cfg,key)
            result=run.Glossary(cfg).apply(source,translator,key[3:])
            self.assertIn(word.split('=')[1],result)
            self.assertNotIn('ZX',result)
        self.assertIn('时间',run.translator_for({},'ja-zh')('駅まで歩いてどのくらいかかりますか'))

    def test_chinese_encoder_ids(self):
        model=run.translator_for({},'zh-ja')
        self.assertIn('月曜日',model('这家店星期一不营业。'))
        self.assertIn('3時15分',model('下一班電車下午3時15分出發'))
        self.assertIn('明日',model('明天再见。'))

    def test_translation_lifecycle(self):
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            cfg={'modelCache':tmp}
            payload=b'offline-model'
            spec={'repo':'sample/fixture','folder':'sample','revision':'test',
                  'files':{'model.bin':[len(payload),hashlib.sha256(payload).hexdigest()]}}
            with patch.dict(packs.PACKS,{'ab-cd':spec}),patch.object(model_store,'download') as download:
                download.side_effect=lambda url,dest,*args,**kw:dest.write_bytes(payload)
                transfers=[]
                folder=packs.install(cfg,'ab-cd',lambda _:None,transfer=lambda *args:transfers.append(args))
                self.assertEqual(transfers[-1],('ab-cd',len(payload),len(payload)))
                self.assertTrue(packs.ready(cfg,'ab-cd',True))
                packs.install(cfg,'ab-cd',lambda _:None)
                download.assert_called_once()
                (folder/'model.bin').write_bytes(b'X'*len(payload))
                self.assertFalse(packs.ready(cfg,'ab-cd',True))
                packs.install(cfg,'ab-cd',lambda _:None)
                self.assertEqual(download.call_count,2)
                (folder/'keep.txt').write_bytes(b'keep')
                (folder/'model.bin.luma-part').write_bytes(b'incomplete')
                packs.remove(cfg,'ab-cd')
                self.assertEqual((folder/'keep.txt').read_bytes(),b'keep')
                self.assertFalse((folder/'model.bin.luma-part').exists())
                self.assertFalse(packs.ready(cfg,'ab-cd'))
                with self.assertRaises(run.UserError):
                    packs.remove(cfg,'ab-cd')
                with self.assertRaises(run.UserError):
                    packs.remove(cfg,'../../ja-zh')
                with self.assertRaises(run.UserError):
                    packs.install(cfg,'ab-cd',lambda _:None)

    def test_translation_refuses_links_and_legacy_changes(self):
        import os
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp,patch.object(packs,'APP',Path(tmp)):
            root=Path(tmp)
            cfg={'modelCache':str(root/'cache')}
            dest,_=packs.location(cfg,'ja-zh')
            dest.mkdir(parents=True)
            (dest/packs.MARK).write_bytes(packs.MAGIC)
            keep=root/'keep';keep.write_bytes(b'protected')
            os.link(keep,dest/'model.bin')
            with self.assertRaises(run.UserError):
                packs.remove(cfg,'ja-zh')
            self.assertEqual(keep.read_bytes(),b'protected')
            old=root/'models'/packs.PACKS['en-ja']['folder']
            old.mkdir(parents=True)
            (old/'metadata.json').write_text('unmanaged')
            with self.assertRaises(run.UserError):
                packs.remove(cfg,'en-ja')
            self.assertTrue((old/'metadata.json').exists())

    def test_unicode_translation_folder(self):
        import shutil
        with tempfile.TemporaryDirectory(dir=ROOT,prefix='言語 测试 ') as tmp:
            folder=Path(tmp)/'翻译 パック'
            shutil.copytree(packs.require({},'en-ja'),folder)
            self.assertIn('天気',run.EnglishChinese(folder,'ja')('The weather is beautiful today.'))

    def test_direct_translation_packs(self):
        for source,target,phrase,sample in [('en','ja','The weather is beautiful today.','天気'),('ja','en','この店は月曜日には営業していません。','not open')]:
            cfg={'mode':'tiny','from':source,'to':target,'asr':'local','service':'local'}
            run.preflight(cfg)
            model=run.translator_for(cfg,run.direct_pack(cfg))
            self.assertIn(sample,model(phrase))
            self.assertFalse(run.direct_pack(dict(cfg,service='off')))
            self.assertFalse(run.direct_pack(dict(cfg,service='custom')))
        with self.assertRaises(run.UserError):
            run.preflight(dict(cfg,**{'from':'fr','to':'ja'}))

    def test_directional_dictionary_on_real_models(self):
        for key,text,terms,want in [('en_ja','Welcome to our meeting.','meeting=開発会議','開発会議'),('ja_en','キップは2枚で、1200円です','キップ=tickets','tickets')]:
            source,target=key.split('_')
            model=run.translator_for({},run.DIRECT_PAIRS[(source,target)])
            glossary=run.Glossary(dict(terms=terms))
            self.assertIn(want,glossary.apply(text,model,target))
            self.assertEqual(glossary.apply(terms.split('=')[0],model,target),want)

    def test_selected_folder_and_pack(self):
        cfg={'mode':'folder','modelDir':str(run.MODELS/'whisper-tiny'),'from':'en','to':'zh',
             'asr':'local','service':'pack','packDir':str(packs.require({},'en-zh')),'threads':1}
        run.preflight(cfg)
        self.assertTrue(run.whisper(cfg).model.is_multilingual)
        with self.assertRaises(run.UserError):
            run.preflight(dict(cfg,to='ja'))
        with self.assertRaises(run.UserError):
            run.preflight(dict(cfg,modelDir=str(ROOT)))
        with patch.object(model_store,'check_folder'):
            for mode in ('tiny.en','turbo'):
                with self.assertRaises(run.UserError):
                    run.preflight(dict(cfg,mode=mode,service='local',**{'from':'ko'}))
            run.preflight(dict(cfg,mode='turbo',service='local',**{'from':'ja'}))

    def test_pins_and_builtin_integrity(self):
        self.assertEqual(len(model_store.CATALOG),11)
        for name, spec in model_store.CATALOG.items():
            self.assertRegex(spec['revision'],r'^[0-9a-f]{40}$')
            self.assertIn('tokenizer.json',spec['files'])
            self.assertEqual(len(spec['files']['model.bin'][1]),64)
            if name in ('large-v3','turbo'):
                self.assertIn('preprocessor_config.json',spec['files'])
                self.assertIn('vocabulary.json',spec['files'])
        with patch.object(model_store.urllib.request,'build_opener',side_effect=AssertionError):
            model_store.prepare({'mode':'tiny'},lambda _:None)

    def test_download_progress_uses_whole_model_and_does_not_load_it(self):
        # The first file is already valid, the second resumes from a partial range.
        header=b'fixture'
        payload=bytes(range(256))*9000
        total=len(header)+len(payload)
        spec={'repo':'test/fixture','revision':'local',
              'files':{'config.json':[len(header),hashlib.sha256(header).hexdigest()],
                       'model.bin':[len(payload),hashlib.sha256(payload).hexdigest()]}}
        class Response(io.BytesIO):
            status=206
            def __init__(self,req,timeout):
                start,end=map(int,req.get_header('Range').split('=')[1].split('-'))
                super().__init__(payload[start:end+1])
                self.headers={'Content-Range':f'bytes {start}-{end}/{len(payload)}'}
        events=[]
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp, patch.dict(model_store.CATALOG,{'small':spec}), \
                patch.object(model_store.urllib.request,'build_opener') as opener, \
                patch.object(run,'emit',side_effect=lambda k,**m:events.append(dict(kind=k,**m))), \
                patch.object(run,'network') as network, patch.object(run,'whisper') as load:
            cfg={'_task':'downloadModel','mode':'small','modelCache':tmp,'proxyMode':'direct'}
            path=model_store.folder(cfg)
            path.mkdir(parents=True)
            (path/'config.json').write_bytes(header)
            (path/'model.bin.luma-part').write_bytes(payload[:12345])
            opener.return_value.open.side_effect=Response
            run.model_task(cfg)
            network.assert_called_once_with(cfg)
            load.assert_not_called()
            samples=[(m['received'],m['total']) for m in events if 'received' in m]
            self.assertEqual(samples[0],(len(header)+12345,total))
            self.assertEqual(samples[-1],(total,total))
            self.assertEqual(sorted(samples),samples)
            self.assertEqual(events[-1]['kind'],'done')
            self.assertEqual((path/'model.bin').read_bytes(),payload)
            opener.reset_mock()
            run.model_task(cfg)
            opener.assert_not_called()
            with self.assertRaises(run.UserError):
                run.model_task(dict(cfg,mode='folder'))

    def test_download_progress_rate_and_final_event(self):
        seen=[]
        with patch.object(model_store.time,'monotonic',return_value=5):
            report=model_store.transfer_report('base',10000,self.fail,lambda _,n,total:seen.append((n,total)))
            for n in range(10001):
                report(n)
            report(10000)
        self.assertEqual(seen,[(0,10000),(10000,10000)])

    def test_resume_and_corrupt_download(self):
        data = bytes(range(256))*18000
        class Partial(io.BytesIO):
            status=206
            def __init__(self,start,end):
                super().__init__(data[start:end+1])
                self.headers={'Content-Range':f'bytes {start}-{end}/{len(data)}'}
        def open_(*args,**kwargs):
            span=args[0].get_header('Range').split('=')[1]
            return Partial(*map(int,span.split('-')))
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp, patch.object(model_store.urllib.request,'build_opener') as opener:
            file=Path(tmp)/'model.bin'
            part=Path(tmp)/'model.bin.luma-part'
            part.write_bytes(data[:21])
            opener.return_value.open.side_effect=open_
            model_store.download('https://example.org/file',file,len(data),hashlib.sha256(data).hexdigest(),lambda _:None)
            self.assertEqual(file.read_bytes(),data)
            self.assertFalse(part.exists())
            with self.assertRaises(run.UserError):
                model_store.download('https://example.org/file',file,len(data),'a'*64,lambda _:None)
            self.assertEqual(file.read_bytes(),data)
            self.assertFalse(part.exists())

    def test_remote_catalog(self):
        with patch.object(run,'request',return_value={'data':[{'id':'whisper-1'},{'id':'text'},{'id':'bad\nvalue'},{'id':'text'}]}) as http:
            self.assertEqual(run.list_models({'asrKey':'test'},'asr'),['whisper-1'])
            self.assertEqual(run.list_models({'gptKey':'test'},'gpt'),['text'])
            self.assertIsNone(http.call_args.args[-1])
            self.assertNotIn('test',http.call_args.args[0])
            http.return_value={'models':[{'name':'models/m','supportedGenerationMethods':['generateContent']},{'name':'models/e'}]}
            self.assertEqual(run.list_models({'geminiKey':'test'},'gemini'),['m'])
        with self.assertRaises(run.UserError):
            run.connection({'speechEndpoint':'http://example.test/v1'},'speech')

    def test_parameters_and_retry(self):
        cfg={'service':'gemini','geminiKey':'test','geminiModel':'m','to':'zh','historySize':0,
             'timeout':10,'instruction':'Keep names','retry':True,'jsonResult':True,
             'temperature':0,'topP':.7,'topK':20}
        task=TranslationTask(None,(0,1))
        task.transcript='Hello'
        agent=run.Online(cfg)
        reply={'candidates':[{'content':{'parts':[{'text':'{"translation":"你好"}'}]}}]}
        with patch.object(run,'request',side_effect=[run.TemporaryError('timeout'),reply]) as http,patch.object(run.time,'sleep'):
            self.assertEqual(agent.translate(task),'你好')
            self.assertEqual(http.call_count,2)
            body=http.call_args.args[2]
            self.assertEqual(http.call_args.kwargs['timeout'],10)
            self.assertIn('Keep names',str(body))
            self.assertNotIn('**Reference:**',str(body))
            self.assertEqual(body['generationConfig'],dict(topP=.7,topK=20,temperature=0,responseMimeType='application/json'))
        with patch.object(run,'request',side_effect=run.UserError('401')) as http:
            with self.assertRaises(run.UserError):
                agent.translate(task)
            self.assertEqual(http.call_count,1)

    def test_loopback_service(self):
        events=[]
        class Local(BaseHTTPRequestHandler):
            def log_message(self,*args): pass
            def do_GET(self):
                data=self.rfile.read(int(self.headers.get('Content-Length',0)))
                events.append((self.command,self.path,self.headers.get('Authorization'),data))
                reply=({'data':[{'id':'model:test'}]} if self.command=='GET' else
                       {'text':'hello'} if self.path.endswith('transcriptions') else
                       {'choices':[{'message':{'content':'你好'}}]})
                self.send_response(200)
                self.end_headers()
                self.wfile.write(json.dumps(reply).encode())
            do_POST=do_GET
        with ThreadingHTTPServer(('127.0.0.1',0),Local) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            base='http://127.0.0.1:'+str(server.server_port)+'/v1'
            cfg=dict(service='custom',endpoint=base,customKey='text-only',customModel='model:test',to='zh',
                     asr='speech',speechKey='speech-only',speechEndpoint=base,speechModel='audio-model')
            try:
                self.assertEqual(run.list_models(cfg,'custom'),['model:test'])
                self.assertEqual(run.api_transcribe(cfg,np.zeros(100),'en','test terms'),'hello')
                task=TranslationTask(None,(0,1))
                task.transcript='hello'
                self.assertEqual(run.Online(cfg).translate(task),'你好')
            finally:
                server.shutdown()
        self.assertEqual(events[0],('GET','/v1/models','Bearer text-only',b''))
        self.assertEqual(events[1][:3],('POST','/v1/audio/transcriptions','Bearer speech-only'))
        self.assertIn(b'test terms',events[1][-1])
        self.assertIn(b'audio-model',events[1][-1])
        self.assertEqual(events[2][:3],('POST','/v1/chat/completions','Bearer text-only'))
        self.assertEqual(json.loads(events[2][-1])['model'],'model:test')

    def test_filters(self):
        self.assertEqual(run.filter_text('a'*6+'😀','en',dict(languageFilter=False,filterEmoji=True,filterRepetition=True)),'aaa')


class HardwareAndTermsTests(unittest.TestCase):
    def test_missing_driver_or_non_nvidia(self):
        with patch.object(run.hardware.ct,'WinDLL',side_effect=OSError()), \
                patch.object(run.hardware,'nvidia_adapter',return_value='NVIDIA') as device:
            self.assertEqual(run.hardware.driver_info()['state'],'driverMissing')
            device.return_value=''
            self.assertEqual(run.hardware.driver_info()['state'],'cpu')

    def test_quick_inspect_does_not_hash_or_install(self):
        with patch.object(run.hardware,'driver_info',return_value={'driverOK':True}), \
             patch.object(gpu,'check',return_value={'missing':[]}) as check, \
             patch.object(run.hardware,'load_cuda',side_effect=AssertionError), \
             patch.object(gpu,'install',side_effect=AssertionError):
            self.assertEqual(run.hardware.gpu_info({'quick':True})['state'],'detected')
            check.assert_called_once_with(verify=False,with_cuda=True)
        self.assertTrue(all(run.hardware.prerequisites().values()))

    def test_repair_core_separate_from_cuda(self):
        with patch.object(gpu,'install') as install,patch.object(run.hardware,'driver_info',side_effect=AssertionError):
            run.model_task({'_task':'coreRepair','proxyMode':'direct'})
            install.assert_called_once_with(run.progress,with_cuda=False)

    def test_cuda_uses_one_complete_verified_directory(self):
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            app=Path(tmp)
            legacy=app/'GPU'/'cuBLAS-test'
            included=app/'runtime'/'bundled'/legacy.name
            files={name:(2,hashlib.sha256(b'ok').hexdigest()) for name in ('a.dll','b.dll')}
            for folder in (included,legacy):
                folder.mkdir(parents=True)
                for name in files:
                    (folder/name).write_bytes(b'ok')
            with patch.object(gpu,'APP',app),patch.object(gpu,'BIN',legacy),patch.object(gpu,'CUDA',dict(files=files)):
                self.assertEqual(gpu.cuda_files(),(included,[]))
                (included/'a.dll').write_bytes(b'xx')
                self.assertEqual(gpu.cuda_files(),(legacy,[]))
                (legacy/'b.dll').write_bytes(b'xx')
                self.assertTrue(gpu.cuda_files()[1])

    def test_cuda_import_uses_complete_verified_pair_and_never_downloads(self):
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            app=Path(tmp)
            source=app/'offline'/'bin'
            source.mkdir(parents=True)
            dest=app/'GPU'/'cuBLAS-test'
            files={'bin/'+k:(2,hashlib.sha256(b'ok').hexdigest()) for k in gpu.LIBS}
            cuda=dict(gpu.CUDA,files=files)
            a,b=[source/k for k in gpu.LIBS]
            a.write_bytes(b'ok')
            with patch.object(gpu,'APP',app),patch.object(gpu,'ROOT',dest.parent),patch.object(gpu,'BIN',dest), \
                 patch.object(gpu,'CUDA',cuda),patch.object(gpu,'load') as load, \
                 patch.object(gpu,'default_roots',return_value=[source.parent]), \
                 patch.object(model_store,'download',side_effect=AssertionError):
                self.assertEqual(gpu.cuda_source(),('',None))
                b.write_bytes(b'no')
                self.assertEqual(gpu.cuda_source(deep=False),('folder',source))
                with self.assertRaises(gpu.UserError):
                    gpu.install(lambda _:None,offline=True)
                self.assertFalse(dest.exists())
                load.assert_not_called()
                b.write_bytes(b'ok')
                self.assertEqual(gpu.cuda_source(),('folder',source))
                with self.assertRaises(gpu.UserError):
                    gpu.install(lambda _:None,selected=app/'missing',offline=True)
                gpu.install(lambda _:None,selected=source.parent,offline=True)
                self.assertEqual(gpu.cuda_files(),(dest,[]))
                a.write_bytes(b'no')
                self.assertEqual((dest/a.name).read_bytes(),b'ok')
                load.assert_called_once()

    def test_cuda_offline_zip_preserves_user_file_and_checks_digest(self):
        import zipfile
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            app=Path(tmp)
            dest=app/'GPU'/'cuBLAS-test'
            source=app/'archive.zip'
            files={'bin/'+k:(2,hashlib.sha256(b'ok').hexdigest()) for k in gpu.LIBS}
            with zipfile.ZipFile(source,'w') as z:
                for key in files:
                    z.writestr('pkg/'+key,b'ok')
                z.writestr('pkg/other.dll',b'ignored')
            data=source.read_bytes()
            cuda=dict(gpu.CUDA,files=files,prefix='pkg/',size=len(data),digest=hashlib.sha256(data).hexdigest())
            with patch.object(gpu,'APP',app),patch.object(gpu,'ROOT',dest.parent),patch.object(gpu,'BIN',dest), \
                 patch.object(gpu,'CUDA',cuda),patch.object(gpu,'load'), \
                 patch.object(model_store,'download',side_effect=AssertionError):
                source.write_bytes(b'x'*len(data))
                with self.assertRaises(gpu.UserError):
                    gpu.install(lambda _:None,selected=source,offline=True)
                source.write_bytes(data)
                gpu.install(lambda _:None,selected=source,offline=True)
                self.assertEqual(source.read_bytes(),data)
                self.assertEqual({p.name for p in dest.iterdir()},set(gpu.LIBS))

    def test_cpu_skips_cuda_payload(self):
        with patch.object(gpu,'cuda_files',side_effect=AssertionError):
            self.assertFalse(gpu.check(with_cuda=False)['cudaMissing'])

    def test_private_dependencies_by_type(self):
        with tempfile.TemporaryDirectory(dir=ROOT) as d:
            app=Path(d)
            (app/'runtime').mkdir()
            with patch.object(gpu,'APP',app),patch.object(gpu,'CT',app/'ct'),patch.object(gpu,'BIN',app/'gpu'):
                info=gpu.check(verify=False,with_cuda=True)
                self.assertIn('msvcp140.dll',info['coreMissing'])
                self.assertIn('cudnn64_9.dll',info['coreMissing'])
                self.assertIn('cublas64_12.dll',info['cudaMissing'])
                self.assertEqual(info['coreBytes'],gpu.CORE['size'])
                self.assertEqual(info['downloadBytes'],gpu.CORE['size']+gpu.CUDA['size'])
                self.assertFalse(gpu.check(with_cuda=False)['cudaMissing'])

    def test_glossary_literal_and_order(self):
        g=run.Glossary({'terms':'sky=天空\nSky Lake=天湖\nC++=编程语言\n湖=湖泊'})
        self.assertEqual(g.apply('sky LAKE'), '天湖')
        self.assertEqual(g.apply('skyline C++ 湖'), 'skyline 编程语言 湖泊')
        self.assertNotIn('天空',g.instruction('Sky Lake'))
        self.assertNotIn('编程语言',g.instruction('sky'))
        self.assertEqual(g.apply('Sky Lake',lambda s:'unused'),'天湖')
        self.assertEqual(run.Glossary({'terms':'bad','useTerms':False}).apply('bad'),'bad')
        for invalid in ('bad','a=a\nA=b','key=','='+'a'*100,'\tbad'):
            with self.assertRaises(run.UserError):
                run.Glossary({'terms':invalid})
        # Post-translation replacement fixes mistranslated slang without double-expanding self-containing values.
        g_post=run.Glossary({'terms':'没有帽子=没骗人\nAI=AI人工智能\n草=笑死(草)\nGG=打得好'})
        self.assertEqual(g_post.replace_output('这绝对是没有帽子，GG！'), '这绝对是没骗人，打得好！')
        self.assertEqual(g_post.replace_output('我喜欢 AI人工智能，真是笑死(草)'), '我喜欢 AI人工智能，真是笑死(草)')
        self.assertEqual(g_post.replace_output('我喜欢 AI，真是草'), '我喜欢 AI人工智能，真是笑死(草)')

    def test_large_dictionary_and_dense_sentences(self):
        terms=''.join(f'用語{i:05d}=术语{i:05d}🐈\n' for i in range(10000))
        glossary=run.Glossary({'terms':terms+'sky=天空\nSky Lake=天湖\nC++=编程语言'})
        self.assertEqual(glossary.apply('用語00120、用語09999 Sky LAKE C++ skyline'),
                         '术语00120🐈、术语09999🐈 天湖 编程语言 skyline')
        text='、'.join(f'用語{i:05d}' for i in range(50))
        self.assertEqual(glossary.apply(text),'、'.join(f'术语{i:05d}🐈' for i in range(50)))
        hint=glossary.instruction('用語09999')
        self.assertIn('术语09999',hint)
        self.assertNotIn('术语00120',hint)
        with self.assertRaisesRegex(run.UserError,'10001'):
            run.Glossary({'terms':terms+'用語09999=重复'})
        with self.assertRaises(run.UserError):
            run.Glossary({'terms':'a'*81+'=b'})
        with self.assertRaises(run.UserError):
            run.Glossary({'terms':'a='+'b'*121})

    def test_glossary_context(self):
        g=run.Glossary({'terms':'meeting=项目例会\nweather=天气'})
        m=run.EnglishChinese()
        self.assertIn('我们的项目例会',g.apply('Hello, welcome to our meeting.',m))
        self.assertEqual(g.apply('The weather is beautiful today.',m),'今日天气晴朗。')
        self.assertEqual(g.apply('meeting',m),'项目例会')

    def test_api_includes_only_match(self):
        agent=run.Online(dict(service='gpt',gptKey='test',gptModel='m',to='zh',terms='example=例子\nother=其他'))
        item=TranslationTask(None,(0,1))
        item.transcript='Example'
        with patch.object(agent,'_submit',return_value='例子') as submit:
            self.assertEqual(agent.translate(item),'例子')
            self.assertIn('例子',submit.call_args.args[0])
            self.assertNotIn('其他',submit.call_args.args[0])

    def test_device_routing(self):
        from unittest.mock import Mock
        audio=Mock()
        audio.get_host_api_info_by_type.return_value={'index':2}
        row=dict(name='USB',index=10,hostApi=2,maxInputChannels=2,defaultSampleRate=48000)
        audio.get_device_info_generator.return_value=[row,dict(row,index=11,isLoopbackDevice=True),dict(row,hostApi=1),dict(row,maxInputChannels=0)]
        choices=run.hardware.devices(audio,13)
        self.assertEqual([len(choices[k]) for k in ['mic','system']],[1,1])
        key=choices['mic'][0]['id']
        self.assertNotEqual(key,choices['system'][0]['id'])
        choices['mic'][0]['index']=23
        self.assertEqual(run.hardware.select_device(choices['mic'],key),23)
        for options in ([],choices['system'],choices['mic']*2):
            with self.assertRaises(run.UserError):
                run.hardware.select_device(options,key)
        audio.open.assert_not_called()

    def test_cpu_fallback(self):
        from unittest.mock import Mock
        with patch.object(run.hardware,'load_cuda',side_effect=OSError('test')):
            model=run.whisper({'mode':'tiny','accelerator':'cuda'})
            self.assertEqual(model.model.device,'cpu')
        gpu=Mock()
        gpu.model.device='cuda'
        def failed():
            raise RuntimeError('failed on deferred inference')
            yield
        gpu.transcribe.return_value=(failed(),None)
        cpu=Mock()
        cpu.transcribe.return_value=([Mock(text='hello')],Mock(language='en'))
        with patch.object(run,'whisper',return_value=cpu) as load:
            retry,text,lang=run.recognize({'accelerator':'cuda'},gpu,np.zeros(10))
            self.assertIs(retry,cpu)
            self.assertEqual((text,lang),('hello','en'))
            self.assertEqual(load.call_args.args[0]['accelerator'],'cpu')

    def test_bad_runtime_rejected(self):
        import os
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp, patch.dict(os.environ,{'LUMA_HOME':tmp}):
            path=Path(tmp)
            (path/'GPU').mkdir()
            (path/'GPU/runtime.json').write_text(json.dumps({'directory':tmp,'sha256':{}}))
            for name in gpu.LIBS:
                (path/name).write_bytes(b'invalid')
            with patch.object(gpu,'BIN',path/'GPU'),patch.object(gpu,'APP',path),patch.object(gpu.ct,'WinDLL') as load:
                with self.assertRaises(run.UserError):
                    run.hardware.load_cuda({'gpuDir':str(path)})
                load.assert_not_called()

    def test_encoded_segment_reuse(self):
        class Encoder:
            calls=0
            def encode(self,x):
                self.calls+=1
                return object()
        model=run.session_type(Encoder)()
        features=np.ones((1,3))
        model.shared=True
        result=model.encode(features)
        self.assertIs(model.encode(features.copy()),result)
        self.assertIsNot(model.encode(features*2),result)
        model.release_segment()
        self.assertIsNone(model.encoded)
        self.assertIsNot(model.encode(features),result)
        self.assertEqual(model.calls,3)

    def test_unintended_translation_loop(self):
        tr=object.__new__(run.EnglishChinese)
        tr.target='zh'
        tr._translate=lambda line:'你好， 你好， 你好， 你好！'
        self.assertEqual(tr('Hello'),'你好！')
        self.assertEqual(tr('Hello, hello, hello, hello'),'你好， 你好， 你好， 你好！')
        tr._translate=lambda line:'快，快，快！'
        self.assertEqual(tr('Hurry'),'快，快，快！')
        tr._translate=lambda line:'你，你，你，你们好'
        self.assertEqual(tr('Hi there'),'你，你，你，你们好')

    def test_driver_fallback_no_download(self):
        with patch.object(run.hardware,'driver_info',return_value={'driverOK':False}),patch.object(gpu,'install') as install:
            with self.assertRaises(run.UserError):
                run.model_task({'_task':'gpuInstall'})
            install.assert_not_called()

    def test_private_install_and_repair(self):
        import zipfile
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            root=Path(tmp)
            base=root/'GPU'
            base.mkdir()
            dest=base/'sample'
            pack=base/'test.zip'
            content=b'unit-test'
            with zipfile.ZipFile(pack,'w') as z:
                z.writestr('pkg/bin/item',content)
                z.writestr('pkg/unlisted',b'not selected')
            raw=pack.read_bytes()
            package=dict(archive='test.zip',prefix='pkg/',size=len(raw),digest=hashlib.sha256(raw).hexdigest(),
                         files={'bin/item':(len(content),hashlib.sha256(content).hexdigest())},url='https://example.org/install')
            with patch.object(gpu,'APP',root),patch.object(gpu,'ROOT',base),patch.object(model_store,'download') as dl:
                gpu.install_component(package,dest,lambda x:None)
                dl.assert_not_called()
                self.assertEqual((dest/'item').read_bytes(),content)
                self.assertFalse((dest/'unlisted').exists())
                self.assertFalse(gpu.broken(package,dest))
                (dest/'item').write_bytes(b'changed!!')
                self.assertEqual(gpu.broken(package,dest),['item'])
                dl.side_effect=lambda _,target,*a,**k:target.write_bytes(raw)
                gpu.install_component(package,dest,lambda x:None)
                self.assertEqual((dest/'item').read_bytes(),content)
                self.assertFalse(pack.exists())

    def test_failed_install_preserves_previous(self):
        import zipfile
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            root=Path(tmp)
            old=root/'existing.dll'
            old.write_bytes(b'trusted')
            pack=root/'test.zip'
            stage=root/'staging'
            stage.mkdir()
            with zipfile.ZipFile(pack,'w') as z:
                z.writestr('folder/existing.dll',b'changed')
            with self.assertRaises(run.UserError):
                gpu.stage(pack,{'prefix':'folder/','files':{'existing.dll':(7,'a'*64)}},stage)
            self.assertEqual(old.read_bytes(),b'trusted')
            with patch.object(gpu,'APP',root):
                self.assertFalse(gpu.local(root/'..'/'outside'))
                with self.assertRaises(OSError):
                    gpu.publish([stage/'existing.dll',stage/'missing'],root,stage)
                self.assertEqual(old.read_bytes(),b'trusted')

    def test_missing_dependency_discovery(self):
        with patch.object(run.hardware,'driver_info',return_value={'driverOK':True}),patch.object(gpu,'check',return_value={'missing':['lib.dll'],'downloadBytes':2048}):
            status=run.hardware.gpu_info({})
            self.assertEqual(status['missing'],['lib.dll'])
            self.assertEqual(status['downloadBytes'],2048)

    def test_cpu_only_offline_repair(self):
        with patch.object(run.hardware,'driver_info',return_value={'driverOK':False}), \
                patch.object(gpu,'check',return_value={'missing':['msvcp140.dll'],'downloadBytes':0}) as check, \
                patch.object(gpu,'install') as install:
            self.assertEqual(run.hardware.gpu_info({})['missing'],['msvcp140.dll'])
            run.model_task({'_task':'gpuInstall','proxyMode':'direct'})
            check.assert_called_with(with_cuda=False)
            install.assert_called_once_with(run.progress,with_cuda=False)

    def test_cpp_repair_only_verified_bundled_file(self):
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            root=Path(tmp)
            rt=root/'runtime'
            src=rt/'Lib'/'site-packages'/'numpy.libs'/('msvcp140-'+gpu.MSVCP_HASH[:32]+'.dll')
            src.parent.mkdir(parents=True)
            src.write_bytes(b'x'*575056)
            with patch.object(gpu,'APP',root):
                with self.assertRaises(run.UserError):
                    gpu.restore_cpp(rt)
                self.assertFalse((rt/gpu.MSVCP).exists())
                with patch.object(gpu,'file_ok',side_effect=lambda p,*args:p.is_file()):
                    gpu.restore_cpp(rt)
                    self.assertEqual((rt/gpu.MSVCP).read_bytes(),src.read_bytes())

    def test_partial_hardlink_refused(self):
        import os
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            folder=Path(tmp)
            marker=folder/'keep.txt'
            marker.write_bytes(b'unrelated')
            os.link(marker,folder/'model.bin.luma-part')
            with self.assertRaises(run.UserError):
                model_store.download('https://example.org/file',folder/'model.bin',10,'x',print)
            self.assertEqual(marker.read_bytes(),b'unrelated')



class AdvancedTests(unittest.TestCase):
    def test_caption_output_modes_and_unicode_glossary(self):
        output = run.advanced.output_text
        for mode, expected in [({}, 'src\ndst'), ({'sourceOnly': True}, 'src'),
                               ({'translationOnly': True}, 'dst')]:
            self.assertEqual(output(dict(mode, outputTime=False), 'src', 'dst', 0, 1), expected)
        self.assertEqual(output({'translationOnly': True}, 'src', '', 0, 1), '')
        terms = run.Glossary({'terms': '東京=Tokyo\n東京都=Tokyo Metropolis\nİ=城市\nAI=AI助手'})
        self.assertEqual(terms.replace_output('İ東京都 AI助手 AI'), '城市Tokyo Metropolis AI助手 AI助手')
        self.assertEqual([(m.start(), m.end()) for m, _ in terms.matches('İ東京都')], [(0, 1), (1, 4)])

    def test_offline_translation_allows_source_ahead_but_keeps_caption_order(self):
        from types import SimpleNamespace
        heard_second = threading.Event()
        events = []

        def emit(kind, **event):
            if kind in ('partial', 'caption'):
                events.append((kind, event['seq'], event.get('b')))
                if kind == 'partial' and event['seq'] == 2:
                    heard_second.set()

        def split(frames, tasks, *args):
            for i in (1, 2):
                tasks.put(SimpleNamespace(seq=i, audio=i, time_range=(i-1, i),
                                          final_frame_ns=run.time.monotonic_ns()))
            tasks.put(None)

        def translate(text):
            self.assertTrue(heard_second.wait(3), 'Translation blocked the next ASR result')
            return '译' + text

        translate.model = SimpleNamespace(device='cpu')
        cfg = {'service': 'local', 'source': 'file', 'asr': 'api', 'from': 'en', 'to': 'zh',
               'pace': 'normal', 'languageFilter': False, 'proxyMode': 'direct'}
        with (patch.object(run, 'emit', emit), patch.object(run, 'preflight'),
              patch.object(run, 'source', return_value=SimpleNamespace()),
              patch.object(run, 'pump', lambda *_: None), patch.object(run, 'split_audio', split),
              patch.object(run, 'api_transcribe', side_effect=['first', 'second']),
              patch.object(run, 'translator_for', return_value=translate),
              patch.object(run.advanced, 'Publisher'), patch.object(run.time, 'sleep')):
            run.run(cfg)
        self.assertEqual(events, [('partial', 1, None), ('partial', 2, None),
                                  ('caption', 1, '译first'), ('caption', 2, '译second')])

    def test_slice_parameters(self):
        cfg={'minAudio':.25,'maxAudio':12,'targetAudio':4,'prefix':0,'vad':.22,'silence':.8,
             'dynamicSilence':False,'dynamicVad':False}
        with patch('stream_translator_gpt.audio_slicer.VAD'):
            slicer=run.make_slicer('manual',cfg)
            self.assertEqual(slicer.max_audio_length,12)
            self.assertEqual(slicer.vad_threshold,.22)
            slicer.audio_buffer=[np.ones(512)]*16
            slicer.speech_count=10
            slicer.continuous_no_speech_count=6
            self.assertFalse(run.segment_ready(slicer,'manual'))
            slicer.continuous_no_speech_count=26
            self.assertTrue(run.segment_ready(slicer,'manual'))
            slicer.slice()
            self.assertEqual(slicer.prefix_audio_buffer,[])
        for value in [0,13,float('nan')]:
            with self.assertRaises(run.UserError):
                run.make_slicer('manual',dict(cfg,targetAudio=value))

    def test_input_knobs(self):
        with patch('stream_translator_gpt.audio_getter.DeviceAudioGetter') as device:
            run.source({'source':'mic','deviceInterval':.21})
            self.assertEqual(device.call_args.kwargs['interval'],.21)
        with patch('stream_translator_gpt.audio_getter.StreamAudioGetter') as stream:
            run.source({'source':'url','url':'https://example.org/input','streamFormat':'128','manifestInterval':0})
            self.assertEqual(stream.call_args.args[1:],('128',None,None,0))

    def test_format_list_is_redacted(self):
        with patch('yt_dlp.YoutubeDL') as ydl:
            ydl.return_value.__enter__.return_value.extract_info.return_value={'formats':[
                {'format_id':'140','acodec':'AAC','url':'private','http_headers':{'Cookie':'private'}},
                {'format_id':'v','acodec':'none'}]}
            choices=run.advanced.formats({'url':'https://example.org/media'},None)
            self.assertEqual(choices,{'140':'140 · AAC'})

    def test_key_rotation_and_inheritance(self):
        cfg={'gptKey':'one, two','inheritKey':True}
        self.assertEqual([run.connection(cfg,'asr')[1]['Authorization'] for i in range(3)],['Bearer one','Bearer two','Bearer one'])
        self.assertEqual(run.connection(dict(cfg,speechEndpoint='http://localhost:8111'),'speech')[1],{})
        cfg.update(geminiEndpoint='https://example.org/v1beta/',geminiKey='a,b')
        self.assertEqual(run.connection(cfg,'gemini'),('https://example.org/v1beta',{'x-goog-api-key':'a'}))
        self.assertEqual(run.connection(cfg,'gemini')[1]['x-goog-api-key'],'b')

    def test_key_failover_and_rotation(self):
        for status in (401,402,403,429):
            for provider in ('custom','gemini','gpt'):
                cfg={provider+'Key':'first,second,third,second','endpoint':'http://localhost:8000/v1'}
                pool=run.KeyPool(cfg,provider)
                calls=[]
                def request(headers):
                    key=next(iter(headers.values())).removeprefix('Bearer ')
                    calls.append(key)
                    if key=='first':
                        error=run.UserError('denied')
                        error.status=status
                        raise error
                    return key
                with patch.object(run,'emit') as debug:
                    self.assertEqual([pool.call(request) for _ in range(3)],['second','third','second'])
                    self.assertEqual(calls,['first','second','third','second'])
                    self.assertNotIn('first',str(debug.call_args))
                pool.cooldown[0]=0
                with patch.object(run,'emit'):
                    self.assertEqual([pool.call(request) for _ in range(2)],['third','second'])
                self.assertEqual(calls[-2:],['first','second'])

    def test_key_fallback_stops_on_parameter_error(self):
        pool=run.KeyPool({'geminiKey':'one,two'},'gemini')
        with patch.object(run,'request',side_effect=run.UserError('bad input')) as send:
            with self.assertRaises(run.UserError):
                pool.call(send)
            send.assert_called_once()

    def test_advanced_completion_and_retry(self):
        cfg=dict(service='gpt',gptKey='a,b',gptModel='m',to='zh',reasoning='medium',verbosity='high',
                 cacheKey='sample',serviceTier='flex',extraBody='{"enable_thinking":false}',retry=True,debugMode=True)
        task=TranslationTask(None,(0,1))
        task.transcript='hello'
        reply={'choices':[{'message':{'content':'你好'}}],'usage':{'total_tokens':16,'unknown':'secret'}}
        with patch.object(run,'request',side_effect=[run.TemporaryError('retry'),reply]) as fetch, patch.object(run,'emit') as event:
            self.assertEqual(run.Online(cfg).translate(task),'你好')
            self.assertEqual([c.args[1]['Authorization'] for c in fetch.call_args_list],['Bearer a','Bearer b'])
            self.assertLess(fetch.call_args_list[1].kwargs['timeout'],fetch.call_args_list[0].kwargs['timeout'])
            body=fetch.call_args.args[2]
            self.assertEqual([body[k] for k in ('reasoning_effort','verbosity','prompt_cache_key','service_tier','enable_thinking')],['medium','high','sample','flex',False])
            self.assertNotIn('secret',str(event.call_args_list))
            self.assertIn('16',str(event.call_args_list))
        for bad in ['[]','{"model":"bad"}','{"messages":[]}','{"n":NaN}','{}test']:
            with self.assertRaises(run.UserError):
                run.Online(dict(cfg,extraBody=bad))

    def test_extra_fields_never_carry_credentials(self):
        for name in ['apiKey','ACCESS_TOKEN','cookie','tool_choice','Extra-Headers','Authorization']:
            cfg={'extraBody':json.dumps({'options':[{name:'example'}]})}
            with self.assertRaises(run.UserError):
                run.advanced.extra_params(cfg)
        self.assertEqual(run.advanced.extra_params({'extraBody':'{"max_tokens":24}'}),{'max_tokens':24})

    def test_extension_marker_must_match_lock(self):
        import asr_extra as ext
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            root=Path(tmp)
            site=root/'test'
            for name in ('transformers','torch','whisper'):
                (site/name).mkdir(parents=True)
                (site/name/'__init__.py').touch()
            with patch.multiple(ext,ROOT=root,APP=root,SITE=site):
                (site/'complete').write_bytes(b'x'*64)
                self.assertFalse(ext.ready())
                (site/'complete').write_bytes(hashlib.sha256(ext.LOCK).hexdigest().encode())
                self.assertTrue(ext.ready())

    def test_debug_off_and_timeout(self):
        task=TranslationTask(None,(0,1))
        task.transcript='hello'
        agent=run.Online(dict(service='gpt',gptKey='a',gptModel='m',to='zh',timeout=3))
        with patch.object(run,'emit') as event,patch.object(agent,'_submit',return_value='late'),patch('run.time.monotonic',side_effect=[0.,0.,4.]):
            with self.assertRaises(run.UserError):
                agent.translate(task)
            event.assert_not_called()

    def test_publisher_to_local_fixture(self):
        inbox=[]
        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                inbox.append((self.headers.get('Authorization'),json.loads(self.rfile.read(int(self.headers['Content-Length'])))))
                self.send_response(204)
                self.end_headers()
            def log_message(self,*args):
                pass
        with ThreadingHTTPServer(('127.0.0.1',0),Handler) as srv:
            threading.Thread(target=srv.serve_forever,daemon=True).start()
            try:
                cfg=dict(sendCq=True,cqUrl=f'http://127.0.0.1:{srv.server_port}/post?group_id=123',cqToken='test',outputTime=False,translationOnly=True)
                p=run.advanced.Publisher(cfg,run.endpoint,run.emit)
                p.send('hello','你好',1000,2000)
                p.close()
                self.assertEqual(inbox,[('Bearer test',{'message':'你好','auto_escape':True,'group_id':'123'})])
            finally:
                srv.shutdown()

    def test_chat_selection_and_wire_format(self):
        cfg=dict(telegramToken='123:dummy',chatId='-321',discordHook='https://discord.com/api/webhooks/123/dummy')
        self.assertEqual(run.advanced.channels(cfg,run.endpoint),[])
        with patch('urllib.request.build_opener') as mock:
            mock.return_value.open.return_value.__enter__.return_value.read.return_value=b'{}'
            for route in run.advanced.channels(dict(cfg,sendDiscord=True,sendTelegram=True),run.endpoint):
                run.advanced.post(route,'@everyone')
            calls=mock.return_value.open.call_args_list
            self.assertEqual(json.loads(calls[0].args[0].data)['allowed_mentions'],{'parse':[]})
            self.assertEqual(json.loads(calls[1].args[0].data)['chat_id'],'-321')
            self.assertNotIn('everyone',calls[1].args[0].full_url)
        with self.assertRaises(run.UserError):
            run.advanced.channels(dict(cfg,sendDiscord=True,discordHook='https://example.com'),run.endpoint)
        self.assertEqual(run.advanced.output_text({},'a','b',123,1013),'00:00:00.123 --> 00:00:01.013\na\nb')

    def test_socks_proxy_used(self):
        import os
        with patch.dict(os.environ,{},clear=True),patch('proxy_bridge.start',return_value='http://127.0.0.1:4512') as adapter:
            run.network({'proxyMode':'manual','proxy':'socks5://localhost:1080'})
            adapter.assert_called_once()
            self.assertEqual(os.environ['https_proxy'],'http://127.0.0.1:4512')
            self.assertEqual(os.environ['http_proxy'],os.environ['https_proxy'])

    def test_proxy_bridge_tunnels_and_fetches_without_external_network(self):
        from urllib.parse import urlsplit
        import socketserver,socket,proxy_bridge
        targets=[]
        class Socks(socketserver.StreamRequestHandler):
            def handle(self):
                self.connection.settimeout(4)
                if self.rfile.read(3)!=b'\x05\x01\x00':
                    return
                self.wfile.write(b'\x05\x00')
                if self.rfile.read(4)!=b'\x05\x01\x00\x03':
                    return
                host=self.rfile.read(self.rfile.read(1)[0]).decode()
                port=int.from_bytes(self.rfile.read(2),'big')
                targets.append((host,port))
                self.wfile.write(b'\x05\x00\x00\x01\x7f\x00\x00\x01\x00\x50')
                if port==443:
                    self.wfile.write(self.rfile.read(4))
                else:
                    line=self.rfile.readline()
                    while self.rfile.readline() not in (b'\r\n',b''):
                        pass
                    self.wfile.write(b'HTTP/1.1 200 OK\r\nContent-Length: '+str(len(line)).encode()+b'\r\n\r\n'+line)
        with socketserver.ThreadingTCPServer(('127.0.0.1',0),Socks) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            try:
                bridge=urlsplit(proxy_bridge.start(urlsplit(f'socks5h://127.0.0.1:{server.server_address[1]}')))
                with socket.create_connection((bridge.hostname,bridge.port),timeout=3) as sock:
                    sock.sendall(b'CONNECT demo.invalid:443 HTTP/1.1\r\nHost: demo.invalid\r\n\r\n')
                    self.assertIn(b'200',sock.recv(256))
                    sock.sendall(b'ping')
                    self.assertEqual(sock.recv(4),b'ping')
                with socket.create_connection((bridge.hostname,bridge.port),timeout=3) as sock:
                    sock.sendall(b'GET http://demo.invalid/test HTTP/1.1\r\nHost: demo.invalid\r\n\r\n')
                    self.assertIn(b'GET /test HTTP/1.1',sock.recv(512))
                self.assertEqual(targets,[('demo.invalid',443),('demo.invalid',80)])
            finally:
                server.shutdown()

    def test_ordered_filters(self):
        cfg={'filterChain':'repetition_filter,emoji_filter,emoji_filter'}
        self.assertEqual(run.filter_names(cfg),['repetition_filter','emoji_filter'])
        self.assertEqual(run.filter_text('hello😀','en',cfg),'hello')
        with self.assertRaises(run.UserError):
            run.filter_names({'filterChain':'__import__'})

    def test_separate_asr_validation(self):
        import asr_extra
        self.assertEqual(asr_extra.model_name({'asr':'hf','hfModel':'openai/whisper-tiny'}),'openai/whisper-tiny')
        for invalid in ('folder','../x','http://a','org/../file'):
            with self.assertRaises(run.UserError):
                asr_extra.model_name({'asr':'hf','hfModel':invalid})
        self.assertTrue(all(len(item['sha256'])==64 for item in asr_extra.SPEC))
        self.assertGreaterEqual(len(run.LANGUAGES),100)


class StreamTests(unittest.TestCase):
    def simulate(self, scripts, reconnect=True):
        from stream_translator_gpt.audio_getter import StreamAudioGetter
        from unittest.mock import Mock
        getter = StreamAudioGetter('https://example.org/live', 'ba/wa*', io.StringIO('session'), '')
        getter.reconnect = reconnect
        out, alerts = queue.Queue(), []
        getter.notify = alerts.append

        def attempt(url, cookies, proxy, *, monitor, read_audio, **_):
            self.assertEqual(cookies.read(), 'session')
            live, count, code, reason = scripts.pop(0)
            monitor.live = live
            if reason:
                monitor.error(reason)
            if count:
                process = Mock()
                process.stdout = io.BytesIO(bytes(2048 * count))
                process.wait.return_value = code
                read_audio(process)
            return code

        with patch('stream_translator_gpt.stream_source.run_yt_dlp', side_effect=attempt), \
             patch('stream_translator_gpt.audio_getter.time.sleep') as wait:
            run.pump(getter, out)
        return list(out.queue), alerts, [call.args[0] for call in wait.call_args_list]

    def test_reconnect_recovers_and_keeps_cookie_input(self):
        from stream_translator_gpt.common import StreamGap
        out, alerts, sleep = self.simulate([(True, 2, 1, ''), (True, 2, 0, ''), (True, 0, 1, 'not currently live')])
        self.assertEqual(sleep, [1, 2])
        self.assertIsInstance(out[2], StreamGap)
        self.assertIsNone(out[-1])
        self.assertIn('直播已恢复，正在识别', alerts)

    def test_backoff_is_bounded_and_disabled_on_request(self):
        for enabled, expected in [(True, [1, 2, 4, 8, 16]), (False, [])]:
            out, alerts, sleep = self.simulate([(False, 0, 1, 'network timeout')] * 6, enabled)
            self.assertEqual(sleep, expected)
            self.assertIsInstance(out[-1], run.UserError)

    def test_vod_does_not_restart(self):
        for code in [0, 1]:
            out, alerts, sleep = self.simulate([(False, 3, code, '')])
            self.assertEqual(sleep, [])
            self.assertEqual(len(out), 4)
            self.assertIsInstance(out[-1], run.UserError if code else type(None))

    def test_terminal_failures_are_redacted(self):
        for reason in ['Sign in to confirm', 'not available in your country', 'ProxyError', 'unsupported URL',
                       'requested format is not available', 'JS challenge failed']:
            out, alerts, sleep = self.simulate([(False, 0, 1, reason + ' ?token=private')])
            self.assertIsInstance(out[-1], run.UserError)
            self.assertFalse(sleep)
            self.assertNotIn('private', str(out) + str(alerts))

    def test_unavailable_video_is_not_a_connection_retry(self):
        from stream_translator_gpt.stream_source import HINTS
        with patch('yt_dlp.YoutubeDL') as ydl:
            ydl.return_value.__enter__.return_value.extract_info.side_effect = RuntimeError('This video is unavailable')
            with self.assertRaisesRegex(run.UserError, HINTS['invalid']):
                run.advanced.formats({'url':'https://example.org/media'}, None)
            self.assertTrue(Path(ydl.call_args.args[0]['ffmpeg_location']).is_file())
        out, _, sleep = self.simulate([(False, 0, 1, 'This video is unavailable')])
        self.assertEqual(str(out[-1]), HINTS['invalid'])
        self.assertEqual(sleep, [])

    def test_large_youtube_live_window_keeps_sequence_and_bounds(self):
        from stream_translator_gpt.stream_source import _read_playlist, MANIFEST_LIMIT
        def response(body, url='https://manifest.googlevideo.com/live/index.m3u8'):
            file = io.BytesIO(body)
            file.url = url
            return file
        header = (b'#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:1\n#EXT-X-MEDIA-SEQUENCE:3725\n'
                  b'#EXT-X-PROGRAM-DATE-TIME:2026-01-01T00:00:00Z\n')
        body = header + b''.join(b'#EXTINF:1,\nhttps://example.org/%d.ts?q=' % n + b'x' * 1200 + b'\n' for n in range(3600))
        self.assertGreater(len(body), MANIFEST_LIMIT)
        tail = _read_playlist(response(body))
        self.assertEqual(tail.count(b'#EXTINF:'), 18)
        self.assertIn(b'#EXT-X-MEDIA-SEQUENCE:7307\n', tail)
        self.assertNotIn(b'#EXT-X-PROGRAM-DATE-TIME', tail)
        self.assertIn(b'/3582.ts', tail)
        self.assertIn(b'/3599.ts', tail)
        self.assertNotIn(b'/3581.ts', tail)
        for extra in [b'#EXT-X-KEY:METHOD=AES-128\n', b'#EXT-X-ENDLIST\n', b'#EXT-X-MAP:URI="init"\n',
                      b'#EXT-X-DISCONTINUITY\n', b'#EXT-X-PLAYLIST-TYPE:VOD\n']:
            with self.assertRaises(OverflowError):
                _read_playlist(response(body+extra))
        for url in ['https://notgooglevideo.com/', 'http://www.googlevideo.com/', 'https://googlevideo.com.example.org/']:
            with self.assertRaises(OverflowError):
                _read_playlist(response(body, url))
        self.assertEqual(_read_playlist(response(header)), header)

    def test_retry_transient_proxy_only_after_audio(self):
        transient = 'ProxyError: Tunnel connection failed: 503 Service Unavailable'
        out, alerts, sleep = self.simulate([(True, 1, 1, ''), (False, 0, 1, transient),
                                           (True, 1, 0, ''), (False, 0, 1, 'not currently live')])
        self.assertEqual(sleep, [1, 2, 4])
        self.assertIsNone(out[-1])
        self.assertIn('直播已恢复，正在识别', alerts)
        out, _, sleep = self.simulate([(True, 1, 1, ''), (False, 0, 1, 'ProxyError: HTTP 407 Proxy Authentication Required')])
        self.assertEqual(sleep, [1])
        self.assertIsInstance(out[-1], run.UserError)

    def test_stop_waiting_for_more_speech_during_an_outage(self):
        from unittest.mock import Mock
        from stream_translator_gpt.common import StreamGap
        s = run.make_slicer('normal')
        s.vad.get_speech_prob = Mock(return_value=.99)
        q, tasks = run.InputFrames(), queue.Queue()
        with patch.object(run, 'emit'):
            thread = threading.Thread(target=run.split_audio, args=(q, tasks, 'normal', s, None, .04), daemon=True)
            thread.start()
            for _ in range(5):
                q.put(np.zeros(512))
            before = tasks.get(timeout=2)
            self.assertEqual(len(before.audio), 5 * 512)
            q.put(StreamGap(16))
            for _ in range(5):
                q.put(np.ones(512))
            q.put(None)
            thread.join(2)
        self.assertFalse(thread.is_alive())
        after = tasks.get_nowait()
        self.assertAlmostEqual(after.time_range[0] - before.time_range[1], 16)
        self.assertTrue(np.all(after.audio == 1))
        self.assertIsNone(tasks.get_nowait())

    def test_cached_live_address_is_short_lived(self):
        from stream_translator_gpt.stream_source import StreamMonitor, run_yt_dlp
        from unittest.mock import Mock
        monitor = StreamMonitor(self.fail, recovering=True)
        monitor.resume = dict(url='https://example.org/media',protocol='m3u8_native')
        read = Mock()
        with patch('stream_translator_gpt.stream_source.YoutubeDL') as ydl, \
             patch('stream_translator_gpt.stream_source._open_stream') as stream:
            self.assertEqual(run_yt_dlp('https://example.org',None,None,read_audio=read,monitor=monitor),0)
            self.assertTrue(monitor.live)
            read.assert_called_once()
            ydl.return_value.__enter__.return_value.download.assert_not_called()
            monitor.ended = True
            run_yt_dlp('https://example.org',None,None,read_audio=read,monitor=monitor)
            read.assert_called_once()
            stream.return_value.__enter__.return_value.kill.assert_called_once()

    def test_gap_warnings_are_throttled(self):
        from stream_translator_gpt.stream_source import StreamMonitor
        alerts = []
        monitor = StreamMonitor(alerts.append)
        for seq in [1, 2, 7, 20]:
            monitor.manifest(b'#EXT-X-MEDIA-SEQUENCE:%d\n#EXTINF:1\n' % seq)
        self.assertTrue(monitor.live)
        self.assertEqual(len(alerts), 1)
        monitor.manifest(b'#EXT-X-ENDLIST\n')
        self.assertTrue(monitor.ended)

    def test_discontinuity_flushes_before_advancing_clock(self):
        from stream_translator_gpt.common import StreamGap
        from unittest.mock import Mock
        s = run.make_slicer('normal')
        s.vad.get_speech_prob = Mock(return_value=.99)
        q, tasks = run.InputFrames(), queue.Queue()
        for item in [np.zeros(512)] * 4 + [StreamGap(3.2)] + [np.ones(512)] * 4 + [None]:
            q.put(item)
        with patch.object(run, 'emit'):
            run.split_audio(q, tasks, 'normal', s)
        first, second = tasks.get_nowait(), tasks.get_nowait()
        self.assertAlmostEqual(second.time_range[0] - first.time_range[1], 3.2)
        self.assertTrue(np.all(second.audio == 1))
        self.assertIsNone(tasks.get_nowait())

    def test_bundled_stream_tools_require_no_network_or_user_manifest(self):
        import stream_tools as tools
        with tempfile.TemporaryDirectory(dir=ROOT) as folder:
            root=Path(folder)
            base=root/'runtime'/'bundled'/'YouTube'
            home=root/'StreamTools'
            base.mkdir(parents=True)
            rows={}
            for key,filename in tools.FILENAMES.items():
                (base/filename).write_bytes(key.encode())
                rows[key]=dict(tools.BUILTIN[key],sha256=tools.digest(base/filename))
            with patch.object(tools,'HOME',home),patch.object(tools,'BUNDLE',base),patch.object(tools,'BUILTIN',rows), \
                 patch.object(tools,'fetch',side_effect=AssertionError):
                state=tools.task('streamInfo',self.fail,self.fail)[1]
                self.assertTrue(state['bundled'])
                self.assertEqual(state['size'],0)
                with patch.object(tools,'configure') as config:
                    tools.activate(self.fail)
                    self.assertEqual(config.call_args.args[0],tools.bundled())
                self.assertFalse(home.exists())
                home.mkdir()
                for key,row in rows.items():
                    tools.artifact(key,row).write_bytes(key.encode())
                (home/'current.json').write_text(json.dumps(rows))
                self.assertFalse(tools.task('streamInfo',self.fail,self.fail)[1]['bundled'])
                self.assertTrue(tools.task('streamReset',lambda _:None,self.fail)[1]['bundled'])
                (base/'deno.exe').write_bytes(b'fake')
                self.assertFalse(tools.bundled())
                self.assertFalse(tools.task('streamInfo',self.fail,self.fail)[1]['deno'])

    def test_stream_update_reuses_compatible_bundled_tools(self):
        import stream_tools as tools
        import zipfile
        with tempfile.TemporaryDirectory(dir=ROOT) as folder,patch.object(tools,'HOME',Path(folder)):
            wheel=Path(folder)/'local.whl'
            base={k:dict(v,bundled=True) for k,v in tools.BUILTIN.items()}
            for version in (base['ejs']['version'],'99.0.0'):
                with zipfile.ZipFile(wheel,'w') as z:
                    z.writestr('yt_dlp-1.2.dist-info/METADATA','Requires-Dist: yt-dlp-ejs=='+version+'\n')
                row=dict(version='1.2',sha256=tools.digest(wheel))
                wheel.replace(tools.artifact('yt',row))
                active=tools.with_defaults({'yt':row},base)
                self.assertEqual('deno' in active,version==base['ejs']['version'])

    def test_tool_install_is_atomic_and_removal_scoped(self):
        import stream_tools as tools
        from subprocess import TimeoutExpired
        with tempfile.TemporaryDirectory() as tmp, patch.object(tools, 'HOME', Path(tmp)):
            other = Path(tmp)/'personal.txt'
            other.write_bytes(b'keep')
            tools.commit({})
            before = (Path(tmp)/'current.json').read_bytes()
            with patch.object(tools.subprocess, 'run', side_effect=TimeoutExpired('probe', 1)):
                with self.assertRaises(TimeoutExpired):
                    tools.commit({'yt': {}})
            self.assertEqual(before, (Path(tmp)/'current.json').read_bytes())
            (Path(tmp)/'current.json').write_text('{"yt":{"version":"1.0","sha256":"../personal.txt"}}')
            self.assertTrue(tools.installed()[1])
            progress = []
            tools.task('streamReset', progress.append, self.fail)
            self.assertEqual(progress, ['正在验证直播组件…'])
            self.assertEqual(other.read_bytes(), b'keep')
            self.assertEqual(tools.installed(), ({}, False))

    def test_download_is_fixed_origin_and_fails_closed(self):
        import stream_tools as tools
        for url in ['http://pypi.org/', 'https://example.org/', 'https://pypi.org.example.org/']:
            with self.assertRaises(run.UserError):
                tools.fetch(url)
        with tempfile.TemporaryDirectory() as tmp, patch.object(tools, 'HOME', Path(tmp)):
            row = dict(size=3, url='https://files.pythonhosted.org/test', digests={'sha256':'0'*64})
            with patch.object(tools, 'fetch', return_value=io.BytesIO(b'bad')):
                with self.assertRaises(run.UserError):
                    tools.obtain('yt', ('1.0', row, []), lambda *args: None)
            self.assertEqual(list(Path(tmp).iterdir()), [])


class OnlineCompatibilityTests(unittest.TestCase):
    def test_endpoint_normalization_preserves_security(self):
        self.assertEqual(run.endpoint('https://api.deepseek.com/v1/chat/completions/', 'custom'), 'https://api.deepseek.com/v1')
        self.assertEqual(run.endpoint('https://api.openai.com/v1/models', 'custom'), 'https://api.openai.com/v1')
        self.assertEqual(run.endpoint('https://api.groq.com/openai/v1/audio/transcriptions', 'speech'), 'https://api.groq.com/openai/v1')
        self.assertEqual(run.endpoint('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', 'gemini'),
                         'https://generativelanguage.googleapis.com/v1beta')
        self.assertEqual(run.endpoint('https://generativelanguage.googleapis.com', 'gemini'),
                         'https://generativelanguage.googleapis.com/v1beta')
        self.assertEqual(run.endpoint('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', 'gemini'),
                         'https://generativelanguage.googleapis.com/v1beta')
        for bad in ('http://api.deepseek.com/v1/chat/completions', 'https://user@api.deepseek.com/v1'):
            with self.assertRaises(run.UserError):
                run.endpoint(bad, 'custom')

    def test_http_400_only_logs_known_error_codes(self):
        body = {'error': {'type': 'not_for_logs', 'code': 'credential987',
                          'details': [{'reason': 'not_public', 'fieldViolations': [{'field': 'private'}]}]}}
        self.assertEqual(run.classify_http_400(json.dumps(body).encode())[-1], [])

    def test_gemini_http_400_classification_and_fallbacks(self):
        # Google AI Studio returns HTTP 400 for invalid/expired keys and unsupported regions.
        status, msg, param, hard, tags = run.classify_http_400(json.dumps({
            'error': {'code': 400, 'message': 'API key not valid. Please pass a valid API key.',
                      'status': 'INVALID_ARGUMENT', 'details': [{'reason': 'API_KEY_INVALID'}]}
        }).encode())
        self.assertEqual(status, 401)
        self.assertIn('密钥无效', msg)
        self.assertIsNone(param)
        self.assertTrue(hard)
        self.assertIn('API_KEY_INVALID', tags)

        status, msg, param, hard, _ = run.classify_http_400(json.dumps({
            'error': {'code': 400, 'message': 'User location is not supported for the API use.',
                      'status': 'FAILED_PRECONDITION'}
        }).encode())
        self.assertEqual(status, 400)
        self.assertIn('地区不支持', msg)
        self.assertNotIn('高级参数', msg)
        self.assertTrue(hard)

        status, msg, param, hard, _ = run.classify_http_400(json.dumps({
            'error': {'code': 400, 'message': 'Developer instruction is not enabled for models/gemma-3-27b-it.',
                      'status': 'INVALID_ARGUMENT'}
        }).encode())
        self.assertEqual(param, 'system_instruction')
        self.assertFalse(hard)

        # Gemini/Gemma auto-merges system_instruction on 400 without blaming advanced params,
        # and ignores thinking parts in favor of the final text part.
        cfg = dict(service='gemini', geminiKey='test', geminiModel='gemini-2.5-flash-lite', to='zh', historySize=0)
        agent = run.Online(cfg)
        task = TranslationTask(None, (0, 1))
        task.transcript = 'Hello'
        seen = []

        def fake_gemini(url, headers, body, **kw):
            seen.append(json.loads(json.dumps(body)))
            if 'system_instruction' in body:
                err = run.UserError('400')
                err.status = 400
                err.unsupported_param = 'system_instruction'
                err.hard_400 = False
                raise err
            return {'candidates': [{'content': {'parts': [{'thought': True, 'text': 'thinking'}, {'text': '你好'}]}}]}

        with patch.object(run, 'request', side_effect=fake_gemini), patch.object(run, 'emit'):
            self.assertEqual(agent.translate(task), '你好')
            self.assertEqual(len(seen), 2)
            self.assertIn('system_instruction', seen[0])
            self.assertNotIn('system_instruction', seen[1])
            self.assertTrue(agent.merge_system)

        # Hard 400 (e.g. region restriction) fails immediately with the true message (no pointless retries).
        agent2 = run.Online(cfg)
        calls = []

        def fake_geo_block(url, headers, body, **kw):
            calls.append(url)
            err = run.UserError('当前网络地区不支持该服务，请切换代理节点（如美国、日本或新加坡）')
            err.status = 400
            err.hard_400 = True
            raise err

        with patch.object(run, 'request', side_effect=fake_geo_block), patch.object(run, 'emit'):
            with self.assertRaisesRegex(run.UserError, '地区不支持'):
                agent2.translate(task)
            self.assertEqual(len(calls), 1)

        # Gemma models start with merge_system=True automatically.
        gemma = run.Online(dict(cfg, geminiModel='gemma-3-27b-it'))
        self.assertTrue(gemma.merge_system)

        # Gemini list_models filters out non-text models and retries without pageSize on soft 400.
        urls = []

        def fake_list(url, headers, body, **kw):
            urls.append(url)
            if 'pageSize=' in url:
                err = run.UserError('400')
                err.status = 400
                err.hard_400 = False
                raise err
            return {'models': [
                {'name': 'models/gemini-2.5-flash', 'supportedGenerationMethods': ['generateContent']},
                {'name': 'models/gemini-2.5-flash-preview-tts', 'supportedGenerationMethods': ['generateContent']},
                {'name': 'models/gemini-2.5-flash-image', 'supportedGenerationMethods': ['generateContent']},
            ]}

        with patch.object(run, 'request', side_effect=fake_list):
            self.assertEqual(run.list_models({'geminiKey': 'test'}, 'gemini'), ['gemini-2.5-flash'])
            self.assertEqual(len(urls), 2)
            self.assertTrue(urls[0].endswith('/models?pageSize=1000'))
            self.assertTrue(urls[1].endswith('/models'))

    def test_gemini_rejects_thought_only_and_ignores_non_text_parts(self):
        agent = run.Online(dict(service='gemini', geminiKey='test', geminiModel='gemini-test',
                                to='zh', historySize=0))
        task = TranslationTask(None, (0,1))
        task.transcript = 'Hello'
        parts = [{'text':'private','thought':True}]
        with patch.object(run,'request',return_value={'candidates':[{'content':{'parts':parts}}]}):
            with self.assertRaisesRegex(run.UserError, '未返回可用译文'):
                agent.translate(task)
            parts.extend([{'text':'你'}, {'text':'好'}, {'inlineData':{}}])
            self.assertEqual(agent.translate(task),'你好')

    def test_repeated_parameter_rejection_has_a_safe_error(self):
        cfg = dict(service='custom', customKey='test', customModel='demo', to='zh',
                   endpoint='https://example.test/v1', historySize=0)
        agent = run.Online(cfg)
        agent.params = dict(a=1,b=1,c=1,d=1)
        task = TranslationTask(None, (0,1))
        task.transcript = 'Hello'
        def reject(url,headers,body,**kwargs):
            exc = run.UserError('rejected')
            exc.status=400
            exc.unsupported_param=next(iter(agent.params))
            raise exc
        with patch.object(run,'request',side_effect=reject),patch.object(run,'emit'):
            with self.assertRaisesRegex(run.UserError,'自动兼容'):
                agent.translate(task)

    def test_online_auto_downgrades_unsupported_400_params(self):
        cfg = dict(service='custom', endpoint='https://api.example.test/v1', customKey='k', customModel='m',
                   to='zh', temperature=0.7, reasoning='high', jsonResult=True, historySize=0)
        agent = run.Online(cfg)
        task = TranslationTask(None, (0, 1))
        task.transcript = 'Hello'
        seen_bodies = []

        def fake_request(url, headers, body, **kw):
            seen_bodies.append(json.loads(json.dumps(body)))
            if 'reasoning_effort' in body:
                err = run.UserError('400')
                err.status = 400
                err.unsupported_param = 'reasoning_effort'
                raise err
            if 'temperature' in body:
                err = run.UserError('400')
                err.status = 400
                err.unsupported_param = None
                raise err
            if 'response_format' in body:
                err = run.UserError('400')
                err.status = 400
                err.unsupported_param = 'response_format'
                raise err
            return {'choices': [{'message': {'content': '你好'}}]}

        with patch.object(run, 'request', side_effect=fake_request), patch.object(run, 'emit'):
            self.assertEqual(agent.translate(task), '你好')
            self.assertEqual(len(seen_bodies), 4)
            self.assertIn('reasoning_effort', seen_bodies[0])
            self.assertNotIn('reasoning_effort', seen_bodies[1])
            self.assertNotIn('temperature', seen_bodies[2])
            self.assertNotIn('response_format', seen_bodies[3])
            # Subsequent request uses the already-downgraded config in 1 call.
            seen_bodies.clear()
            self.assertEqual(agent.translate(task), '你好')
            self.assertEqual(len(seen_bodies), 1)
            self.assertFalse(agent.use_json)
            self.assertEqual(agent.params, {})

    def test_online_merges_system_role_on_400(self):
        cfg = dict(service='custom', endpoint='https://api.example.test/v1', customKey='k', customModel='m',
                   to='zh', historySize=0)
        agent = run.Online(cfg)
        task = TranslationTask(None, (0, 1))
        task.transcript = 'Hi'
        calls = []

        def fake_request(url, headers, body, **kw):
            calls.append(body['messages'])
            if any(m['role'] == 'system' for m in body['messages']):
                err = run.UserError('400')
                err.status = 400
                err.unsupported_param = 'system'
                raise err
            return {'choices': [{'message': {'content': '嗨'}}]}

        with patch.object(run, 'request', side_effect=fake_request), patch.object(run, 'emit'):
            self.assertEqual(agent.translate(task), '嗨')
            self.assertEqual(len(calls), 2)
            self.assertEqual(calls[1][0]['role'], 'user')
            self.assertTrue(agent.merge_system)


class V050FeatureTests(unittest.TestCase):
    def test_ollama_tags_fallback_context_and_think_stripping(self):
        seen = []
        def fake_request(url, headers, body, **kw):
            seen.append((url, headers, body))
            if url.endswith('/v1/models'):
                err = run.UserError('404')
                err.status = 404
                raise err
            if url.endswith('/api/tags'):
                return {'models': [{'name': 'qwen3:4b'}, {'name': 'qwen2.5:3b'}]}
            return {'choices': [{'message': {'content': '<think>translate carefully</think>\n你好世界'}}]}
        cfg = dict(service='ollama', ollamaEndpoint='http://127.0.0.1:11434/v1', ollamaModel='qwen3:4b', to='zh', historySize=3)
        with patch.object(run, 'request', side_effect=fake_request):
            models = run.list_models(cfg, 'ollama')
            self.assertEqual(models, ['qwen2.5:3b', 'qwen3:4b'])
            self.assertEqual(seen[0][1], {})
            self.assertEqual(seen[1][0], 'http://127.0.0.1:11434/api/tags')
            agent = run.Online(cfg)
            t1 = TranslationTask(None, (0, 1))
            t1.transcript = 'First line'
            self.assertEqual(agent.translate(t1), '你好世界')
            t2 = TranslationTask(None, (1, 2))
            t2.transcript = 'Second line'
            self.assertEqual(agent.translate(t2), '你好世界')
            last_body = seen[-1][2]
            self.assertIn('First line', str(last_body))
            self.assertIn('Second line', str(last_body))

    def test_sensevoice_tag_stripping(self):
        self.assertEqual(run.strip_asr_tags('<|ja|><|NEUTRAL|><|Speech|><|woitn|>こんにちは世界'), 'こんにちは世界')
        with patch.object(run, 'request', return_value={'text': '<|en|><|HAPPY|><|Speech|>Hello there!'}):
            out = run.api_transcribe({'asr': 'speech', 'speechEndpoint': 'http://127.0.0.1:50000/v1', 'speechModel': 'SenseVoiceSmall'}, np.zeros(16000), 'en')
            self.assertEqual(out, 'Hello there!')

    def test_summarize_transcript(self):
        events = []
        cfg = dict(_task='summarize', summaryProvider='ollama', ollamaEndpoint='http://127.0.0.1:11434/v1',
                   ollamaModel='qwen2.5:3b', uiLanguage='zh', summaryStyle='meeting',
                   transcript='[00:00:05] Hello everyone | 大家好\n[00:01:12] Ship v0.5.0 | 发布 v0.5.0')
        reply = {'choices': [{'message': {'content': '<think>plan</think>\n## 摘要\n- [00:01:12] 发布 v0.5.0'}}]}
        with patch.object(run, 'request', return_value=reply) as mock_req, \
             patch.object(run, 'emit', side_effect=lambda k, **m: events.append(dict(kind=k, **m))):
            run.model_task(cfg)
            self.assertEqual(events[-1]['kind'], 'done')
            self.assertIn('[00:01:12] 发布 v0.5.0', events[-1]['summary'])
            self.assertNotIn('<think>', events[-1]['summary'])
            self.assertIn('Simplified Chinese', str(mock_req.call_args.args[2]))
        with self.assertRaises(run.UserError):
            run.summarize_transcript(dict(cfg, transcript='   '))

    def test_process_loopback_pcm_and_fallback(self):
        import struct
        from stream_translator_gpt.audio_getter import ProcessLoopbackAudioGetter, ResilientProcessAudioGetter
        pcm_samples = np.linspace(-0.5, 0.5, 1024, dtype=np.float32)
        header = b'YFAU' + struct.pack('<IHHI', 16000, 1, 32, 1)
        payload = io.BytesIO(header + pcm_samples.tobytes())
        class FakeProc:
            def __init__(self, stream): self.stdout = stream
            def kill(self): pass
            def wait(self, timeout=None): return 0
        q = queue.Queue()
        ready = []
        getter = ProcessLoopbackAudioGetter('YiFuIF.exe', 1234, 'chrome.exe')
        getter.on_ready = lambda: ready.append(True)
        with patch('subprocess.Popen', return_value=FakeProc(payload)):
            getter.loop(q)
        self.assertTrue(ready)
        f1, f2, end = q.get_nowait(), q.get_nowait(), q.get_nowait()
        self.assertEqual(len(f1), 512)
        self.assertEqual(len(f2), 512)
        self.assertIsNone(end)

        # Fallback triggers when helper produces invalid/empty header
        notices, fallback_used = [], []
        class FallbackGetter:
            def loop(self, out_q):
                fallback_used.append(True)
                out_q.put(np.zeros(512, dtype=np.float32))
                out_q.put(None)
        q2 = queue.Queue()
        resilient = ResilientProcessAudioGetter('YiFuIF.exe', 9999, 'missing.exe', FallbackGetter, notify=notices.append)
        with patch('subprocess.Popen', return_value=FakeProc(io.BytesIO(b''))):
            resilient.loop(q2)
        self.assertTrue(fallback_used)
        self.assertTrue(any('回退' in n for n in notices))
        self.assertEqual(len(q2.get_nowait()), 512)
        self.assertIsNone(q2.get_nowait())

    def test_dual_channel_eof_and_speaker_metadata(self):
        frames_a, frames_b, tasks = run.InputFrames(), run.InputFrames(), queue.Queue()
        for _ in range(10):
            frames_a.put(np.zeros(512, np.float32))
            frames_b.put(np.zeros(512, np.float32))
        frames_a.put(None)
        frames_b.put(None)
        done = [2]
        def on_eof():
            done[0] -= 1
            if done[0] == 0:
                tasks.put(None)
        run.split_audio(frames_a, tasks, 'normal', speaker='remote', on_eof=on_eof)
        self.assertTrue(tasks.empty())
        run.split_audio(frames_b, tasks, 'normal', speaker='local', on_eof=on_eof)
        self.assertIsNone(tasks.get_nowait())


if __name__=='__main__':
    unittest.main()
