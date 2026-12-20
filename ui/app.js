"use strict";
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const icons={
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M9 2h6m-3 4V2m6 6 2-2m-8 8 3-4',
 activity:'M2 12h5l3-8 4 16 3-8h5',
 follow:'m5 5 7 7 7-7M5 12l7 7 7-7',
 close:'m6 6 12 12M18 6 6 18',
 searchLog:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6',
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 collapse:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
 leftAlign:'M4 5h16M4 10h10M4 15h16M4 20h10',
 centerAlign:'M4 5h16M7 10h10M4 15h16M7 20h10',
 rightAlign:'M4 5h16M10 10h10M4 15h16M10 20h10',
 history:'M3 11a9 9 0 1 1 3 8M3 4v7h6m3-4v5l4 2',
 terminal:'m4 6 6 6-6 6m9 0h7',
 audio:'M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4',
 type:'M4 7V4h16v3M12 4v16m-4 0h8',
 tune:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zm6 10h4v4h-4z',
 window:'M4 20a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2ZM12 11h7v6h-7z',
 monitor:'M4 17a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2ZM12 17v4m-4 0h8',
 mic:'M9 5a3 3 0 1 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 1 0 14 0v-1M12 18v4m-3 0h6',
 folder:'M4 20a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2zM2 10h20',
 link:'M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',
 swap:'M3 7h17l-4-4m5 14H4l4 4',
 leaf:'M20 3C14 8 4 2 4 13a7 7 0 0 0 7 7C22 20 21 9 20 3zM3 21l12-12',
 balance:'M12 3v17m-5 1h10M3 7l9-2 9 2M5 7l-4 9q4 4 8 0zM19 7l-4 9q4 4 8 0z',
 target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.01',
 pin:'M6 3h12M8 3v7l-3 4v1h14v-1l-3-4V3M12 15v7',
 magnet:'M4 4h5v9a3 3 0 0 0 6 0V4h5v9a8 8 0 0 1-16 0zM4 8h5m6 0h5',
 center:'M3 8V5h4m10 0h4v3M3 16v3h4m10 0h4v-3M7 12h10v4H7z',
 play:'M6 4Q6 2 8 3l13 8q2 1 0 2L8 21q-2 1-2-1z',
 stop:'M5 5h14v14H5z', right:'m9 6 6 6-6 6'
};
function svg(key){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','stop'].includes(key)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>'}
all('[data-i]').forEach(i=>i.innerHTML=svg(i.dataset.i));
function forest(selector,count,front){
 let x=41;const rand=()=>((x=(x*16807)%2147483647)/2147483647);
 let s='';
 for(let i=0;i<count;i++){
   const p=rand(),left=rand()>.5,t=front?218:290,base=left?(front?182:130):(front?168:117);
   const xx=left?p*t:1000-p*t, yy=base+(front?89:80)*Math.pow(p,.74)+rand()*7;
   const scale=(.3+rand())*(1-p*.83)*(front?1.38:.68);
   s+='<use href="#tree" transform="translate('+xx+' '+(yy-50*scale)+') scale('+scale+')" fill="'+(front?'#102e53':'#1b416e')+'"/>';
 }
 $(selector).innerHTML=s;
}
forest('#woods',124,false);forest('#pines',80,true);
const appearance={passThrough:false,translationOnly:false,showLatency:true,motion:'fade',pairs:1,sizeA:21,sizeB:29,colorA:'#25313c',colorB:'#18549c',bg:'#e5e7eb',alignA:'center',alignB:'center',autoWidth:true,fontA:'Microsoft YaHei UI',fontB:'Microsoft YaHei UI',opacity:76,width:820,pin:true,snap:true};

const slicingDefaults={minAudio:.5,maxAudio:30,targetAudio:5,silence:1,prefix:.5,vad:.35,dynamicSilence:true,dynamicVad:true};
const extensionAsr=asr=>['native','simul','hf'].includes(asr);
const asrLabel=c=>({local:modelNames[c.mode],native:'Whisper · '+c.whisperModel,simul:'SimulStreaming · '+c.whisperModel,hf:c.hfModel,api:c.asrModel,speech:c.speechModel})[c.asr];
const modelDefaults={...slicingDefaults,streamFormat:'ba/wa*',deviceInterval:.16,manifestInterval:2,filterSymbols:false,filterChain:'',whisperModel:'tiny',hfModel:'openai/whisper-tiny',simulFaster:false,inheritKey:false,
 geminiEndpoint:'',cacheKey:'',reasoning:'',verbosity:'',serviceTier:'',extraBody:'',debugMode:false,insecureTls:false,
 liveTxt:false,outputTime:true,outputName:'',sendCq:false,cqUrl:'',cqToken:'',sendDiscord:false,discordHook:'',sendTelegram:false,chatId:'',telegramToken:'',gpuInt8:false,accelerator:'auto',jaZhModel:'opus',zhJaModel:'opus',textCpu:false,terms:'',useTerms:true,micDevice:'',systemDevice:'',threads:0,beam:1,keywords:'',asrContext:false,filterEmoji:false,filterRepetition:false,languageFilter:true,
 instruction:'',historySize:2,timeout:20,temperature:-1,topP:-1,topK:-1,jsonResult:false,retry:false,
 speechEndpoint:'http://127.0.0.1:8000/v1',speechModel:'whisper-1',speechKey:''};
const modelNames=localized({tiny:'Tiny',base:'Base',small:'Small',medium:'Medium',turbo:'Large v3 Turbo','large-v3':'Large v3','large-v2':'Large v2',
 'tiny.en':'Tiny.en','base.en':'Base.en','small.en':'Small.en','medium.en':'Medium.en',folder:'本地文件夹'});
let inventory={},busy=false,token=0,contextToken=null;
const modelSize=bytes=>bytes>=1e9?(bytes/1e9).toFixed(2)+' GB':Math.ceil(bytes/1e6)+' MB';
const modelInput=k=>$('[data-key="'+k+'"]');

let machine=null,probing=false,freeSpace=0,benchmarking=false;
const sizeText=n=>n?modelSize(n):'0 MB';
let missingFile='',probeError=false;
function inspectMachine(quick=false){
 if(probing||!window.ipc)return;
 probing=true;
 $('#hardwareDetail').textContent=tr('正在检测本机硬件…');
 $('#deviceNote').textContent=tr('正在枚举音频设备…');
 $('#refreshDevices').disabled=$('#refreshMachine').disabled=true;
 $('#checkAll').disabled=true;
 command('inspect',{quick:quick===true})
}
function hardwareResult(msg){
 probing=false;
 missingFile=msg.missingFile||'';probeError=!!msg.error;
 $('#checkAll').disabled=false;
 $('#refreshDevices').disabled=$('#refreshMachine').disabled=false;
 machine=msg.info||null;
 if(!machine){
  $('#upgradeModel').hidden=true;
  gpuStatus();
  $('#hardwareDetail').textContent=$('#deviceNote').textContent=tr('检测未完成，请刷新重试。');
  $('#suggestion').textContent=tr('可手动选择识别方式');
  $('#recommend').disabled=true;
  return
 }
 for(const kind of ['system','mic']){
  const input=modelInput(kind+'Device'),prev=cfg[kind+'Device'],items=machine.devices[kind];
  const options=[new Option(kind==='mic'?tr('系统默认输入设备'):tr('系统默认播放设备'),'')];
  for(const item of items){
   const option=new Option(item.name.replace(/\s*\[Loopback\]$/i,''),item.id);
   if(items.filter(x=>x.id===item.id).length>1){option.disabled=true;option.text+=tr('（同名）')}
   options.push(option)
  }
  if(prev&&!items.some(x=>x.id===prev))options.push(new Option(tr('原设备不可用，请重新选择'),prev));
  fillMenu(input,options);input.value=prev;
 }
 $('#deviceNote').textContent=machine.deviceError?tr('设备枚举失败，请刷新或使用系统默认设备。'):
 tr('检测到 ')+machine.devices.system.length+tr(' 个播放设备和 ')+machine.devices.mic.length+tr(' 个输入设备。切换不更改 Windows 设置。');
 describeModel();updateControls()
}
function recommendation(){
 if(!machine)return null;
 const {gpu,ram,free,threads}=machine,en=cfg.from==='en';
 const gpuOK=gpu.available&&gpu.vram>=3000&&ram>=8000&&free>=2000;
 const limit=gpuOK&&gpu.vram>=6000&&free>=4500?2:gpuOK||(free>=4000&&threads>=8)?1:0;
 const names=['tiny','base','small'].slice(0,limit+1).reverse();
 const ids=names.flatMap(k=>en?[k+'.en',k]:[k]);
 const bench=cfg.lastBenchmark;
 const chosen=ids.find(k=>inventory[k]?.ready&&!(bench?.mode===k&&bench.speed<1&&limit>0&&k!=='tiny'))||'tiny';
 const accel=gpuOK&&!chosen.startsWith('tiny')?'cuda':'cpu';
 return {mode:chosen,accelerator:accel,threads:Math.min(threads<=2?1:chosen.startsWith('tiny')?2:4,4),
         next:!inventory[names[0]]?.ready&&!inventory[names[0]+(en?'.en':'')]?.ready?names[0]:null}
}
function describeHardware(){
 const rec=recommendation();
 if(!rec)return;
 const {cpu,threads,gpu,ram}=machine;
 const chosen=modelNames[rec.mode]+' · '+(rec.accelerator==='cuda'?(cfg.gpuInt8?tr('GPU INT8 优先'):'GPU FP16'):'CPU INT8');
 $('#suggestion').textContent=chosen+'　'+(rec.mode.startsWith('tiny')?tr('低占用'):tr('均衡'));
 if(!probing)$('#hardwareDetail').textContent=cpu+' · '+threads+tr(' 线程 · ')+(ram/1024).toFixed(1)+tr(' GiB 物理内存\n')+
   [gpu.name,gpu.vram?(gpu.vram/1024).toFixed(1)+' GB':'',gpu.reason?tr(gpu.reason):''].filter(Boolean).join(' · ');
 $('#recommend').textContent=running?tr('应用并重启'):tr('应用推荐');
 $('#recommend').disabled=!inventory[rec.mode]?.ready||busy||probing;
 $('#optionalModel').hidden=!rec.next||!inventory[rec.next]?.size||cfg.asr!=='local';
 $('#upgradeModel').hidden=!rec.next||cfg.asr!=='local'||running;
 $('#upgradeModel').disabled=busy||probing;
 if(rec.next)$('#optionalModel').textContent=tr('按现有模型推荐。若需更高精度，可另选 ')+modelNames[rec.next]+tr('（约 ')+modelSize(inventory[rec.next]?.size||0)+'）。';
}
function setupIssue(settings=false){
 const issue=(title,text,label,action,block=false,cpu=false)=>({title,text,label,action,block,cpu});
 const restore=file=>issue(tr('程序文件不完整'),file+' · '+tr('请完整解压便携包，保留 Data 后复检。'),'打开程序目录','app',true);
 if(missingFile)return restore(missingFile);
 if(probeError)return issue(tr('环境检测未完成'),tr('保留 runtime 和 engine 目录，检查运行库后重试。'),'重新检测','retry');
 if(!machine)return null;
 const g=machine.gpu,c=machine.checks||{},local=cfg.asr==='local';
 const offline=['local','pack'].includes(cfg.service);
 const core=g.coreMissing??(g.missing||[]).filter(s=>!s.toLowerCase().startsWith('cublas'));
 if((settings||local||offline)&&core.length){
  const size=g.coreBytes??g.downloadBytes;
  return issue(tr('本地推理组件待修复')+(size?' · '+modelSize(size):''),core.join(' · ')+' · '+tr(size?'修复随包组件。':'无需下载。'),'一键修复','coreRepair',local||offline)
 }
 if(c.vad===false)return restore('VAD / ONNX / NumPy');
 if(local&&c.speech===false)return restore('Whisper / AV');
 if(offline&&c.text===false)return restore('SentencePiece');
 if(['file','url'].includes(cfg.source)&&c.ffmpeg===false)return restore('FFmpeg');
 if(cfg.source==='url'&&c.stream===false)return restore('yt-dlp');
 if(['system','mic'].includes(cfg.source)&&c.audio===false)return restore('WASAPI');
 if(!settings&&extensionAsr(cfg.asr)&&machine.extensionReady===false){
  return issue(tr('识别扩展未安装'),tr('首次安装约 233 MB，另需下载所选模型。'),'安装扩展并试载','asrInstall',true)
 }
 if(!settings&&local&&inventory[cfg.mode]?.ready===false){
  if(cfg.mode==='tiny')return restore('Whisper Tiny');
  return issue(tr('识别模型未安装')+' · '+modelNames[cfg.mode],tr('下载量')+' · '+modelSize(inventory[cfg.mode].size),'下载并试载','prepare',true)
 }
 if(!settings&&(!local||cfg.accelerator==='cpu'))return null;
 const forced=local&&cfg.accelerator==='cuda';
 if(g.state==='unsupported')return forced?issue(tr('GPU 暂不可用'),tr(g.reason),'使用 CPU','cpu',true):null;
 if(g.state==='driverMissing'||g.state==='oldDriver'||(!g.driverOK&&!g.available&&forced)){
  return issue(tr('需要 NVIDIA 驱动'),tr('安装或更新驱动后复检。没有 NVIDIA 显卡可使用 CPU。'),'打开驱动官网','driver',forced,true)
 }
 if((g.cudaMissing??g.missing)?.length&&g.driverOK){
  return issue(tr('安装 CUDA 运行库')+' · '+modelSize(g.downloadBytes),tr('仅下载程序所需的 cuBLAS 12，建议预留 1.5 GB。可先用 CPU。'),'一键安装','gpuInstall',forced,true)
 }
 if(g.state==='loadError'||(forced&&!g.available)){
  return issue(tr('GPU 暂不可用'),tr(g.reason),'完整复检','retry',forced,true)
 }
 if(running&&g.available&&active?.asr==='local'&&active.backend==='CPU INT8'&&
    (active.accelerator==='cuda'||(active.accelerator==='auto'&&!active.mode?.startsWith('tiny')))){
  return issue(tr('已切换为 CPU 识别'),tr('GPU 启动失败，字幕继续输出。复检后重启翻译可再次尝试 GPU。'),'完整复检','retry')
 }
 return null
}
function openSetup(){
 chooseTab('engine');section('models');
 $('#readiness').open=true;$('#machine').scrollIntoView({block:'start'})
}
function setupAction(action){
 if(action==='cpu'){cfg.accelerator='cpu';commit();return}
 if(action==='retry'){inspectMachine();return}
 if(['app','driver'].includes(action)){command('setupHelp',{page:action});return}
 if(!busy&&!running&&!probing){if(action==='asrInstall'){chooseTab('engine');section('models')}else openSetup();taskStart(action)}
}
function displaySetup(settings){
 const issue=setupIssue(settings);
 const card=$(settings?'#gpuNotice':'#startupIssue');
 card.hidden=!issue||(!settings&&running&&!issue.block&&issue.action!=='retry');
 if(!issue)return;
 const locked = running&&['coreRepair','gpuInstall','prepare','asrInstall'].includes(issue.action);
 card.dataset.level=issue.block?'block':'optional';
 $(settings?'#gpuTitle':'#setupTitle').textContent=issue.title;
 $(settings?'#gpuMessage':'#setupText').textContent=locked?tr('停止翻译后可安装，当前任务不受影响。'):issue.text;
 const button=$(settings?'#installGPU':'#setupAction');
 button.textContent=tr(issue.label);button.disabled=busy||probing||locked;
 button.onclick=()=>setupAction(issue.action);
 const cpu=$(settings?'#settingsCPU':'#setupCPU');
 cpu.hidden=!issue.cpu||cfg.accelerator==='cpu';cpu.disabled=busy||running;
 cpu.onclick=()=>setupAction('cpu')
}
let healthStamp='';
function healthRows(){
 const g=machine?.gpu,c=machine?.checks||{};
 const rows=[
  ['启动组件',missingFile||tr(probeError?'检测未完成，请刷新重试。':machine?'就绪':'正在检测本机硬件…'),probeError],
  ['推理运行库',g?.coreMissing?.join(' · ')||tr(g?'就绪':'待检测'),!!g?.coreMissing?.length],
  ['NVIDIA 驱动',g?.driverOK?'CUDA '+Math.floor(g.driver/1000)+'.'+Math.floor(g.driver%1000/10):tr(g?.reason||'待检测'),['driverMissing','oldDriver'].includes(g?.state)],
  ['CUDA / cuBLAS',g?.cudaMissing?.join(' · ')||tr(!g?'待检测':!g.driverOK?'CPU 可用，无需安装':g.state==='detected'?'已找到，待校验':g.available?'就绪':'待检测'),!!g?.cudaMissing?.length],
  ...[['语音分段','vad'],['语音识别','speech'],['离线翻译','text'],['音频设备','audio'],['FFmpeg','ffmpeg'],['yt-dlp','stream']].map(([name,id])=>[name,tr(c[id]===undefined?'待检测':c[id]?'就绪':'缺失'),c[id]===false])
 ];
 if(g?.driverOK&&!g.driver)rows[2][1]=tr('就绪');
 const stamp=locale+JSON.stringify(rows);if(healthStamp===stamp)return;healthStamp=stamp;
 $('#healthRows').replaceChildren(...rows.map(([key,value,warn])=>{
   const row=document.createElement('div'),title=document.createElement('strong'),status=document.createElement('small');
   row.dataset.warn=!!warn;title.textContent=tr(key);status.textContent=value;
   row.append(title,status);return row
 }))
}
function gpuStatus(){
 const gpu=machine?.gpu,missing=gpu?.missing||[];
 displaySetup(false);displaySetup(true);healthRows();
 $('#checkAll').disabled=probing||busy;
 $('#checkGPU').disabled=probing||busy;
 $('#gpuQuant').disabled=cfg.accelerator==='cpu'||!gpu?.available||busy;
 $('#gpuHint').textContent=gpu?(gpu.state==='detected'?tr(gpu.reason):gpu.available?tr('已安装 · GPU / cuBLAS-')+gpu.version:
  missing.length?tr('缺失或校验异常 · ')+missing.join('、'):tr(gpu.reason)):tr('正在检测 NVIDIA 驱动与程序目录…');
}
function updateControls(){
 const only=cfg.service!=='off'&&cfg.translationOnly;
 $('#translationOnly').disabled=cfg.service==='off';
 $('#translationOnly').setAttribute('aria-pressed',only);
 $('#pickDevice').hidden=!['system','mic'].includes(cfg.source);
 $('#pickDevice').textContent=cfg[cfg.source+'Device']?tr('指定设备 ›'):tr('音频设备 ›');
 $('#benchPanel').hidden=cfg.asr!=='local';
 const prefix=cfg.accelerator==='cuda'?tr('GPU 优先'):cfg.accelerator==='cpu'?'CPU · INT8':tr('自动加速');
 if(cfg.asr==='local')$('#asrTag').textContent=prefix;
 gpuStatus();
 const b=cfg.lastBenchmark, panel=$('#benchResults');
 panel.hidden=!b;
 const list=cfg.benchmarks||[];
 $('#benchCompare').hidden=list.length<2;
 if($('#scores').dataset.stamp!==JSON.stringify(list)){
  $('#scores').dataset.stamp=JSON.stringify(list);
  $('#scores').replaceChildren(...list.map(stat=>{
    const item=document.createElement('p');
    item.textContent=modelNames[stat.mode]+' · '+(stat.device==='cuda'?(stat.precision==='int8_float16'?'GPU INT8':'GPU FP16'):'CPU')+tr(' · 搜索 ')+stat.beam+' · '+stat.average+' ms · '+stat.speed+'×';
    return item
  }))
 }
 if(b)panel.textContent=tr('上次 · ')+modelNames[b.mode]+' / '+(b.device==='cuda'?(b.precision==='int8_float16'?'GPU INT8':'GPU FP16'):'CPU')+' · '+b.speed+tr(' 倍实时\n加载 ')+b.load+tr(' ms · 首轮 ')+b.first+tr(' ms\n预热后 ')+b.average+' ms · '+(b.memory??'—')+tr(' MiB 私有内存')+(b.device==='cuda'?tr('\n专用显存峰值 · ')+(b.vramPeak==null?tr('计数器不可用'):b.vramPeak+' MiB'):'');
 $('#benchNote').textContent=running?tr('请先停止翻译'):tr('随附样本 · 3 轮识别');
 $('[data-fetch=benchmark]').disabled=busy||running;
 describeHardware();translationLibrary();
}
function storage(){
 const nodes=[];
 let total=0;
 for(const [id,label] of Object.entries(modelNames)){
  const m=inventory[id];
  if(!m)continue;
  total+=(m.bytes||0)+(m.partial||0);
  for(const partial of [false,true]){
   const size=partial?m.partial:m.bytes;
   if(!size)continue;
   const row=document.createElement('div'), title=document.createElement('strong'),v=document.createElement('span');
   row.className='fileEntry';
   title.textContent=label+(partial?tr(' · 未完成'):'');v.textContent=sizeText(size);
   row.append(title,v);
   if(!m.managed||id==='tiny'){
    const hint=document.createElement('small');hint.textContent=id==='tiny'?tr('内置'):tr('受保护');row.append(hint)
   }else{
    const button=document.createElement('button');button.className='textlink';
    button.textContent=partial?tr('清理'):tr('删除');button.setAttribute('aria-label',button.textContent+title.textContent);
    button.onclick=()=>command('removeModel',{mode:id,partial});row.append(button)
   }
   nodes.push(row)
  }
 }
 $('#storageSummary').textContent=tr('识别模型 ')+sizeText(total)+(freeSpace?tr(' · 可用 ')+sizeText(freeSpace):'');
 $('#cacheList').replaceChildren(...nodes)
}
function termsValid(){
 const seen=new Set(),lines=cfg.terms.split('\n');
 let error='';
 for(const [i,line] of lines.entries()){
  if(!line.trim())continue;
  const at=line.indexOf('='),k=line.slice(0,at).trim().toLowerCase(),v=line.slice(at+1).trim();
  if(at<1||!k||!v||k.length>80||v.length>120||seen.has(k)||seen.size>=120||/[\u0000-\u001f\u007f]/.test(line)){
   error=tr('第 ')+(i+1)+tr(' 行格式、长度或重复词条有误，最多 120 条');break
  }
  seen.add(k)
 }
 $('#termStatus').textContent=error||tr('已填写 ')+seen.size+tr(' / 120 条 · 原词最多 80 字，译词最多 120 字');
 $('#termStatus').classList.toggle('invalid',!!error);
 $('#terms').setAttribute('aria-invalid',!!error);
 return !error
}
function focusDevice(){
 chooseTab('engine');section('audio');
 $('#devicePanel').scrollIntoView({block:'nearest'});
 modelInput(cfg.source==='mic'?'micDevice':'systemDevice').focus()
}
function initHardware(){
 $('#setupDetails').onclick=openSetup;
 $('#checkAll').onclick=()=>inspectMachine();
 for(const b of all('[data-help]'))b.onclick=()=>command('setupHelp',{page:b.dataset.help});
 $('#refreshMachine').onclick=$('#refreshDevices').onclick=inspectMachine;
 $('#pickDevice').onclick=focusDevice;
 $('#checkGPU').onclick=inspectMachine;
 $('#upgradeModel').onclick=()=>{
  const next=recommendation()?.next;
  if(next&&!running)taskStart('prepare',next)
 };
 $('#recommend').onclick=()=>{
  const rec=recommendation();
  if(!rec||!inventory[rec.mode]?.ready)return;
  Object.assign(cfg,{asr:'local',mode:rec.mode,accelerator:rec.accelerator,threads:rec.threads,beam:1});
  commit();
  if(running){if(validate())send('switch',true)}
  else notice(tr('已应用 ')+modelNames[rec.mode]+' · '+rec.accelerator.toUpperCase(),false)
 };
}

function populateModels(){
 const picker=modelInput('mode');
 const groups=[];
 for(const [name,ids] of [[tr('多语种'),['tiny','base','small','medium','turbo','large-v3','large-v2']],[tr('英语专用'),['tiny.en','base.en','small.en','medium.en']],[tr('使用已有文件'),['folder']]]){
  const group=document.createElement('optgroup');group.label=name;
  if(richMenus){
   const title=document.createElement('legend');title.textContent=name;group.append(title)
  }
  for(const id of ids){
   const item=inventory[id];
   const label=item?(item.ready?(id==='tiny'?tr('已内置'):tr('已下载')):id==='tiny'?tr('缺失'):tr('待下载'))+' · '+modelSize(item.size):'';
   const option=new Option(modelNames[id]+(label?'  ·  '+label:''),id);
   if(richMenus&&label){
    const detail=document.createElement('small');detail.textContent=' · '+label;
    option.textContent=modelNames[id];option.append(detail)
   }
   group.append(option)
  }
  groups.push(group)
 }
 fillMenu(picker,groups);
 picker.value=cfg.mode;
}
function setupModelOptions(){
 populateModels();
 for(const [key,options,suffix] of [['historySize',[0,1,2,3,4,5,6,7,8,9,10],tr(' 句')],['timeout',[5,10,15,20,30,45,60,90,120],tr(' 秒')],
  ['temperature',[-1,0,.1,.2,.3,.5,.7,1,1.5,2],''],['topP',[-1,.1,.3,.5,.7,.8,.9,.95,1],''],['topK',[-1,1,5,10,20,40,60,80,100],'']]){
  fillMenu(modelInput(key),options.map(n=>new Option(n===-1?tr('模型默认'):n+suffix,n)))
 }
}
function describeModel(){
 const local=cfg.asr==='local',pack=cfg.service==='pack',offline=cfg.service==='local',folder=cfg.mode==='folder';
 const spec=inventory[cfg.mode], size=spec?modelSize(spec.size):'';
 const status=folder?(cfg.modelDir?tr('已选择'):tr('请选择目录')):spec&&!spec.ready?(cfg.mode==='tiny'?tr('文件缺失'):tr('待下载')):cfg.mode==='tiny'?tr('内置 · 低占用'):spec?tr('已下载'):tr('可选下载');
 const asr=asrLabel(cfg);
 const ext=extensionAsr(cfg.asr);
 $('#extension').hidden=!ext;
 modelInput('hfModel').parentElement.hidden=cfg.asr!=='hf';
 modelInput('whisperModel').parentElement.hidden=cfg.asr==='hf';
 $('[data-bool=simulFaster]').hidden=cfg.asr!=='simul';
 $('[data-bool=asrContext]').disabled=['hf','simul'].includes(cfg.asr);
 modelInput('keywords').disabled=cfg.asr==='hf';
 $('#keyHelp').hidden=!['gpt','gemini','custom'].includes(cfg.service);
 $('#openAiParams').hidden=!['gpt','custom'].includes(cfg.service);
 const svc=serviceNames[cfg.service];
 $('#modeHint').textContent=(local?asr+' · '+status:asr||tr('选择接口模型'))+' ›';
 $('#modeHint').title=tr('模型设置 · ')+asr;
 $('#modelShortcut small').textContent=asr+'  /  '+svc;
 $('#asrTag').textContent=ext?'CPU':local?'CPU · INT8':cfg.asr==='api'?'OpenAI':tr('兼容接口');
 $('#route').textContent=lang[cfg.from]+(cfg.service==='off'?'':' → '+lang[cfg.to]);
 $('#localModel').hidden=$('#compute').hidden=!local;
 $('#localPath').hidden=!folder;
 $('#modelPath').textContent=cfg.modelDir||tr('选择包含 model.bin 的目录');
 $('#localState').textContent=status+(size?' · '+size:'');
 $('#prepareModel').textContent=folder?tr('试载模型'):cfg.mode==='tiny'?tr('校验并试载'):spec?.ready?tr('校验与修复'):tr('下载并试载');
 $('#api').hidden=cfg.asr!=='api';
 $('#speech').hidden=cfg.asr!=='speech';
 $('#asrNote').textContent=ext?tr('语音在本机处理，首次使用请安装扩展。'):local?(folder?tr('只支持 Faster-Whisper 的 CTranslate2 格式。'):cfg.mode.endsWith('.en')?tr('英语专用。原文请选择英语或自动检测。'):cfg.mode==='turbo'&&!directPair()?tr('适合多语转写。非英语原文请搭配其他翻译服务。'):cfg.mode==='tiny'?tr('在本机处理语音，适合低负载运行。'):(spec?.size>1e9?tr('模型较大，CPU 实时识别可能较慢。'):'')+(spec?.ready?tr('校验失败时会从 Hugging Face 重新下载文件。'):tr('从 Hugging Face 下载，安装后可离线识别。'))):tr('语音片段会发送到所选转写接口。获取列表只请求模型名称。');
 for(const id of ['gpt','gemini','custom','pack'])$('#'+id).hidden=cfg.service!==id;
 $('#localServers').hidden=cfg.service!=='custom';
 $('#offlineModel').hidden=!offline;
 $('#offlineName').textContent=directPair()?tr('离线直译')+' · '+translationName(direction()):cfg.from==='auto'?tr('自动检测'):cfg.to==='en'?tr('Whisper → 英语'):'Whisper → OPUS-MT';
 $('#offlineText').textContent=directPair()?tr('本地直译，使用当前方向的词典。'):cfg.from==='auto'?tr('按识别语言选用对应模型，日中互译不经英语。'):cfg.to==='zh'?tr('此方向使用英语中转。'):tr('由多语种 Whisper 在本机翻译。');
 $('#packPath').textContent=cfg.packDir||tr('未选择本地翻译包');
 $('#advancedTranslation').hidden=offline||pack||cfg.service==='off';
 $('#geminiK').hidden=cfg.service!=='gemini';
 $('#serviceNote').textContent=offline?(!local?tr('请为接口识别选择支持离线直译的语言对。'):''):pack?tr('选择已解压的单语对 Argos 包，将自动匹配语言方向。'):cfg.service==='off'?tr('只显示识别原文，不调用翻译服务。'):tr('文本和所选上下文会发往翻译服务，可能计费。列表仅供选择，可手动填写模型 ID。');
 $('#serviceNote').hidden=!$('#serviceNote').textContent;
 updateControls();
}
function validBase(value){
 try{
  const base=value.trim(),u=new URL(base);
  return !/[\\\s?#@]/.test(base)&&/^https?:\/\//i.test(base)&&!!u.hostname&&u.port!=='0'&&!u.username&&!u.password&&(u.protocol==='https:'||['127.0.0.1','localhost','[::1]'].includes(u.hostname))
 }catch{return false}
}
function clearList(id){
 const list=$('#'+id+'List');
 if(!list)return;
 list.replaceChildren();list.hidden=true;
 if(contextToken?.task===id)contextToken=null
}
function resetEndpoint(k,value){
 if(value===cfg[k])return;
 const id={endpoint:'custom',speechEndpoint:'speech',cqUrl:'cq',geminiEndpoint:'gemini'}[k],key=id==='cq'?'cqToken':id+'Key';
 clearList(id);
 if(cfg[key]!==''){
  cfg[key]='';modelInput(key).value='';editedKeys.add(key);keys();notice(tr('地址已改变，原密钥已清除'))
 }
}
function taskState(msg){
 busy=msg.busy;
 const current=msg.task||contextToken?.task;
 benchmarking=busy&&['asrInstall','benchmark','gpuInstall','coreRepair','prepareTranslation','removeTranslation'].includes(current);
 if(!busy&&['gpuInstall','coreRepair','asrInstall'].includes(current))inspectMachine();
 if(!running)$('#start').disabled=benchmarking;
 if(msg.benchmark)cfg.lastBenchmark=msg.benchmark;
 if(msg.benchmarks)cfg.benchmarks=msg.benchmarks;
 if(!busy&&!msg.error&&contextToken?.candidate&&msg.token===contextToken.token&&cfg.asr==='local'&&!running&&contextToken.original===cfg.mode){
  Object.assign(cfg,{mode:contextToken.candidate,accelerator:'auto',threads:0,beam:1});commit()
 }
 const box=$('#modelFeedback');
 box.hidden=!busy&&msg.text==='已取消';
 box.classList.toggle('failed',!!msg.error);
 box.querySelector('span').textContent=tr(msg.text);
 const meter=$('#modelFeedback progress'),pct=/(\d+)%/.exec(msg.text);
 meter.hidden=!busy||!pct;if(pct)meter.value=Number(pct[1]);
 $('#cancelTask').hidden=!busy;
 for(const b of all('[data-fetch], #models [data-folder], #services [data-folder]'))b.disabled=busy;
 $('#installAsr').disabled=busy||running;
 $('#loadFormats').disabled=busy;
 if(!busy&&msg.formats&&msg.token===contextToken?.token&&cfg.url===contextToken?.url){
   const list=$('#formatList');
   fillMenu(list,[new Option(tr('选择音频格式'),''),...Object.entries(msg.formats).map(([v,label])=>new Option(label,v))]);
   list.hidden=false;list.focus()
 }
 if(!busy&&msg.models&&contextToken?.task===msg.task&&contextToken.token===msg.token){
  const input=$('#'+msg.task+'List');
  fillMenu(input,[new Option(tr('选择模型（')+msg.models.length+'）',''),...msg.models.map(v=>new Option(v,v))]);
  input.hidden=false;
  input.focus()
 }
 if(!busy)contextToken=null;
 updateControls()
}
function modelFeedback(text){
 notice(text);
 const box=$('#modelFeedback');box.hidden=false;box.classList.add('failed');
 box.querySelector('span').textContent=text;$('#cancelTask').hidden=true;
}
function taskStart(task,candidate=null){
 if(busy)return;
 const address=task==='speech'?'speechEndpoint':task==='custom'?'endpoint':'';
 if(address&&!validBase(cfg[address])){modelInput(address).focus();return modelFeedback(tr('请填写 HTTPS 或本机 HTTP 基础地址'))}
 if(['gpt','gemini','asr'].includes(task)&&!saved(task+'Key')&&!(task==='asr'&&cfg.inheritKey&&saved('gptKey'))){modelInput(task+'Key').focus();return modelFeedback(tr('请先填写密钥'))}
 if(task==='benchmark'&&inventory[cfg.mode]?.ready===false)return modelFeedback(tr('请下载并试载模型后再测试'));
 if(!candidate&&(task==='prepare'||task==='benchmark')&&cfg.mode==='folder'&&!cfg.modelDir)return modelFeedback(tr('请先选择识别模型目录'));
 if(task==='pack'&&!cfg.packDir)return modelFeedback(tr('请先选择翻译包目录'));
 if(!['prepare','pack','benchmark','gpuInstall','coreRepair'].includes(task))clearList(task);
 contextToken={task,token:++token,candidate,original:cfg.mode};
 if(task==='formats')contextToken.url=cfg.url;
 taskState({busy:true,text:tr('正在准备…')});
 command('modelTask',{...contextToken,config:cfg});
 $('#modelFeedback').scrollIntoView({block:'nearest'});
}
function applyPack(){
 if(cfg.service==='pack'&&cfg.packFrom&&cfg.packTo){cfg.from=cfg.packFrom;cfg.to=cfg.packTo}
}
function initModels(){
 function restoreParams(keys){for(const k of keys)cfg[k]=modelDefaults[k];commit()}
 $('#resetAsr').onclick=()=>restoreParams(['threads','beam','keywords','asrContext','filterEmoji','filterRepetition','filterSymbols','filterChain','languageFilter']);
 $('#resetOnline').onclick=()=>restoreParams(['instruction','historySize','timeout','temperature','topP','topK','retry','jsonResult','cacheKey','reasoning','verbosity','serviceTier','extraBody','debugMode']);
 for(const b of all('[data-fetch]')){
  const id=b.dataset.fetch;
  b.onclick=()=>taskStart(id);
  if(['prepare','pack','benchmark','gpuInstall'].includes(id))continue;
  const select=$('#'+id+'List');
  select.onchange=()=>{if(select.value){cfg[id+'Model']=select.value;select.selectedIndex=0;commit()}}
 }
 for(const b of all('[data-base]'))b.onclick=()=>{
  resetEndpoint('endpoint',b.dataset.base);
  if(cfg.endpoint!==b.dataset.base)cfg.customModel='';
  cfg.endpoint=b.dataset.base;commit()
 };
 $('#cancelTask').onclick=()=>command('modelCancel');
 $('#profileSelect').onchange=e=>{
  $('#removeProfile').hidden=!e.target.value;
  $('#removeProfile').textContent=tr('移除');
  if(e.target.value)command('profile',{action:'load',name:e.target.value})
 };
 $('#removeProfile').onclick=()=>{
  const b=$('#removeProfile');
  if(b.textContent===tr('移除')){b.textContent=tr('确认移除');return}
  command('profile',{action:'delete',name:$('#profileSelect').value})
 };
 $('#saveProfile').onclick=()=>{$('#profileEditor').hidden=false;$('#profileName').focus()};
 $('#cancelProfile').onclick=()=>$('#profileEditor').hidden=true;
 $('#confirmProfile').onclick=()=>{
  const name=$('#profileName').value.trim();
  if(!name)return $('#profileName').focus();
  if(cfg.asr==='local'&&cfg.mode==='folder'&&!cfg.modelDir)return notice(tr('请先选择本地识别模型目录'));
  if(cfg.service==='pack'&&!cfg.packDir)return notice(tr('请先选择本地翻译包目录'));
  command('profile',{action:'save',name,config:cfg})
 };
 $('#profileName').onkeydown=e=>{if(e.key==='Enter'&&!e.ctrlKey)$('#confirmProfile').click()};
}

const cfg={...modelDefaults,...appearance,uiLanguage:'zh',proxyMode:"system",proxy:"http://127.0.0.1:7890",autoBackup:false,useSession:false,keepDays:7,panelFade:0,tray:true,source:'system',url:'',file:'',mode:'tiny',from:'en',to:'zh',pace:'normal',asr:'local',service:'local',asrKey:'',asrModel:'whisper-1',geminiKey:'',geminiModel:'gemini-2.5-flash-lite',gptKey:'',gptModel:'gpt-4o-mini',customKey:'',endpoint:'http://127.0.0.1:11434/v1',customModel:''};
const serviceNames=localized({local:'本地离线',pack:'本地模型包',gpt:'OpenAI',gemini:'Gemini',custom:'兼容接口',off:'仅转写'});
const lang=localized({auto:'自动检测',en:'英语',zh:'简体中文',ja:'日语',ko:'韩语',fr:'法语',de:'德语',es:'西班牙语',ru:'俄语',it:'意大利语',pt:'葡萄牙语',th:'泰语',vi:'越南语',id:'印尼语',yue:'繁体中文'});
const languageNames={"en":"english","zh":"chinese","de":"german","es":"spanish","ru":"russian","ko":"korean","fr":"french","ja":"japanese","pt":"portuguese","tr":"turkish","pl":"polish","ca":"catalan","nl":"dutch","ar":"arabic","sv":"swedish","it":"italian","id":"indonesian","hi":"hindi","fi":"finnish","vi":"vietnamese","he":"hebrew","uk":"ukrainian","el":"greek","ms":"malay","cs":"czech","ro":"romanian","da":"danish","hu":"hungarian","ta":"tamil","no":"norwegian","th":"thai","ur":"urdu","hr":"croatian","bg":"bulgarian","lt":"lithuanian","la":"latin","mi":"maori","ml":"malayalam","cy":"welsh","sk":"slovak","te":"telugu","fa":"persian","lv":"latvian","bn":"bengali","sr":"serbian","az":"azerbaijani","sl":"slovenian","kn":"kannada","et":"estonian","mk":"macedonian","br":"breton","eu":"basque","is":"icelandic","hy":"armenian","ne":"nepali","mn":"mongolian","bs":"bosnian","kk":"kazakh","sq":"albanian","sw":"swahili","gl":"galician","mr":"marathi","pa":"punjabi","si":"sinhala","km":"khmer","sn":"shona","yo":"yoruba","so":"somali","af":"afrikaans","oc":"occitan","ka":"georgian","be":"belarusian","tg":"tajik","sd":"sindhi","gu":"gujarati","am":"amharic","yi":"yiddish","lo":"lao","uz":"uzbek","fo":"faroese","ht":"haitian creole","ps":"pashto","tk":"turkmen","nn":"nynorsk","mt":"maltese","sa":"sanskrit","lb":"luxembourgish","my":"myanmar","bo":"tibetan","tl":"tagalog","mg":"malagasy","as":"assamese","tt":"tatar","haw":"hawaiian","ln":"lingala","ha":"hausa","ba":"bashkir","jw":"javanese","su":"sundanese","yue":"cantonese"};
const localeNames=new Map();
for(const [code,name] of Object.entries(languageNames))if(!Object.hasOwn(lang,code)){
 Object.defineProperty(lang,code,{enumerable:true,get(){
  try{
   if(!localeNames.has(locale))localeNames.set(locale,new Intl.DisplayNames([locale],{type:'language'}));
   return localeNames.get(locale).of(code)||name
  }catch{return name}
 }})
}
const sources=()=>({...lang,yue:tr('粤语')});
const send=(kind,withConfig=false)=>window.ipc?.postMessage(JSON.stringify(withConfig?{kind,config:cfg}:{kind}));
const saved=k=>cfg[k]===null||Boolean(cfg[k]?.trim());
const keyInputs=all('input[type=password]');
const editedKeys=new Set();
for(const el of keyInputs){
 const k=el.dataset.key;
 const clear=document.createElement('button');
 clear.className='textlink clearKey';clear.textContent=tr('清除');clear.type='button';
 clear.setAttribute('aria-label',tr('清除')+el.parentElement.textContent);
 el.before(clear);el.dataset.hint=el.placeholder;
 clear.onclick=e=>{e.preventDefault();clearList(k.slice(0,-3));cfg[k]='';editedKeys.add(k);el.value='';commit();el.focus()};
 el.onchange=()=>{if(el.value.trim()){cfg[k]=null;el.value='';keys();pending()}};
}
function keys(){
 for(const el of keyInputs){
  const k=el.dataset.key;
  el.placeholder=cfg[k]===null?tr('已保存 · 输入可替换'):tr(el.dataset.hint);
  el.previousElementSibling.hidden=!saved(k);
 }
}
let show=false,running=false,latest=null,tab='main',active=null;
function pending(){
 const settings=[...Object.keys(modelDefaults),'modelCache','modelDir','packDir','proxyMode','proxy','useSession','autoBackup','mode','asr','pace','from','to','service','source','url','file','asrModel','asrKey','gptKey','geminiKey','customKey','gptModel','geminiModel','customModel','endpoint'];
 $('#apply').hidden=!running||!active||(!editedKeys.size&&!settings.some(k=>cfg[k]!==active[k]));
 $('#inUse').hidden=!running||!active;
 if(running&&active){
  const a=asrLabel(active);
  const field=directFields[active.from+'-'+active.to];
  const b=field&&active.service==='local'?(sharedNames[active[field]]||'OPUS-MT'):active[active.service+'Model']||serviceNames[active.service];
  $('#inUse').textContent=tr('运行中 · ')+(a||tr('识别'))+(active.backend?' · '+active.backend:'')+'  /  '+(b||tr('翻译'))+($('#apply').hidden?'':tr('　·　有更改待应用'))
 }
}
let lastState={kind:'state',running:false,text:tr('就绪')};
const richMenus=CSS.supports('appearance:base-select')&&CSS.supports('selector(::picker(select))')&&'HTMLSelectedContentElement' in window;
function menuButton(){
 const button=document.createElement('button');
 button.type='button';button.append(document.createElement('selectedcontent'));
 return button
}
function fillMenu(input,items){
 if(richMenus)input.replaceChildren(menuButton(),...items);
 else input.replaceChildren(...items)
}
if(richMenus)for(const input of all('select'))input.prepend(menuButton());
// Editable model IDs keep free text and keyboard completion. The native
// datalist stays available on older engines without a top-layer popover.
function modelSuggestions(input){
 const source=input.list;
 if(!source?.options.length||!('showPopover' in HTMLElement.prototype))return;
 const menu=document.createElement('div');
 const choices=Array.from(source.options,o=>o.value);
 menu.id=source.id+'Menu';menu.className='suggestions';menu.popover='manual';
 menu.setAttribute('role','listbox');
 document.body.append(menu);
 input.removeAttribute('list');input.autocomplete='off';
 input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');
 input.setAttribute('aria-controls',menu.id);input.setAttribute('aria-expanded','false');
 let index=-1;
 const open=()=>menu.matches(':popover-open');
 function close(){
  if(open())menu.hidePopover();
  input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
  index=-1
 }
 function choose(value){
  close();input.value=value;
  input.dispatchEvent(new Event('input',{bubbles:true}));
  input.dispatchEvent(new Event('change',{bubbles:true}))
 }
 function show(filter=''){
  const rows=choices.filter(s=>s.toLowerCase().includes(filter.trim().toLowerCase()));
  if(!rows.length)return close();
  const r=input.getBoundingClientRect(),below=innerHeight-r.bottom-14,above=r.top-14;
  const up=below<rows.length*41+12&&above>below;
  Object.assign(menu.style,{left:r.left+'px',width:r.width+'px',
      top:up?'auto':r.bottom+6+'px',bottom:up?innerHeight-r.top+6+'px':'auto',
      maxHeight:Math.max(0,up?above:below)+'px'});
  menu.replaceChildren(...rows.map((value,i)=>{
   const row=document.createElement('div');
   row.id=menu.id+i;row.setAttribute('role','option');
   row.setAttribute('aria-selected',value===input.value);
   row.textContent=value;row.onclick=()=>choose(value);return row
  }));
  index=-1;input.removeAttribute('aria-activedescendant');
  if(!open())menu.showPopover();
  input.setAttribute('aria-expanded','true')
 }
 input.classList.add('hasSuggestions');
 input.addEventListener('click',()=>open()?close():show());
 input.addEventListener('blur',close);
 input.addEventListener('input',e=>{if(e.isTrusted&&!e.isComposing)show(input.value)});
 input.addEventListener('keydown',e=>{
  if(e.isComposing||e.ctrlKey)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();if(!open())show();
   const children=menu.children,n=children.length;
   if(index>=0)children[index].classList.remove('active');
   index=e.key==='ArrowDown'?(index+1)%n:(index<=0?n-1:index-1);
   const row=children[index];row.classList.add('active');
   input.setAttribute('aria-activedescendant',row.id);row.scrollIntoView({block:'nearest'})
  }else if(open()&&e.key==='Escape'){
   e.preventDefault();e.stopPropagation();close()
  }else if(open()&&e.key==='Enter'&&index>=0){
   e.preventDefault();choose(menu.children[index].textContent)
  }
 });
 menu.onmousedown=e=>e.preventDefault();
 window.addEventListener('resize',()=>{if(open())close()});
 document.addEventListener('scroll',e=>{if(e.target!==menu&&open())close()},true)
}
for(const input of all('input[list]'))modelSuggestions(input);
const nativeLanguage={en:'English',zh:'简体中文',ja:'日本語',ko:'한국어',fr:'Français',de:'Deutsch',es:'Español',ru:'Русский',it:'Italiano',pt:'Português',th:'ไทย',vi:'Tiếng Việt',id:'Indonesia',yue:'繁體中文'};
function selectOptions(input,items){
 fillMenu(input,Object.entries(items).map(([key,label])=>{
  const o=new Option(label,key);
  if(nativeLanguage[key]&&label!==nativeLanguage[key])o.dataset.native=nativeLanguage[key];
  if(input.dataset.key?.startsWith('font'))o.style.fontFamily=key;
  return o
 }))
}
selectOptions($('[data-key="from"]'),sources());
setupModelOptions();
const fonts=localized({'Microsoft YaHei UI':'微软雅黑','SimHei':'黑体','SimSun':'宋体','KaiTi':'楷体','Segoe UI':'Segoe UI','Arial':'Arial','Yu Gothic UI':'游ゴシック','Malgun Gothic':'맑은 고딕'});
for(const k of ['A','B']){
 const name=k==='A'?'原文':'译文', row=document.createElement('div');row.className='type';
 row.innerHTML='<span>'+name+'</span><select data-key="font'+k+'" aria-label="'+name+'字体"></select><div class="step"><button aria-label="缩小'+name+'">−</button><output id="size'+k+'"></output><button aria-label="放大'+name+'">+</button></div><input aria-label="'+name+'颜色" title="'+name+'颜色" type="color" data-key="color'+k+'">';
 selectOptions(row.querySelector('select'),fonts);
 row.querySelectorAll('.step button').forEach((b,i)=>b.onclick=()=>{cfg['size'+k]=Math.min(52,Math.max(12,cfg['size'+k]+(i?1:-1)));commit()});
 const group=document.createElement('div');
 group.className='alignSet';group.dataset.choice='align'+k;group.setAttribute('role','group');group.setAttribute('aria-label',name+tr('对齐'));
 for(const [val,label] of Object.entries({left:'居左',center:'居中',right:'居右'})){
  const button=document.createElement('button');
  button.dataset.val=val;button.title=name+label;button.setAttribute('aria-label',button.title);
  button.innerHTML=svg(val+'Align');group.append(button)
 }
 row.append(group);$('#types').append(row)
}
const examples=[
 {a:'A breeze stirs the trees.',b:'微风吹动了树梢。'},
 {a:'The trail follows the river.',b:'小路沿河延伸。'},
 {a:'The sky turns gold.',b:'天边泛起了金色。'},
 {a:'The lake grows quiet.',b:'湖面渐渐安静下来。'},
 {a:'The sun is setting behind the mountains.',b:'太阳缓缓落到山后。'}
];
function setBackground(value){
 const [r,g,b]=value.slice(1).match(/../g).map(x=>parseInt(x,16));
 const light=r*299+g*587+b*114>140000;
 for(const [key,bright] of [['colorA','#ffffff'],['colorB','#bae1ff']]){
  if([appearance[key],bright].includes(cfg[key].toLowerCase())){
   cfg[key]=light?appearance[key]:bright;
   $('[data-key='+key+']').value=cfg[key]
  }
 }
 cfg.bg=value;
}
for(const [hex,name] of Object.entries({'#e5e7eb':'淡灰','#fff0d6':'奶油','#d0eee2':'薄荷','#dce6ff':'雾蓝','#252d40':'深蓝','#09151e':'墨黑'})){
 const b=document.createElement('button');
 b.title=name;b.setAttribute('aria-label',name+'背景');b.dataset.bg=hex;
 b.style.setProperty('--tone',hex);
 b.onclick=()=>{setBackground(hex);commit()};$('#tones').append(b)
}
function chooseTab(id){
 if(id!=='engine')closeFinder();
 if(!['main','engine','style','records'].includes(id))return;
 if(!drawer.hidden&&$('main').offsetHeight===0)toggleLog(false);
 if(tab!==id)window.ipc?.postMessage(JSON.stringify({kind:'tab',page:id}));
 if(id==='engine'&&!machine)inspectMachine();
 tab=id;all('.tab').forEach(el=>el.hidden=el.id!==id);
 all('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.tab===id));
 $('#scene').hidden=id==='engine'||id==='records';$('main').scrollTop=0;
 if(id==='records'){renderRecords();command('history')}else preview()
}
function latencyText(row){
 return cfg.showLatency&&Number.isSafeInteger(row.latencyMs)&&row.latencyMs>=0&&row.latencyMs<=4294967295?row.latencyMs+' ms':''
}
function preview(animate=false){
 const sample=$('#sample'),scene=$('#scene');
 if(scene.hidden)return;
 const end=Math.max(1,recent.length-offset);
 const demo=!latest&&!recent.length&&(!running||tab==='style');
 const lines=recent.length?recent.slice(Math.max(0,end-cfg.pairs),end):latest?[latest]:demo?pairExamples().slice(-cfg.pairs):[{a:tr('等待语音…')}];
 const bottom=sample.scrollHeight-sample.clientHeight-sample.scrollTop<=2;
 const pos=sample.scrollTop;
 const nodes=[];
 let height=20;
 const withMs=lines.some(latencyText);
 sample.classList.toggle('withMs',withMs);
 for(const row of lines){
  const pair=document.createElement('section');
  pair.className='captionPair';
  if(withMs){
   const ms=document.createElement('small');
   ms.style.color=cfg.colorA;ms.className='latencyValue';ms.textContent=latencyText(row);pair.append(ms)
  }
  const only=cfg.translationOnly&&cfg.service!=='off'&&(demo||recent.length||latest);
  for(const k of ['A','B']){
   const value=only?(k==='A'?'':row.b||tr('译文暂不可用')):k==='A'?row.a:demo&&cfg.service==='off'?'':row.b;
   if(!value)continue;
   const el=document.createElement('div');
   el.className='line'+k;
   if(animate&&offset===0&&lines.at(-1)===row)el.dataset.motion=cfg.motion;
   el.title=el.textContent=value;
   el.style.color=cfg['color'+k];el.style.textAlign=cfg['align'+k];
   el.style.fontFamily=cfg['font'+k];el.style.fontSize=cfg['size'+k]+'px';
   height+=cfg['size'+k]*1.36;
   pair.append(el);
  }
  nodes.push(pair);
 }
 sample.replaceChildren(...nodes);
 sample.style.background=cfg.bg+Math.round(cfg.opacity*2.55).toString(16).padStart(2,'0');
 sample.style.width=cfg.autoWidth?'max-content':Math.min(100,cfg.width/8.2)+'%';
 sample.style.minWidth=cfg.autoWidth?'':'min(180px,100%)';
 const space=Math.max(48,scene.clientHeight-76);

 const scale=Math.max(.56,Math.min(.81,space/height));
 sample.style.zoom=scale;
 sample.style.maxHeight=Math.floor(space/scale)+'px';
 sample.scrollTop=bottom?sample.scrollHeight:pos;
 $('#sceneLabel').textContent=demo?(tab==='style'?tr('实时预览'):tr('字幕预览')):offset?tr('历史字幕'):running?tr('实时字幕'):tr('最近字幕');
 scene.classList.toggle('live',running&&!demo);
}
new ResizeObserver(()=>preview()).observe($('#scene'));
function controls(){
 all('[data-bg]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bg===cfg.bg));
 const width=$('[data-key=width]');
 width.disabled=cfg.autoWidth;
 $('#widthValue').textContent=cfg.autoWidth?tr('随文字变化'):cfg.width+' px';
 $('#panelValue').textContent=cfg.panelFade+'%';
 $('#opacityValue').textContent=(100-cfg.opacity)+'%';
}
function visibility(on){
 show=on;$('#toggle span').textContent=show?tr('隐藏悬浮窗'):tr('显示悬浮窗');
 $('#toggle').setAttribute('aria-pressed',show);
}

// Glossary data follows a direction, not the display language or a model preset.
let bookKey='',books=new Map();
const direction=()=>cfg.from+'-'+cfg.to;
const directions=['ja-zh','zh-ja','ja-en','en-ja','en-zh'];
const directFields={'ja-zh':'jaZhModel','zh-ja':'zhJaModel'};
const sharedNames={m2m:'M2M100 418M',nllb:'NLLB 600M'};
const downloads=[...directions,...Object.keys(sharedNames)];
function activeCjk(){
 if(cfg.service!=='local')return '';
 if(cfg.from==='auto')return ({zh:'ja-zh',ja:'zh-ja'})[cfg.to]||'';
 return directFields[direction()]?direction():''
}
function selectedTranslation(id){
 const model=cfg[directFields[id]];
 return Object.hasOwn(sharedNames,model)?model:id
}
function directControls(locked){
 const id=activeCjk(),area=$('#directSettings');
 area.hidden=!id;
 if(!id)return;
 const key=selectedTranslation(id);
 $('#directDirection').textContent=translationName(id);
 for(const b of all('[data-direct]')){
   const candidate=b.dataset.direct==='opus'?id:b.dataset.direct;
   const item=translationModels?.[candidate];
   b.setAttribute('aria-pressed',candidate===key);
   b.disabled=busy;
   const label=candidate==='nllb'?tr('非商用'):candidate==='m2m'?tr('双向共用'):tr('单向');
   b.querySelector('small').textContent=label+(item?' · '+(item.ready?tr('已下载'):modelSize(item.download)):'')
 }
 $('#directDetail').textContent=tr(key==='nllb'?'仅限非商业研究。双向共用一份模型，删除会影响两个方向。':key==='m2m'?'日中双向共用一份模型，两个方向可分别选择。':'按方向单独下载。文本翻译使用 CPU，节省显存。');
 const install=$('#directInstall'),item=translationModels?.[key];
 $('#textBackend').hidden=!sharedNames[key];
 install.hidden=!item||item.ready;
 install.disabled=locked;
 if(item&&!item.ready){
  install.textContent=tr(item.bytes?'继续下载':'下载')+' '+(sharedNames[key]||'OPUS-MT')+' · '+modelSize(item.download);
  install.onclick=()=>manageTranslation(key)
 }
}
for(const b of all('[data-direct]'))b.onclick=()=>{
 const field=directFields[activeCjk()];if(!field||busy)return;
 cfg[field]=b.dataset.direct;
 commit()
};
let translationModels=null,pairStamp='';
function directPair(){return directions.includes(direction())}
function neededModel(){
 if(cfg.service!=='local'||cfg.from===cfg.to)return '';
 if(directPair())return selectedTranslation(direction());
 return cfg.to==='zh'&&cfg.from!=='auto'?'en-zh':''
}
function translationName(key){
 if(sharedNames[key])return sharedNames[key]+' · '+tr('日中双向');
 const [a,b]=key.split('-');
 return lang[a]+' → '+lang[b]
}
function manageTranslation(pair,remove=false){
 if(!downloads.includes(pair)||running||busy)return;
 const task=remove?'removeTranslation':'prepareTranslation';
 chooseTab('engine');section('services');
 contextToken={task,token:++token,pair};
 taskState({busy:true,task,text:tr('正在准备…')});
 command('modelTask',contextToken);
 $('#modelFeedback').scrollIntoView({block:'nearest'})
}
function translationLibrary(){
 const key=neededModel(),selected=translationModels?.[key];
 const missing=!!selected&&!selected.ready;
 const locked=busy||running;
 directControls(locked);
 const home=$('#getTranslation');
 home.hidden=!missing;
 if(missing){
  home.textContent=tr(directPair()?'下载直译模型':'下载翻译模型')+' · '+(sharedNames[key]?sharedNames[key]+' · ':'')+modelSize(selected.download)+(key==='nllb'?' · '+tr('非商用'):'');
  home.disabled=locked;
  home.onclick=()=>manageTranslation(key)
 }
 $('#packLibrary').hidden=cfg.service!=='local';
 $('#pairCache').textContent=$('#cachePath').textContent;
 if(cfg.service!=='local')return;
 const stamp=JSON.stringify([locale,key,translationModels,locked,freeSpace]);
 if(stamp===pairStamp)return;
 pairStamp=stamp;
 const list=$('#pairList');list.replaceChildren();
 $('#pairTotal').textContent='';
 if(!translationModels)return;
 const rows=Object.entries(translationModels);
 const total=rows.reduce((n,[,item])=>n+item.bytes,0);
 $('#pairTotal').textContent=tr('已占用')+' '+sizeText(total)+(freeSpace?tr(' · 可用 ')+sizeText(freeSpace):'');
 for(const id of [...downloads].sort((a,b)=>Number(b===key)-Number(a===key))){
   const m=translationModels[id];if(!m)continue;
   const row=document.createElement('div'),info=document.createElement('div');
   row.className='pairRow';row.dataset.pair=id;
   const title=document.createElement('strong'),detail=document.createElement('small');
   title.textContent=translationName(id);
   if(id===key){
    const badge=document.createElement('span');badge.textContent=tr('当前');title.append(badge)
   }
   detail.textContent=m.ready?tr('已下载')+' · '+sizeText(m.bytes):
     (m.bytes?tr('未完成')+' '+sizeText(m.bytes)+' · ':'')+tr('下载量')+' '+modelSize(m.download);
   if(m.ready&&m.legacy)detail.textContent+=' · '+tr('沿用旧版');
   if(id==='nllb')detail.textContent+=' · '+tr('仅限非商业研究');
   if(directFields[id])detail.textContent+=' · OPUS-MT';
   info.append(title,detail);row.append(info);
   const actions=document.createElement('div');actions.className='pairActions';
   function action(label,op,click){
    const btn=document.createElement('button');btn.dataset.op=op;
    btn.textContent=tr(label);btn.disabled=locked;
    btn.setAttribute('aria-label',btn.textContent+' '+translationName(id));
    btn.onclick=click;actions.append(btn)
   }
   if(m.ready||!m.bytes||m.managed){
    action(m.ready?'校验模型':m.bytes?'继续下载':'下载',m.ready?'verify':'download',()=>manageTranslation(id))
   }
   if(m.managed&&m.bytes)action(m.ready?'删除':'清理','remove',()=>manageTranslation(id,true));
   if(!m.managed&&m.bytes)detail.textContent+=' · '+tr('受保护');
   row.append(actions);list.append(row)
 }
 $('#pairNote').textContent=tr(running?'停止翻译后可管理模型。':'删除双向模型会影响日中两个方向，词典和字幕会保留。')
}
function updateBook(){
 const id=direction();
 if(bookKey && id!==bookKey){
   books.set(bookKey,{terms:cfg.terms,useTerms:cfg.useTerms});
   Object.assign(cfg,books.get(id)||{terms:'',useTerms:true})
 }
 bookKey=id;
 const title=lang[cfg.from]+' → '+lang[cfg.to];
 $('#bookTitle').textContent=$('#bookShortcut small').textContent=title;
 $('#terms').placeholder=({'ja-zh':'キップ=车票\n東京=东京','zh-ja':'车票=切符\n东京=東京','en-ja':'caption=字幕\nTokyo=東京','ja-en':'字幕=caption\n東京=Tokyo','en-zh':'caption=字幕\nTokyo=东京'})[id]||'A = B';
 for(const b of all('[data-route]')){
  b.title=translationName(b.dataset.route);
  b.setAttribute('aria-label',b.title);
  b.setAttribute('aria-pressed',b.dataset.route===id);
  b.disabled=cfg.service==='pack'||cfg.service==='off';
 }
}
function chooseRoute(from,to){
 if(cfg.service==='pack'||cfg.service==='off')return;
 cfg.from=from;cfg.to=to;
 if(cfg.asr==='local'&&from!=='en'&&cfg.mode.endsWith('.en')){
   const multi=cfg.mode.slice(0,-3);
   cfg.mode=inventory[multi]?.ready?multi:'tiny';
   notice(tr('已切换为多语种识别模型'),false)
 }
 commit()
}
function pairExamples(){
 const jp=['そよ風が木々を揺らす。','川沿いに小道が続く。','空が金色に染まる。','湖が静かになる。','山の向こうに日が沈む。'];
 return examples.map((e,i)=>{
  const options={en:e.a,zh:e.b,ja:jp[i]};
  return {a:options[cfg.from]||e.a,b:options[cfg.to]||e.b,latencyMs:281}
 })
}
function localTargets(){
 const choices={zh:lang.zh};
 if(cfg.asr==='local'||cfg.from==='ja')choices.en=lang.en;
 if(['en','zh'].includes(cfg.from)||cfg.from==='auto'&&cfg.asr==='local')choices.ja=lang.ja;
 return choices
}
let sectionName='general';
const settingIndex=[
 ['audio','#streamOptions','直播格式与采集间隔','yt-dlp hls stream list formats manifest device recording format 刷新 音源'],
 ['audio','[data-choice=pace]','自定义断句','vad dynamic silence min max target audio prefix 前缀 静音 阈值'],
 ['services','#advancedTranslation','推理强度','reasoning effort verbosity top p top k temperature tier cache extra body json debug 调试 缓存 用量 详略'],
 ['models','#recognition','扩展识别','simulstreaming whisper hugging face hf asr'],
 ['storage','#sendSettings','推送到聊天工具','cqhttp discord telegram webhook 机器人 令牌 消息 推送'],
 ['storage','#liveOutput','实时输出','txt output timestamps 时间戳 文件名'],
 ['network','#tlsOptions','证书与兼容性','ssl tls verify 证书'],
 ['general','#uiLocale','界面语言','language 日本語 简体中文 中文 English 语言'],
 ['general','[data-key=panelFade]','面板透明度','window opacity 窗口'],
 ['general','[data-bool=tray]','最小化到托盘','tray minimize 最小化'],
 ['audio','#devicePanel','音频设备','mic microphone speaker 音源 电脑声音 麦克风 录音 扬声器 マイク'],
 ['audio','[data-choice=pace]','字幕节奏','vad 断句 速度 delay latency 延迟'],
 ['models','#readiness','环境与依赖检查','cuda cublas nvidia environment dependencies driver 配置 缺失 驱动 修复 运行库 環境'],
 ['models','#machine','本机推荐','gpu hardware 硬件 检测 推荐'],
 ['style','#passBar','点击穿透','沉浸 点击穿透 click through mouse passthrough 透過'],
 ['models','#recognition','语音识别','whisper small tiny model asr 模型 语音 转写 下载'],
 ['models','#gpuSettings','GPU 与运行库','accelerator cuda cublas 显卡 加速 安装 修复 依赖 int8 显存'],
 ['models','#benchPanel','性能测试','benchmark testing 测速 显存'],
 ['models','#asrDetails','识别参数与术语','beam 线程 搜索宽度 上下文 过滤 词汇 关键词'],
 ['models','#modelFiles','模型与空间管理','cache files delete 模型 删除 下载 路径 文件 空间'],
 ['models','#profileSelect','我的方案','preset profile 预设 保存'],
 ['services','#directSettings','日中直译模型','OPUS M2M100 NLLB 日中 中日 直译 直接翻訳 Japanese Chinese'],
 ['services','#packLibrary','翻译模型','下载 删除 模型 日中 中日 离线 翻译 缓存 ダウンロード download translation models delete'],
 ['services','#translation','翻译服务','api key openai gpt gemini ollama 兼容 接口 密钥 翻译 模型包 日语 英语'],
 ['services','#advancedTranslation','翻译指令与高级参数','json top prompt 温度 提示词 参数 上下文 模型'],
 ['dictionary','#terms','术语词典','glossary dictionary 词库 词典 字典 单词 英日 日英 辞書'],
 ['network','#membership','YouTube 会员','cookie 会话 登录 会员 youtube'],
 ['network','[data-choice=proxyMode]','网络代理','proxy http https 代理 网络'],
 ['storage','#recordPath','翻译记录','srt md 路径 时间轴 字幕 保存'],
 ['storage','#backupPath','字幕备份','backups 同步 保存 目录 备份'],
 ['storage','#dataPath','程序数据','settings data 日志 配置 目录'],
 ['style','#types','字幕文字','font text 字体 颜色 对齐 仅显示译文'],
 ['style','#tones','悬浮窗','background 透明度 pin 背景 置顶 延迟 宽度 动效 显示组数']
];
const finder=$('#findSetting'),found=$('#foundSettings');
function closeFinder(){found.hidden=true;finder.value=''}
function showMatches(){
 const q=finder.value.trim().toLowerCase();found.replaceChildren();found.hidden=!q;
 if(!q)return;
 for(const [name,selector,label,extra] of settingIndex){
   const category=name==='style'?tr('字幕样式'):$('[data-section="'+name+'"]').textContent.trim();
   if(!(category+' '+label+' '+extra+' '+localWords(label)).toLowerCase().includes(q))continue;
   const b=document.createElement('button'),small=document.createElement('small');
   b.textContent=tr(label);small.textContent=category;b.append(small);
   b.onclick=()=>{
     closeFinder();
     if(name==='style')chooseTab('style');else section(name);
     let target=$(selector);
     if(!target||target.closest('[hidden]'))target=$(name==='services'?'#translation':'#recognition');
     if(target.tagName==='DETAILS')target.open=true;
     const block=target.closest('.group')||target;
     block.classList.add('is-target');
     setTimeout(()=>block.classList.remove('is-target'),1400);
     const focus=target.matches('button,select,input,textarea')?target:target.querySelector('summary,button:not(:disabled),input,select,textarea');
     focus?.focus({preventScroll:true});target.scrollIntoView({block:'center'})
   };
   found.append(b)
 }
 if(!found.childElementCount){const p=document.createElement('p');p.textContent=tr('未找到设置');found.append(p)}
}
finder.oninput=showMatches;
finder.onkeydown=e=>{
 if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();found.querySelector('button')?.click()}
 if(e.key==='ArrowDown'){e.preventDefault();found.querySelector('button')?.focus()}
};
document.addEventListener('pointerdown',e=>{if(!found.hidden&&!e.target.closest('.settingsRail'))closeFinder()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!found.hidden){e.stopImmediatePropagation();closeFinder();finder.focus()}
 if(e.ctrlKey&&e.key.toLowerCase()==='k'){e.preventDefault();chooseTab('engine');finder.focus();finder.select()}
},true);
function updateLanguage(){
 if(!setLocale(cfg.uiLanguage))return;
 renderUpdates();
 if(!busy)$('#modelFeedback').hidden=true;
 for(const [i,row] of all('#types .type').entries()){
   const name=tr(i?'译文':'原文');
   row.querySelector('span').textContent=name;
   const ja=locale==='ja';
   for(const [j,attr] of ['select','.step button:first-child','.step button:last-child','input[type=color]','.alignSet'].entries()){
    const el=row.querySelector(attr);
    if(el)el.setAttribute('aria-label',name+' '+(ja?['書体','小さく','大きく','色','配置']:locale==='en'?['font','smaller','larger','color','alignment']:['字体','缩小','放大','颜色','对齐'])[j])
   }
   for(const [j,b] of Array.from(row.querySelectorAll('.alignSet button')).entries()){
    b.title=name+' '+tr(['居左','居中','居右'][j]);b.setAttribute('aria-label',b.title)
   }
 }
 for(const [i,b] of all('[data-bg]').entries()){b.title=tr(['淡灰','奶油','薄荷','雾蓝','深蓝','墨黑'][i]);b.setAttribute('aria-label',b.title+' '+tr('背景'))}
 for(const el of keyInputs){el.previousElementSibling.setAttribute('aria-label',tr('清除已保存的值'));el.previousElementSibling.textContent=tr('清除')}
 setupModelOptions();
 selectOptions(modelInput('from'),sources());
 modelInput('to').dataset.list='';
 for(const key of ['A','B'])selectOptions(modelInput('font'+key),fonts);
 section(sectionName,false);
 $('#message').textContent=tr(lastState.text);
 if(machine)hardwareResult({info:machine});
 if(sessions.options[0])sessions.options[0].text=tr('本次字幕');
 if($('#profileSelect').options[0])$('#profileSelect').options[0].text=tr($('#profileSelect').options.length>1?tr('套用模型方案'):tr('我的方案'));
 if(inventory.tiny)storage();
 drawLog();renderRecords();closeFinder()
}
function refresh(){
 updateLanguage();
 for(const input of all('[data-exact]')){
  const k=input.dataset.exact,v=cfg[k],menu=modelInput(k);
  input.parentElement.hidden=k==='topK'&&cfg.service!=='gemini';
  if(document.activeElement!==input)input.value=v<0?'':String(v);
  if(!Array.from(menu.options).some(o=>o.value===String(v))){
   menu.querySelector('option[data-custom]')?.remove();
   const option=new Option(String(v),v);option.dataset.custom='true';menu.add(option)
  }
 }
 for(const k of ['filterEmoji','filterRepetition','filterSymbols'])$('[data-bool='+k+']').disabled=!!cfg.filterChain.trim();
 $('#manualSlicing').hidden=cfg.pace!=='manual';
 $('#sliceIssue').hidden=cfg.minAudio<=cfg.targetAudio&&cfg.targetAudio<=cfg.maxAudio;
 $('#cqFields').hidden=!cfg.sendCq;$('#discordFields').hidden=!cfg.sendDiscord;$('#telegramFields').hidden=!cfg.sendTelegram;
 modelInput('outputName').parentElement.hidden=!cfg.liveTxt;
 $('#installAsr').disabled=running||busy;
 $('#proxyRow').hidden=cfg.proxyMode!=='manual';
 const offline=cfg.service==='local', api=cfg.asr!=='local';
 const targets = offline?localTargets():Object.fromEntries(Object.entries(lang).filter(([k])=>k!=='auto'));

 applyPack();
 if(!targets[cfg.to])cfg.to='zh';
 updateBook();
 const targetSelect=$('[data-key="to"]'),list=Object.keys(targets).join(',');
 if(targetSelect.dataset.list!==list){selectOptions(targetSelect,targets);targetSelect.dataset.list=list}
 all('[data-key]').forEach(el=>{const k=el.dataset.key,v=k==='opacity'?100-cfg.opacity:cfg[k];if(el.value!==String(v??''))el.value=v??''});
 keys();
 all('[data-choice]').forEach(group=>group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',cfg[group.dataset.choice]===b.dataset.val)));
 all('[data-bool]').forEach(b=>b.setAttribute('aria-pressed',cfg[b.dataset.bool]));
 $('#browserPlay').hidden=cfg.source!=='url';
 $('#fileRow').hidden=cfg.source!=='file';$('#urlRow').hidden=cfg.source!=='url';
 $('#swap').disabled=cfg.from==='auto'||cfg.to==='yue'||(!targets[cfg.from]&&!directPair())||cfg.service==='off';
 modelInput('to').disabled=cfg.service==='off'||cfg.service==='pack';
 modelInput('from').disabled=cfg.service==='pack';
 if(cfg.service==='pack')$('#swap').disabled=true;
 const direct=activeCjk();
 const localTitle=direct&&cfg.from!=='auto'?({m2m:'M2M100',nllb:'NLLB',opus:'OPUS-MT'})[cfg[directFields[direct]]]:'';
 $('#useEngine').innerHTML=(localTitle||serviceNames[cfg.service])+'<i>'+svg('right')+'</i>';
 describeModel();
 $('[data-choice="mode"]').hidden=api;$('#remoteHint').hidden=!api||extensionAsr(cfg.asr);
  for(const k of ['sizeA','sizeB'])$('#'+k).textContent=cfg[k];
 termsValid();controls();
 preview();visibility(show);pending();
 $('#start span').textContent=running?tr('停止'):cfg.service==='off'?tr('开始转写'):tr('开始翻译');
}
function state(s){
 lastState=s;running=s.running;
 $('#message').textContent=tr(s.text);
 $('.status').classList.toggle('error',!!s.error);
 $('#start').disabled=benchmarking&&!running;$('#start').classList.toggle('stop',running);
 $('#start i').innerHTML=svg(running?'stop':'play');
 refresh()
}
function commit(){refresh();send('config',true);if(!running && lastState.error)state({running:false,text:tr('就绪')})}
function notice(text,error=true){$('#message').textContent=tr(text);$('.status').classList.toggle('error',error);$('#start').disabled=benchmarking&&!running}
function validate(){
 const issue=setupIssue();
 if(issue?.block&&issue.action!=='prepare'){
  chooseTab('main');$('#setupAction').focus();notice(issue.title);return false
 }
 const fail=(text,page,field)=>{chooseTab(page);if(page==='engine')section(field==='proxy'?'network':(field&&modelInput(field)?.closest('#services'))||(!field&&cfg.service==='pack')?'services':'models');if(field)$('[data-key="'+field+'"]').focus();notice(text);return false};
 if (cfg.proxyMode==='manual'){
  try{const u=new URL(cfg.proxy.trim());if(!['http:','https:','socks5:','socks5h:','socks4:','socks4a:'] .includes(u.protocol)||!u.hostname||!/:\d+\/?$/.test(cfg.proxy.trim())||u.username||u.password||!['','/'].includes(u.pathname)||u.search||u.hash)throw Error()}catch{return fail(tr('请填写有效的代理地址和端口'),'engine','proxy')}
 }
 const alertField=(page,id,message)=>{
  chooseTab('engine');section(page);const el=$(id);const details=el.closest('details');if(details)details.open=true;
  el.focus();notice(tr(message));return false
 };
 if(['gpt','custom','gemini'].includes(cfg.service)){
  const bad=all('[data-exact]').find(el=>!el.parentElement.hidden&&!el.validity.valid);
  if(bad){$('#advancedTranslation').open=true;return alertField('services','[data-exact='+bad.dataset.exact+']','请检查数值范围')}
 }
 if(cfg.filterChain.split(',').some(x=>x.trim()&&!/^(symbol|emoji|repetition|chinese|english|japanese)_filter$/.test(x.trim())))return alertField('models','[data-key=filterChain]','请检查过滤器名称');
 if(cfg.pace==='manual'&&(cfg.minAudio>cfg.targetAudio||cfg.targetAudio>cfg.maxAudio))return alertField('audio','[data-key=targetAudio]','分段长度需满足最短 ≤ 目标 ≤ 最长');
 const invalid=all('#audio input[type=number]').find(el=>!el.closest('#manualSlicing[hidden]')&&(!el.value||!el.validity.valid));
 if(invalid)return alertField('audio','[data-key='+invalid.dataset.key+']','请检查数值范围');
 if(cfg.service==='gemini'&&cfg.geminiEndpoint&&!validBase(cfg.geminiEndpoint))return alertField('services','[data-key=geminiEndpoint]','请检查 Gemini 基础地址');
 if(['custom','gpt'].includes(cfg.service)&&cfg.extraBody.trim()){
  try{const extra=JSON.parse(cfg.extraBody);if(!extra||typeof extra!=='object'||Array.isArray(extra))throw Error()}
  catch{return alertField('services','[data-key=extraBody]','扩展请求体须为 JSON 对象')}
 }
 for(const [bad,field] of [[cfg.sendCq&&!validBase(cfg.cqUrl.split('?')[0]),'cqUrl'],[cfg.sendTelegram&&(!saved('chatId')||!saved('telegramToken')),'telegramToken'],[cfg.sendDiscord&&!saved('discordHook'),'discordHook']]){
  if(bad)return alertField('storage','[data-key='+field+']','请补齐已启用的推送设置')
 }
 if(cfg.useTerms&&cfg.service!=='off'&&!termsValid()){
  chooseTab('engine');section('dictionary');$('#terms').focus();notice(tr('请检查术语词典'));return false
 }
 if(machine&&['system','mic'].includes(cfg.source)&&cfg[cfg.source+'Device']&&machine.devices[cfg.source].filter(d=>d.id===cfg[cfg.source+'Device']).length!==1){
  focusDevice();notice(tr('指定的设备不可用，请刷新或改用系统默认'));return false
 }
 if(cfg.source==='file'&&!cfg.file)return fail(tr('请先选择音频或视频文件'),'main');
 if(cfg.source==='url'&&!/^https?:\/\/\S+$/i.test(cfg.url.trim()))return fail(tr('请填写完整的 HTTP 或 HTTPS 网址'),'main','url');
 if(cfg.service!=='off'&&cfg.from===cfg.to)return fail(tr('原文和译文相同，请更换语言或选择仅转写'),'main','from');
 if(cfg.asr==='local'){
  if(cfg.mode==='folder'&&!cfg.modelDir)return fail(tr('请先选择 Faster-Whisper 模型目录'),'engine','mode');
  if(cfg.mode.endsWith('.en')&&!['en','auto'].includes(cfg.from))return fail(tr('英语专用模型不支持当前原文语言'),'main','from');
  if(cfg.mode==='turbo'&&cfg.service==='local'&&cfg.from!=='en'&&!directPair())return fail(tr('Turbo 不适合英语中转，请选其他模型或翻译服务'),'engine','mode');
  if(inventory[cfg.mode]?.ready===false)return fail(cfg.mode==='tiny'?tr('请从完整安装包恢复内置模型'):tr('请先下载当前模型，或切回内置 Tiny'),'engine','mode');
 }
 const required=neededModel();
 if(required&&translationModels?.[required]?.ready===false){
  chooseTab('engine');section('services');
  $('#pairList [data-pair="'+required+'"] button')?.focus();
  notice(tr('请先下载或修复翻译模型')+' · '+translationName(required));
  return false
 }
 if(cfg.service==='pack'&&!cfg.packDir)return fail(tr('请选择本地翻译包目录'),'engine');
 if(cfg.asr==='speech'&&!validBase(cfg.speechEndpoint))return fail(tr('请填写有效的转写地址'),'engine','speechEndpoint');
 if(['api','speech'].includes(cfg.asr)){
  const k=cfg.asr==='api'?'asrModel':'speechModel';
  if(!cfg[k].trim())return fail(tr('请填写识别模型名称'),'engine',k)
 }
 if(extensionAsr(cfg.asr)&&cfg.asr!=='hf'&&cfg.whisperModel.endsWith('.en')&&!['en','auto'].includes(cfg.from))return fail(tr('英语专用模型不支持当前原文语言'),'main','from');
 if(cfg.asr==='api'&&!saved('asrKey')&&!(cfg.inheritKey&&saved('gptKey')))return fail(tr('请填写语音识别密钥'),'engine','asrKey');
 if(cfg.asr!=='local'&&cfg.service==='local'&&cfg.from!=='en'&&!directPair())return fail(tr('请为接口识别选择支持离线直译的语言对。'),'main','from');
 if(['gpt','gemini'].includes(cfg.service)&&!saved(cfg.service+'Key'))return fail(tr('请填写翻译服务密钥'),'engine',cfg.service+'Key');
 if(['custom','gpt','gemini'].includes(cfg.service)&&!cfg[cfg.service+'Model'].trim())return fail(tr('请填写翻译模型名称'),'engine',cfg.service+'Model');
 if(cfg.service==='custom'&&!validBase(cfg.endpoint))return fail(tr('请使用 HTTPS 或本机服务地址'),'engine','endpoint');
 return true
}
all('[data-tab]').forEach(b=>b.onclick=()=>chooseTab(b.dataset.tab));
all('[data-bool]').forEach(b=>b.onclick=()=>{const k=b.dataset.bool;cfg[k]=!cfg[k];if(k==='debugMode'&&!cfg[k])clearPromptLogs();commit()});
all('[data-choice]').forEach(group=>group.querySelectorAll('button').forEach(b=>b.onclick=()=>{
 const key=group.dataset.choice;cfg[key]=b.dataset.val;commit();
 if(key==='source'&&cfg.source==='file'&&!cfg.file)send('file');
 if(key==='source'&&cfg.source==='url')$('[data-key=url]').focus()
}));
let frame=0;
function updateStyle(){
 frame=0;preview();
 controls();
 send('config',true)
}
for(const field of all('[data-exact]')){
 field.addEventListener('change',()=>{
  if(field.validity.valid){
   cfg[field.dataset.exact]=field.value===''?-1:Number(field.value);
   commit()
  }else field.reportValidity()
 })
}
all('[data-key]').forEach(el=>el.addEventListener('input',()=>{
 const k=el.dataset.key;
 if(k==='url')$('#formatList').hidden=true;
 if(['endpoint','speechEndpoint','cqUrl','geminiEndpoint'].includes(k))resetEndpoint(k,el.value);
 if(el.type==='number'&&k!=='keepDays'){
  if(!el.value||!el.validity.valid)return;
  cfg[k]=Number(el.value);
  $('#sliceIssue').hidden=cfg.minAudio<=cfg.targetAudio&&cfg.targetAudio<=cfg.maxAudio;
  pending();send('config',true);return
 }
 if(el.type==='password')clearList(k.slice(0,-3));
  if(k==='keepDays'){
    if(!el.validity.valid||!el.value)return;
    return
 }
 if(k==='bg')setBackground(el.value);
 cfg[k]=['pairs','threads','beam','historySize','timeout','temperature','topP','topK'].includes(k)?Number(el.value):k==='opacity'?100-Number(el.value):el.type==='range'?Number(el.value):el.value;
 if(k==='terms')termsValid();
 if(k==='filterChain')for(const name of ['filterEmoji','filterRepetition','filterSymbols'])$('[data-bool='+name+']').disabled=!!cfg.filterChain.trim();
 if(el.type==='password'){editedKeys.add(k);keys()}
 if(el.type==='range'||el.type==='color'){
   if(!frame)frame=requestAnimationFrame(updateStyle);
 }else if(el.tagName==='SELECT'){commit();if(k==='motion')preview(true)}else {if(k.endsWith('Model'))describeModel();pending();send('config',true)}
}));
$('#pick').onclick=()=>send('file');
$('#useEngine').onclick=()=>{chooseTab('engine');section('services')};
$('#modeHint').onclick=$('#modelShortcut').onclick=()=>{chooseTab('engine');section('models')};
const dayInput=$('[data-key=keepDays]');
dayInput.onchange=()=>{if(dayInput.validity.valid&&dayInput.value){cfg.keepDays=Number(dayInput.value);send('config',true)}else dayInput.value=cfg.keepDays};
dayInput.onblur=()=>dayInput.value=cfg.keepDays;
$('#browserPlay').onclick=()=>send('browserPlay',true);
$('#swap').onclick=()=>chooseRoute(cfg.to,cfg.from);
for(const b of all('[data-route]'))b.onclick=()=>chooseRoute(...b.dataset.route.split('-'));
$('#quickTerms').onclick=$('#bookShortcut').onclick=()=>{chooseTab('engine');section('dictionary')};
$('#selectDirection').onclick=()=>{chooseTab('main');modelInput('from').focus()};
$('#reset').onclick=()=>{Object.assign(cfg,appearance);commit()};
$('#toggle').onclick=()=>send('toggle',true);$('#center').onclick=()=>send('center',true);
$('#apply').onclick=()=>{if(validate()){latest=null;send('switch',true)}};
$('#start').onclick=()=>{
 if(running){send('stop');return}
 if(!validate())return;
 latest=null;$('#start').disabled=true;send('start',true);
};
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing)return;
 if(CSS.supports('selector(select:open)')&&document.querySelector('select:open'))return;
 if(e.ctrlKey&&e.key==='Enter')$('#start').click();
 if(e.key==='Escape'){if(!drawer.hidden)toggleLog(false);else chooseTab('main')}
});

const command=(kind,extra={})=>window.ipc?.postMessage(JSON.stringify({kind,...extra}));
initModels();initHardware();
$('#resetSlice').onclick=()=>{Object.assign(cfg,slicingDefaults);$('#sliceIssue').hidden=true;commit()};
$('#loadFormats').onclick=()=>{
 if(cfg.source!=='url'||!/^https?:\/\/\S+$/i.test(cfg.url.trim())){chooseTab('main');notice(tr('请先在首页填写直播链接'));return}
 $('#formatList').hidden=true;taskStart('formats')
};
$('#formatList').onchange=e=>{if(e.target.value){cfg.streamFormat=e.target.value;commit()}};
$('#installAsr').onclick=()=>taskStart('asrInstall');
$('#importHost').onclick=()=>{
 if(cfg.source!=='url'||!/^https:\/\/\S+$/i.test(cfg.url.trim())){chooseTab('main');notice(tr('请先在首页填写直播链接'));return}
 command('importSession',{forLink:true,config:cfg})
};
function section(name,scroll=true){
 if(!$('#'+name)?.classList.contains('settingsPage'))return;
 sectionName=name;
 $('#sectionPicker').value=name;
 $('#sectionTitle h2').textContent=$('[data-section="'+name+'"]').textContent.trim();
 if(['models','services'].includes(name)&&scroll)command('modelScan');
 all('.settingsPage').forEach(panel=>panel.hidden=panel.id!==name);
 all('[data-section]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.section===name));
 if(scroll)$('main').scrollTop=0
}
$('#sectionPicker').onchange=e=>section(e.target.value);
all('[data-section]').forEach(b=>b.onclick=()=>section(b.dataset.section));
section('general');
$('#member').onclick=()=>{chooseTab('engine');section('network')};
for(const name of ['youtube','clearSession','importSession'])$('#'+name).onclick=()=>command(name);
all('[data-folder]').forEach(b=>b.onclick=()=>command('chooseDir',{target:b.dataset.folder}));
all('[data-open]').forEach(b=>b.onclick=()=>command('showDir',{target:b.dataset.open}));
$('#openRecords').onclick=()=>command('showDir',{target:'records'});
$('#backup').onclick=()=>{$('#backup').disabled=true;command('backup')};
const promptLogs=[];
let logs=[],recent=[],offset=0,archived=[],cursor=0,exporting=false;
const list=$('#transcript'), sessions=$('#sessions'), drawer=$('#logDrawer'), output=$('#logText');
const logQuery=$('#logQuery'),followButton=$('#followLog'),expandButton=$('#expandLog');
let logLevel='ALL',follow=true;
const levels=localized({DEBUG:'调试',INFO:'信息',WARN:'警告',ERROR:'错误'});
function logRow(line){
 const match=/^(?:(\d{4}-\d\d-\d\d)\s+)?(\d\d:\d\d:\d\d(?:\.\d{1,3})?)\s+(INFO|DEBUG|WARN|ERROR)\s+(.*)$/s.exec(line);
 const [,date,time,level,value]=match||['','','','INFO',line];
 const el=document.createElement('div');
 el.className='logRow';el.dataset.severity=level;
 el.dataset.source=line;
 for(const [tag,text] of [['time',time],['span',levels[level]],['div',value]]){
   const child=document.createElement(tag);
   child.textContent=text;
   if(tag==='time')child.title=[date,time].filter(Boolean).join(' ');
   if(tag==='span')child.title=level;
   el.append(child)
 }
 return el
}
function logMatches(el){
 const query=logQuery.value.trim().toLowerCase();
 return (logLevel==='ALL'||el.dataset.severity===logLevel)&&(!query||el.dataset.source.toLowerCase().includes(query));
}
function logSummary(){
 const count=output.childElementCount;
 $('#logCount').textContent=count+tr(' 条');
 $('#noLogs').hidden=count!==0;
 $('#noLogs').textContent=logs.length?tr('没有匹配的日志'):tr('暂无日志');
 all('#levels button').forEach(b=>b.setAttribute('aria-pressed',logLevel===b.dataset.level));
 if(follow)output.scrollTop=output.scrollHeight;
}
function drawLog(force=false){
 if(drawer.hidden)return;
 const pos=output.scrollTop;
 const rows=logs.map(logRow).filter(logMatches);
 output.replaceChildren(...rows);
 if(!follow)output.scrollTop=force?0:pos;
 logSummary()
}
function clearPromptLogs(){
 const privateLines=new Set(promptLogs);
 promptLogs.length=0;logs=logs.filter(line=>!privateLines.has(line));output.replaceChildren();drawLog(true)
}
function appendLog(line){
 const removed=logs.length===300?logs.shift():null;
 logs.push(line);
 if(drawer.hidden)return;
 if(removed!==null&&output.firstElementChild?.dataset.source===removed)output.firstElementChild.remove();
 const el=logRow(line);
 if(logMatches(el))output.append(el);
 logSummary()
}
function setFollow(value){
 follow=value;
 followButton.setAttribute('aria-pressed',value);
 if(value)output.scrollTop=output.scrollHeight
}
function setExpanded(value){
 drawer.classList.toggle('expanded',value);
 expandButton.setAttribute('aria-pressed',value);
 expandButton.title=value?tr('还原高度'):tr('展开日志');
 expandButton.setAttribute('aria-label',expandButton.title);
 expandButton.querySelector('i').innerHTML=svg(value?'collapse':'expand');
 if(follow)output.scrollTop=output.scrollHeight
}
function toggleLog(open){
 const returnFocus=!open&&drawer.contains(document.activeElement);
 drawer.hidden=!open;$('#logs').setAttribute('aria-expanded',open);
 if(open){drawLog();command('logs')}
 else{setExpanded(false);if(returnFocus)$('#logs').focus({preventScroll:true})}
}
output.addEventListener('scroll',()=>{if(follow&&output.scrollTop+output.clientHeight<output.scrollHeight-12)setFollow(false)});
followButton.onclick=()=>setFollow(!follow);
expandButton.onclick=()=>setExpanded(!drawer.classList.contains('expanded'));
all('#levels button').forEach(b=>b.onclick=()=>{logLevel=b.dataset.level;drawLog(true)});
logQuery.oninput=()=>drawLog(true);
$('#logs').onclick=()=>toggleLog(drawer.hidden);
$('#closeLog').onclick=()=>toggleLog(false);
function timeLabel(n){
 const p=x=>String(Math.floor(x)).padStart(2,'0');
 return p(n/3600000)+':'+p(n/60000%60)+':'+p(n/1000%60)+','+String(n%1000).padStart(3,'0');
}
function rowNode(item){
 const row=document.createElement('article');
 for(const [tag,cls,content] of [['time','clock',item.timing||timeLabel(item.start)+' → '+timeLabel(item.end)],['small','latencyValue',latencyText(item)],['div','original',item.a],['div','translated',item.b]]){
  if(!content)continue;
  const node=document.createElement(tag);node.className=cls;node.textContent=content;row.append(node)
 }
 return row
}
function hint(){
 const live=!sessions.value;
 $('#exportNow').disabled=exporting||!(live?recent.length:archived.length);
 $('#older').disabled=!live||!recent.length||offset>=recent.length-1;
 $('#newer').disabled=!live||offset===0;
 $('#recordHint').textContent=live?
  (offset?tr('悬浮窗回看中 · 距最新 ')+offset+tr(' 句'):tr('本次 ')+recent.length+tr(' 句 · 最近 2,000 句可回看，完整时间轴见保存目录')):
  (tr('历史记录 · ')+archived.length+tr(' 句'));
}
let visibleRows=[];
function earlier(){
 const before=list.scrollHeight;
 const frag=document.createDocumentFragment();
 const begin=Math.max(0,cursor-100);
 for(let i=begin;i<cursor;i++)frag.append(rowNode(visibleRows[i]));
 cursor=begin;list.prepend(frag);list.scrollTop+=list.scrollHeight-before;
}
function renderRecords(){
 if(tab!=='records')return;
 const source=sessions.value?archived:recent;
 const query=$('#search').value.trim().toLowerCase();
 visibleRows=query?source.filter(r=>(r.a+' '+r.b).toLowerCase().includes(query)):source.slice();
 list.replaceChildren();cursor=visibleRows.length;earlier();
 if(!visibleRows.length){
  const empty=document.createElement('div');empty.className='empty';
  empty.textContent=query?tr('没有匹配的字幕'):tr('暂无字幕。开始翻译后，这里将按时间显示每一句原文和译文。');list.append(empty);
 }
 list.scrollTop=list.scrollHeight;hint();
}
list.onscroll=()=>{if(list.scrollTop<32&&cursor>0)earlier()};
function addCaption(item){
 recent.push(item);if(recent.length>2000)recent.shift();
 if(tab!=='records'||sessions.value)return;
 const bottom=list.scrollHeight-list.clientHeight-list.scrollTop<45;
 if(!visibleRows.length||$('#search').value.trim()){renderRecords();return}
 visibleRows.push(item);list.append(rowNode(item));
 if(visibleRows.length>2000){visibleRows.shift();if(cursor>0)cursor--;else list.firstElementChild?.remove()}
 if(bottom)list.scrollTop=list.scrollHeight;
 hint()
}
$('#search').oninput=renderRecords;
$('#exportNow').onclick=()=>{
 if(exporting)return;
 exporting=true;hint();
 $('#exportHint').textContent=tr('正在导出…');
 command('export',{name:sessions.value,format:$('#exportType').value,lines:$('#exportLines').value})
};
sessions.onchange=()=>{
 $('#search').value='';
 if(sessions.value){archived=[];renderRecords();command('history',{name:sessions.value})}else renderRecords()
};
$('#latest').onclick=()=>{
 sessions.value='';$('#search').value='';renderRecords();
 if(recent.length)command('scroll',{step:0})
};
$('#older').onclick=()=>command('scroll',{step:1});
$('#newer').onclick=()=>command('scroll',{step:-1});
function archive(body){
 return body.replace(/\r/g,'').trim().split(/\n{2,}/).map(block=>{
  const [,timing,a,...lines]=block.split('\n');
  return {timing:timing?.replace('-->','→'),a,b:lines.join(' ')}
 }).filter(row=>row.timing&&row.a)
}
function catalog(items){
 const selected=sessions.value;
 fillMenu(sessions,[new Option(tr('本次字幕'),''),...items.map(n=>new Option(n.slice(5,15)+' · '+n.slice(16,24).replaceAll('-',':')+(n.length===32?' · '+n.slice(29):''),n))]);
 if(items.includes(selected))sessions.value=selected;
}
function sessionInfo(expires){
 $('#membership').textContent=expires?tr('已保存至 ')+new Date(expires*1000).toLocaleDateString(document.documentElement.lang):tr('未导入会话');
 $('#clearSession').disabled=!expires;
}

// Shared with tools/release_notes.py; newest first.
const releaseHistory=[
 [
  "0.15.0",
  [
   "延迟在字幕左侧单独显示。启用仅译文或回看历史时，两行文字的对齐方式不变。",
   "新增三语更新日志和 GitHub 版本检查。下载更新包后自动校验文件大小和 SHA-256。",
   "统一三语首页、使用指南、许可与鸣谢等页面的导航。"
  ],
  [
   "Latency now has its own column on the left in the overlay, preview and history. Changing the delay no longer shifts the text.",
   "Read release notes in three languages and check GitHub for updates. Downloads are checked against the published size and SHA-256 digest.",
   "The overview, guides, licenses and credits now share the same navigation."
  ],
  [
   "字幕の左端に遅延時間を独立して表示します。プレビューや履歴でも、数値が変わっても字幕の位置はずれません。",
   "3 言語の更新履歴と GitHub の更新確認機能を追加しました。ダウンロード後にファイルサイズと SHA-256 を照合します。",
   "紹介ページ、ガイド、ライセンス、謝辞のナビゲーションを統一しました。"
  ]
 ],
 [
  "0.14.0",
  "增加直播格式查询、断句参数、可选识别引擎、密钥轮换及 TXT 和聊天推送。",
  "Added stream format discovery, speech segmentation controls, optional recognition engines, key rotation, live TXT output and chat delivery.",
  "配信形式の確認、発話区間の調整、認識エンジンの追加、API キーの切り替え、TXT 出力とチャット転送に対応しました。"
 ],
 [
  "0.13.0",
  "增加运行环境检查、修复引导和字幕导出。",
  "Added environment checks, repair guidance and subtitle export controls.",
  "動作環境の確認、修復手順の案内、字幕の書き出し機能を追加しました。"
 ],
 [
  "0.12.1",
  "改进下拉菜单，统一程序与安装包图标。",
  "Refined menus and unified the app and package icons.",
  "メニューの表示を改善し、アイコンを統一しました。"
 ],
 [
  "0.12.0",
  "增加日中直译模型选项，优化断句与显示延迟。",
  "Added Japanese–Chinese model choices and tuned segmentation and caption timing.",
  "日中翻訳のモデルを追加し、文の区切りと字幕の表示タイミングを調整しました。"
 ],
 [
  "0.11.0",
  "支持日中双向离线直译，翻译模型可按需安装和删除。",
  "Added direct offline translation between Japanese and Chinese and on-demand model management.",
  "日本語と中国語の双方向オフライン翻訳に対応し、モデルを個別に管理できるようにしました。"
 ],
 [
  "0.10.0",
  "增加三语界面、设置搜索和日英双向直译。",
  "Added three interface languages, settings search and direct Japanese–English translation in both directions.",
  "3 言語の画面表示、設定の検索、日英双方向の直接翻訳に対応しました。"
 ],
 [
  "0.9.0",
  "支持独立安装 GPU 运行库。",
  "Added a separate GPU runtime installation.",
  "GPU ランタイムを個別に導入できるようにしました。"
 ],
 [
  "0.8.0",
  "增加硬件检测、音频设备选择和仅译文模式。",
  "Added hardware detection, audio device selection and translation-only mode.",
  "ハードウェアの検出、音声デバイスの選択、訳文のみの表示に対応しました。"
 ],
 [
  "0.7.0",
  "完善识别模型和翻译服务配置。",
  "Expanded speech model and translation service settings.",
  "音声認識モデルと翻訳サービスの設定を拡充しました。"
 ],
 [
  "0.6.0",
  "支持按句显示处理延迟。",
  "Added processing time per caption.",
  "字幕ごとの処理時間を表示できるようにしました。"
 ],
 [
  "0.5.0",
  "改进长句换行、字幕动画与日志筛选。",
  "Improved wrapping, caption transitions and log filters.",
  "長文の折り返し、字幕アニメーション、ログの絞り込みを改善しました。"
 ],
 [
  "0.4.0",
  "支持字幕窗自动调整大小、独立对齐和实时预览。",
  "Added automatic sizing, independent alignment and live previews.",
  "字幕ウィンドウの自動サイズ調整、原文と訳文の個別配置、プレビューに対応しました。"
 ],
 [
  "0.3.0",
  "支持多组字幕、滚轮回看、时间轴记录及会话有效期管理。",
  "Added multiple caption pairs, scrollback, timed transcripts and session expiry controls.",
  "複数の字幕の表示、履歴のスクロール、時刻付きの記録、セッションの有効期限の管理に対応しました。"
 ]
];
const updateDialog=$('#updateDialog');
const updateCommand=(action,extra={})=>command('updates',{action,...extra});
let updates={auto:true},downloadRequested=false,renderedLanguage;
const updateMessages={current:'你正在使用最新版本。',empty:'暂无正式发布的版本。',access:'暂时无法读取 GitHub 发布信息，请稍后重试。',offline:'请检查网络和代理，稍后重试。',invalid:'更新信息或文件校验失败，未安装。',changed:'发布内容已变化，请重新检查。',saved:'已校验。请退出程序，将压缩包解压到新目录。保留旧版，确认运行正常后再迁移数据。',storage:'请检查保存目录权限和剩余空间。',runtime:'更新组件不可用，请检查便携包是否完整。'};
function renderUpdates(){
 const {result,busy,auto,dismissed,current}=updates;
 const {tag,state,notes,size}=result||{};
 const available=state==='available';
 const label=available?tr('发现新版本')+' · '+tag:'';
 $('#installed').textContent='译浮if · '+(current||'v'+releaseHistory[0][0]);
 $('#releaseLabel').textContent=label;
 $('#updateToast').hidden=!available||updateDialog.open||dismissed===tag||busy;
 $('#showUpdates').classList.toggle('unread',available&&dismissed!==tag);
 $('[data-tab=engine]').classList.toggle('unread',available&&dismissed!==tag);
 $('#updateState').textContent=busy?tr(downloadRequested?'正在下载并校验…':'正在检查 GitHub…'):available?label+' · '+sizeText(size):tr(updateMessages[state]||'');
 $('#autoUpdates').checked=auto;
 $('#fetchRelease').hidden=!available;
 $('#openRelease').hidden=state!=='saved';
 for(const id of ['checkRelease','fetchRelease','autoUpdates'])$('#'+id).disabled=!!busy;
 const localNotes=notes?.split(/^## (zh|en|ja)\s*$/m);
 const segment=localNotes?.indexOf(locale);
 $('#remoteNotes').textContent=available&&notes?(segment>0?localNotes[segment+1]:notes).trim():'';
 $('#remoteNotes').hidden=!$('#remoteNotes').textContent;
 if(renderedLanguage===locale)return;
 renderedLanguage=locale;
 const changes=$('#changes');changes.replaceChildren();
 for(const [version,...languages] of releaseHistory){
  const item=document.createElement('article'),head=document.createElement('h4');
  head.textContent='v'+version;item.append(head);
  for(const text of [languages[{zh:0,en:1,ja:2}[locale]||0]].flat()){
   const p=document.createElement('p');p.textContent=text;item.append(p)
  }
  changes.append(item)
 }
}
function openUpdates(){
 updateDialog.showModal();renderUpdates();$('.updateBody').scrollTop=0;
}
$('#showUpdates').onclick=$('#seeUpdate').onclick=openUpdates;
$('#closeUpdates').onclick=()=>updateDialog.close();
updateDialog.onclose=()=>{
 if(updates.result?.state==='available'&&!updates.busy)updateCommand('dismiss');
};
$('#laterUpdate').onclick=()=>updateCommand('dismiss');
$('#autoUpdates').onchange=e=>updateCommand('auto',{enabled:e.target.checked});
$('#checkRelease').onclick=()=>updateCommand('check');
$('#fetchRelease').onclick=()=>{downloadRequested=true;updateCommand('download')};
$('#openRelease').onclick=()=>updateCommand('folder');
window.receive=msg=>{
 switch(msg.kind){
  case 'updates':updates=msg;if(!msg.busy)downloadRequested=false;renderUpdates();break;
  case 'hardware':hardwareResult(msg);break;
  case 'modelScan':inventory=msg.items;translationModels=msg.translations||null;freeSpace=msg.free;storage();$('#cachePath').textContent=msg.cache;populateModels();describeModel();break;
  case 'modelStatus':taskState(msg);break;
  case 'modelDir':
   cfg[msg.target]=msg.path;
   if(msg.target==='packDir'){cfg.packFrom=msg.from;cfg.packTo=msg.to}
   commit();break;
  case 'profileNames':
   fillMenu($('#profileSelect'),[new Option(msg.names.length?tr('套用模型方案'):tr('我的方案'),''),...msg.names.map(v=>new Option(v,v))]);
   $('#removeProfile').hidden=true;$('#profileEditor').hidden=true;$('#profileName').value='';break;
  case 'profileLoaded':
   const changedAddress=['endpoint','speechEndpoint'].some(k=>k in msg.config&&msg.config[k]!==cfg[k]&&saved(k==='endpoint'?'customKey':'speechKey'));
   for(const k of ['endpoint','speechEndpoint'])if(k in msg.config)resetEndpoint(k,msg.config[k]);
   Object.assign(cfg,msg.config);commit();
   notice((running?tr('方案已载入，请应用切换'):tr('模型方案已载入'))+(changedAddress?tr(' · 已清除旧地址密钥'):''),false);break;
  case 'paths':$('#recordPath').textContent=msg.records;$('#backupPath').textContent=msg.backups;$('#dataPath').textContent=msg.data;break;
  case 'browserOpened':cfg.source='system';refresh();break;
  case 'backupDone':$('#backup').disabled=false;break;
  case 'debugPrompt':{
   if(!cfg.debugMode)break;
   const now=new Date(),stamp=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,23).replace('T',' ');
   if(promptLogs.length>=32){
     const removed=promptLogs.shift();
     logs=logs.filter(line=>line!==removed);
     for(const child of output.children)if(child.dataset.source===removed){child.remove();break}
   }
   const line=stamp+'  DEBUG  '+msg.text;promptLogs.push(line);appendLog(line);if(follow)output.scrollTop=output.scrollHeight;break
  }
  case 'session':sessionInfo(msg.expires);if(msg.host)$('#membership').textContent=msg.host+' · '+$('#membership').textContent;break;
  case 'useSession':cfg.useSession=msg.enabled;refresh();break;
  case 'log':appendLog(msg.line);break;
  case 'logs':logs=promptLogs.length?[...(msg.lines||[]),...promptLogs].sort((a,b)=>a.slice(0,23).localeCompare(b.slice(0,23))).slice(-300):(msg.lines||[]).slice(-300);drawLog();break;
  case 'catalog':catalog(msg.items);break;
  case 'exported':
   exporting=false;hint();
   $('#exportHint').textContent=msg.file?tr('已导出')+' · '+msg.dir+'\\'+msg.file:tr('未能导出，请检查记录内容、目录权限和剩余空间。');
   break;
  case 'passThrough':cfg.passThrough=msg.enabled;refresh();break;
  case 'archive':if(msg.name===sessions.value){archived=archive(msg.body);renderRecords()}break;
  case 'newSession':clearPromptLogs();recent=[];offset=0;latest=null;sessions.value='';renderRecords();preview();break;
  case 'offset':if(offset!==msg.value){offset=msg.value;hint();preview()}break;
  case 'init':books=new Map(Object.entries(msg.books||{}));bookKey='';recent=msg.recent||[];offset=msg.offset||0;Object.assign(cfg,{terms:'',useTerms:true},msg.config);latest=msg.latest;show=msg.show;active=msg.active;state(msg.state);inspectMachine(true);chooseTab(msg.tab||'main');break;
  case 'actualBackend':if(active){active.backend=msg.value;pending();gpuStatus()}break;
  case 'active':active=msg.config;editedKeys.clear();pending();break;
  case 'state':state(msg);break;
  case 'notice':if(busy&&msg.text.includes('输入内容过长'))taskState({busy:false,error:true,text:msg.text});notice(msg.text,msg.error??true);break;
  case 'file':cfg.file=msg.path;commit();break;
  case 'visible':visibility(msg.show);break;
  case 'pin':cfg.pin=msg.pin;refresh();break;
  case 'caption':addCaption(msg);latest=msg;preview(true);$('#message').textContent=tr(msg.warn)||tr('正在识别');$('.status').classList.toggle('error',!!msg.warn);break;
 }
};
refresh();chooseTab('main');send('ready');
