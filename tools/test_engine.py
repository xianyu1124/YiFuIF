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
sys.path.insert(0,str(ROOT/'dist/LumaCaption/engine' if (ROOT/'dist/LumaCaption/engine').exists() else ROOT/'engine'))
import run
import model_store
import translation_store as packs
import gpu_runtime as gpu
from stream_translator_gpt.common import TranslationTask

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
                folder=packs.install(cfg,'ab-cd',lambda _:None)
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


if __name__=='__main__':
    unittest.main()
