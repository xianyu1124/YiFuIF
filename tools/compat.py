"""Exercise local media, Unicode paths and a loopback HTTP source. No real audio devices."""
from pathlib import Path
import functools
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import json,os,subprocess,threading,sys

root=Path(__file__).resolve().parents[1]
app=root/'dist/LumaCaption'
check=root/'.checks'
media=check/'media'
media.mkdir(exist_ok=True)
ffmpeg=next((app/'runtime/Lib/site-packages/imageio_ffmpeg/binaries').glob('ffmpeg-win-x86_64-*.exe'))

def cli(mode,source,*,service='local',valid=True):
    spec={'from':'en','to':'zh','service':service,'asr':'local','mode':'tiny','pace':'normal',
          'source':mode,mode:str(source)}
    run=subprocess.run([app/'runtime/python.exe','-E','-s','-B','-u','-X','utf8','engine/run.py'],
        cwd=app,text=True,encoding='utf8',input=json.dumps(spec,ensure_ascii=False),capture_output=True,
        env=dict(os.environ,LUMA_TEST='1',YTDLP_NO_PLUGINS='1',NO_PROXY='localhost,127.0.0.1',
                 OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',KMP_BLOCKTIME='0',OMP_WAIT_POLICY='PASSIVE'),
        timeout=45,creationflags=subprocess.CREATE_NO_WINDOW)
    events=[json.loads(line) for line in run.stdout.splitlines() if line.startswith('{')]
    captions=[e for e in events if e.get('kind')=='caption']
    print(mode,str(source).split('/')[-1],run.returncode,len(captions),events[-1] if events else '',flush=True)
    if valid:
        if not captions:print(run.stderr[-1500:])
        assert run.returncode==0 and captions and events[-1]['kind']=='done'
        for e in captions:
            assert isinstance(e['latencyMs'],int) and e['latencyMs']>=0
            assert e['a'] and ('\n' not in e['a']+e['b'])
            assert bool(e['b'])==(service!='off')
    else:
        assert run.returncode!=0 and not captions and events[-1]['kind']=='error'

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

if __name__=='__main__':
    mp3=media/'voice.mp3'
    mp4=media/'中文 路径 & 语音测试.mp4'
    for dest,args in [(mp3,[]),(mp4,['-f','lavfi','-i','color=c=black:size=160x90:rate=5','-c:v','mpeg4','-shortest'])]:
        subprocess.run([ffmpeg,'-nostdin','-y','-loglevel','error','-i',check/'speech.wav',*args,dest],
                       check=True,creationflags=subprocess.CREATE_NO_WINDOW)
    cli('file',mp4)
    cli('file',mp3,service='off')
    bad=media/'malformed.wav'
    bad.write_bytes(b'Not an audio file')
    cli('file',bad,valid=False)
    with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(media))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            cli('url','http://127.0.0.1:'+str(server.server_port)+'/voice.mp3')
        finally:
            server.shutdown()
