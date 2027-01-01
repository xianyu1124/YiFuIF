"use strict";
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const icons={
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 fit:'M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4M7 9h10v6H7z',
 power:'M12 2v10M6.2 5.5a9 9 0 1 0 11.6 0',
 minimize:'M4 12h16',
 editName:'M14 5l5 5M3 21l5.5-1.5L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4.5 15.5z',
 grip:'M9 6h.1M9 12h.1M9 18h.1M15 6h.1M15 12h.1M15 18h.1',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 down:'M5 9l7 7 7-7',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 network:'M9 3h6v6H9ZM2 15h7v6H2Zm13 0h7v6h-7ZM12 9v3M5.5 15v-3h13v3',
 check:'M4 12l5 5L20 6',
 send:'M22 2 9 15m13-13-7 20-6-7-7-6 20-7Z',
 chat:'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 9h9M7 13h6',
 discord:'M8 6 7 4 4 5C2 8 1 12 2 16l5 3 2-3m7-10 1-2 3 1c2 3 3 7 2 11l-5 3-2-3M6 7q6-3 12 0M6 15q6 4 12 0M9 11v1m6-1v1',
 library:'m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5',
 refresh:'M20 10a8 8 0 0 0-13.7-3.6L3 10m0-6v6h6m-5 4a8 8 0 0 0 13.7 3.6L21 14m0 6v-6h-6',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M9 2h6m-3 4V2m6 6 2-2m-8 8 3-4',
 activity:'M2 12h5l3-8 4 16 3-8h5',
 music:'M9 18V5l12-2v13M9 9l12-2M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0m12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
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
 stop:'M5 5h14v14H5z', right:'m9 6 6 6-6 6',
 help:'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3m.1 4h.01',
 palette:'M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5a4.5 4.5 0 0 0 0-9H12ZM7.5 10.5h.01M10.5 7.5h.01M14.5 7.5h.01',
 star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9Z',
 chevronDown:'m6 9 6 6 6-6', chevronUp:'m18 15-6-6-6 6'
};
function svg(key){
 if(key==='help')return '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"><circle cx="10" cy="10" r="8.35"/><path d="M7.6 7.55a2.46 2.46 0 0 1 4.85.55c0 1.85-2.45 1.98-2.45 3.5"/><circle cx="10" cy="14.12" r="1" fill="currentColor" stroke="none"/></svg>';
 if(key==='github')return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .9A11.1 11.1 0 0 0 8.5 22.55c.55.1.77-.22.77-.54l-.01-2.12c-3.1.67-3.77-1.29-3.77-1.29-.47-1.22-1.2-1.56-1.2-1.56-1.01-.7.08-.69.08-.69 1.13.08 1.72 1.15 1.72 1.15.99 1.72 2.63 1.23 3.24.94.1-.74.39-1.24.7-1.51-2.48-.28-5.09-1.25-5.09-5.51 0-1.22.44-2.23 1.15-3-.11-.29-.5-1.43.11-2.96 0 0 .94-.3 3.08 1.14a10.7 10.7 0 0 1 5.59 0c2.13-1.44 3.07-1.14 3.07-1.14.61 1.53.22 2.67.11 2.96.72.77 1.15 1.78 1.15 3 0 4.27-2.62 5.23-5.11 5.51.39.35.76 1.02.76 2.07v3c0 .32.22.65.78.54A11.1 11.1 0 0 0 12 .9Z"/></svg>';
 if(key==='palette')return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" shape-rendering="geometricPrecision"><path d="M12 3C7.03 3 3 7.03 3 12s4.03 9 9 9c1.05 0 1.9-.85 1.9-1.9 0-.48-.19-.92-.5-1.26-.3-.33-.48-.76-.48-1.24 0-1 .81-1.8 1.81-1.8H17c2.21 0 4-1.79 4-4 0-4.32-4.03-7.8-9-7.8Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7.5" cy="12" r="1.45" fill="currentColor"/><circle cx="11.5" cy="7.5" r="1.45" fill="currentColor"/><circle cx="16.2" cy="9.5" r="1.45" fill="currentColor"/></svg>';
 if(key==='target')return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" shape-rendering="geometricPrecision"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.8" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>';
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','stop'].includes(key)?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" shape-rendering="geometricPrecision"><path d="'+icons[key]+'"/></svg>'
}
all('[data-i]').forEach(i=>i.innerHTML=svg(i.dataset.i));
const appearance={idleDimSec:30,idleHideSec:60,idleOpacity:50,readingSize:0,readingColor:'',passThrough:false,translationOnly:false,sourceOnly:false,showLatency:false,motion:'fade',motionMs:500,pairs:1,boldA:false,boldB:true,sizeA:20,sizeB:28,colorA:'#ffffff',colorB:'#ffffff',bg:'#060d18',alignA:'center',alignB:'center',autoWidth:true,fontA:'Microsoft YaHei UI',fontB:'Microsoft YaHei UI',opacity:32,width:820,pin:true,snap:true,cornerRadius:8,lineShadow:true,anchored:false,anchorX:500,anchorY:930};

const slicingDefaults={minAudio:.5,maxAudio:30,targetAudio:5,silence:1,prefix:.5,vad:.35,dynamicSilence:true,dynamicVad:true};
const extensionAsr=asr=>['native','simul','hf'].includes(asr);
const maskedMode=c=>c.asr==='local'&&!!(c.multiSpeaker&&c.maskedAsr);
const trelisMode=c=>c.asr==='local'&&!!(c.multiSpeaker&&c.separateOverlap&&!c.maskedAsr);
const asrLabel=c=>maskedMode(c)?'Nemotron 3.5 ASR':({local:modelNames[c.mode],native:'Whisper · '+c.whisperModel,simul:'SimulStreaming · '+c.whisperModel,hf:c.hfModel,api:c.asrModel,geminiAsr:c.geminiAsrModel,speech:c.speechModel})[c.asr];
const modelDefaults={...slicingDefaults,strictSpeech:true,fileRealtime:true,musicMarker:true,songLookup:false,songProvider:'player',coverOnline:false,songLyrics:false,lyricLeadMs:500,lyricAlign:true,lyricTranslate:true,lyricOnline:true,playerLyricOnline:false,translationSkill:'',multiSpeaker:false,asyncSpeakers:false,maskedAsr:false,separateOverlap:false,voiceReference:false,targetSpeaker:false,multiStage:false,secondDiarization:false,trackQuality:false,streamFormat:'ba/wa*',deviceInterval:.16,manifestInterval:2,filterSymbols:false,filterChain:'',whisperModel:'tiny',hfModel:'openai/whisper-tiny',simulFaster:false,inheritKey:false,
 powerMode:'auto',geminiEndpoint:'',ollamaEndpoint:'http://127.0.0.1:11434/v1',ollamaModel:'qwen2.5:3b',captureAppPid:0,captureAppName:'',tabAudio:false,readingMode:'off',sceneBook:false,dualChannel:false,dualReverse:true,obsEnabled:false,obsPort:18765,obsBg:'transparent',cacheKey:'',reasoning:'',verbosity:'',serviceTier:'',extraBody:'',debugMode:false,insecureTls:false,
 liveTxt:false,outputTime:true,outputName:'',saveTranslatedSrt:false,translatedName:'',sendCq:false,cqUrl:'',cqToken:'',sendDiscord:false,discordHook:'',sendTelegram:false,chatId:'',telegramToken:'',gpuInt8:false,accelerator:'auto',jaZhModel:'opus',zhJaModel:'opus',textCpu:false,terms:'',useTerms:true,micDevice:'',systemDevice:'',threads:0,beam:1,keywords:'',asrContext:false,filterEmoji:false,filterRepetition:false,languageFilter:true,
 geminiAsrKey:'',geminiAsrModel:'gemini-transcribe-1',geminiAsrEndpoint:'',inheritGeminiKey:true,
 asrParallel:2,asrTimeout:15,translationParallel:2,instruction:'',historySize:2,timeout:20,temperature:-1,topP:-1,topK:-1,jsonResult:false,retry:false,retryLimit:1,
 speechEndpoint:'http://127.0.0.1:8000/v1',speechModel:'whisper-1',speechKey:''};
const modelNames=localized({tiny:'Tiny',base:'Base',small:'Small',medium:'Medium',turbo:'Large v3 Turbo','large-v3':'Large v3','large-v2':'Large v2',
 'tiny.en':'Tiny.en','base.en':'Base.en','small.en':'Small.en','medium.en':'Medium.en',folder:'本地文件夹'});
let moving=false,moveStatus=null;
let inventory={},busy=false,token=0,contextToken=null;
const modelSize=bytes=>bytes>=1e9?(bytes/1e9).toFixed(2)+' GB':Math.ceil(bytes/1e6)+' MB';
const modelInput=k=>$('[data-key="'+k+'"]');

let machine=null,probing=false,freeSpace=0,benchmarking=false;
let lastScan=null;
// The native scan covers managed files. The worker checks additional local
// folders asynchronously, so a missing entry is provisional until both finish.
function waitingForInventory(){
 return !lastScan||(cfg.reuseLocal!==false&&probing&&(!machine||machine.localAssets===null))
}
function lookingForModel(item){
 return !item?.ready&&waitingForInventory()
}
function speechStatus(id,item){
 if(item?.ready)return tr(item.external?'本地复用':id==='tiny'?'已内置':'已下载');
 if(lookingForModel(item))return tr('正在查找');
 if(id==='tiny')return tr('缺失');
 return tr(item?.bytes||item?.partial?'未完成':'待下载')
}
function installedAlternative(){
 if(cfg.asr!=='local'||cfg.mode==='folder'||cfg.mode==='tiny'||!inventory[cfg.mode]||inventory[cfg.mode].ready||lookingForModel(inventory[cfg.mode]))return;
 const id=recommendation()?.mode;
 return id&&inventory[id]?.ready?id:inventory.tiny?.ready?'tiny':null
}
$('#useInstalled').onclick=()=>{
 const id=installedAlternative();
 if(id)selectSpeechModel(id)
};
function mergeLocal(){
 if(!lastScan)return;
 const found=cfg.reuseLocal!==false?machine?.localAssets:null;
 const merge=(source,paths)=>{
  const items={...source};
  for(const [key,path] of Object.entries(paths||{})){
   const item=items[key];
   if(item&&!item.ready)items[key]={...item,ready:true,managed:false,external:path}
  }
  return items
 };
 inventory=merge(lastScan.items,found?.speech);
 translationModels=lastScan.translations?merge(lastScan.translations,found?.translation):null;
 renderDownloaded()
}
function sourceStatus(){
 const dirs=cfg.searchDirs||[],enabled=cfg.reuseLocal!==false;
 const scanning=probing||(!lastScan&&!probeError);
 const locked=scanning||busy||moving||running;
 const total=[...Object.values(inventory),...Object.values(translationModels||{})].filter(x=>x.external).length;
 const ready=items=>Object.values(items||{}).filter(x=>x.ready).length;
 const status=tr('已就绪 · 识别 {s} · 翻译 {t} · 其中外部复用 {count}').replace('{s}',ready(inventory)).replace('{t}',ready(translationModels)).replace('{count}',total);
 const gpu=machine?.gpu,parts=[];
 if(machine?.extensionReady)parts.push(tr('识别扩展'));
 if(gpu?.driverOK&&gpu.available)parts.push('CUDA');
 else if(gpu?.localCuda)parts.push(tr('可导入 cuBLAS'));
 if(gpu?.vulkan?.available)parts.push('Vulkan');
 if(gpu?.amd?.available)parts.push('ROCm');
 if(enabled&&machine?.localAssets?.packages)parts.push(tr('扩展安装包 {n} 个').replace('{n}',machine.localAssets.packages));
 if(enabled&&machine?.ollamaLocal?.length)parts.push('Ollama × '+machine.ollamaLocal.length);
 $('#localStatus').textContent=scanning?tr('正在查找本地模型与组件…'):probeError?tr('检测未完成，请刷新重试。'):
  status+(!enabled?' · '+tr('已暂停查找外部目录'):'');
 const components=$('#componentSources');
 components.hidden=scanning||probeError||!parts.length;
 components.textContent=parts.length?tr('本机检测')+' · '+parts.join('  /  '):'';
 $('#sourceCount').textContent=dirs.length+' / 8';
 $('#sourceAdvice').textContent=tr(scanning?'正在查找本地模型与组件…':probeError?'检测未完成，请刷新重试。':!enabled?'添加目录后将重新启用本地查找。':
  dirs.length>=8?'目录已满。移除路径不会删除本地文件。':
  '已自动查找常用位置。仍有缺少的模型或组件时，可按住 Ctrl 多选文件夹。');
 for(const b of all('#localSources button:not(.helpBtn)'))b.disabled=locked;
 const add=$('#sourceFolders [data-folder]');
 add.disabled=locked||dirs.length>=8;
 add.hidden=scanning;
 const list=$('#sourcePaths'),stamp=JSON.stringify([locale,dirs]);
 if(list.dataset.stamp===stamp)return;
 list.dataset.stamp=stamp;
 list.replaceChildren(...dirs.map((path,index)=>{
  const row=document.createElement('div'),text=document.createElement('code'),b=document.createElement('button');
  row.className='folderRow';text.textContent=path;b.textContent=tr('移除路径');b.className='textlink';b.disabled=locked;
  b.setAttribute('aria-label',tr('移除路径')+' '+path);
  b.onclick=()=>command('chooseDir',{target:'forgetSearch',index,path});
  row.append(text,b);return row
 }))
}
const sizeText=n=>n?modelSize(n):'0 MB';
let missingFile='',probeError=false;
function inspectMachine(quick=false){
 if(probing||!window.ipc)return;
 probing=true;
 sourceStatus();
 $('#hardwareDetail').textContent=tr('正在检测本机硬件…');
 $('#deviceNote').classList.add('helpCopy');
 $('#deviceNote').textContent=tr('正在枚举音频设备…');
 $('#refreshDevices').disabled=$('#refreshMachine').disabled=true;
 $('#checkAll').disabled=true;
 $('#cudaFolder').disabled=$('#cudaZip').disabled=true;
 command('inspect',{quick:quick===true})
}
function showDiskModels(){
 const tags=cfg.reuseLocal===false?[]:machine?.ollamaLocal||[],note=$('#ollamaDisk');
 note.hidden=!tags.length;
 note.textContent=tags.length?tr('磁盘上的模型 · {list}。可用性取决于当前 Ollama 服务。').replace('{list}',tags.slice(0,6).join('、')+(tags.length>6?' …':'')):'';
 modelMenus.get('ollama')?.local(tags)
}
function hardwareResult(msg){
 probing=false;
 missingFile=msg.missingFile||'';probeError=!!msg.error;
 $('#checkAll').disabled=false;
 $('#refreshDevices').disabled=$('#refreshMachine').disabled=false;
 machine=msg.info||null;
 showDiskModels();
 renderPowerMode();
 mergeLocal();sourceStatus();populateModels();
 if(!machine){
  $('#upgradeModel').hidden=true;
  describeModel();
  $('#deviceNote').classList.remove('helpCopy');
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
 $('#deviceNote').classList.toggle('helpCopy',!machine.deviceError);
 $('#deviceNote').textContent=machine.deviceError?tr('设备枚举失败，请刷新或使用系统默认设备。'):
 tr('检测到 ')+machine.devices.system.length+tr(' 个播放设备和 ')+machine.devices.mic.length+tr(' 个输入设备。切换不更改 Windows 设置。');
 describeModel();updateControls()
}
function recommendation(){
 if(!machine)return null;
 const {gpu,ram,free,threads}=machine,en=cfg.from==='en';
 const vkOK=gpu.vulkan?.available&&!gpu.driverOK&&ram>=8000&&free>=2500;
 const amdOK=gpu.amd?.available&&!gpu.available&&ram>=12000&&free>=3500;
 const gpuOK=gpu.available&&gpu.vram>=3000&&ram>=8000&&free>=2000;
 const limit=amdOK||vkOK?2:gpuOK&&gpu.vram>=6000&&free>=4500?2:gpuOK||(free>=4000&&threads>=8)?1:0;
 const names=['tiny','base','small'].slice(0,limit+1).reverse();
 const ids=names.flatMap(k=>en?[k+'.en',k]:[k]);
 const bench=cfg.lastBenchmark;
 const chosen=ids.find(k=>inventory[k]?.ready&&!(bench?.mode===k&&bench.speed<1&&limit>0&&k!=='tiny'))||'tiny';
 const accel=chosen.startsWith('tiny')?'cpu':gpuOK?'cuda':amdOK?'amd':vkOK?'vulkan':'cpu';
 return {mode:chosen,accelerator:accel,threads:Math.min(threads<=2?1:chosen.startsWith('tiny')?2:4,4),
         next:!inventory[names[0]]?.ready&&!inventory[names[0]+(en?'.en':'')]?.ready?names[0]:null}
}
function renderPowerMode(){
 const note=cfg.powerMode==='quiet'?'减少临时识别，保留最终字幕':cfg.powerMode==='standard'?'优先实时预览的刷新频率':
  !machine||typeof machine.laptopPower!=='boolean'?'笔记本自动使用安静模式':(machine.laptopPower?'已检测到笔记本，自动使用安静模式':'当前设备自动使用标准模式');
 $('#powerNote').classList.toggle('helpCopy',cfg.powerMode==='quiet'||cfg.powerMode==='standard');
 $('#powerNote').textContent=tr(note)
}
function describeHardware(){
 const rec=recommendation();
 if(!rec)return;
 const {cpu,threads,gpu,ram}=machine;
 const chosen=modelNames[rec.mode]+' · '+(rec.accelerator==='vulkan'?'Vulkan FP16':rec.accelerator==='amd'?'AMD ROCm FP16':rec.accelerator==='cuda'?(cfg.gpuInt8?tr('GPU INT8 优先'):'GPU FP16'):'CPU INT8');
 $('#suggestion').textContent=(cpuEdition()?modelNames[rec.mode]+' · '+machine.arch+' CPU':chosen)+'　'+(rec.mode.startsWith('tiny')?tr('低占用'):tr('均衡'));
 if(!probing)$('#hardwareDetail').textContent=cpu+' · '+threads+tr(' 线程 · ')+(ram/1024).toFixed(1)+tr(' GiB 物理内存\n')+
   [gpu.name,gpu.vram?(gpu.vram/1024).toFixed(1)+' GB':'',gpu.vendor==='amd'&&gpu.vulkan?.card&&!gpu.amd?.available?vkSummary(gpu.vulkan):gpu.vendor==='amd'&&gpu.amd?.name?amdSummary(gpu.amd):gpu.reason?tr(gpu.reason):''].filter(Boolean).join(' · ');
 $('#recommend').textContent=running?tr('应用并重启'):tr('应用推荐');
 $('#recommend').disabled=!inventory[rec.mode]?.ready||busy||probing;
 $('#optionalModel').hidden=!rec.next||!inventory[rec.next]?.size||cfg.asr!=='local';
 $('#upgradeModel').hidden=!rec.next||cfg.asr!=='local'||running;
 $('#upgradeModel').disabled=busy||probing;
 if(rec.next)$('#optionalModel').textContent=tr('按现有模型推荐。若需更高精度，可另选 ')+modelNames[rec.next]+tr('（约 ')+modelSize(inventory[rec.next]?.size||0)+'）。';
}
function cpuEdition(){return ['arm64','x86'].includes(machine?.arch)}
function setupIssue(settings=false){
 const issue=(title,text,label,action,block=false,cpu=false)=>({title,text,label,action,block,cpu});
 const restore=file=>issue(tr('程序文件不完整'),file+' · '+tr('请完整解压便携包，保留 Data 后复检。'),'打开程序目录','app',true);
 if(missingFile)return restore(missingFile);
 if(probeError)return issue(tr('环境检测未完成'),tr('保留 runtime 和 engine 目录，检查运行库后重试。'),'重新检测','retry');
 if(!machine)return null;
 const g=machine.gpu,c=machine.checks||{},local=cfg.asr==='local';
 const offline=cfg.service==='local';
 const core=g.coreMissing??(g.missing||[]).filter(s=>!s.toLowerCase().startsWith('cublas'));
 if(cpuEdition()&&core.length)return restore(core.join(' · '));
 if(!settings&&machine.arch==='x86'&&(cfg.service==='pack'||offline)){
  return issue(tr('32 位版翻译方式'),tr('语音可在本机识别。双语字幕请选择翻译接口或 Ollama。'),'仅显示原文','sourceX86',true)
 }
 if((settings||local||offline)&&core.length){
  const size=g.coreBytes??g.downloadBytes;
  return issue(tr('本地推理组件待修复')+(size?' · '+modelSize(size):''),core.join(' · ')+' · '+tr(size?'修复随包组件。':'无需下载。'),'一键修复','coreRepair',local||offline)
 }
 if(c.vad===false)return restore('VAD / ONNX / NumPy');
 if(local&&c.speech===false)return restore('Whisper / AV');
 if(offline&&c.text===false&&machine.arch!=='x86')return restore('SentencePiece');
 if(['file','url'].includes(cfg.source)&&c.ffmpeg===false)return restore('FFmpeg');
 if(cfg.source==='url'&&c.stream===false)return restore('yt-dlp');
 if(['system','mic'].includes(cfg.source)&&c.audio===false)return restore('WASAPI');
 if(!settings&&extensionAsr(cfg.asr)&&machine.extensionReady===false){
  return issue(tr('识别扩展未安装'),tr('首次安装约 233 MB，另需下载所选模型。'),'安装扩展并试载','asrInstall',true)
 }
 if(!settings&&maskedMode(cfg))return null;
 if(!settings&&local&&inventory[cfg.mode]?.ready===false&&!lookingForModel(inventory[cfg.mode])){
  if(cfg.mode==='tiny')return restore('Whisper Tiny');
  return issue(tr('识别模型未安装')+' · '+modelNames[cfg.mode],tr('下载量')+' · '+modelSize(inventory[cfg.mode].size),'下载并试载','prepare',true)
 }
 if(!settings&&(!local||cfg.accelerator==='cpu'))return null;
 if(local&&cfg.accelerator==='vulkan'){
  if(!g.vulkan?.card)return issue(tr('GPU 暂不可用'),vkSummary(g.vulkan),'使用 CPU','cpu');
  if(!g.vulkan.available)return settings?null:issue(tr('Vulkan 识别组件'),vkSummary(g.vulkan),'安装 Vulkan 组件','vulkanInstall',false,true);
  if(active?.backend==='CPU INT8'&&active.accelerator==='vulkan')return issue(tr('已切换为 CPU 识别'),tr('GPU 启动失败，字幕继续输出。复检后重启翻译可再次尝试 GPU。'),'完整复检','retry');
  return null
 }
 if(local&&cfg.accelerator==='amd'){
  const state=g.amd?.state||'none';
  if(['missing','repair'].includes(state))return settings?null:issue(tr('AMD 识别组件'),amdSummary(g.amd),'一键安装 AMD 组件','amdInstall',false,true);
  if(state!=='installed')return issue(tr('GPU 暂不可用'),amdSummary(g.amd),'使用 CPU','cpu');
  if(active?.backend==='CPU INT8'&&active.accelerator==='amd')return issue(tr('已切换为 CPU 识别'),tr('GPU 启动失败，字幕继续输出。复检后重启翻译可再次尝试 GPU。'),'完整复检','retry');
  return null
 }
 const forced=local&&cfg.accelerator==='cuda';
 if(g.state==='cpu'&&!g.driverOK&&forced)return issue(tr('GPU 暂不可用'),tr('本地识别支持 CPU、NVIDIA CUDA、AMD ROCm 和 Vulkan。ROCm 和 Vulkan 按需安装，仅加速语音识别。不兼容时自动使用 CPU。'),'使用 CPU','cpu',true);
 if(g.state==='unsupported')return forced?issue(tr('GPU 暂不可用'),tr(g.reason),'使用 CPU','cpu',true):null;
 if(g.state==='driverMissing'||g.state==='oldDriver'||(!g.driverOK&&!g.available&&forced)){
  return issue(tr('需要 NVIDIA 驱动'),tr('安装或更新驱动后复检。没有 NVIDIA 显卡可使用 CPU。'),'打开驱动官网','driver',forced,true)
 }
 if((g.cudaMissing??g.missing)?.length&&g.driverOK){
  if(g.localCuda)return issue(tr('发现本地 cuBLAS 组件'),tr('校验通过后将复制到程序的 GPU 目录，原文件会保留。'),'离线导入','gpuInstall',forced,true)
  return issue(tr('安装 CUDA 运行库')+' · '+modelSize(g.downloadBytes),tr('未找到完整组件。可选择本地文件，或下载并安装。CPU 无需安装。'),'下载并安装','gpuInstall',forced,true)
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
function openSetup(action){
 const kind=action||setupIssue(false)?.action;
 chooseTab('engine');
 if(kind==='prepare'){
  section('models');
  $('#speechFilesDetails').open=true;
  if(inventory[cfg.mode]){
   selectedSpeechId=cfg.mode;
   storageStamp='';storage()
  }
  revealSetting($('#localModel'));
  return
 }
 if(kind==='asrInstall'){
  section('models');
  revealSetting($('#installAsr'));
  return
 }
 section('performance');
 $('#readiness').open=true;$('#machine').scrollIntoView({block:'start'})
}
function setupAction(action){
 if(action==='sourceX86'){cfg.service='off';commit();return}
 if(action==='cpu'){cfg.accelerator='cpu';commit();return}
 if(action==='retry'){inspectMachine();return}
 if(['app','driver'].includes(action)){command('setupHelp',{page:action});return}
 if(!busy&&!running&&!probing){openSetup(action);taskStart(action,action==='gpuInstall'&&machine?.gpu?.localCuda?'local':null)}
}
function displaySetup(settings){
 const issue=setupIssue(settings);
 const card=$(settings?'#gpuNotice':'#startupIssue');
 card.hidden=!issue||(!settings&&running&&!issue.block&&issue.action!=='retry');
 if(!issue)return;
 const locked = running&&['coreRepair','gpuInstall','amdInstall','vulkanInstall','vulkanRemove','prepare','asrInstall'].includes(issue.action);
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
 if(g?.vendor==='amd'&&!g.driverOK)rows[2][1]=tr('未检测到 NVIDIA 设备');
 if(g?.vulkan?.card)rows.push(['Vulkan',vkSummary(g.vulkan),g.vulkan.state==='repair']);
 if(g?.amd?.name)rows.splice(4,0,['AMD ROCm',amdSummary(g.amd),g.amd.state==='repair']);
 if(g?.driverOK&&!g.driver)rows[2][1]=tr('就绪');
 if(cpuEdition()){
  rows.splice(2,2,['CPU',machine.arch,false]);
  if(machine.arch==='x86')rows.splice(5,1,['翻译服务','API / Ollama',false])
 }
 const stamp=locale+JSON.stringify(rows);if(healthStamp===stamp)return;healthStamp=stamp;
 $('#healthRows').replaceChildren(...rows.map(([key,value,warn])=>{
   const row=document.createElement('div'),title=document.createElement('strong'),status=document.createElement('small');
   row.dataset.warn=!!warn;title.textContent=tr(key);status.textContent=value;
   row.append(title,status);return row
 }))
}
function componentState(state){
 return tr(({installed:'已安装',repair:'待修复',missing:'待安装',driver:'需更新驱动',unavailable:'不可用',platform:'不支持',unsupported:'不支持'})[state]||'待检测')
}
function vkSummary(vk){
 return tr(({driver:'没有可用的 Vulkan 1.2 设备，请更新显卡驱动。',missing:'下载约 39 MB。首次使用时从已有模型转换，原模型保留。',
  repair:'Vulkan 组件不完整，请重新安装。',installed:'已安装 · 仅加速本地识别。不兼容时自动回退 CPU。'})[vk?.state]||'正在检测本机硬件…')
}
function amdSummary(amd){
 return tr(({
  unsupported:'此显卡不支持当前 ROCm 组件。可查看 Vulkan 是否可用。',
  platform:'需要 Windows 11 和程序自带的 64 位 Python 3.12。',
  unavailable:'未找到可用的 HIP 设备，请更新 AMD 驱动后重新检查。',
  driver:'未检测到 AMD 驱动版本。请安装驱动后重新检查。',
  missing:'可安装语音识别组件，约 184 MB。沿用本机模型，安装后自动试跑 Tiny。',
  repair:'AMD 组件不完整或校验失败，请重新安装。',
  installed:'已安装 · 本地识别使用 FP16。启动时复核驱动与组件。'
 })[amd?.state]||'未检测到 AMD 显卡，使用 CPU。')
}
function gpuStatus(){
 const gpu=machine?.gpu,missing=gpu?.missing||[];
 displaySetup(false);displaySetup(true);healthRows();
 $('#checkAll').disabled=probing||busy;
 $('#checkGPU').disabled=probing||busy;
 const amd=gpu?.amd,vk=gpu?.vulkan,chosenVk=cfg.accelerator==='vulkan';
 const showAmd=!!amd?.name||cfg.accelerator==='amd';
 const selected=vk?.card;
 $('#vkPanel').hidden=cpuEdition()||(!vk&&!chosenVk);
 $('#vkCard').textContent=['Vulkan',selected?.api,selected?.name].filter(Boolean).join(' · ');
 $('#vkState').textContent=(chosenVk&&cfg.mode==='folder'?tr('自定义模型目录使用 CPU，请选择模型列表中的标准模型。'):vkSummary(vk))+(vk?.bytes?' · '+modelSize(vk.bytes):'');
 $('#vkSummary').textContent=componentState(vk?.state);
 $('#vkInstall').hidden=!['missing','repair','installed'].includes(vk?.state);
 $('#vkInstall').textContent=tr(vk?.state==='installed'?'更新组件':'安装 Vulkan 组件');
 $('#vkRemove').hidden=!vk?.bytes;
 $('#vkInstall').disabled=!!(busy||running||probing||gpu?.coreMissing?.length);
 $('#vkRemove').disabled=!!(busy||running||probing);
 $('[data-choice=accelerator] [data-val=vulkan]').disabled=!selected;
 const amdChoice=$('[data-choice=accelerator] [data-val=amd]');
 $('#amdPanel').hidden=cpuEdition()||!showAmd;
 const amdNote=$('#amdSupportNote');
 const amdVulkan=selected?.vendor===0x1002;
 const detected=amd?.name?[amd.name,'ROCm '+componentState(amd.state),
  amdVulkan?'Vulkan '+componentState(vk.state):''].filter(Boolean).join(' · '):
  gpu&&amd?.state==='none'?tr('未检测到 AMD 显卡。'):'';
 amdNote.textContent=detected;
 amdChoice.title=amd?amdSummary(amd):tr('正在检测本机硬件…');
 amdChoice.disabled=!['installed','repair','missing'].includes(amd?.state);
 $('#amdCard').textContent=[amd?.name,amd?.driver&&tr('驱动版本')+' '+amd.driver].filter(Boolean).join(' · ');
 $('#amdState').textContent=amdSummary(amd);
 $('#amdSummary').textContent=componentState(amd?.state);
 $('#amdInstall').hidden=!['missing','repair','installed'].includes(amd?.state);
 $('#amdInstall').textContent=tr(amd?.state==='installed'?'更新组件':'一键安装 AMD 组件');
 $('#amdRemove').hidden=!['installed','unavailable'].includes(amd?.state);
 $('#amdRemove').disabled=!!(running||busy||probing);
 const ext=machine?.extensionReady;
 $('#asrSummary').textContent=tr(ext==null?'待检测':ext?'已安装':'待安装');
 $('#installAsr').textContent=tr(ext?'校验并试载':'安装扩展并试载');
 $('#removeAsr').hidden=!ext;
 $('#removeAsr').disabled=!!(running||busy||probing);
 $('#amdInstall').disabled=!!(running||busy||probing||gpu?.coreMissing?.length);
 $('#amdDriver').hidden=!['driver','unavailable','repair'].includes(amd?.state);
 const needCuda=!!(!chosenVk&&cfg.accelerator!=='amd'&&gpu?.driverOK&&gpu?.cudaMissing?.length);
 $('#cudaSource').hidden=!needCuda;
 $('#cudaFolder').disabled=$('#cudaZip').disabled=!!(probing||busy||running||gpu?.coreMissing?.length);
 $('#cudaSourceHint').textContent=tr("选择官方 cuBLAS 12.8.4.1 ZIP、解压目录或 bin 文件夹。\n本地导入需约 830 MB，在线安装需 1.5 GB。");
 const cpuOnly=cpuEdition()||(gpu?.state==='cpu'&&['amd','intel'].includes(gpu.vendor));
 $('#cudaEdition').hidden=!gpu||cpuOnly;
 $('[data-choice=accelerator] [data-val=cuda]').disabled=!!cpuOnly;
 $('#cudaEdition').textContent=tr(gpu?.lite?'轻量版不含 NVIDIA 运行库。可在本页导入或下载 cuBLAS，显卡驱动需另行安装。':'已内置 CUDA 运行库（cuBLAS 12）。使用 NVIDIA 加速需安装兼容的显卡驱动。');
 $('#gpuSettings .toggleHelpRow').hidden=cfg.accelerator==='amd'||cpuOnly;
 $('#gpuQuant').disabled=cfg.accelerator==='amd'||cfg.accelerator==='cpu'||!gpu?.available||busy;
 const amdOnly=showAmd&&(cfg.accelerator==='amd'||gpu?.vendor==='amd'&&amd?.state!=='unsupported');
 const showVkCheck=chosenVk||!!(selected&&cpuOnly&&!amdOnly);
 const check=$('#checkGPU'),row=showVkCheck?$('#vkPanel .gpuStateRow'):amdOnly?$('#amdPanel .gpuStateRow'):$('#gpuSettings .gpuStateRow');
 if(check.parentNode!==row)row.append(check);
 $('#gpuSettings').hidden=amdOnly||showVkCheck;
 $('#gpuHint').textContent=gpu?(gpu.state==='detected'?tr(gpu.reason):gpu.available?tr('已安装 · GPU / cuBLAS-')+gpu.version:
  missing.length?tr('缺失或校验异常 · ')+missing.join('、'):tr(gpu.reason)):tr('正在检测 NVIDIA 驱动与程序目录…');
}
function captionDisplayMode(){
 if(cfg.service!=='off'&&cfg.translationOnly)return 'translation';
 if(cfg.sourceOnly)return 'source';
 return 'both'
}
function cycleCaptionDisplay(){
 const mode=captionDisplayMode();
 if(mode==='both'){cfg.sourceOnly=true;cfg.translationOnly=false}
 else if(mode==='source'&&cfg.service!=='off'){cfg.sourceOnly=false;cfg.translationOnly=true}
 else{cfg.sourceOnly=false;cfg.translationOnly=false}
 commit()
}
function updateControls(){
 updateSpeakerMode();
 if(sectionName==='streams')renderStreams();
 const mode=captionDisplayMode();
 const modeText=tr({both:'双语显示',source:'仅显示原文',translation:'仅显示译文'}[mode]);
 for(const b of all('[data-cycle=captionDisplay]')){
  b.dataset.mode=mode;
  b.setAttribute('aria-pressed',String(mode!=='both'));
  const badge=b.querySelector('[data-cycle-label]');
  if(badge)badge.textContent=modeText;
  else b.textContent=modeText;
 }
 $('#pickDevice').hidden=!['system','mic'].includes(cfg.source);
 $('#pickDevice').textContent=cfg[cfg.source+'Device']?tr('指定设备 ›'):tr('音频设备 ›');
 $('#benchPanel').hidden=cfg.asr!=='local'||maskedMode(cfg);
 $('#computeOff').hidden=cfg.asr==='local';
 $('#maskedPerformance').hidden=!maskedMode(cfg);
 $('#powerSettings').hidden=maskedMode(cfg);
 const prefix=cpuEdition()?machine.arch+' CPU':cfg.accelerator==='cuda'?tr('GPU 优先'):cfg.accelerator==='cpu'?'CPU · INT8':tr('自动加速');
 if(cfg.asr==='local')$('#asrTag').textContent=maskedMode(cfg)?'CPU · INT8':prefix;
 gpuStatus();
 const b=cfg.lastBenchmark, panel=$('#benchResults');
 panel.hidden=!b;
 const list=cfg.benchmarks||[];
 $('#benchCompare').hidden=list.length<2;
 if($('#scores').dataset.stamp!==JSON.stringify(list)){
  $('#scores').dataset.stamp=JSON.stringify(list);
  $('#scores').replaceChildren(...list.map(stat=>{
    const item=document.createElement('p');
    item.textContent=modelNames[stat.mode]+' · '+(stat.device==='vulkan'?'Vulkan FP16':stat.device==='amd'?'AMD ROCm FP16':stat.device==='cuda'?(stat.precision==='int8_float16'?'GPU INT8':'GPU FP16'):'CPU')+tr(' · 搜索 ')+stat.beam+' · '+stat.average+' ms · '+stat.speed+'×';
    return item
  }))
 }
 if(b)panel.textContent=tr('上次 · ')+modelNames[b.mode]+' / '+(b.device==='vulkan'?'Vulkan FP16':b.device==='amd'?'AMD ROCm FP16':b.device==='cuda'?(b.precision==='int8_float16'?'GPU INT8':'GPU FP16'):'CPU')+' · '+b.speed+tr(' 倍实时\n加载 ')+b.load+tr(' ms · 首轮 ')+b.first+tr(' ms\n预热后 ')+b.average+' ms · '+(b.memory??'—')+tr(' MiB 私有内存')+(['cuda','amd','vulkan'].includes(b.device)?tr('\n专用显存峰值 · ')+(b.vramPeak==null?tr('计数器不可用'):b.vramPeak+' MiB'):'');
 $('#benchNote').textContent=running?tr('请先停止翻译'):tr('随附样本 · 3 轮识别');
 $('[data-fetch=benchmark]').disabled=busy||running;
 describeHardware();storage();translationLibrary();
}
let lastModelTask=null,storageStamp='',selectedSpeechId='',selectedPairId='';
function libraryView(id){
 const target={modelFiles:['models','#modelFiles','#speechFilesDetails'],packLibrary:['services','#packLibrary','#pairLibraryDetails'],modelLocation:['storage','#modelLocation'],localSources:['storage','#localSources','#sourceFolders']}[id];
 if(!target)return;
 section(target[0]);
 if(target[2])$(target[2]).open=true;
 revealSetting($(target[1]))
}
function updateSpeakerMode(){
 // Expanding setup and enabling live inference are independent.
 $('#whisperChoice').hidden=maskedMode(cfg);
 const masked=!!cfg.maskedAsr;
 const separate=cfg.separateOverlap&&!masked;
 $('#mainVoiceHelp').hidden=masked||separate;
 $('[data-bool=asyncSpeakers]').hidden=$('#asyncSpeakerHelp').hidden=masked||separate||(cfg.source==='system'&&cfg.dualChannel);
 $('#trelisSetup').hidden=!separate;
 $('[data-bool=secondDiarization]').hidden=$('#rediarHelp').hidden=!separate||!cfg.targetSpeaker||!cfg.multiStage;
 $('[data-bool=multiStage]').hidden=$('#cascadeHelp').hidden=!separate||!cfg.targetSpeaker;
 if(separate){
  speakerAsset('trelis','Trelis','#trelisState','#prepareTrelis','下载人声分离模型');
  $('#trelisRuntime').hidden=inventory.trelis?.runtime!==false;
  if(!$('#trelisRuntime').hidden)$('#prepareTrelis').disabled=true
 }
 $('#maskedSetup').hidden=!masked;
 speakerAsset('nemotron3','Nemotron 3','#speakerState','#prepareSpeaker','下载说话人模型');
 if(masked)speakerAsset('nemotron35','Nemotron 3.5 ASR','#maskedState','#prepareMasked','下载识别模型');
}
function speakerAsset(id,label,state,button,download){
 const info=inventory[id], action=$(button);
 const pending=busy&&lastModelTask?.target===id;
 $(state).textContent=label+(id==='trelis'?' · CUDA · ':' · CPU · ')+(info?modelSize(info.size)+' · ':'')+speechStatus(id,info);
 action.disabled=busy||moving||running||!info||lookingForModel(info);
 action.setAttribute('aria-busy',String(pending));
 action.textContent=tr(pending?(info?.ready?'正在校验':'正在下载'):running?'请先停止翻译':
     info?.ready?'校验与修复':info?.partial?'继续下载':download);
}
$('#prepareSpeaker').onclick=()=>downloadSpeech('nemotron3');
$('#prepareMasked').onclick=()=>downloadSpeech('nemotron35');
$('#prepareTrelis').onclick=()=>downloadSpeech('trelis');
function selectSpeechModel(mode){
 if(moving||busy||!inventory[mode]?.ready)return;
 cfg.asr='local';
 if(mode==='nemotron3')cfg.multiSpeaker=true;
 else if(mode==='nemotron35'){cfg.multiSpeaker=true;cfg.maskedAsr=true;cfg.separateOverlap=false}
 else if(mode==='trelis'){cfg.multiSpeaker=true;cfg.separateOverlap=true;cfg.maskedAsr=false}
 else{cfg.mode=mode;cfg.maskedAsr=false}
 commit()
}
function downloadSpeech(mode){
 if(moving)return notice('请等待目录迁移完成');
 if(busy||running||!inventory[mode]||mode==='tiny'||lookingForModel(inventory[mode]))return;
 if(['nemotron3','nemotron35','trelis'].includes(mode))clearErrorToast(true);
 contextToken={task:'downloadModel',mode,token:++token};
 taskState({busy:true,text:'正在准备…',target:mode});
 command('modelTask',contextToken)
}
// Editorial live-caption recommendations. Budget is free GiB for one
// model, not a measured hardware gate. Disk sizes come from the catalog.
const modelAdvice={
 tiny:[3.5,1,1,0,'轻量试听，适合清晰短句'],
 base:[4,1,1,0,'日常对话，适合低功耗电脑'],
 small:[5,2,2,1,'直播和访谈，速度与准确度兼顾'],
 medium:[4,3,5,2,'复杂对白，建议使用 GPU'],
 turbo:[5,3,6,1,'多语直播首选，GPU 极速高准转写'],
 'large-v3':[4,5,10,2,'长篇录音，优先识别质量'],
 'large-v2':[3.5,5,10,2,'旧版大模型，适合对比转写'],
 'large-v1':[3,5,10,2,'旧版大模型，适合对比转写'],
 opus:[4,1,0,0,'适合短句，按语言方向下载'],
 m2m:[4.5,2,2,1,'日中双向直译，适合日常直播'],
 nllb:[3.5,3,3,2,'日中双向单句对照，仅限非商业研究']
};
function advice(id,extension=false){
 const box=document.createElement('div');box.className='advice';
 const profile=modelAdvice[directions.includes(id)?'opus':id?.replace(/\.en$/,'')];
 if(!profile){box.textContent=tr('外部模型请按提供方说明配置资源，未知模型不评分。');return box}
 const [score,ram,vram,load,usage]=profile;
 const stars=document.createElement('span'),body=document.createElement('span'),cost=document.createElement('small');
 const filled=Math.max(0,Math.min(5,Math.round(score)));
 stars.className='stars';stars.textContent='★'.repeat(filled)+'☆'.repeat(5-filled);
 stars.setAttribute('aria-hidden','true');
 body.textContent=score+'/5 · '+(id.endsWith('.en')?tr('英语专用')+' · ':'')+tr(usage);
 body.title=tr('推荐度');
 const required=extension?Math.max(2,ram*2):ram;
 cost.textContent=tr(['负载低','负载中等','负载高'][load])+' · '+tr('建议至少预留')+' '+required+' GB RAM · '+
   (vram&&!extension?tr('可选显存')+' '+vram+' GB':tr('仅用 CPU'));
 box.append(stars,body,cost);return box
}
function installSummary(items){
 if(!items.length||items.some(item=>!item||lookingForModel(item)))return tr('待检测');
 return tr(items.every(item=>item.ready)?'已安装':'待安装')
}
function storage(){
 sourceStatus();
 const locked=moving||busy||running||waitingForInventory();
 const switchLocked=moving||busy;
 const current=maskedMode(cfg)?'nemotron35':cfg.asr==='local'?cfg.mode:'';
 const pendingId=busy&&lastModelTask?.task==='downloadModel'?lastModelTask.target:null;
 const entries=Object.entries({...modelNames,nemotron3:'Nemotron 3',nemotron35:'Nemotron 3.5 ASR',trelis:'Trelis'}).filter(([id])=>id!=='folder'&&inventory[id]);
 const inUse=id=>id===current||(id==='nemotron3'&&current&&cfg.multiSpeaker)||(id==='trelis'&&trelisMode(cfg));
 if(pendingId&&inventory[pendingId])selectedSpeechId=pendingId;
 else if(!selectedSpeechId||!inventory[selectedSpeechId])selectedSpeechId=current&&inventory[current]?current:entries[0]?.[0]||'';
 const stamp=JSON.stringify([locale,inventory,freeSpace,locked,switchLocked,current,cfg.multiSpeaker,cfg.separateOverlap,running,pendingId,selectedSpeechId]);
 if(stamp===storageStamp)return;
 storageStamp=stamp;
 const required=entries.filter(([id])=>inUse(id)).map(([id])=>inventory[id]);
 $('#speechStatusSummary').textContent=required.length?installSummary(required):tr('按需安装');
 let total=0;
 for(const [id] of entries){
  const m=inventory[id];
  total+=(m.bytes||0)+(m.partial||0);
 }
 const select=$('#speechManageSelect');
 const options=entries.map(([id,label])=>{
  const m=inventory[id];
  const state=speechStatus(id,m);
  const mark=inUse(id)?' · '+tr('当前使用'):'';
  return libraryOption(label,' · '+state+' · '+modelSize(m.size)+mark,id)
 });
 fillMenu(select,options);
 if(selectedSpeechId)select.value=selectedSpeechId;
 const actions=$('#speechManageActions'),detail=$('#speechManageDetail');
 actions.replaceChildren();detail.textContent='';detail.title='';
 const id=select.value,m=inventory[id],label=modelNames[id]||id;
 if(m){
  const used=(m.bytes||0)+(m.partial||0);
  const state=m.ready||lookingForModel(m)||id==='tiny'?speechStatus(id,m):used?tr('未完成')+' '+sizeText(used)+' /':tr('下载量');
  if(m.external)detail.title=m.external;
  detail.textContent=tr(id==='trelis'?'抢话时分离人声（实验）':id==='nemotron35'?'重叠发言识别（实验）':id==='nemotron3'?'多人实时识别':id.endsWith('.en')?'英语专用':'多语种')+' · '+state+' '+modelSize(m.size)+(inUse(id)?' · '+tr('当前使用'):'');
  const action=(text,op,fn,disabled=locked)=>{
   const b=document.createElement('button');b.type='button';b.dataset.op=op;b.disabled=disabled;
   b.textContent=tr(text);b.setAttribute('aria-label',tr(text)+' '+label);
   b.onclick=fn;actions.append(b)
  };
  if(m.ready&&!inUse(id)){
   action('使用','use',()=>selectSpeechModel(id),switchLocked)
  }
  if(id!=='tiny'){
   if(lookingForModel(m))action('正在查找','scan',()=>{},true);
   else if(!used||m.managed){
    action(pendingId===id?(m.ready?'正在校验':'正在下载'):m.ready?'校验':used?'继续下载':'下载',m.ready?'verify':'download',()=>downloadSpeech(id));
    if(m.managed&&m.bytes)action('删除','remove',()=>command('removeModel',{mode:id,partial:false}));
    if(m.managed&&m.partial)action('清理未完成下载','remove',()=>command('removeModel',{mode:id,partial:true}))
   }else detail.textContent+=' · '+tr('受保护')
  }
 }
 $('#speechNote').textContent=tr(running?"点「使用」切换已下载的模型。\n下载、校验或移除模型前请先停止翻译。":'下载完成后可在本页直接点击「使用」切换识别模型。');
 installedChoices('speech');
 $('#storageSummary').textContent=tr('已占用')+' '+sizeText(total)+(freeSpace?tr(' · 可用 ')+sizeText(freeSpace):'');
}
const termEncoder=new TextEncoder(),termLimit=8*1024*1024;
let termCheck=null,termTimer=0,bufferedTerms=null,termRevision=0;
function termParts(line){
 const at=line.indexOf('=');
 return at<0?[line.trim(),'']:[line.slice(0,at).trim(),line.slice(at+1).trim()]
}
function termIssue(source,target){
 if(!source)return [0,'请填写原词'];
 if(!target)return [1,'请填写译词'];
 if(source.includes('='))return [0,'原词不能包含等号'];
 if(source.length>80&&[...source].length>80)return [0,'原词最多 80 字'];
 if(target.length>120&&[...target].length>120)return [1,'译词最多 120 字'];
 const invalid=/[\p{C}\p{Z}]/u;
 if(invalid.test(source.replaceAll(' ','')))return [0,'请移除特殊空白或控制字符'];
 if(invalid.test(target.replaceAll(' ','')))return [1,'请移除特殊空白或控制字符']
}
function termsValid(){
 const text=cfg.terms;
 if(termCheck?.text===text&&termCheck.locale===locale)return termCheck.valid;
 const seen=new Set(),lines=text.split('\n');
 let error='';
 for(let i=0;i<lines.length;i++){
  const line=lines[i];if(!line.trim())continue;
  const [source,target]=termParts(line);
  const key=source.toLowerCase();
  if(termIssue(source,target)||seen.has(key)){
   error=tr('第 {n} 行格式或长度有误，或原词重复。').replace('{n}',i+1);break
  }
  seen.add(key)
 }
 $('#termStatus').textContent=error||tr('已填写 {n} 条').replace('{n}',seen.size);
 $('#termStatus').classList.toggle('invalid',!!error);
 $('#terms').setAttribute('aria-invalid',!!error);
 termCheck={text,locale,valid:!error};
 return !error
}
function flushTerms(){
 if(!termTimer)return;
 clearTimeout(termTimer);termTimer=0;termsValid();
 const [from,to]=bookKey.split('-');
 postPanel({kind:'config',config:{...cfg,from,to}})
}
function editTerms(input){
 const text=input.value;
 if(text.length>termLimit/3&&termEncoder.encode(text).length>termLimit){
  input.value=cfg.terms;notice(tr('词典超过 8 MiB，已保留原内容。'));return
 }
 cfg.terms=text;pending();
 clearTimeout(termTimer);
 termTimer=setTimeout(flushTerms,180);
 if(text.length<=8192)flushTerms()
}
// Chunk only the glossary, and leave the normal IPC message limit in place.
// A complete buffer can be reused without resending it on every slider change.
function postPanel(message){
 const ipc=window.ipc;
 if(!ipc)return;
 const text=message.config?.terms;
 if(text?.length>8192){
  if(bufferedTerms?.text!==text){
   const revision=++termRevision;
   let offset=0;
   for(let start=0;start<text.length;){
    let end=Math.min(start+12000,text.length);
    if(end<text.length&&/[\uD800-\uDBFF]/.test(text[end-1]))end--;
    const part=text.slice(start,end);
    ipc.postMessage(JSON.stringify({kind:'termChunk',revision,offset,text:part}));
    offset+=termEncoder.encode(part).length;
    start=end
   }
   bufferedTerms={text,ref:{revision,bytes:offset}}
  }
  message={...message,config:{...message.config,terms:bufferedTerms.ref}}
 }
 ipc.postMessage(JSON.stringify(message))
}
function focusDevice(){
 chooseTab('engine');section('audio');
 $('#devicePanel').scrollIntoView({block:'nearest'});
 modelInput(cfg.source==='mic'?'micDevice':'systemDevice').focus()
}
function initHardware(){
 $('#setupDetails').onclick=()=>openSetup();
 $('#checkAll').onclick=()=>inspectMachine();
 for(const b of all('[data-help]'))b.onclick=()=>command('setupHelp',{page:b.dataset.help});
 $('#refreshMachine').onclick=$('#refreshDevices').onclick=inspectMachine;
 $('#pickDevice').onclick=focusDevice;
 $('#checkGPU').onclick=inspectMachine;
 $('#vkRemove').onclick=e=>confirmComponent('vulkanRemove',e.currentTarget);
 $('#amdRemove').onclick=e=>confirmComponent('amdRemove',e.currentTarget);
 $('#removeAsr').onclick=e=>confirmComponent('asrRemove',e.currentTarget);
 $('#amdDriver').onclick=()=>command('setupHelp',{page:'amdDriver'});
 $('#cudaFolder').onclick=()=>taskStart('gpuInstall','folder');
 $('#cudaZip').onclick=()=>taskStart('gpuInstall','zip');
 $('#upgradeModel').onclick=()=>{
  const next=recommendation()?.next;
  if(next&&!running)taskStart('prepare',next)
 };
 $('#recommend').onclick=()=>{
  const rec=recommendation();
  if(!rec||!inventory[rec.mode]?.ready)return;
  Object.assign(cfg,{asr:'local',maskedAsr:false,separateOverlap:false,mode:rec.mode,accelerator:rec.accelerator,threads:rec.threads,beam:1});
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
   const label=item?speechStatus(id,item)+' · '+modelSize(item.size):'';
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
 picker.value=cfg.mode;studio.homeControls();
}
function setupModelOptions(){
 populateModels()
}
let offlineBannerTimer=0,offlineBannerKey='';
function clearOfflineBannerTimer(){if(offlineBannerTimer){clearTimeout(offlineBannerTimer);offlineBannerTimer=0}}
function triggerOfflineBanner(force=false){
 const box=$('#offlineModel');
 if(cfg.service!=='local'||machine?.arch==='x86'){clearOfflineBannerTimer();offlineBannerKey='';box.hidden=true;return}
 const key=direction()+'|'+neededModel()+'|'+cfg.asr;
 if(!force&&key===offlineBannerKey)return;
 offlineBannerKey=key;
 box.hidden=false;
 clearOfflineBannerTimer();
 offlineBannerTimer=setTimeout(()=>{box.hidden=true;offlineBannerTimer=0},5000)
}
function describeModel(){
 const local=cfg.asr==='local',offline=cfg.service==='local',folder=cfg.mode==='folder';
 const spec=inventory[cfg.mode], size=spec?modelSize(spec.size):'';
 const pendingScan=!folder&&lookingForModel(spec);
 const status=folder?tr(cfg.modelDir?'已选择':'请选择目录'):pendingScan?tr('正在查找本地模型…'):cfg.mode==='tiny'&&spec?.ready?tr('内置 · 低占用'):speechStatus(cfg.mode,spec);
 const asr=asrLabel(cfg);
 const ext=extensionAsr(cfg.asr);
 $('#extension').hidden=!ext;
 $('#extHelp').hidden=!ext;
 $('#asrLocalHelp').hidden=!local||maskedMode(cfg);
 $('#asrRemoteHelp').hidden=local||ext;
 $('#asrTipHelp').hidden=!local||maskedMode(cfg);
 $('#geminiAsrHelp').hidden=cfg.asr!=='geminiAsr';
 $('#asrAdvice').hidden=true;
 $('#textAdvice').hidden=true;
 modelInput('hfModel').parentElement.hidden=cfg.asr!=='hf';
 modelInput('whisperModel').parentElement.hidden=cfg.asr==='hf';
 $('[data-bool=simulFaster]').hidden=cfg.asr!=='simul';
 const context=$('[data-bool=asrContext]');
 context.disabled=maskedMode(cfg)||['hf','simul','geminiAsr'].includes(cfg.asr);
 context.setAttribute('aria-pressed',!context.disabled&&cfg.asrContext);
 updateGeminiInheritance();
 modelInput('keywords').disabled=maskedMode(cfg)||cfg.asr==='hf';
 const withKey=['gpt','gemini','custom'].includes(cfg.service);
 $('#keyHelpText').hidden=$('#securityNote').hidden=!withKey;
 $('#offlineText').hidden=!offline||machine?.arch==='x86';
 $('#ollamaHint').hidden=cfg.service!=='ollama';
 $('#retryOptions').hidden=!cfg.retry;
 $('#openAiParams').hidden=!['gpt','custom','ollama'].includes(cfg.service);
 const svc=serviceNames[cfg.service];
 $('#modeHint').textContent=(local?asr+' · '+(cfg.multiSpeaker?tr('多人实时识别'):status):asr||tr('选择接口模型'))+' ›';
 $('#modeHint').title=tr('模型设置 · ')+asr;
 $('#modelShortcut small').textContent=asr;
 $('#serviceShortcut small').textContent=svc;
 $('#asrTag').textContent=ext?'CPU':local?(cpuEdition()?machine.arch+' CPU':'CPU · INT8'):cfg.asr==='api'?'OpenAI':cfg.asr==='geminiAsr'?'Gemini':tr('自定义接口');
 $('#route').textContent=lang[cfg.from]+(cfg.service==='off'?'':' → '+lang[cfg.to]);
 $('#localModel').hidden=!local;
 $('#compute').hidden=!local||maskedMode(cfg);
 $('#localPath').hidden=!folder||maskedMode(cfg);
 $('#modelPath').textContent=cfg.modelDir||tr('选择包含 model.bin 的目录');
 $('#localState').textContent=status+(size?' · '+size:'');
 $('#prepareModel').disabled=busy||moving||pendingScan;
 $('#prepareModel').textContent=folder?tr('试载模型'):pendingScan?tr('正在查找'):cfg.mode==='tiny'||spec?.ready?tr('校验并试载'):spec?.partial?tr('继续下载并试载'):tr('下载并试载');
 const alternative=installedAlternative(),switchModel=$('#useInstalled');
 switchModel.hidden=!alternative||running;
 switchModel.disabled=busy||moving;
 if(alternative)switchModel.textContent=tr('改用已安装的 {model}').replace('{model}',modelNames[alternative]);
 $('#api').hidden=cfg.asr!=='api';
 $('#geminiAsr').hidden=cfg.asr!=='geminiAsr';
 $('#remoteRequests').hidden=!['api','geminiAsr','speech'].includes(cfg.asr);
 const serial=['api','speech'].includes(cfg.asr)&&cfg.asrContext;
 const parallel=modelInput('asrParallel');
 if(serial||parallel.disabled)parallel.value=serial?1:cfg.asrParallel;
 parallel.disabled=serial;
 $('#serialAsr').hidden=!serial;
 $('#translationConcurrency').hidden=cfg.service==='ollama';
 $('#translationConcurrencyHelp').hidden=cfg.service==='ollama';
 $('#speech').hidden=cfg.asr!=='speech';
 $('#asrNote').textContent=ext?tr('语音在本机处理，首次使用请安装扩展。'):local?(folder?tr('只支持 Faster-Whisper 的 CTranslate2 格式。'):cfg.mode.endsWith('.en')?tr('英语专用。原文请选择英语或自动检测。'):cfg.mode==='turbo'&&!directPair()?tr('适合多语转写。非英语原文请搭配其他翻译服务。'):cfg.mode==='tiny'?tr('在本机处理语音，适合低负载运行。'):(spec?.size>1e9?tr('模型较大，CPU 实时识别可能较慢。'):'')+(spec?.size>1e9?'\n':'')+(spec?.ready?tr('校验失败时会从 Hugging Face 重新下载文件。'):tr("从 Hugging Face 下载，安装后可离线识别。"))):tr('语音片段会发送到所选转写接口。获取列表只请求模型名称。');
 if(maskedMode(cfg))$('#asrNote').textContent=tr('重叠发言识别使用 CPU（INT8）。Whisper 的加速与测速设置暂不生效。');
 for(const id of ['ollama','gpt','gemini','custom'])$('#'+id).hidden=cfg.service!==id;
 $('#localServers').hidden=cfg.service!=='custom';
 if(cfg.service==='ollama'){
  $('#ollamaHint').textContent=cfg.historySize>0
   ?tr('自动清除思考标签，参考前 {n} 句。').replace('{n}',cfg.historySize)
   :tr('自动清除思考标签，不引用上文。')
 }
 $('#offlineName').textContent=directPair()?tr('离线直译')+' · '+translationName(direction()):cfg.from==='auto'?tr('自动检测'):cfg.to==='en'?tr('Whisper → 英语'):'Whisper → OPUS-MT';
 $('#offlineText').textContent=directPair()?tr('本地直译，使用当前方向的词典。'):cfg.from==='auto'?tr('按识别语言选用对应模型，日中互译不经英语。'):cfg.to==='zh'?tr('此方向使用英语中转。'):tr('由多语种 Whisper 在本机翻译。');
 triggerOfflineBanner(false);
 $('#advancedTranslation').hidden=offline||cfg.service==='off';
 $('#geminiK').hidden=cfg.service!=='gemini';
 $('#legacyGemini').hidden=!legacyGemini();
 modelInput('geminiKey').disabled=legacyGemini();
 $('#serviceNote').textContent=offline?(!local?tr('请为接口识别选择支持离线直译的语言对。'):''):cfg.service==='ollama'?tr("本机 Ollama 默认地址为 127.0.0.1:11434，无需密钥。"):cfg.service==='off'?tr('只显示识别原文，不调用翻译服务。'):tr("文本和所选上下文会发送至翻译服务，可能计费。可手动填写模型 ID。");
 $('#serviceNote').hidden=!$('#serviceNote').textContent;
 updateControls();
}
const DEFAULT_GEMINI_ENDPOINT='https://generativelanguage.googleapis.com/v1beta';
function normalizeBaseUrl(value,kind='custom'){
 let base=(value||'').trim().replace(/\/+$/,'');
 if(!base)return '';
 if(kind==='gemini'){
  base=base.replace(/\/openai(?:\/(?:chat\/completions|completions|responses|models))?$/i,'');
  base=base.replace(/\/models(?:\/[^/]+(?::[a-zA-Z]+)?)?$/i,'');
  try{
   const u=new URL(base);
   if(u.hostname==='generativelanguage.googleapis.com'&&(!u.pathname||u.pathname==='/'))base=base.replace(/\/+$/,'')+'/v1beta';
  }catch{}
 }else{
  base=base.replace(/\/(?:chat\/completions|completions|responses|audio\/transcriptions|audio\/translations|models)$/i,'');
 }
 return base.replace(/\/+$/,'')
}
// Never redirect an existing relay credential to a different provider.
function legacyGemini(){
 const url=(cfg.geminiEndpoint||'').trim().replace(/\/+$/,'');
 return !!url&&url!==DEFAULT_GEMINI_ENDPOINT
}
$('#useGoogle').onclick=()=>{
 if(!legacyGemini())return;
 clearList('gemini');
 cfg.geminiEndpoint='';
 cfg.geminiKey='';
 editedKeys.add('geminiKey');
 modelInput('geminiKey').value='';
 commit();
 modelInput('geminiKey').focus()
};
function canonicalEndpoint(field,value){
 const kind=field==='geminiEndpoint'?'gemini':field==='speechEndpoint'?'speech':'custom';
 const clean=normalizeBaseUrl(value,kind);
 if(field==='geminiEndpoint'&&!clean)return DEFAULT_GEMINI_ENDPOINT;
 return clean
}
function validBase(value,kind='custom'){
 try{
  const base=normalizeBaseUrl(value,kind),u=new URL(base);
  return !/[\\\s?#@]/.test(base)&&/^https?:\/\//i.test(base)&&!!u.hostname&&u.port!=='0'&&!u.username&&!u.password&&(u.protocol==='https:'||['127.0.0.1','localhost','[::1]'].includes(u.hostname))
 }catch{return false}
}
const builtinEndpoints={
 custom:[
  {name:'DeepSeek',url:'https://api.deepseek.com/v1',quick:true},
  {name:'OpenRouter',url:'https://openrouter.ai/api/v1',quick:true},
  {name:'Ollama',url:'http://127.0.0.1:11434/v1',quick:true},
  {name:'LM Studio',url:'http://127.0.0.1:1234/v1',quick:true},
  {name:'硅基流动',url:'https://api.siliconflow.cn/v1'},
  {name:'通义千问',url:'https://dashscope.aliyuncs.com/compatible-mode/v1'},
  {name:'智谱 GLM',url:'https://open.bigmodel.cn/api/paas/v4'},
  {name:'豆包 Ark',url:'https://ark.cn-beijing.volces.com/api/v3'},
  {name:'Groq',url:'https://api.groq.com/openai/v1'},
  {name:'Moonshot',url:'https://api.moonshot.cn/v1'}
 ],
 speech:[
  {name:'本机 Whisper',url:'http://127.0.0.1:8000/v1',quick:true},
  {name:'SenseVoice 本地',url:'http://127.0.0.1:50000/v1',quick:true},
  {name:'Groq',url:'https://api.groq.com/openai/v1',quick:true},
  {name:'硅基流动',url:'https://api.siliconflow.cn/v1'},
  {name:'Whisper.cpp',url:'http://127.0.0.1:8080/v1'},
  {name:'OpenAI',url:'https://api.openai.com/v1'}
 ],
 gemini:[
  {name:'官方默认',url:'https://generativelanguage.googleapis.com/v1beta',quick:true}
 ]
};
const endpointFieldFor=kind=>({custom:'endpoint',speech:'speechEndpoint',gemini:'geminiEndpoint'})[kind];
const endpointModelFor=kind=>({custom:'customModel',speech:'speechModel',gemini:'geminiModel'})[kind];
function applyEndpoint(kind,url){
 const field=endpointFieldFor(kind),modelKey=endpointModelFor(kind);
 const clean=normalizeBaseUrl(url,kind);
 if(!field||!clean)return;
 resetEndpoint(field,clean);
 if(cfg[field]!==clean&&kind!=='gemini')cfg[modelKey]='';
 cfg[field]=clean;commit()
}
function renderEndpointQuick(){
 for(const box of all('[data-endpoint-quick]')){
  const kind=box.dataset.endpointQuick,field=endpointFieldFor(kind);
  const current=canonicalEndpoint(field,cfg[field]||'');
  const savedList=(cfg.endpointPresets||[]).filter(x=>x.kind===kind||(kind==='custom'&&x.kind==='gemini')).slice(0,2);
  const quickBuiltin=(builtinEndpoints[kind]||[]).filter(x=>x.quick);
  const combined=[...savedList,...quickBuiltin.filter(b=>!savedList.some(s=>s.url===b.url))];
  box.replaceChildren(...combined.map(item=>{
   const b=document.createElement('button');
   b.type='button';b.textContent=tr(item.name);b.title=item.url;
   b.setAttribute('aria-pressed',String(current===canonicalEndpoint(field,item.url)));
   b.onclick=()=>applyEndpoint(kind,item.url);
   return b
  }))
 }
}
const modelMenus=new Map();
function clearList(id){
 modelMenus.get(id)?.reset();
 if(contextToken?.task===id)contextToken=null;
 if(id==='gemini'&&cfg.inheritGeminiKey&&!saved('geminiAsrKey'))clearList('geminiAsr');
 if(id==='gpt'&&cfg.inheritKey&&!saved('asrKey'))clearList('asr')
}
function resetEndpoint(k,value){
 if(k==='geminiEndpoint'?canonicalEndpoint(k,value)===canonicalEndpoint(k,cfg[k]):value===cfg[k])return;
 const id={endpoint:'custom',speechEndpoint:'speech',cqUrl:'cq',geminiEndpoint:'gemini',geminiAsrEndpoint:'geminiAsr'}[k],key=id==='cq'?'cqToken':id+'Key';
 clearList(id);
 if(cfg[key]!==''){
  cfg[key]='';modelInput(key).value='';editedKeys.add(key);keys();notice(tr('地址已改变，原密钥已清除'))
 }
}
let streamState=null;
const streamChanges=['streamInstall','streamUpdate','streamReset','streamRemove'];
function renderStreams(){
 const data=streamState;
 $('#streamStop').hidden=!running;
 $('#streamStatus').textContent=tr(!data?'待检测':data.damaged?'待修复':!data.deno?'待安装':data.available?'可更新':'已安装');
 $('#ytVersion').textContent=!data?tr('待检测'):data.damaged?tr('直播组件校验失败，请修复组件或恢复内置版'):
  [tr(data.external?'独立版':'内置版')+' '+data.current,data.latest?tr('最新稳定版')+' '+data.latest:''].filter(Boolean).join(' · ');
 $('#streamSize').textContent=data?.size?modelSize(data.size):'';
 $('#ytTools').textContent=!data?tr('待检测'):data.deno?[tr(data.bundled?'内置版':'独立版'),'Deno '+data.deno,'EJS '+data.ejs].join(' · '):tr('请修复 YouTube 组件');
 for(const button of all('[data-stream]')){
  const id=button.dataset.stream;
  button.disabled=busy||(running&&streamChanges.includes(id));
  if(id==='streamRemove'||id==='streamReset'){
   button.hidden=id==='streamRemove'?(!data?.deno||data.bundled||data.external):!(data?.external||data?.damaged);
   button.textContent=tr(id==='streamRemove'?'移除独立组件':data?.external?'移除独立版并恢复内置版':'恢复内置版')
  }
  if(id==='streamInstall')button.hidden=!data||!!data.deno;
  if(id==='streamUpdate'){
   const upToDate=!!data?.latest&&!data.available;
   button.disabled||=!data?.available;
   button.textContent=tr(upToDate?'已是最新':'一键更新')
  }
 }
}
for(const button of all('[data-stream]'))button.onclick=()=>{
 const id=button.dataset.stream;
 if(componentQuestions[id])return confirmComponent(id,button);
 taskStart(id)
};
$('#streamShortcut').onclick=()=>{chooseTab('engine');section('streams')};

const modelJobs=['streamInstall','streamUpdate','downloadModel','prepare','prepareTranslation','asrInstall'];
let feedbackTimer=0,errorToastTimer=0,moveErrorTimer=0;
function clearFeedbackTimer(){if(feedbackTimer){clearTimeout(feedbackTimer);feedbackTimer=0}}
function hideModelFeedback(){clearFeedbackTimer();$('#modelFeedback').hidden=true}
function scheduleFeedbackDismiss(){
 clearFeedbackTimer();
 feedbackTimer=setTimeout(()=>{$('#modelFeedback').hidden=true;feedbackTimer=0},10000)
}
function clearErrorToast(restoreStatus=false){
 if(errorToastTimer){clearTimeout(errorToastTimer);errorToastTimer=0}
 $('#errorToast').hidden=true;
 if(restoreStatus){
  $('.status').classList.remove('error');
  $('#dismissStatus').hidden=true;
  $('#message').textContent=running?tr('正在识别'):tr('就绪');
  if(!running&&lastState.error)lastState={running:false,text:tr('就绪'),error:false}
 }
}
function showErrorAlert(text){
 const message=tr(text);
 $('.status').classList.add('error');
 $('#dismissStatus').hidden=false;
 const fb=$('#modelFeedback');
 const sameVisible=!fb.hidden&&fb.classList.contains('failed')&&fb.querySelector('span').textContent===message&&fb.offsetWidth>0;
 if(!sameVisible){
  $('#errorToastText').textContent=message;
  $('#errorToast').hidden=false;
 }
 if(errorToastTimer)clearTimeout(errorToastTimer);
 errorToastTimer=setTimeout(()=>clearErrorToast(true),10000)
}
function renderTask(msg,current){
 const model=modelJobs.includes(current);
 const box=$('#modelFeedback'),meter=box.querySelector('progress');
 const bytes=msg.received,total=msg.total;
 const measured=Number.isSafeInteger(bytes)&&Number.isSafeInteger(total)&&total>0&&bytes>=0&&bytes<=total;
 const pct=/\b(\d{1,3})%/.exec(msg.text||'');
 const value=measured?Math.floor(100*bytes/total):pct?Math.min(100,Number(pct[1])):null;
 const id=msg.target||contextToken?.mode||contextToken?.pair;
 const label=modelNames[id]||(downloads.includes(id)?translationName(id):'');
 let text=tr(msg.text||'正在准备…');
 if(measured&&busy&&msg.text?.startsWith('下载 ')){
  const amount=n=>(n/1e6).toFixed(1);
  text=tr(bytes===total?'正在校验':'正在下载')+' · '+value+'% · '+amount(bytes)+' / '+amount(total)+' MB'
 }
 if(measured&&busy&&current?.startsWith('stream')&&msg.text?.startsWith('下载 '))text=msg.text.split(' ')[1]+' · '+text;
 if(label&&!text.includes(id))text=label+' · '+text;
 box.hidden=!busy&&msg.text==='已取消';
 box.classList.toggle('failed',!!msg.error);
 box.querySelector('span').textContent=text;
 meter.hidden=!busy||(!model&&value===null);
 if(value===null||!busy)meter.removeAttribute('value');
 else meter.value=value;
 $('#cancelTask').hidden=!busy;
 $('#closeFeedback').hidden=busy||box.hidden;
 $('#modelLog').hidden=!model||box.hidden;
 if(!busy&&msg.error&&!box.hidden)scheduleFeedbackDismiss();
 else clearFeedbackTimer();
}
function taskState(msg){
 const alreadyBusy=busy;
 busy=msg.busy;
 const current=msg.task||contextToken?.task;
 lastModelTask=busy?{task:current,target:msg.target||contextToken?.mode||contextToken?.pair,msg}:null;
 if(msg.streamTools)streamState=msg.streamTools;
 if(current==='ollama'&&!busy&&msg.error&&cfg.reuseLocal!==false&&machine?.ollamaLocal?.length){
  showDiskModels();
  msg={...msg,text:tr('连接 Ollama 失败。已列出磁盘上的模型，请确认服务已启动，并使用同一个模型目录。')}
 }
 const picker=modelMenus.get(current);
 let candidates;
 if(!busy&&picker&&!msg.error&&!msg.cancelled&&Array.isArray(msg.models)){
  if(contextToken?.task===current&&contextToken.token===msg.token){
   candidates=[...new Set(msg.models.filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim()))];
   const text=candidates.length?tr('已获取 {count} 个模型，可在模型框中搜索或输入 ID。').replace('{count}',candidates.length):tr('未找到可用模型，请手动输入模型 ID。');
   renderTask({...msg,text},current)
  }else $('#modelFeedback').hidden=true
 }else if(current==='revise')revisionState(msg);
 else if(current!=='streamInfo'||msg.error)renderTask(msg,current);
 if(busy&&alreadyBusy)return;
 benchmarking=busy&&[...streamChanges,'downloadModel','asrInstall','benchmark','gpuInstall','amdInstall','vulkanInstall','vulkanRemove','amdRemove','asrRemove','coreRepair','prepareTranslation','removeTranslation'].includes(current);
 if(!busy&&['gpuInstall','amdInstall','vulkanInstall','vulkanRemove','amdRemove','asrRemove','coreRepair','asrInstall'].includes(current))inspectMachine();
 if(!running)$('#start').disabled=moving||benchmarking;
 if(!busy&&['amdRemove','vulkanRemove'].includes(current)&&!msg.error&&!msg.cancelled&&current===cfg.accelerator+'Remove'){cfg.accelerator='auto';commit()}
 if(msg.benchmark)cfg.lastBenchmark=msg.benchmark;
 if(msg.benchmarks)cfg.benchmarks=msg.benchmarks;
 if(!busy&&!msg.error&&!msg.cancelled&&msg.text!=='已取消'&&contextToken?.task==='prepare'&&contextToken.candidate&&msg.token===contextToken.token&&cfg.asr==='local'&&!running&&contextToken.original===cfg.mode){
  Object.assign(cfg,{mode:contextToken.candidate,accelerator:'auto',threads:0,beam:1});commit()
 }
 for(const b of all('[data-fetch], #models [data-folder], #services [data-folder], #modelLocation [data-folder]'))b.disabled=busy;
 $('#vkInstall').disabled=busy||running||probing||!!machine?.gpu?.coreMissing?.length;
 $('#vkRemove').disabled=$('#amdRemove').disabled=$('#removeAsr').disabled=busy||running||probing;
 $('#amdInstall').disabled=busy||running||probing||!!machine?.gpu?.coreMissing?.length;
 $('#installAsr').disabled=cpuEdition()||busy||running;
 $('#loadFormats').disabled=busy;
 if(!busy&&msg.formats&&msg.token===contextToken?.token&&cfg.url===contextToken?.url){
   const list=$('#formatList');
   fillMenu(list,[new Option(tr('选择音频格式'),''),...Object.entries(msg.formats).map(([v,label])=>new Option(label,v))]);
   list.hidden=false;list.focus()
 }
 if(current==='summarize'){
  for(const id of ['summaryTopic','summaryStyle','summarySkill','summaryTerms'])$('#'+id).disabled=busy;
  if(!busy)hint();
 }
 if(current==='summarize'&&!busy&&contextToken?.name===sessions.value){
  $('#summarizeNow').disabled=false;
  if(msg.error){
   $('#summaryHint').hidden=false;$('#summaryHint').classList.add('failed');
   $('#summaryHint').textContent=tr(msg.text||'摘要生成失败');
  }else if(msg.summary){
   $('#summaryHint').hidden=true;$('#summaryHint').classList.remove('failed');
   $('#summaryText').textContent=msg.summary;
   $('#summaryResult').hidden=false;
  }
 }
 if(candidates?.length)picker.update(candidates);
 if(!busy)contextToken=null;
 updateControls()
}
function modelFeedback(text){
 const box=$('#modelFeedback');box.hidden=false;box.classList.add('failed');
 box.querySelector('span').textContent=text;$('#cancelTask').hidden=true;
 $('#closeFeedback').hidden=false;
 $('#modelLog').hidden=true;box.querySelector('progress').hidden=true;
 scheduleFeedbackDismiss();
 notice(text);
}
function taskStart(task,candidate=null,extra={}){
 if(moving)return notice('请等待目录迁移完成');
 if(busy)return;
 const address=task==='speech'?'speechEndpoint':task==='custom'?'endpoint':task==='ollama'?'ollamaEndpoint':'';
 if(address){
  const kind=task==='speech'?'speech':'custom';
  if(task==='ollama'&&!cfg.ollamaEndpoint.trim())cfg.ollamaEndpoint='http://127.0.0.1:11434/v1';
  const cleaned=normalizeBaseUrl(cfg[address],kind);
  if(cleaned&&cleaned!==cfg[address]){cfg[address]=cleaned;modelInput(address).value=cleaned;send('config',true)}
  if(!validBase(cfg[address],kind)){modelInput(address).focus();return modelFeedback(tr('请填写 HTTPS 或本机 HTTP 基础地址'))}
 }
 if(task==='geminiAsr'&&!checkGeminiAsr())return;
 if(task==='gemini'&&legacyGemini()){
  $('#useGoogle').focus();return modelFeedback(tr('请先处理旧版 Gemini 地址'))
 }
 if(['gpt','gemini','asr'].includes(task)&&!saved(task+'Key')&&!(task==='asr'&&cfg.inheritKey&&saved('gptKey'))){modelInput(task+'Key').focus();return modelFeedback(tr('请先填写密钥'))}
 if((task==='benchmark'||task==='prepare')&&cfg.mode!=='folder'&&lookingForModel(inventory[candidate||cfg.mode]))return modelFeedback(tr('正在查找本地模型…'));
 if(task==='benchmark'&&inventory[cfg.mode]?.ready===false)return modelFeedback(tr('请下载并试载模型后再测试'));
 if(!candidate&&(task==='prepare'||task==='benchmark')&&cfg.mode==='folder'&&!cfg.modelDir)return modelFeedback(tr('请先选择识别模型目录'));
 contextToken={task,token:++token,candidate,original:cfg.mode,...extra};
 if(task==='formats')contextToken.url=cfg.url;
 taskState({busy:true,text:tr(task==='summarize'?'正在生成 AI 重点摘要…':'正在准备…')});
 command('modelTask',{...contextToken,config:cfg});
 if(task!=='revise'&&task!=='streamInfo'&&task!=='summarize'&&!modelMenus.has(task))$('#modelFeedback').scrollIntoView({block:'nearest'});
}
function applyPack(){
}
function initModels(){
 function restoreParams(keys){for(const k of keys)cfg[k]=modelDefaults[k];commit()}
 $('#resetAsr').onclick=()=>{restoreParams(ASR_PARAM_KEYS);syncActiveAsrPreset();send('config',true)};
 $('#resetOnline').onclick=()=>restoreParams(['instruction','historySize','timeout','translationParallel','temperature','topP','topK','retry','retryLimit','jsonResult','cacheKey','reasoning','verbosity','serviceTier','extraBody','debugMode']);
 for(const b of all('[data-fetch]'))b.onclick=()=>taskStart(b.dataset.fetch);
 for(const b of all('[data-base]'))b.onclick=()=>{
  resetEndpoint('endpoint',b.dataset.base);
  if(cfg.endpoint!==b.dataset.base)cfg.customModel='';
  cfg.endpoint=b.dataset.base;commit()
 };
 $('#cancelTask').onclick=()=>command('modelCancel');
 $('#profileSelect').onchange=e=>{
  if(e.target.value)command('profile',{action:'load',name:e.target.value});
  else{leaveScene();studio.setProfile('',[]);commit()}
 };
 $('#saveProfile').onclick=()=>{
  $('#profileScene').checked=!!cfg.sceneBook;$('#profileEditor').hidden=false;$('#saveProfile').setAttribute('aria-expanded','true');$('#profileName').focus()
 };
 $('#cancelProfile').onclick=()=>{
  $('#profileEditor').hidden=true;$('#saveProfile').setAttribute('aria-expanded','false');$('#saveProfile').focus()
 };
 $('#confirmProfile').onclick=()=>{
  const name=$('#profileName').value.trim();
  if(!name)return $('#profileName').focus();
  if(Array.from($('#profileSelect').options).some(o=>o.value===name)||(cfg.asrPresets||[]).some(p=>p.name===name)){
   notice(tr('方案已存在，请换一个名字'));return
  }
  if(!schemeReady())return;
  flushTerms();
  command('profile',{action:'save',name,scene:$('#profileScene').checked,config:cfg})
 };
 $('#profileName').onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Enter'&&!e.ctrlKey)$('#confirmProfile').click();
  if(e.key==='Escape')$('#cancelProfile').click()
 };
}

const cfg={...modelDefaults,...appearance,replayAudio:true,useCorrections:true,promptLibrary:[],summaryChoice:'stream',summarySkill:'',auddKey:'',previewZoom:75,onboarded:true,reuseLocal:true,uiLanguage:'zh',uiTheme:'sky',endpointPresets:[],asrPresets:[],activeAsrPreset:'',proxyMode:"system",proxy:"http://127.0.0.1:7890",autoBackup:true,streamReconnect:true,useSession:false,keepDays:7,panelFade:0,tray:true,source:'system',url:'',file:'',mode:'tiny',from:'en',to:'zh',pace:'normal',asr:'local',service:'local',asrKey:'',asrModel:'whisper-1',geminiKey:'',geminiModel:'gemini-2.5-flash-lite',gptKey:'',gptModel:'gpt-4o-mini',customKey:'',endpoint:'http://127.0.0.1:11434/v1',customModel:''};
let linkedSchemes=new Set();
function schemeReady(){
 if(cfg.asr==='local'&&!maskedMode(cfg)&&cfg.mode==='folder'&&!cfg.modelDir){
  notice(tr('请先选择本地识别模型目录'));return false
 }
 return true
}
function removeScheme(name){
 command('profile',{action:'delete',name})
}
function syncSchemeChange(change){
 if(!change?.linked)return;
 const {action,previous,name}=change;
 const list=cfg.asrPresets||[],item=list.find(p=>p.name===previous);
 if(action==='delete'){
  cfg.asrPresets=list.filter(p=>p.name!==previous);
  if(cfg.activeAsrPreset===previous)cfg.activeAsrPreset=''
 }else if(action==='rename'){
  if(item)item.name=name;
  if(cfg.activeAsrPreset===previous)cfg.activeAsrPreset=name
 }else if(action==='update'&&item){
  Object.assign(item,snapshotAsrParams(name,item.lang))
 }
}
const ASR_PARAM_KEYS=['asrParallel','asrTimeout','threads','beam','keywords','asrContext','languageFilter','filterSymbols','filterEmoji','filterRepetition','filterChain'];
function snapshotAsrParams(name,langCode){
 const item={name,lang:langCode||''};
 for(const k of ASR_PARAM_KEYS)item[k]=cfg[k];
 return item
}
function applyAsrPresetData(item){
 for(const k of ASR_PARAM_KEYS)cfg[k]=item?.[k]??modelDefaults[k]
}
function syncActiveAsrPreset(){
 if(!cfg.activeAsrPreset||!Array.isArray(cfg.asrPresets))return;
 const idx=cfg.asrPresets.findIndex(p=>p.name===cfg.activeAsrPreset);
 if(idx<0)return;
 cfg.asrPresets[idx]=snapshotAsrParams(cfg.asrPresets[idx].name,cfg.asrPresets[idx].lang)
}
function autoSwitchAsrPreset(prevFrom,nextFrom){
 if(prevFrom===nextFrom||!Array.isArray(cfg.asrPresets)||!cfg.asrPresets.length)return;
 syncActiveAsrPreset();
 const current=cfg.asrPresets.find(p=>p.name===cfg.activeAsrPreset);
 const matched=cfg.asrPresets.find(p=>p.lang===nextFrom);
 if(matched){
  if(cfg.activeAsrPreset!==matched.name){
   cfg.activeAsrPreset=matched.name;
   applyAsrPresetData(matched)
  }
 }else if(current&&current.lang&&current.lang!==nextFrom){
  cfg.activeAsrPreset='';
  applyAsrPresetData(null)
 }
}
let asrPresetStamp='';
function renderAsrPresets(){
 const list=Array.isArray(cfg.asrPresets)?cfg.asrPresets:[];
 const stamp=JSON.stringify([locale,list.map(p=>[p.name,p.lang]),cfg.activeAsrPreset]);
 if(stamp===asrPresetStamp)return;
 asrPresetStamp=stamp;
 const sel=$('#asrPresetSelect');
 const opts=[new Option(tr('默认识别参数'),'')];
 const rank=new Map(Array.from(linkedSchemes,(name,i)=>[name,i]));
 const ordered=[...list].sort((a,b)=>(rank.get(a.name)??Infinity)-(rank.get(b.name)??Infinity));
 for(const p of ordered){
  const tag=p.lang?(lang[p.lang]||p.lang):tr('不限语言');
  opts.push(new Option(p.name+' · '+tag,p.name))
 }
 fillMenu(sel,opts);
 const valid=list.some(p=>p.name===cfg.activeAsrPreset);
 sel.value=valid?cfg.activeAsrPreset:'';
 $('#deleteAsrPreset').hidden=!valid;
 const langSel=$('#asrPresetLang');
 const prevLang=langSel.value;
 fillMenu(langSel,[new Option(tr('不限语言（手动切换）'),''),...Object.entries(sources()).map(([k,v])=>new Option(v,k))]);
 langSel.value=prevLang||cfg.from||''
}
const serviceNames=localized({local:'本地离线',ollama:'本地大模型 (Ollama)',gpt:'OpenAI',gemini:'Gemini',custom:'自定义接口',off:'仅转写'});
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
// Scope the shorter lists to the translation workspace. Keep old routes and
// their dictionaries intact until the user actually chooses another language.
const homeLanguages=['ja','ko','en','zh'];
function homeLanguageMenu(key,allowed){
 const field=modelInput(key),current=cfg[key];
 const codes=homeLanguages.filter(code=>!allowed||allowed[code]);
 const legacy=!codes.includes(current)&&Object.hasOwn(lang,current);
 const stamp=[locale,...codes,legacy?current:''].join(',');
 if(field.dataset.list===stamp)return;
 selectOptions(field,Object.fromEntries(codes.map(code=>[code,lang[code]])));
 if(legacy){
  const option=new Option(key==='from'&&current==='yue'?tr('粤语'):lang[current],current);
  option.hidden=true;option.disabled=true;field.add(option)
 }
 field.dataset.list=stamp
}
const send=(kind,withConfig=false)=>{
 const msg=withConfig?{kind,config:cfg}:{kind};
 if(kind==='start'||kind==='switch')msg.record=recording.request();
 postPanel(msg)
};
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
 $('#songKeyHint').hidden=!cfg.songLookup||cfg.songProvider!=='audd'||saved('auddKey');
 for(const el of keyInputs){
  const k=el.dataset.key;
  el.placeholder=cfg[k]===null?tr('已保存 · 输入可替换'):tr(el.dataset.hint);
  el.previousElementSibling.hidden=!saved(k);
 }
}
let show=false,running=false,latest=null,tab='main',active=null;
// The shortcut and the settings page share one saved address and mode.
const proxyQuick=$('#proxyQuick'),proxyMenu=$('#proxyMenu'),proxyAddress=modelInput('proxy');
const proxyModes=all('[data-proxy-mode]');
let proxyEditing=false;
function validProxy(value){
 const match=/^(?:https?|socks4a?|socks5h?):\/\/([^\s\\/?#@]+):(\d+)\/?$/i.exec(value);
 if(!match||!Number(match[2])||Number(match[2])>65535)return false;
 try{
  const url=new URL(value);
  return !!url.hostname&&(/^\[[\da-f:.]+\]$/i.test(match[1])||!match[1].includes(':'))
 }catch{return false}
}
function showProxyError(error){
 $('#proxyError').hidden=!error;
 proxyAddress.setAttribute('aria-invalid',String(error))
}
function saveProxyAddress(){
 const value=proxyAddress.value.trim();
 if(!validProxy(value)){showProxyError(true);return false}
 proxyEditing=false;showProxyError(false);proxyAddress.value=value;
 if(cfg.proxy!==value){cfg.proxy=value;pending();send('config',true)}
 return true
}
proxyAddress.onchange=saveProxyAddress;
proxyAddress.onkeydown=e=>{
 if(e.key==='Enter'){e.preventDefault();saveProxyAddress()}
 if(e.key==='Escape'){
  e.preventDefault();proxyEditing=false;proxyAddress.value=cfg.proxy;showProxyError(false);
  proxyAddress.blur()
 }
};
function renderProxy(changed){
 const mode=cfg.proxyMode;
 const label=tr({system:'系统',direct:'直连',manual:'手动'}[mode]||'系统');
 $('#proxyStatus').textContent=label;
 $('#proxyRow').hidden=mode!=='manual';
 if(mode!=='manual')showProxyError(false);
 $('#proxyPending').hidden=!changed;
 proxyQuick.classList.toggle('pending',changed);
 proxyQuick.title=tr('网络代理')+' · '+label+(changed?' · '+$('#proxyPending').textContent:'');
 proxyQuick.setAttribute('aria-label',proxyQuick.title);
 for(const item of proxyModes)item.setAttribute('aria-pressed',String(item.dataset.proxyMode===mode))
}
function closeProxy(focus=false){
 proxyMenu.hidden=true;proxyQuick.setAttribute('aria-expanded','false');
 if(focus)proxyQuick.focus({preventScroll:true})
}
function openProxySettings(){
 closeProxy();chooseTab('engine');section('network');
 const target=cfg.proxyMode==='manual'?proxyAddress:$('[data-choice=proxyMode] [aria-pressed=true]');
 target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'})
}
function selectProxy(mode){
 if(mode!==cfg.proxyMode){
  if(mode!=='manual'&&proxyEditing){
   proxyEditing=false;proxyAddress.value=cfg.proxy
  }
  cfg.proxyMode=mode;commit()
 }
 if(mode==='manual'&&!validProxy(proxyAddress.value.trim())){
  openProxySettings();showProxyError(true)
 }
}
proxyQuick.onclick=()=>{
 if(!proxyMenu.hidden)return closeProxy();
 closeFinder();proxyMenu.hidden=false;proxyQuick.setAttribute('aria-expanded','true');
 proxyMenu.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
};
for(const item of proxyModes)item.onclick=()=>{closeProxy(true);selectProxy(item.dataset.proxyMode)};
$('#manageProxy').onclick=openProxySettings;
const proxyShortcut=$('.proxyShortcut');
document.addEventListener('pointerdown',e=>{
 if(!proxyMenu.hidden&&!proxyShortcut.contains(e.target))closeProxy()
});
proxyShortcut.addEventListener('focusout',e=>{
 if(!proxyShortcut.contains(e.relatedTarget))closeProxy()
});
proxyShortcut.addEventListener('keydown',e=>{
 if(proxyMenu.hidden)return;
 if(e.key==='Escape'){e.preventDefault();closeProxy(true);return}
 const buttons=Array.from(proxyMenu.querySelectorAll('button'));
 const i=buttons.indexOf(e.target);
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus()
 }
});
function pending(){
 const settings=[...Object.keys(modelDefaults),'modelCache','modelDir','useSession','streamReconnect','autoBackup','mode','asr','pace','from','to','service','source','url','file','asrModel','asrKey','gptKey','geminiKey','customKey','gptModel','geminiModel','customModel','endpoint'];
 const selectedGuide=c=>c?.promptLibrary?.find(g=>g.id===c.translationSkill)?.body||c?.translationSkill||'';
 const skillChanged=running&&active&&selectedGuide(cfg)!==selectedGuide(active);
 const proxyChanged=running&&active&&(cfg.proxyMode!==active.proxyMode||(cfg.proxyMode==='manual'&&cfg.proxy!==active.proxy));
 renderProxy(!!proxyChanged);
 $('#apply').hidden=!running||!active||(!proxyChanged&&!skillChanged&&!editedKeys.size&&!settings.some(k=>cfg[k]!==active[k]));
 $('#inUse').hidden=!running||!active;
 studio.profileStatus();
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
// The closed selector only needs the name. Keep size and state searchable
// in its menu, and visible in the detail row on older WebView2 versions.
function libraryOption(name,meta,id){
 const item=new Option(name+meta,id);
 if(richMenus){
  const detail=document.createElement('span');
  detail.className='optionMeta';detail.textContent=meta;
  item.replaceChildren(name,detail)
 }
 return item
}
const isProfilePicker=el=>el.id==='homeProfile'||el.id==='profileSelect'||el.id==='asrPresetSelect';
function fillMenu(input,items){
 if(richMenus)input.replaceChildren(menuButton(),...items);
 else input.replaceChildren(...items)
}
if(richMenus)for(const input of all('select'))input.prepend(menuButton());
// Editable model IDs keep free text and keyboard completion. The native
// datalist stays available on older engines without a top-layer popover.
// Search the current option list, including dynamically loaded devices and fonts.
// A miss must never turn into a subsequence match across unrelated fields.
// Quoted searches also work in narrow selectors without room for a toggle.
function searchQuery(value,exact=false,prose=false){
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().trim();
 const raw=norm(value),quoted=raw.match(/^(?:"(.+)"|“(.+)”|「(.+)」)$/);
 const query=quoted?quoted.slice(1).find(Boolean).trim():raw;
 exact=exact||!!quoted;
 const parts=exact?[query]:[...new Set(query.split(/\s+/))];
 const compact=s=>s.replace(/[\s_\-‐‑–—/]+/g,'');
 const latin=c=>!!c&&/[a-z0-9]/.test(c);
 function partScore(text,term){
  if(!term||text===term)return 0;
  if(exact&&!prose)return Infinity;
  const boundary=exact||/^[a-z]{1,2}$/.test(term);
  for(let pos=text.indexOf(term);pos>=0;pos=text.indexOf(term,pos+1)){
   const left=!latin(term[0])||!latin(text[pos-1]);
   const right=!latin(term.at(-1))||!latin(text[pos+term.length]);
   if(boundary&&(!left||!right))continue;
   if(!prose&&/^\d+$/.test(term)&&(/\d/.test(text[pos-1])||/\d/.test(text[pos+term.length])))continue;
   return !pos?1:left&&right?2:3
  }
  if(!exact&&term.length>=3&&!/^\d+$/.test(term)){
   const needle=compact(term);
   if(needle.length>=3&&compact(text).includes(needle))return 4
  }
  return Infinity
 }
 function score(fields){
  const texts=fields.map(norm);
  if(texts.includes(query))return 0;
  let rank=0;
  for(const term of parts){
   let best=Infinity;
   for(const text of texts)best=Math.min(best,partScore(text,term));
   if(!Number.isFinite(best))return Infinity;
   rank+=best
  }
  return rank+1
 }
 return {exact,score}
}
const textSearch=input=>searchQuery(input.value,input.dataset.match==='exact',true);
for(const toggle of all('button.exactSearch')){
 const input=document.getElementById(toggle.dataset.for);
 toggle.addEventListener('mousedown',e=>e.preventDefault());
 toggle.onclick=()=>{
  const exact=input.dataset.match!=='exact';
  input.dataset.match=exact?'exact':'fuzzy';toggle.setAttribute('aria-pressed',exact);
  input.focus({preventScroll:true});input.dispatchEvent(new Event('input',{bubbles:true}))
 }
}
function searchableMenus(){
 if(!('showPopover' in HTMLElement.prototype))return;
 const popup=document.createElement('div'),list=document.createElement('div'),inline=document.createElement('input');
 popup.id='choiceSearch';popup.className='suggestions';popup.popover='manual';
 list.id='choiceOptions';list.setAttribute('role','listbox');popup.append(list);
 inline.id='choiceInline';inline.type='text';inline.autocomplete='off';inline.spellcheck=false;inline.popover='manual';
 inline.setAttribute('role','combobox');inline.setAttribute('aria-controls','choiceOptions');
 inline.setAttribute('aria-autocomplete','list');inline.setAttribute('aria-expanded','false');
 document.body.append(popup,inline);
 let field=null,anchor=null,index=-1,actions=[],lastClosedField=null,lastClosedAt=0;
 function close(focus=false){
  if(!field)return;
  const target=field;field=null;anchor=null;
  target.classList.remove('choice-editing','choice-filtering');
  if(popup.matches(':popover-open'))popup.hidePopover();
  if(inline.matches(':popover-open'))inline.hidePopover();
  inline.setAttribute('aria-expanded','false');
  inline.removeAttribute('aria-activedescendant');
  if(focus)target.focus({preventScroll:true})
 }
 function select(value){
  const target=field;
  close(true);
  if(!Array.from(target.options).some(o=>o.value===value)){
   target.querySelector('option[data-user]')?.remove();
   const o=new Option(value,value);o.dataset.user='';target.add(o)
  }
  target.value=value;
  for(const name of ['input','change'])target.dispatchEvent(new Event(name,{bubbles:true}))
 }
 function focusRow(i,scroll=true){
  list.children[index]?.classList.remove('active');index=i;
  const active=list.children[index];
  if(!active||!actions.length)return;
  active.classList.add('active');inline.setAttribute('aria-activedescendant',active.id);
  if(scroll){
   const top=active.offsetTop,bottom=top+active.offsetHeight;
   if(top<list.scrollTop||active.offsetHeight>=list.clientHeight)list.scrollTop=top;
   else if(bottom>list.scrollTop+list.clientHeight)list.scrollTop=bottom-list.clientHeight
  }
 }
 function render(){
  if(!field)return;
  // Keep the actual selected text in place until a search starts.
  field.classList.toggle('choice-filtering',inline.value.length>0);
  const term=inline.value.trim(),key=field.dataset.key;
  const frag=document.createDocumentFragment();
  index=-1;actions=[];inline.removeAttribute('aria-activedescendant');
  function add(text,action,selected=false,font=''){
   const row=document.createElement('div');row.id='pick-'+actions.length;
   row.setAttribute('role','option');row.setAttribute('aria-selected',selected);
   row.append(text);if(font)row.style.fontFamily=font;
   row.onclick=action;frag.append(row);actions.push(action)
  }
  const options=Array.from(field.options).filter(o=>!o.disabled&&!o.hidden&&!o.closest('optgroup:disabled'));
  const editable=field.id==='formatList';
  const exact=document.querySelector('[data-exact="'+key+'"]');
  const range=({threads:[0,16],beam:[1,5]})[key];
  const numeric=range||exact;
  const number=Number(term);
  const valid=term&&Number.isFinite(number)&&(range?(Number.isInteger(number)&&number>=range[0]&&number<=range[1]):
    exact&&number>=+exact.min&&number<=+exact.max&&(exact.step==='any'||Number.isInteger(number)));
  const query=searchQuery(term);
  const id=term&&!query.exact&&new TextEncoder().encode(term).length<=256&&!/[\u0000-\u001f\u007f]/.test(term);
  const match=options.some(o=>o.value===term);
  if(!match&&((editable&&id)||valid)){
   const v=numeric?String(number):term;
   add(tr('自定义')+' · '+v,()=>select(v))
  }
  let selected=-1,matchedCount=0;
  const matches=[];
  for(const option of options){
   const paired=isProfilePicker(field)&&option.value&&(field.id!=='asrPresetSelect'||linkedSchemes.has(option.value));
   const content=paired?studio.schemeDescription(option.value,true,option.textContent):option.textContent;
   let rank=0;
   if(term){
    const fields=[option.textContent,option.dataset.native,option.dataset.shortName];
    if(!['translationSkill','summarySkill','summaryStyle','linkedGuide','systemDevice','micDevice','sessions','captureAppPid'].includes(key||field.id))
     fields.push(option.value);
    if(paired)fields.push(...Array.from(content.querySelectorAll('bdi'),node=>node.textContent));
    if(option.value==='speech'||option.value==='custom')fields.push('兼容接口','custom','api');
    rank=query.score(fields);
    if(!Number.isFinite(rank))continue
   }
   matches.push({option,content,rank})
  }
  if(term)matches.sort((a,b)=>a.rank-b.rank);
  for(const {option,content} of matches){
   if(option.selected)selected=actions.length;
   add(content,()=>select(option.value),option.selected,option.style.fontFamily);
   matchedCount++
  }
  if(id&&!match&&(['mode','whisperModel'].includes(key)||field.id==='speechManageSelect')){
   add(tr('转为自定义接口模型')+' · '+term,()=>{
    close();cfg.asr='speech';cfg.speechModel=term;commit();modelInput('speechEndpoint').focus()
   });
   if(['mode','whisperModel'].includes(key))add(tr('选择本机模型目录'),()=>{
    close();cfg.asr='local';cfg.mode='folder';commit();$('[data-folder=modelDir]').click()
   })
  }else if(id&&!matchedCount){
   if(key==='asr'){
    add(tr('转为自定义接口')+' · '+term,()=>{
     close();cfg.asr='speech';
     if(/^https?:\/\//i.test(term))cfg.speechEndpoint=term;else cfg.speechModel=term;
     commit();modelInput(/^https?:\/\//i.test(term)?'speechKey':'speechEndpoint').focus()
    })
   }else if(key==='service'||field.id==='pairManageSelect'||field.id==='directSelect'){
    add(tr('转为自定义接口')+' · '+term,()=>{
     close();cfg.service='custom';
     if(/^https?:\/\//i.test(term))cfg.endpoint=term;else cfg.customModel=term;
     commit();modelInput(/^https?:\/\//i.test(term)?'customKey':'endpoint').focus()
    })
   }else if(['fontA','fontB','reasoning','verbosity','serviceTier'].includes(key)){
    add(tr('自定义')+' · '+term,()=>select(term))
   }
  }
  if(actions.length)list.replaceChildren(frag);
  else list.textContent=tr('没有匹配项，请选择列表中的有效值');
  list.scrollTop=0;
  if(term&&actions.length)focusRow(0,false);else if(selected>=0)focusRow(selected,true)
 }
 function open(target,seed=''){
  close();
  // Read all layout metrics before mutating DOM/styles to avoid forced reflows.
  const host=target.closest('dialog[open]')||document.body;
  if(popup.parentNode!==host)host.append(popup,inline);
  const r=target.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const cs=getComputedStyle(target);
  const padL=parseFloat(cs.paddingLeft)||14,padR=Math.max(28,parseFloat(cs.paddingRight)||28);
  const fontSize=cs.fontSize,fontFamily=cs.fontFamily,fontWeight=cs.fontWeight;
  const currentText=target.selectedOptions[0]?.dataset.shortName||target.selectedOptions[0]?.textContent?.trim()||'';
  const ariaLabel=target.getAttribute('aria-label')||tr('筛选选项');
  const insetL=Math.max(6,padL)+(parseFloat(cs.borderLeftWidth)||0);
  const insetR=Math.min(padR,Math.max(26,r.width*0.26));
  const h=Math.max(20,r.height-2);
  const schemes=isProfilePicker(target);
  const width=Math.min(innerWidth-24,Math.max(schemes?392:240,r.width));
  const above=r.top-14,below=innerHeight-r.bottom-14,up=below<(schemes?310:240)&&above>below;
  popup.classList.toggle('schemePicker',schemes);
  field=target;anchor=r;
  field.classList.add('choice-editing');
  Object.assign(inline.style,{
   left:(r.left+insetL)+'px',top:(r.top+1)+'px',
   width:Math.max(40,r.width-insetL-insetR)+'px',height:h+'px',
   fontSize,fontFamily,fontWeight,lineHeight:h+'px'
  });
  inline.placeholder=currentText||tr('筛选选项');
  inline.classList.toggle('choiceHasValue',!!currentText);
  inline.title=tr('用双引号精确搜索');
  inline.setAttribute('aria-label',ariaLabel);
  inline.maxLength=256;inline.value=seed;
  popup.dataset.dir=up?'up':'down';
  Object.assign(popup.style,{
   left:Math.max(12,Math.min(schemes?r.right-width:r.left,innerWidth-width-12))+'px',width:width+'px',
   top:up?'auto':r.bottom+6+'px',bottom:up?innerHeight-r.top+6+'px':'auto',
   maxHeight:Math.min(schemes?410:340,Math.max(114,up?above:below))+'px'
  });
  render();
  inline.showPopover();popup.showPopover();
  inline.setAttribute('aria-expanded','true');
  inline.focus({preventScroll:true});
  if(index>=0){
   const active=list.children[index];
   // Start at a whole row, including when a selected scheme has several lines.
   if(active){
    let first=active;
    const room=(list.clientHeight-active.offsetHeight)/2;
    while(first.previousElementSibling&&active.offsetTop-first.previousElementSibling.offsetTop<=room)
     first=first.previousElementSibling;
    list.scrollTop=first.offsetTop
   }
  }
 }
 inline.oninput=render;
 inline.onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Tab'){close(true);return}
  if(!['Escape','Enter','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  if(e.key==='Escape')return close(true);
  if(e.key==='Enter')return actions[index]?.();
  const n=actions.length;if(n)focusRow(e.key==='ArrowDown'?(index+1)%n:index<=0?n-1:index-1)
 };
 list.onmousedown=e=>e.preventDefault();
 document.addEventListener('pointerdown',e=>{
  if(!field||popup.contains(e.target)||e.target===inline)return;
  const lbl=e.target.closest('label');
  if(e.target===field||field.contains(e.target)||(lbl&&lbl.control===field)){lastClosedField=field;lastClosedAt=Date.now()}
  close()
 },true);
 document.addEventListener('mousedown',e=>{
  if(e.button)return;
  const lbl=e.target.closest('label');
  const ctl=lbl?.control;
  if(!ctl||ctl.tagName!=='SELECT'||ctl.disabled||e.target===ctl||ctl.contains(e.target))return;
  e.preventDefault();
  if(ctl===lastClosedField&&Date.now()-lastClosedAt<260)return;
  open(ctl)
 },true);
 document.addEventListener('focusin',e=>{if(field&&!popup.contains(e.target)&&e.target!==inline)close()},true);
 // A scroll from tab navigation may arrive after the next menu opens.
 // Dismiss only if its anchor actually moved since the popup was placed.
 document.addEventListener('scroll',e=>{
  if(!field||e.target===field||!e.target.contains(field))return;
  const current=field.getBoundingClientRect();
  if(!current.width||!current.height||Math.abs(current.top-anchor.top)>.5||Math.abs(current.left-anchor.left)>.5)close()
 },true);
 window.addEventListener('resize',()=>close());
 window.addEventListener('blur',()=>close());
 for(const target of all('select')){
  target.addEventListener('mousedown',e=>{
   if(e.button||target.disabled)return;
   e.preventDefault();
   if(target===lastClosedField&&Date.now()-lastClosedAt<260)return;
   open(target)
  });
  target.addEventListener('click',e=>{
   e.preventDefault();
   if(target.disabled||field===target)return;
   if(target===lastClosedField&&Date.now()-lastClosedAt<260)return;
   if(e.detail===0)open(target)
  });
  target.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.isComposing||target.disabled)return;
   if(!['ArrowDown','ArrowUp','Enter','F4'].includes(e.key)&&e.key.length!==1)return;
   e.preventDefault();e.stopPropagation();open(target,e.key.length===1?e.key.trim():'')
  })
 }
}
function modelSuggestions(input){
 const source=input.list;
 if(!source)return;
 const provider=input.dataset.key.replace(/Model$/,'');
 const presets=Array.from(source.options,o=>o.value);
 const enhanced='showPopover' in HTMLElement.prototype;
 let choices=presets;
 // Suggestions belong to this field only. Fetching must never change the
 // stored model ID or send a synthetic config update.
 function replace(values){
  choices=values;
  if(cfg.service===provider||modelInput(provider+'Model')?.closest('#models'))studio.homeControls();
  if(enhanced)close();
  else source.replaceChildren(...choices.map(v=>new Option(v,v)))
 }
 modelMenus.set(provider,{
  values:()=>choices,
  reset:()=>replace(presets),
  local:ids=>replace(ids.length?[...new Set([...ids,...presets])]:presets),
  update(ids){
   replace(ids);
   // A slow response may arrive after the user has moved to another field.
   const active=document.activeElement;
   if(!active||!input.getClientRects().length||input.disabled||
      (active!==document.body&&active.dataset.fetch!==provider))return;
   input.focus({preventScroll:true});
   input.scrollIntoView({block:'nearest'});
   if(enhanced)requestAnimationFrame(()=>{
    if(document.activeElement===input&&choices===ids&&!open())show()
   })
  }
 });
 if(!enhanced)return;
 const menu=document.createElement('div');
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
  menu.replaceChildren();index=-1
 }
 function choose(value){
  close();input.value=value;
  input.dispatchEvent(new Event('input',{bubbles:true}));
  input.dispatchEvent(new Event('change',{bubbles:true}))
 }
 function show(filter=''){
  const query=searchQuery(filter);
  const rows=filter.trim()?choices.map(value=>({value,rank:query.score([value])}))
    .filter(row=>Number.isFinite(row.rank)).sort((a,b)=>a.rank-b.rank).map(row=>row.value):choices.slice();
  const custom=!/^["“「]/.test(filter.trim())&&!rows.length&&filter.trim();
  if(custom)rows.push(filter.trim());
  if(!rows.length)return close();
  const r=input.getBoundingClientRect(),below=innerHeight-r.bottom-14,above=r.top-14;
  const up=below<Math.min(6,rows.length)*40+12&&above>below;
  menu.dataset.dir=up?'up':'down';
  Object.assign(menu.style,{left:r.left+'px',width:r.width+'px',
      top:up?'auto':r.bottom+6+'px',bottom:up?innerHeight-r.top+6+'px':'auto',
      maxHeight:Math.min(252,Math.max(0,up?above:below))+'px'});
  const frag=document.createDocumentFragment();
  rows.forEach((value,i)=>{
   const row=document.createElement('div');
   row.id=menu.id+i;row.setAttribute('role','option');
   row.setAttribute('aria-selected',value===input.value);
   row.dataset.value=value;row.textContent=(custom?tr('自定义')+' · ':'')+value;row.onclick=()=>choose(value);
   frag.append(row)
  });
  menu.replaceChildren(frag);
  index=-1;input.removeAttribute('aria-activedescendant');
  if(!open())menu.showPopover();
  menu.scrollTop=0;
  input.setAttribute('aria-expanded','true')
 }
 input.classList.add('hasSuggestions');
 input.addEventListener('click',()=>open()?close():show());
 input.addEventListener('blur',()=>{
  if(/^["“「]/.test(input.value.trim()))input.value=cfg[input.dataset.key]||'';
  close()
 });
 input.addEventListener('input',e=>{if(e.isTrusted&&!e.isComposing)show(input.value)});
 input.addEventListener('keydown',e=>{
  if(e.isComposing||e.ctrlKey)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();if(!open())show();
   const children=menu.children,n=children.length;
   if(!n)return;
   if(index>=0)children[index].classList.remove('active');
   index=e.key==='ArrowDown'?(index+1)%n:(index<=0?n-1:index-1);
   const row=children[index];row.classList.add('active');
   input.setAttribute('aria-activedescendant',row.id);row.scrollIntoView({block:'nearest'})
  }else if(open()&&e.key==='Escape'){
   e.preventDefault();e.stopPropagation();close()
  }else if(open()&&e.key==='Enter'&&index>=0){
   e.preventDefault();choose(menu.children[index].dataset.value)
  }
 });
 menu.onmousedown=e=>e.preventDefault();
 window.addEventListener('resize',()=>{if(open())close()});
 document.addEventListener('scroll',e=>{if(open()&&e.target!==input&&e.target.contains(input))close()},true)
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
setupModelOptions();
const fonts=localized({'Microsoft YaHei UI':'微软雅黑','SimHei':'黑体','SimSun':'宋体','KaiTi':'楷体','DengXian':'等线','FangSong':'仿宋','Segoe UI':'Segoe UI','Arial':'Arial','Georgia':'Georgia','Consolas':'Consolas','Times New Roman':'Times New Roman','Yu Gothic UI':'游ゴシック','Meiryo':'Meiryo','Yu Mincho':'Yu Mincho','Malgun Gothic':'맑은 고딕'});
let systemFonts=null,customFonts=new Set(),fontTransfer=null,faceSerial=0;
const previewFaces=new Map();
function fontFamily(name){
 return JSON.stringify(previewFaces.get(name)?.family||name)
}
function listFonts(){
 const installed=systemFonts?new Set(systemFonts):null;
 const common=Object.keys(fonts).filter(name=>!installed||installed.has(name));
 const other=(systemFonts||[]).filter(name=>!common.includes(name)&&!customFonts.has(name));
 for(const k of ['A','B']){
  const select=modelInput('font'+k),selected=cfg['font'+k];
  const groups=[];
  for(const [label,items] of [['自定义字体',[...customFonts]],['常用字体',common.filter(name=>!customFonts.has(name))],['系统字体',other]]){
   if(!items.length)continue;
   const group=document.createElement('optgroup');group.label=tr(label);
   if(richMenus){
    const title=document.createElement('legend');title.textContent=group.label;group.append(title)
   }
   for(const name of items){
    select.title=tr('当前字体缺少的字形会使用系统替代字体。');
    const opt=new Option(Object.hasOwn(fonts,name)?fonts[name]:name,name);
    opt.style.fontFamily=fontFamily(name);group.append(opt)
   }
   groups.push(group)
  }
  fillMenu(select,groups);
  select.value=selected;
  if(!select.value&&selected){select.add(new Option(selected,selected));select.value=selected}
 }
}
async function receiveFont(msg){
 try{
  if(msg.offset===0)fontTransfer=new Uint8Array(msg.length);
  const raw=atob(msg.data);
  for(let i=0;i<raw.length;i++)fontTransfer[msg.offset+i]=raw.charCodeAt(i);
  if(msg.offset+raw.length!==msg.length)return;
  const face=new FontFace('YiFuLocal'+(++faceSerial),fontTransfer);
  fontTransfer=null;
  await face.load();
  if(![cfg.fontA,cfg.fontB].includes(msg.name)&&customFonts.has(msg.name))return;
  if(previewFaces.has(msg.name))document.fonts.delete(previewFaces.get(msg.name));
  document.fonts.add(face);previewFaces.set(msg.name,face);
  listFonts();preview()
 }catch{fontTransfer=null;notice(tr('此字体无法在预览区显示，请查看悬浮窗'))}
}
function fontLabels(row,k){
 const name=tr(k==='A'?'原文':'译文');
 for(const [selector,label] of [['.chooseFont','选择字体文件'],['.boldFont','加粗']]){
  const b=row.querySelector(selector);
  b.title=name+' · '+tr(label);b.setAttribute('aria-label',b.title)
 }
}
for(const k of ['A','B']){
 const name=k==='A'?'原文':'译文', row=document.createElement('div');row.className='type';
 row.innerHTML='<span>'+name+'</span><select data-key="font'+k+'" aria-label="'+name+'字体"></select><div class="step"><button aria-label="缩小'+name+'">−</button><output id="size'+k+'"></output><button aria-label="放大'+name+'">+</button></div><input aria-label="'+name+'颜色" title="'+name+'颜色" type="color" data-key="color'+k+'">';
 const file=document.createElement('button'),bold=document.createElement('button');
 file.className='chooseFont';file.innerHTML=svg('folder');
 file.onclick=()=>command('pickFont',{key:'font'+k});
 bold.className='boldFont';bold.dataset.bool='bold'+k;bold.textContent='B';
 row.querySelector('select').after(file,bold);
 const sizeRange=document.createElement('input');
 Object.assign(sizeRange,{type:'range',min:12,max:52,step:1});
 sizeRange.dataset.key='size'+k;
 sizeRange.setAttribute('aria-label',name+'字号');
 row.append(sizeRange);
 fontLabels(row,k);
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
listFonts();
const sampleReadings=JSON.parse($('#exampleReadings').textContent)[0]||{};
const examples=JSON.parse($('#examples').textContent);
let demoIndex=null;
let motionTimer=0;
function replayMotion(sendOverlay=true){
 clearTimeout(motionTimer);
 preview(true,false,true);
 if(sendOverlay&&!studio.reduced()&&cfg.motion!=='off')send('previewMotion')
}
$('#nextExample').onclick=()=>{
 if(running)return;
 demoIndex=((demoIndex??-1)+1)%examples.length;
 command('previewExample',{index:demoIndex});preview(true)
};
function setBackground(value){
 const [r,g,b]=value.slice(1).match(/../g).map(x=>parseInt(x,16));
 const light=r*299+g*587+b*114>140000;
 for(const [key,ink] of [['colorA','#25313c'],['colorB','#18549c']]){
  if([appearance[key],ink,'#bae1ff'].includes(cfg[key].toLowerCase())){
   cfg[key]=light?ink:appearance[key];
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

// Keep a folded row under the pointer when the page would otherwise become
// shorter than the current scroll position. Release only space already passed.
const scrollView=$('main');
let foldArea=null,foldOffset=0;
function clearFoldSpace(){
 if(foldArea)foldArea.style.removeProperty('min-height');
 foldArea=null
}
scrollView.addEventListener('click',e=>{
 const control=e.target.closest('summary,.foldButton,[data-bool=liveTxt],[data-bool=saveTranslatedSrt],[data-choice=pace] button');
 const area=control?.closest('#settingsContent,#records');
 if(!area||!scrollView.scrollTop)return;
 const bottom=scrollView.getBoundingClientRect().bottom;
 const inset=parseFloat(getComputedStyle($('.wrap')).paddingBottom);
 const visible=Math.ceil(bottom-area.getBoundingClientRect().top-inset);
 if(visible>0){
  foldArea=area;foldOffset=scrollView.scrollTop;
  area.style.minHeight=visible+'px'
 }
},true);
scrollView.addEventListener('scroll',()=>{
 if(!foldArea||scrollView.scrollTop>=foldOffset)return;
 const height=parseFloat(foldArea.style.minHeight)-(foldOffset-scrollView.scrollTop);
 foldOffset=scrollView.scrollTop;
 if(!foldOffset||height<=0)clearFoldSpace();
 else foldArea.style.minHeight=height+'px'
},{passive:true});
window.addEventListener('resize',clearFoldSpace);
function chooseTab(id){
 clearFoldSpace();
 if(typeof closeHelpPopover==='function')closeHelpPopover();
 if(id!=='engine')closeFinder();
 if(!['main','engine','style','records','dictionary'].includes(id))return;
 if(!drawer.hidden&&$('main').offsetHeight===0)toggleLog(false);
 if(tab!==id){
  replay.stop();
  // The status bar keeps the message without covering controls in the next view.
  $('#errorToast').hidden=true;
  window.ipc?.postMessage(JSON.stringify({kind:'tab',page:id}))
 }
 if(id==='engine'&&!machine)inspectMachine();
 if(id==='style'&&!systemFonts)command('fonts');
 if(id!=='style'&&id!=='main')demoIndex=null;
 studio.changePage(id,tab);
 tab=id;all('.tab').forEach(el=>el.hidden=el.id!==id);
 all('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.tab===id));
 studio.slideNav();
 $('#previewStyle').hidden=id!=='main';
 $('#scene').hidden=id!=='style'&&id!=='main';
 $('main').scrollTo(0,0);
 if(id==='main')studio.homeControls();
 if(id==='dictionary'){termList.sync();corrections.render()}
 if(id==='records'){renderRecords();command('history')}else preview();
 if(sectionName==='updates'){
  if(id!=='engine'){clearUpdatePrompt();$('#releaseDetails').open=false}
  renderUpdates()
 }
}
searchableMenus();
const drafts=new Map();
const actionDialog=$('#confirmAction');
$('#actionDismiss').onclick=()=>actionDialog.close('cancel');
actionDialog.addEventListener('click',e=>{if(e.target===actionDialog)actionDialog.close('cancel')});
function askAction(title,detail,accept='确认移除',symbol='trash'){
 if(actionDialog.open)return Promise.resolve(false);
 $('#actionTitle').textContent=tr(title);
 $('#actionDetail').textContent=tr(detail);
 actionDialog.querySelector('.decisionIcon').innerHTML=svg(symbol);
 actionDialog.classList.toggle('destructive',symbol==='trash');
 $('#actionAccept').textContent=tr(accept);
 actionDialog.returnValue='';
 return new Promise(resolve=>{
  actionDialog.addEventListener('close',()=>resolve(actionDialog.returnValue==='accept'),{once:true});
  actionDialog.showModal()
 })
}
const componentQuestions={
 streamReset:['恢复内置版？','移除独立安装的直播组件，改用程序随附的版本。网站登录信息会保留。','确认恢复','refresh'],
 streamRemove:['移除独立直播组件？','将移除独立安装的 Deno 和 EJS，保留内置组件和网站登录信息。'],
 vulkanRemove:['移除 Vulkan 组件？','将清理 Vulkan 运行库和转换缓存。原始语音模型会保留。'],
 amdRemove:['移除 AMD 组件？','仅移除译浮安装的 ROCm 运行库，保留显卡驱动和语音模型。'],
 asrRemove:['移除识别扩展？','扩展使用的语音模型会保留。下次使用扩展识别前需重新安装。']
};
async function confirmComponent(task,button){
 if(busy||moving||running||button.disabled||button.hidden)return;
 if(await askAction(...componentQuestions[task])&&!running&&!button.disabled&&!button.hidden)taskStart(task)
}
const closeApp=$('#closeApp');
$('#closeAppDismiss').onclick=()=>closeApp.close('cancel');
closeApp.addEventListener('click',e=>{if(e.target===closeApp)closeApp.close('cancel')});
closeApp.addEventListener('close',()=>{
 const choice=closeApp.returnValue;closeApp.returnValue='';
 if(choice==='quit'||choice==='minimize')send(choice)
});
function latencyText(row){
 if(row.lyric)return '';
 return cfg.showLatency&&!row.a?.startsWith('🎵')&&Number.isSafeInteger(row.latencyMs)&&row.latencyMs>=0&&row.latencyMs<=4294967295?row.latencyMs+' ms':''
}
function speakerLabel(role){
 return role==='remote'?tr('对方'):role==='local'?tr('我'):/^[A-H?]\+?$/.test(role||'')?role:''
}
// Keep receiving captions while minimized, but defer layout until restore.
let panelHidden=false, recordsPending=false;
// On compact windows keep source selection within reach before the transcript.
const compactDesk=matchMedia('(max-width:719px)');
function positionSource(){
 const source=$('#sourceBlock');
 if(compactDesk.matches)$('#languageBlock').after(source);
 else $('#profileBlock').before(source)
}
positionSource();
compactDesk.addEventListener('change',positionSource);

// The desk follows the active session independently of the floating window.
// Reuse finalized lines while ASR revises the current sentence.
const liveFeed=$('#liveFeed'),deskFollowButton=$('#followDesk');
let followDesk=true,deskFormat='',deskRows=new WeakMap();
// Keep controls under the pointer while new captions arrive. Follow again
// when the user leaves, unless they scrolled back to read an earlier cue.
function captionFollower(area){
 let deferred=false;
 function follow(){
  deferred=document.hasFocus()&&!!area.querySelector('.cueActions:hover,.playCue:hover,.playCue:active,.cueEdit:active,button:focus-visible');
  if(!deferred)area.scrollTop=area.scrollHeight
 }
 function leave(){
  if(deferred)requestAnimationFrame(()=>{if(deferred)follow()})
 }
 function cancel(){deferred=false}
 area.addEventListener('pointerout',leave);
 area.addEventListener('focusout',leave);
 window.addEventListener('blur',leave);
 area.addEventListener('wheel',cancel,{passive:true});
 area.addEventListener('touchmove',cancel,{passive:true});
 area.addEventListener('keydown',e=>{if(['PageUp','Home','ArrowUp'].includes(e.key))cancel()});
 return {follow,cancel}
}
const deskFollower=captionFollower(liveFeed);
function paintReading(el,text,rows=null){
 if(el.readingText===text&&el.readingRows===rows)return;
 el.readingText=text;el.readingRows=rows;
 if(rows){
  const track=document.createElement('span');track.className='readingTrack measuredWords';
  for(const [i,row] of rows.entries()){
   if(i)track.append('\n');
   for(const [word,note,advance] of row){
    const span=document.createElement(note?'ruby':'span');
    span.style.width=advance/2+'px';span.textContent=word;
    if(note){
     const rt=document.createElement('rt');rt.textContent=note;span.append(rt)
    }
    track.append(span)
   }
  }
  el.replaceChildren(track);return
 }
 const chars=Array.from(text),map=[],fragment=document.createDocumentFragment();
 let i=0,prev=0;
 for(const c of Array.from(el.title)){
  while(chars[i]==='\n'&&c!=='\n')i++;
  if(c!==chars[i]&&c.trim()){el.textContent=text;return}
  map.push(i);if(c===chars[i])i++
 }
 for(const [offset,base,sound] of el.annotations){
  const index=map[offset+el.prefixLength],end=index+Array.from(base).length;
  if(index==null||index<prev||chars.slice(index,end).join('')!==base)continue;
  const ruby=document.createElement('ruby'),rt=document.createElement('rt');
  rt.textContent=sound;ruby.append(base,rt);
  fragment.append(chars.slice(prev,index).join(''),ruby);prev=end
 }
 const track=document.createElement('span');track.className='readingTrack';
 fragment.append(chars.slice(prev).join(''));track.append(fragment);el.replaceChildren(track)
}
function putLiveText(el,text,fixed){
 if(!Number.isInteger(fixed)){el.textContent=text;return}
 const chars=Array.from(text);
 el.textContent=chars.slice(0,fixed).join('');
 if(fixed<chars.length){
  const tail=document.createElement('span');
  tail.style.opacity='.73';
  tail.textContent=chars.slice(fixed).join('');
  el.append(tail)
 }
}
function visibleDrafts(){
 return [...drafts.values()].filter(row=>!cfg.translationOnly||cfg.service==='off'||row.b||row.singleLyric)
}
function deskLine(item){
 if(deskRows.has(item))return deskRows.get(item);
 const row=document.createElement('article'),meta=document.createElement('div');
 meta.className='lineMeta';
 const partial=item.kind==='partial';
 const speaker=speakerLabel(item.speaker);
 const stamp=Number.isFinite(item.start)?timeLabel(item.start).slice(0,8):'';
 const latency=latencyText(item);
 for(const text of [stamp,speaker,latency,partial?tr(item.waitingLabel?'正在确认说话人':'正在识别'):'']){
  if(!text)continue;
  const tag=document.createElement('span');
  tag.textContent=text;
  if(speaker&&text===speaker)tag.className='speakerPill '+(item.speaker==='local'?'local':'remote');
  if(text===latency)tag.title=$('#latency').title;
  meta.append(tag)
 }
 if(!partial){
  const clip=replay.button(item);
  if(clip)meta.append(clip)
 }
 row.append(meta);
 const onlyB=cfg.translationOnly&&cfg.service!=='off';
 const onlyA=!onlyB&&(cfg.sourceOnly||cfg.service==='off');
 for(const [key,text] of [['a',!onlyB&&item.a],['b',!onlyA&&(item.b||(item.singleLyric||item.a?.startsWith('🎵')?(onlyB?item.a:''):!partial&&tr('译文暂不可用')))]]){
  if(!text)continue;
  const line=document.createElement('p');
  line.className=key==='b'?'translated':'original';
  line.dir='auto';putLiveText(line,text,key==='a'?item.stableChars:null);row.append(line)
 }
 if(partial&&!onlyA&&!item.b){
  const slot=document.createElement('p');slot.className='translated pendingSlot';slot.setAttribute('aria-hidden','true');row.append(slot)
 }
 if(onlyA)row.classList.add('verbatim');
 if(partial)row.classList.add('listening');
 deskRows.set(item,row);
 return row
}
function startLabel(){
 return cfg.service==='off'?tr('开始转写'):tr('开始翻译')
}
function renderIdleDesk(){
 const prompt=$('#sourcePrompt'),title=$('#waitingTitle');
 const missing=!running&&((cfg.source==='url'&&!$('[data-key=url]').value.trim())||(cfg.source==='file'&&!cfg.file));
 prompt.hidden=!missing;
 title.hidden=missing;
 if(missing)prompt.textContent=tr(cfg.source==='url'?'输入直播链接':'选择音视频文件');
 else title.textContent=tr(running?'等待语音…':'暂无字幕')
}
$('#sourcePrompt').onclick=()=>{
 if(cfg.source==='file')$('#pick').click();
 else if(cfg.source==='url')$('[data-key=url]').focus()
};
$('[data-key=url]').addEventListener('input',()=>{
 if(!$('#waitingDesk').hidden)renderIdleDesk()
});

function renderDesk(){
 const format=[locale,cfg.showLatency,cfg.sourceOnly,cfg.translationOnly,cfg.service].join('|');
 if(format!==deskFormat){deskRows=new WeakMap();deskFormat=format}
 const rows=recent.length?recent.slice(-80):latest?[latest]:[];
 rows.push(...visibleDrafts());
 const empty=!rows.length;
 $('#waitingDesk').hidden=!empty;
 liveFeed.hidden=empty;
 if(empty){
  liveFeed.replaceChildren();followDesk=true;deskFollowButton.hidden=true;
  renderIdleDesk();
  return
 }
 const nodes=rows.map(deskLine);
 // Remove expired entries before inserting new ones. Leave the reading
 // position and selection of unaffected lines to native scroll anchoring.
 const keep=new Set(nodes);
 for(const child of Array.from(liveFeed.children))if(!keep.has(child))child.remove();
 for(let i=0;i<nodes.length;i++){
  const current=liveFeed.children[i];
  if(current!==nodes[i])liveFeed.insertBefore(nodes[i],current||null)
 }
 if(followDesk)deskFollower.follow();
 deskFollowButton.hidden=followDesk
}
liveFeed.addEventListener('scroll',()=>{
 if(!liveFeed.clientHeight)return;
 followDesk=liveFeed.scrollHeight-liveFeed.scrollTop-liveFeed.clientHeight<18;
 deskFollowButton.hidden=followDesk
},{passive:true});
deskFollowButton.onclick=()=>{
 deskFollower.cancel();
 followDesk=true;liveFeed.scrollTop=liveFeed.scrollHeight;deskFollowButton.hidden=true;liveFeed.focus({preventScroll:true})
};
new ResizeObserver(()=>{
 if(followDesk&&liveFeed.clientHeight)deskFollower.follow()
}).observe(liveFeed);
$('#deskRecords').onclick=()=>chooseTab('records');


function preview(animate=false,roll=false,replay=false){
 if(panelHidden)return;
 if(tab==='main')renderDesk();
 const sample=$('#sample'),scene=$('#scene');
 if(scene.hidden)return;
 const end=Math.max(1,recent.length-offset);
 const example=!running&&demoIndex!==null;
 const demo=example||(!latest&&!recent.length&&(!running||tab==='style'));
 $('#nextExample').hidden=running;
 let lines=demo?pairExamples():recent.length?recent.slice(Math.max(0,end-cfg.pairs),end):latest?[latest]:[{a:tr('等待语音…')}];
 if(!example&&!offset&&drafts.size){
  const pending=visibleDrafts();
  if(pending.length)lines=[...recent.slice(-cfg.pairs),...pending].slice(-cfg.pairs)
 }
 const entering=roll&&cfg.pairs>1&&lines.length===cfg.pairs&&sample.children.length===cfg.pairs&&cfg.motion!=='off'&&!offset;
 const bottom=sample.scrollHeight-sample.clientHeight-sample.scrollTop<=2;
 const pos=sample.scrollTop;
 const nodes=[];
 const withMs=lines.some(latencyText);
 sample.classList.toggle('withMs',withMs);
 for(const row of lines){
  const pair=document.createElement('section');
  pair.className='captionPair';
  const onlyB=cfg.translationOnly&&cfg.service!=='off'&&(demo||recent.length||latest||row.b);
  const onlyA=cfg.sourceOnly&&!onlyB&&(demo||recent.length||latest);
  if(withMs){
   const ms=document.createElement('small');
   ms.style.color=cfg.colorA;ms.className='latencyValue';ms.textContent=latencyText(row);
   ms.title=$('#latency').title;pair.append(ms)
  }
  for(const k of ['A','B']){
   const value=onlyB?(k==='A'?'':row.b||(row.singleLyric||row.a?.startsWith('🎵')?row.a:tr('译文暂不可用'))):onlyA?(k==='A'?row.a:''):k==='A'?row.a:demo&&cfg.service==='off'?'':row.b||(row.kind==='partial'&&!row.singleLyric&&cfg.service!=='off'?'\u200b':'');
   if(!value)continue;
   const blankSlot=value==='\u200b';
   const el=document.createElement('div');
   el.className='line'+k+(blankSlot?' pendingSlot':'');
   if(animate&&!entering&&!blankSlot&&lines.at(-1)===row&&
      (replay||!offset&&(roll||k==='B'||tab==='style'||demo||onlyB||onlyA)))el.dataset.motion=cfg.motion;
   const speaker=k===(onlyB?'B':'A')&&!blankSlot?speakerLabel(row.speaker):'';
   const prefix=speaker?'['+speaker+'] ':'';
   el.title=prefix+value;
   if(k==='A'&&Number.isInteger(row.stableChars))el.dataset.fixed=Array.from(prefix).length+row.stableChars;
   if(k==='A'&&cfg.readingMode!=='off'&&row.reading?.length){
    el.annotations=row.reading;el.prefixLength=Array.from(prefix).length;
    paintReading(el,el.title)
   }else putLiveText(el,el.title,Number(el.dataset.fixed));
   el.style.color=cfg['color'+k];el.style.textAlign=cfg['align'+k];
   el.style.fontFamily=fontFamily(cfg['font'+k]);el.style.fontWeight=cfg['bold'+k]?'700':'400';
   pair.append(el);
  }
  nodes.push(pair);
 }
 sample.replaceChildren(...nodes);
 sample.style.background=cfg.bg+Math.round(cfg.opacity*2.55).toString(16).padStart(2,'0');
 studio.fit(animate||roll);
 sample.scrollTop=demo?0:bottom?sample.scrollHeight:pos;
 if(entering&&bottom&&!studio.reduced()&&!nodes.at(-1).hidden){
   const distance=nodes.at(-1).offsetHeight+parseFloat(getComputedStyle(sample).rowGap);
   for(const n of nodes)if(!n.hidden)n.animate([{transform:'translateY('+distance+'px)'},{transform:'translateY(0)'}],{duration:cfg.motionMs,easing:'cubic-bezier(.25,.46,.45,.94)'})
 }
 $('#sceneLabel').textContent=demo?tr('悬浮窗预览'):offset?tr('历史字幕'):running?tr('实时字幕'):tr('最近字幕');
 scene.classList.toggle('live',running&&!demo);
}
new ResizeObserver(()=>studio.fit()).observe($('#scene'));
function rangeControlValue(k,v){
 if(k==='temperature')return v<0?-0.05:Math.min(2,v);
 if(k==='topP')return v<0?0:Math.min(1,v);
 if(k==='topK')return v<0?0:Math.min(100,v);
 if(k==='historySize')return Math.min(20,Math.max(0,v));
 if(k==='timeout')return Math.min(120,Math.max(0,v));
 return v
}
function parseRangeValue(k,raw){
 const n=Number(raw);
 if(k==='temperature')return n<0?-1:Math.round(n*100)/100;
 if(k==='topP')return n<=0?-1:Math.round(n*100)/100;
 if(k==='topK')return n<=0?-1:Math.round(n);
 return Math.round(n)
}
function formatNumber(n){
 return Number.isInteger(n)?String(n):String(Number(n.toFixed(4)))
}
function paintRange(el){
 if(!el||el.type!=='range')return;
 const min=Number(el.min)||0,max=Number(el.max)||100,val=Number(el.value);
 const pct=max>min?Math.max(0,Math.min(100,((val-min)/(max-min))*100)):0;
 el.style.setProperty('--pct',pct.toFixed(2)+'%')
}
function paintAllRanges(){
 for(const el of all('input[type=range]'))paintRange(el)
}
function updateSliderLabels(){
 const set=(id,text,isDefault=false)=>{
  const el=$('#'+id);if(!el)return;
  el.textContent=text;el.classList.toggle('is-default',isDefault)
 };
 set('pairsValue',tr(cfg.pairs+' 组'));
 const lead=formatNumber(cfg.lyricLeadMs/1000)+' s';
 set('lyricLeadValue',lead);
 $('#lyricLead').setAttribute('aria-valuetext',lead);
 set('threadsValue',cfg.threads===0?tr('自动'):String(cfg.threads),cfg.threads===0);
 const beamTag={1:tr('1 · 最快'),3:tr('3 · 均衡'),5:tr('5 · 精细')}[cfg.beam];
 set('beamValue',beamTag||String(cfg.beam));
 set('historySizeValue',cfg.historySize===0?tr('关闭'):cfg.historySize+tr(' 句'),cfg.historySize===0);
 set('timeoutValue',cfg.timeout?cfg.timeout+tr(' 秒'):tr('不限时'));
 set('temperatureValue',cfg.temperature<0?tr('模型默认'):formatNumber(cfg.temperature),cfg.temperature<0);
 set('topPValue',cfg.topP<0?tr('模型默认'):formatNumber(cfg.topP),cfg.topP<0);
 set('topKValue',cfg.topK<0?tr('模型默认'):String(cfg.topK),cfg.topK<0);
}
function controls(){
 all('[data-bg]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bg===cfg.bg));
 const width=$('[data-key=width]');
 width.disabled=cfg.autoWidth;
 const wv=$('#widthValue');
 wv.textContent=cfg.autoWidth?tr('随文字变化'):cfg.width+' px';
 wv.classList.toggle('is-default',cfg.autoWidth);
 $('#panelValue').textContent=cfg.panelFade+'%';
 $('#opacityValue').textContent=cfg.opacity+'%';
 updateSliderLabels();
 paintAllRanges()
}
function visibility(on){
 show=on;$('#toggle span').textContent=show?tr('隐藏悬浮窗'):tr('显示悬浮窗');
 $('#toggle').title=$('#toggle span').textContent;
 $('#toggle').setAttribute('aria-pressed',show);
}

// Glossary data follows a direction, not the display language or a model preset.
let bookKey='',books=new Map();
const direction=(c=cfg)=>c.from+'-'+c.to;
const directions=['ja-zh','zh-ja','ja-en','en-ja','en-zh'];
const directFields={'ja-zh':'jaZhModel','zh-ja':'zhJaModel'};
const sharedNames={m2m:'M2M100 418M',nllb:'NLLB 600M'};
const downloads=[...directions,...Object.keys(sharedNames)];
function activeCjk(c=cfg){
 if(machine?.arch==='x86')return '';
 if(c.service!=='local')return '';
 if(c.from==='auto')return ({zh:'ja-zh',ja:'zh-ja'})[c.to]||'';
 return directFields[direction(c)]?direction(c):''
}
function offlineModelLabel(c){
 if(!c.from||!c.to)return tr('未指定');
 if(machine?.arch==='x86')return tr('不支持');
 const direct=activeCjk(c);
 if(direct)return sharedNames[c[directFields[direct]]]||'OPUS-MT';
 return c.from==='auto'?tr('自动匹配'):directPair(c)?'OPUS-MT':c.to==='en'?'Whisper':'Whisper → OPUS-MT'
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
 const activeVal=key===id?'opus':key;
 $('#directDirection').textContent=translationName(id);
 const sel=$('#directSelect');
 const opts=[
  ['opus','OPUS-MT',id,tr('单向')],
  ['m2m','M2M100','m2m',tr('双向共用')],
  ['nllb','NLLB','nllb',tr('非商用')]
 ].map(([val,name,candidate,tag])=>{
  const item=translationModels?.[candidate];
  const suffix=item?' · '+(item.ready?tr('已下载'):modelSize(item.download)):'';
  return new Option(name+' · '+tag+suffix,val)
 });
 fillMenu(sel,opts);
 sel.value=activeVal;
 sel.disabled=busy;
 $('#directDetail').textContent=tr(key==='nllb'?'仅限非商业研究。双向共用一份模型，删除会影响两个方向。':key==='m2m'?'日中双向共用一份模型，两个方向可分别选择。':'按方向单独下载。文本翻译使用 CPU，节省显存。');
 const install=$('#directInstall'),item=translationModels?.[key];
 $('#textBackend').hidden=!sharedNames[key];
 install.hidden=!item||item.ready;
 install.disabled=locked;
 if(item&&!item.ready){
  install.textContent=tr(item.bytes?'继续下载':'下载')+' · '+modelSize(item.download);
  install.onclick=()=>manageTranslation(key)
 }
}
$('#directSelect').onchange=e=>{
 const field=directFields[activeCjk()];if(!field||busy)return;
 cfg[field]=e.target.value;
 commit()
};
let translationModels=null,pairStamp='';
function directPair(c=cfg){return directions.includes(direction(c))}
function neededModel(){
 if(machine?.arch==='x86')return '';
 if(cfg.service!=='local'||cfg.from===cfg.to)return '';
 if(directPair())return selectedTranslation(direction());
 return cfg.to==='zh'&&cfg.from!=='auto'?'en-zh':''
}
function translationName(key){
 if(sharedNames[key])return sharedNames[key]+' · '+tr('日中双向');
 const [a,b]=key.split('-');
 return lang[a]+' → '+lang[b]
}
function selectTranslationModel(id){
 if(moving||busy||!translationModels?.[id]?.ready)return;
 cfg.service='local';
 if(Object.hasOwn(sharedNames,id)){
  const pair=directFields[direction()]?direction():'ja-zh';
  const [from,to]=pair.split('-');
  cfg[directFields[pair]]=id;
  if(cfg.from!==from||cfg.to!==to)chooseRoute(from,to);
  else commit();
  return
 }
 const [from,to]=id.split('-');
 if(directFields[id])cfg[directFields[id]]='opus';
 chooseRoute(from,to)
}
function manageTranslation(pair,remove=false){
 if(moving)return notice('请等待目录迁移完成');
 if(!downloads.includes(pair)||running||busy||lookingForModel(translationModels?.[pair]))return;
 const task=remove?'removeTranslation':'prepareTranslation';
 if(tab!=='engine'||!['services','assets'].includes(sectionName)){chooseTab('engine');section('services')}
 selectedPairId=pair;
 contextToken={task,token:++token,pair};
 taskState({busy:true,task,text:tr('正在准备…')});
 command('modelTask',contextToken)
}
function translationLibrary(){
 const key=neededModel(),selected=translationModels?.[key];
 const missing=!!selected&&!selected.ready&&!lookingForModel(selected);
 const locked=moving||busy||running||waitingForInventory();
 const switchLocked=moving||busy;
 directControls(locked);
 if(tab==='main')studio.homeControls();
 $('#pairStatusSummary').textContent=key?installSummary([selected]):tr('按需安装');
 const home=$('#getTranslation');
 home.hidden=!missing;
 if(missing){
  home.textContent=tr(directPair()?'下载直译模型':'下载翻译模型')+' · '+(sharedNames[key]?sharedNames[key]+' · ':'')+modelSize(selected.download)+(key==='nllb'?' · '+tr('非商用'):'');
  home.disabled=locked;
  home.onclick=()=>manageTranslation(key)
 }
 // The library remains accessible when another translation service is in use.
 const pendingId=busy&&lastModelTask?.task==='prepareTranslation'?lastModelTask.target:null;
 const avail=translationModels?[...downloads].filter(id=>translationModels[id]):[];
 if(pendingId&&translationModels?.[pendingId])selectedPairId=pendingId;
 else if(!selectedPairId||!translationModels?.[selectedPairId])selectedPairId=key&&translationModels?.[key]?key:avail[0]||'';
 const stamp=JSON.stringify([locale,key,cfg.service,translationModels,locked,switchLocked,freeSpace,running,pendingId,selectedPairId]);
 if(stamp===pairStamp)return;
 pairStamp=stamp;
 const sel=$('#pairManageSelect'),actions=$('#pairManageActions'),detail=$('#pairManageDetail');
 actions.replaceChildren();detail.textContent='';detail.title='';
 $('#pairNote').textContent=tr(running?"点「使用」切换已下载的模型。\n下载、校验或移除模型前请先停止翻译。":"下载后点「使用」切换模型。\n移除日中双向模型会影响两个方向，词典和字幕仍保留。");
 $('#pairTotal').textContent='';
 sel.disabled=!translationModels||!avail.length;
 if(sel.disabled){fillMenu(sel,[new Option(tr('待检测'),'')]);installedChoices('pair');return}
 const rows=Object.entries(translationModels);
 const total=rows.reduce((n,[,item])=>n+item.bytes,0);
 $('#pairTotal').textContent=tr('已占用')+' '+sizeText(total)+(freeSpace?tr(' · 可用 ')+sizeText(freeSpace):'');
 const opts=avail.map(id=>{
  const m=translationModels[id];
  const activeItem=cfg.service==='local'&&id===key;
  const state=lookingForModel(m)?tr('正在查找'):m.ready?tr(m.external?'本地复用':'已下载'):m.bytes?tr('未完成'):tr('待下载');
  const sz=m.ready?sizeText(m.external?m.size:m.bytes):modelSize(m.download);
  const tag=(directFields[id]?' · OPUS-MT':'')+(activeItem?' · '+tr('当前使用'):'');
  return libraryOption(translationName(id),' · '+state+' · '+sz+tag,id)
 });
 fillMenu(sel,opts);
 if(selectedPairId)sel.value=selectedPairId;
 installedChoices('pair');
 const id=sel.value,m=translationModels[id];
 if(m){
  const activeItem=cfg.service==='local'&&id===key;
  if(m.external)detail.title=m.external;
  detail.textContent=lookingForModel(m)?tr('正在查找本地模型…'):m.ready?tr(m.external?'本地复用':'已下载')+' · '+sizeText(m.external?m.size:m.bytes):
    (m.bytes?tr('未完成')+' '+sizeText(m.bytes)+' · ':'')+tr('下载量')+' '+modelSize(m.download);
  if(m.ready&&m.legacy)detail.textContent+=' · '+tr('沿用旧版');
  if(id==='nllb')detail.textContent+=' · '+tr('仅限非商业研究');
  if(directFields[id])detail.textContent+=' · OPUS-MT';
  if(activeItem)detail.textContent+=' · '+tr('当前使用');
  const action=(label,op,click,disabled=locked)=>{
   const btn=document.createElement('button');btn.type='button';btn.dataset.op=op;
   btn.textContent=tr(label);btn.disabled=disabled;
   btn.setAttribute('aria-label',btn.textContent+' '+translationName(id));
   btn.onclick=click;actions.append(btn)
  };
  if(m.ready&&!activeItem){
   action('使用','use',()=>selectTranslationModel(id),switchLocked)
  }
  if(lookingForModel(m))action('正在查找','scan',()=>{},true);
  else if(m.ready||!m.bytes||m.managed){
   action(pendingId===id?(m.ready?'正在校验':'正在下载'):m.ready?'校验':m.bytes?'继续下载':'下载',m.ready?'verify':'download',()=>manageTranslation(id))
  }
  if(m.managed&&m.bytes)action(m.ready?'删除':'清理','remove',()=>manageTranslation(id,true));
  if(!m.managed&&m.bytes)detail.textContent+=' · '+tr('受保护');
 }
}
function leaveScene(){
 if(!cfg.sceneBook)return;
 flushTerms();cfg.sceneBook=false;pastedBook=null;
 Object.assign(cfg,books.get(bookKey)||{terms:'',useTerms:true})
}
function updateBook(){
 const id=direction();
 if(bookKey && id!==bookKey){
   leaveScene();flushTerms();pastedBook=null;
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
  b.disabled=cfg.service==='off';
 }
}
function chooseRoute(from,to){
 if(cfg.service==='off')return;
 const prevFrom=cfg.from;
 cfg.from=from;cfg.to=to;
 autoSwitchAsrPreset(prevFrom,from);
 if(cfg.asr==='local'&&!maskedMode(cfg)&&from!=='en'&&cfg.mode.endsWith('.en')){
   const multi=cfg.mode.slice(0,-3);
   cfg.mode=inventory[multi]?.ready?multi:'tiny';
   notice(tr('已切换为多语种识别模型'),false)
 }
 commit()
}
function pairExamples(){
 const last=demoIndex??examples.length-1;
 return Array.from({length:cfg.pairs},(_,i)=>{
  const pos=(last+1-cfg.pairs+i+examples.length)%examples.length;
  const [en,zh,ja,ko]=examples[pos];
  const options={en,zh,ja,ko};
  return {a:options[cfg.from]||en,b:options[cfg.to]||zh,latencyMs:281,
   reading:cfg.from==='ja'?sampleReadings[cfg.readingMode]?.[pos]:null}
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
 ['style','#overlayQuick','悬浮窗设置','anchor position snap top bottom 位置 吸附 置顶 宽度 组数'],
 ['style','#backgroundSettings','字幕背景','corner radius rounded 圆角 阴影 透明度 背景色'],
 ['guides','#skillRows','Skill 与预设','skill prompt 预设 纪要 摘要 翻译规则'],
 ['services','#translationGuide','翻译 Skill','skill 翻译角色 人设 VTuber 二次元 动画 字幕译员 游戏剧情 指令 预设 prompt anime'],
 ['style','[data-key=readingMode]','日语注音','假名 罗马音 注音颜色 注音字号 kana furigana romaji ふりがな ローマ字'],
 ['dictionary','[data-rule-filter=reading]','注音纠错','假名纠错 罗马音纠错 读音 修正读音 pronunciation correction 読み方 kana romaji 假名 罗马音 ふりがな'],
 ['dictionary','#learningPanel','纠错学习','记住 学习 纠正 替换 错词 correction memory 誤認識 修正'],
 ['audio','[data-bool=replayAudio]','原音回放','缓存 音频 重听 回听 replay audio 再生'],
 ['audio','#audioOptions','实时听译','本地文件 视频'],
 ['audio','[data-bool=fileRealtime]','本地文件低延迟','快速 本地视频 低延迟 latency'],
 ['models','[data-bool=asyncSpeakers]','字幕优先，稍后标注说话人','多人 低延迟 异步 标签 delayed speaker labels 話者 字幕'],
 ['audio','[data-bool=strictSpeech]','过滤低可信度语音','听不清 噪声 幻觉 strict'],
 ['models','[data-bool=songLookup]','识别歌曲名','听歌识曲 歌回 唱词反查 反向搜索 翻唱 歌曲识别 音乐识别 网易云 QQ音乐 cloudmusic qqmusic spotify audd music recognition'],
 ['models','#musicOptions','音乐与歌词','识曲方式 详细设置 歌曲 唱歌 歌词 同步 提前 歌声 校准 翻唱 译文 song lyrics audd music LRCLIB LRC'],
 ['style','#idleSettings','静默淡化','自动隐藏 淡化至 静默时间 透明度 消失 idle hide dim opacity 無音 非表示'],
 ['style','#windowSettings','字幕动效','motion duration transition 动效延迟 动效时长 上浮 展开 渐显'],
 ['general','[data-bool=lessMotion]','减少动态效果','motion reduce 动画 动效'],
 ['assets','#downloadedModels','已下载的模型','本地模型 已下载 识别 翻译 installed models'],
 ['assets','#assetDeck','模型管理','模型中心 模型库 管理模型 模型下载 离线模型 已安装 library model manager installed モデル管理 インストール済み'],
 ['models','#speakerMode','多人实时识别','说话人 分离 多人 对话 抢话 重叠 声音参考 目标说话人 声纹 弱声 多级 短句 二次说话人检测 重新检测 再検出 second pass cascade 多段 TSE 语音质量 Whisper Nemotron 3.5 ASR Trelis speaker separation diarization overlap voice reference quality 話者 複数人 同時発話 音声参照 音質'],
 ['models','#modelFiles','本地识别模型','下载 识别模型 tiny base small medium large turbo whisper speech download models ダウンロード 認識'],
 ['streams','#ytVersion','YouTube 与登录','youtube yt-dlp yt_dlp ytdlp 直播 登录 组件 下载 install upgrade'],
 ['streams','#ytTools','YouTube 组件','deno ejs js 下载 安装 移除 修复 repair javascript'],
 ['streams','[data-bool=streamReconnect]','直播断线重连','断流 自动恢复 reconnect recovery ライブ 再接続'],
 ['audio','#devicePanel','音频设备','mic microphone speaker 音源 电脑声音 麦克风 录音 扬声器 マイク'],
 ['audio','#streamOptions','直播格式与采集间隔','yt-dlp hls stream list formats manifest device recording format 刷新 音源'],
 ['audio','[data-key=streamFormat]','音频格式代码','format code 音频编码'],
 ['audio','[data-key=deviceInterval]','设备采集间隔（秒）','recording interval 录音间隔'],
 ['audio','[data-key=manifestInterval]','HLS 刷新间隔（秒）','manifest interval'],
 ['audio','[data-choice=pace]','字幕节奏与断句','vad 断句 速度 delay latency 延迟 节奏'],
 ['audio','[data-choice=pace]','自定义断句','vad dynamic silence min max target audio prefix 前缀 静音 阈值'],
 ['services','#advancedTranslation','推理强度','reasoning effort verbosity top p top k temperature tier cache extra body json debug 调试 缓存 用量 详略'],
 ['models','#recognition','Gemini Transcribe','gemini api 识别 转写 密钥 词表 transcription'],
 ['models','#recognition','识别并发数','timeout parallel 超时 并发 transcription'],
 ['services','#advancedTranslation','翻译并发数','timeout parallel 超时 并发 translation'],
 ['models','#recognition','扩展识别','simulstreaming whisper hugging face hf asr'],
 ['storage','#exportShortcut','导出字幕与文本','export captions webvtt vtt srt txt 导出 字幕 导出与备份 存储与导出 書き出し'],
 ['storage','[data-bool=saveTranslatedSrt]','自动保存译文 SRT','srt result subtitles 字幕 导出 仅译文 时间轴 字幕文件'],
 ['push','#obsPanel','OBS 透明浏览器源','obs overlay browser source http sse lan ip address 透明 字幕源 直播 推流 局域网 共享 双机 地址 オーバーレイ 共有'],
 ['push','#sendSettings','推送到聊天工具','消息 推送 chat send チャット 配信 通知'],
 ['services','#ollama','本地大模型 (Ollama)','ollama qwen gemma llm local offline 本地大模型 离线 意译 上下文'],
 ['general','#openOnboarding','快速上手向导','onboarding wizard guide setup 新手 引导 向导 首次 30 秒 ガイド'],
 ['audio','#devicePanel','单应用音频与双路对话','per app loopback process dual channel 单应用 进程 捕获 双路 对话 同传 会议'],
 ['push','[data-bool=sendDiscord]','Discord','discord webhook hook 频道 ウェブフック'],
 ['push','[data-bool=sendTelegram]','Telegram','telegram 机器人 令牌 会话 chat id bot token ボット チャット ID'],
 ['push','[data-bool=sendCq]','CQHTTP','cqhttp 发送地址 令牌 消息 token address 送信先 トークン'],
 ['push','#pushFormat','推送格式','推送 时间戳 仅译文 timestamp translation only 書式'],
 ['storage','#modelLocation','模型下载位置','cache path 模型 文件夹 存储 目录 ディレクトリ download folder'],
 ['performance','#powerSettings','实时负载','安静 风扇 笔记本 节能 电源 laptop power quiet fan battery noise 静音 電力 省電力 ノートPC'],
 ['performance','#localCompute','速度测试','cpu cuda 显卡 gpu 加速 自动 acceleration 自動 nvidia amd 硬件 性能 测速 benchmark'],
 ['storage','#liveOutput','实时输出','txt output timestamps 时间戳 文件名'],
 ['network','[data-choice=proxyMode]','网络代理','proxy http https socks 代理 网络 直连 系统 手动 direct system manual プロキシ 直接 手動 システム'],
 ['network','[data-key=proxy]','手动代理地址','地址 端口 port address socks ポート アドレス'],
 ['network','#tlsOptions','证书与兼容性','ssl tls verify 证书'],
 ['general','#uiLocale','界面语言','language 日本語 简体中文 中文 English 语言'],
 ['general','#uiThemePanel','界面主题','theme color dark light forest sky amber orange 主题 配色 橙色 暖阳橙 深色 暗夜 浅色 护眼 晴空蓝 晨雾翠 暗夜墨 テーマ オレンジ'],
 ['updates','#checkRelease','检查更新','软件更新 检查版本 升级 github update version アップデート バージョン'],
 ['updates','#autoUpdates','自动检查更新','自动更新 automatic check 自動更新'],
 ['updates','#stableChannel','更新通道','正式版 公测版 测试版 stable beta update channel ベータ版 更新チャンネル'],
 ['updates','#retentionDays','版本回滚','恢复 历史版本 旧版 保留天数 rollback restore retention ロールバック 復元'],
 ['updates','#releaseDetails','更新日志','版本记录 更新记录 changelog release notes 更新履歴'],
 ['general','[data-key=panelFade]','面板透明度','window opacity 窗口'],
 ['general','[data-bool=tray]','最小化到托盘','tray minimize 最小化'],
 ['performance','#readiness','运行环境与依赖检查','cuda cublas nvidia environment dependencies driver 配置 缺失 驱动 修复 运行库 環境'],
 ['performance','#machine','本机硬件与一键推荐','gpu hardware 硬件 检测 推荐 性能 加速'],
 ['style','#passBar','点击穿透','沉浸 点击穿透 click through mouse passthrough 透過'],
 ['models','#recognition','语音识别','whisper small tiny model asr 模型 语音 转写 下载'],
 ['performance','#accelerationLabel','AMD ROCm','显卡 加速 Radeon'],
 ['performance','#vkPanel','Vulkan 识别组件','Vulkan AMD Radeon Intel 显卡 识别 组件 下载 加速'],
 ['performance','#gpuSettings','GPU 与运行库','accelerator cuda cublas amd rocm 显卡 加速 安装 修复 依赖 int8 显存'],
 ['performance','#benchPanel','开始测速','benchmark testing 测速 性能测试 显存'],
 ['models','#asrDetails','识别参数与术语','beam 线程 搜索宽度 上下文 过滤 词汇 关键词'],
 ['models','#modelFiles','模型与空间管理','cache files delete 模型 删除 下载 路径 文件 空间'],
 ['models','#manageProfiles','方案管理','preset profile 我的方案 预设 保存 另存为 删除 重命名 调整顺序'],
 ['services','#directSettings','日中直译模型','OPUS M2M100 NLLB 日中 中日 直译 直接翻訳 Japanese Chinese'],
 ['services','#packLibrary','离线翻译模型','下载 删除 模型 日中 中日 离线 翻译 缓存 ダウンロード download translation models delete'],
 ['services','#translation','翻译服务','api key openai gpt gemini ollama 自定义 兼容 接口 密钥 翻译 模型包 日语 英语'],
 ['services','#advancedTranslation','翻译指令与高级参数','json top prompt 温度 提示词 参数 上下文 模型'],
 ['dictionary','#termSource','术语词典','glossary dictionary 词库 词典 字典 单词 原词 译词 英日 日英 辞書'],
 ['storage','#localSources','本地模型与组件','hf hub cache 本地搜索 附加搜索目录 添加搜索目录 复用 导入 模型目录 locate existing cache search folders 検索 キャッシュ'],
 ['streams','#listenMember','沿用浏览器登录','会员 网页 登录 浏览器 网站登录 cookie browser cookies ログイン'],
 ['streams','#membership','网站登录与会话','cookie 会话 登录 会员 youtube 网站登录'],
 ['streams','#cookieGuide','如何手动导出 Cookie 文件（含图文与工具引导）','cookie cookies.txt netscape 导出 图文 教程 扩展 插件 get cookies locally export 書き出し'],
 ['storage','#recordPath','翻译记录','srt md 路径 时间轴 字幕 保存'],
 ['storage','#backupPath','字幕备份','backups 同步 保存 目录 备份'],
 ['storage','#dataPath','程序数据','settings data 日志 配置 目录'],
 ['style','#types','字幕文字','font text 字体 颜色 对齐 仅显示原文 仅显示译文 source only'],
 ['style','#tones','悬浮窗','background 透明度 pin 背景 置顶 延迟 宽度 动效 显示组数']
];
const finder=$('#findSetting'),found=$('#foundSettings');
function closeFinder(){found.hidden=true;finder.value=''}
function showMatches(){
 const q=finder.value.trim();found.replaceChildren();found.hidden=!q;
 if(!q)return;
 const query=searchQuery(q,finder.dataset.match==='exact'),hits=[];
 for(const [name,selector,label,extra] of settingIndex){
   const category=name==='style'?tr('字幕样式'):name==='dictionary'?tr('术语词典'):$('[data-section="'+name+'"]').textContent.trim();
   const titles=localWords(label);
   const direct=query.score(titles);
   const aliases=extra.split(/\s+/);
   const indirect=query.score([...titles,...aliases]);
   const rank=Number.isFinite(direct)?direct:Number.isFinite(indirect)?20+indirect:
     query.exact?Infinity:40+query.score([category,...titles,...aliases]);
   if(Number.isFinite(rank))hits.push({rank,category,name,selector,label})
 }
 const seen=new Set();
 for(const {rank,category,name,selector,label} of hits.sort((a,b)=>a.rank-b.rank)){
   if(query.exact&&hits[0].rank===0&&rank>0)break;
   if(seen.has(selector))continue;
   seen.add(selector);
   const b=document.createElement('button'),small=document.createElement('small');
   b.textContent=tr(label);small.textContent=category;b.append(small);
   b.onclick=()=>{
     closeFinder();
     if(name==='style'||name==='dictionary')chooseTab(name);else section(name);
     let target=$(selector);
     if(selector==='#termSource'&&!$('#terms').hidden)target=$('#terms');
     if(name==='updates'&&selector==='#checkRelease'){
       if(!target.hidden&&!updates.busy)checkForUpdates();
       target=$('#installRelease').hidden?$('#installed'):$('#installRelease');
     }
     if(!target||target.closest('[hidden]')){
       const fallback={services:'#translation',performance:'#localCompute',updates:'.versionPanel'};
       target=$(fallback[name]||'#'+name);
     }
     if(target?.id==='musicOptions'&&cfg.songLookup)target=$('#songMethod');
     if(selector==='[data-rule-filter=reading]')target.click();
     revealSetting(target);
   };
   found.append(b)
 }
 found.scrollTop=0;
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
 if(e.ctrlKey&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();openFinder()}
},true);
function openFinder(){
 chooseTab('engine');finder.focus({preventScroll:true});finder.select()
}
$('#findQuick').onclick=openFinder;
$('#previewStyle').onclick=()=>chooseTab('style');
found.addEventListener('keydown',e=>{
 const buttons=Array.from(found.querySelectorAll('button')),index=buttons.indexOf(e.target);
 if(index<0||!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 const next=index+(e.key==='ArrowUp'?-1:1);
 (next<0?finder:buttons[Math.min(next,buttons.length-1)]).focus()
});
function updateLanguage(){
 if(!setLocale(cfg.uiLanguage))return;
 labelHelpButtons();
 if(moveStatus)renderMove();
 setExpanded(drawer.classList.contains('expanded'));
 renderUpdates();
 if(!busy)$('#modelFeedback').hidden=true;
 else if(lastModelTask)renderTask(lastModelTask.msg,lastModelTask.task);
 for(const [i,row] of all('#types .type').entries()){
   const name=tr(i?'译文':'原文');
   row.querySelector('span').textContent=name;
   fontLabels(row,i?'B':'A');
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
 listFonts();
 section(sectionName,false);
 $('#message').textContent=tr(lastState.text);
 if(machine&&!probing)hardwareResult({info:machine});
 if(sessions.options[0])sessions.options[0].text=tr('本次字幕');
 studio.slideNav();
 if(inventory.tiny)storage();
 sourceStatus();
 renderEndpointQuick();renderAsrPresets();renderObsStatus();
 if(lastExportMsg){$('#exportHint').textContent=lastExportMsg.file?tr('已导出')+' · '+lastExportMsg.dir+'\\'+lastExportMsg.file:tr('未能导出，请检查记录内容、目录权限和剩余空间。')}
 if(lastSummarySavedMsg){$('#summaryHint').textContent=tr('已保存摘要')+' · '+lastSummarySavedMsg.dir+'\\'+lastSummarySavedMsg.file}
 if(onboardingDialog.open)renderOnboarding();
 if(modelGuideDialog.open)renderModelGuide(activeGuideTab);
 if(endpointDialog.open)renderEndpointDialog();
 closeHelpPopover();
 drawLog();renderRecords();closeFinder();
 // WebView2 clones the selected option. Translating its text in place does
 // not refresh that clone when the value stays the same.
 if(richMenus)for(const label of all('select > button > selectedcontent')){
  const option=label.closest('select').selectedOptions[0];
  if(option&&label.textContent!==option.textContent)
   label.replaceChildren(...Array.from(option.childNodes,node=>node.cloneNode(true)))
 }
}
function applyTheme(){
 const theme=['sky','forest','amber','dark'].includes(cfg.uiTheme)?cfg.uiTheme:'sky';
 if(document.documentElement.dataset.theme!==theme)document.documentElement.dataset.theme=theme
}
function refresh(){
 applyTheme();
 for(const [name,face] of previewFaces)if(name!==cfg.fontA&&name!==cfg.fontB){
  document.fonts.delete(face);previewFaces.delete(name)
 }
 updateLanguage();
 renderPowerMode();
 library.sync();
 updateSummaryTarget();
 for(const input of all('[data-exact]')){
  const k=input.dataset.exact,v=cfg[k];
  input.parentElement.hidden=k==='topK'&&cfg.service!=='gemini';
  if(document.activeElement!==input)input.value=v<0?'':String(v);
 }
 for(const k of ['filterEmoji','filterRepetition','filterSymbols'])$('[data-bool='+k+']').disabled=!!cfg.filterChain.trim();
 $('#manualSlicing').hidden=cfg.pace!=='manual';
 $('#sliceIssue').hidden=cfg.minAudio<=cfg.targetAudio&&cfg.targetAudio<=cfg.maxAudio;
 const enabled=[cfg.sendCq,cfg.sendDiscord,cfg.sendTelegram].filter(Boolean).length;
 $('#pushCount').textContent=tr('已启用')+' '+enabled+' / 3';
 $('#pushCount').classList.toggle('enabled',enabled>0);
 modelInput('outputName').parentElement.hidden=!cfg.liveTxt;
 const srtOn=cfg.service!=='off'&&cfg.saveTranslatedSrt;
 const srtButton=$('[data-bool=saveTranslatedSrt]');
 srtButton.disabled=cfg.service==='off';
 modelInput('translatedName').parentElement.hidden=!srtOn;
 $('#srtInfo').textContent=tr(cfg.service==='off'?'请先启用翻译服务，再保存译文 SRT。':'额外保存带时间轴的纯译文字幕。跳过无译文的句子，保留双语记录。重名时另存。');
 $('#installAsr').disabled=cpuEdition()||running||busy;
 const offline=cfg.service==='local', api=cfg.asr!=='local';
 const targets=offline?localTargets():null;

 applyPack();
 if((targets&&!targets[cfg.to])||!Object.hasOwn(lang,cfg.to)||cfg.to==='auto')cfg.to='zh';
 updateBook();
 homeLanguageMenu('from');homeLanguageMenu('to',targets);
 all('[data-key]').forEach(el=>{if(el===proxyAddress&&proxyEditing)return;const k=el.dataset.key;if(k==="readingColor"||k==="readingSize")return;const v=el.type==='range'?rangeControlValue(k,cfg[k]):cfg[k];if(el.value!==String(v??''))el.value=v??'';if(el.type==='range')paintRange(el)});
 syncReading();
 syncIdleSettings();
 $('#songSummary').textContent=$('#songMethod').selectedOptions[0]?.textContent||'';
 keys();
 all('[data-choice]').forEach(group=>group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',cfg[group.dataset.choice]===b.dataset.val)));
 all('[data-bool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bool==='saveTranslatedSrt'?srtOn:cfg[b.dataset.bool]));
 $('#webActions').hidden=cfg.source!=='url';
 for(const b of all('#listenWeb,#listenMember,#playMember,#browserPlay'))b.disabled=running||busy||moving||benchmarking;
 renderEndpointQuick();renderAsrPresets();
 $('#fileRow').hidden=cfg.source!=='file';$('#urlRow').hidden=cfg.source!=='url';
 $('#systemAudioBar').hidden=cfg.source!=='system';
 renderAudioApps();
 $('#dualReverseToggle').hidden=!cfg.dualChannel;
 renderObsStatus();
 $('#swap').disabled=!homeLanguages.includes(cfg.from)||!homeLanguages.includes(cfg.to)||(!!targets&&!targets[cfg.from]&&!directPair())||cfg.service==='off';
 modelInput('to').disabled=cfg.service==='off';
 const direct=activeCjk();
 const localTitle=direct&&cfg.from!=='auto'?({m2m:'M2M100',nllb:'NLLB',opus:'OPUS-MT'})[cfg[directFields[direct]]]:'';
 $('#useEngine').innerHTML=(localTitle||serviceNames[cfg.service])+'<i>'+svg('right')+'</i>';
 describeModel();
 for(const button of all('header [data-tab]')){
  button.title=button.querySelector('span').textContent;
  button.setAttribute('aria-label',button.title)
 }
 $('#remoteHint').hidden=!api||extensionAsr(cfg.asr);
  for(const k of ['sizeA','sizeB'])$('#'+k).textContent=cfg[k];
 termsValid();controls();studio.reflect();
 if(tab==='dictionary'){termList.sync();corrections.render()}
 preview();visibility(show);pending();recording.reflect();
 $('#start span').textContent=running?tr('停止'):startLabel();
 $('#start').title=$('#start span').textContent+' (Ctrl + Enter)';
}
function updateMetrics(data,reset=false){
 for(const el of all('#sessionMetrics [data-stat]')){
  const key=el.dataset.stat, v=data[key];
  if(reset)el.textContent='—';
  if(!Number.isFinite(v))continue;
  el.textContent=v+(key==='memoryMB'?' MB':key==='cpu'?'%':key.endsWith('Ms')?' ms':'')
 }
}
function songStatus(msg){
 const el=$('#coverStatus');
 const labels={listening:'等待清晰唱词',query:'正在反查歌名',pending:'等待下一句确认',tracking:'歌词同步中',holding:'正在重新定位',missing:'请添加歌词或开启联网反查',network:'联网反查暂不可用，继续本地匹配',error:'唱词识别暂不可用'};
 const label=msg&&Object.hasOwn(labels,msg.state)?tr(labels[msg.state]):'';
 el.hidden=!label;
 el.textContent=el.title=label+[msg?.title,msg?.state==='tracking'&&msg.rate?msg.rate+'%':''].filter(Boolean).map(v=>' · '+v).join('');
}
function state(s){
 if(!s.running)songStatus();
 if(!running&&s.running)updateMetrics({},true);
 const current=active||cfg;
 const cloud=current.service==='gemini'&&(current.source!=='file'||current.fileRealtime);
 const lookup=current.songLookup&&current.songProvider==='cover'&&current.coverOnline;
 $('#sessionMetrics [data-lookup]').hidden=!lookup;
 $('#sessionMetrics').style.setProperty('--columns',5+(cloud?2:0)+(lookup?1:0));
 for(const node of all('#sessionMetrics [data-cloud]'))node.hidden=!cloud;
 $('#sessionMetrics').classList.toggle('cloud',cloud);
 $('#sessionMetrics').hidden=!s.running;
 lastState=s;running=s.running;if(running)demoIndex=null;else recording.stopped();
 replay.refreshButtons();if(tab==='records')hint();
 $('#activity').hidden=!running||!!s.error;$('#dot').hidden=!$('#activity').hidden;
 $('#message').textContent=tr(s.text);
 if(s.error)showErrorAlert(s.text);
 else clearErrorToast(false),$('.status').classList.remove('error'),$('#dismissStatus').hidden=true;
 $('#start').disabled=(moving||benchmarking)&&!running;$('#start').classList.toggle('stop',running);
 $('#start i').innerHTML=svg(running?'stop':'play');
 refresh()
}
function commit(){refresh();send('config',true);if(!running && lastState.error)state({running:false,text:tr('就绪')})}
function notice(text,error=true){
 $('#message').textContent=tr(text);
 if(error)showErrorAlert(text);
 else clearErrorToast(false),$('.status').classList.remove('error'),$('#dismissStatus').hidden=true;
 $('#start').disabled=(moving||benchmarking)&&!running
}
const validationFailure=(text,page,field)=>{chooseTab(page);if(page==='engine')section(field==='proxy'?'network':(field&&modelInput(field)?.closest('#services'))?'services':'models');if(field)$('[data-key="'+field+'"]').focus();notice(text);return false};
function updateGeminiInheritance(){
 const button=$('[data-bool=inheritGeminiKey]');
 button.disabled=!!cfg.geminiAsrEndpoint.trim()||legacyGemini();
 button.setAttribute('aria-pressed',!button.disabled&&cfg.inheritGeminiKey)
}
function checkGeminiAsr(){
 const url=cfg.geminiAsrEndpoint.trim();
 if(url&&!validBase(url,'gemini'))return validationFailure(tr('请填写有效的转写地址'),'engine','geminiAsrEndpoint');
 if(!saved('geminiAsrKey')&&(url||!cfg.inheritGeminiKey||legacyGemini()||!saved('geminiKey')))
  return validationFailure(tr('请填写语音识别密钥'),'engine','geminiAsrKey');
 return true
}
function validate(){
 const fail=validationFailure;
 const issue=setupIssue();
 if(issue?.block&&issue.action!=='prepare'){
  chooseTab('main');$('#setupAction').focus();notice(issue.title);return false
 }
 if(cfg.proxyMode==='manual'&&!saveProxyAddress())return fail(tr('请填写有效的代理地址和端口'),'engine','proxy');
 const alertField=(page,id,message)=>{
  chooseTab('engine');section(page);const el=$(id);revealDetails(el);
  el.focus();notice(tr(message));return false
 };
 if(['gpt','custom','gemini','ollama'].includes(cfg.service)){
  if(cfg.retry&&!modelInput('retryLimit').validity.valid)return alertField('services','[data-key=retryLimit]','请检查数值范围');
  const bad=all('[data-exact]').find(el=>!el.parentElement.hidden&&!el.validity.valid);
  if(bad){$('#advancedTranslation').open=true;return alertField('services','[data-exact='+bad.dataset.exact+']','请检查数值范围')}
 }
 if(cfg.obsEnabled&&(!Number.isInteger(Number(cfg.obsPort))||Number(cfg.obsPort)<1024||Number(cfg.obsPort)>65535)){
  return alertField('push','[data-key=obsPort]','OBS 端口需在 1024–65535 之间')
 }
 if(cfg.filterChain.split(',').some(x=>x.trim()&&!/^(symbol|emoji|repetition|chinese|english|japanese)_filter$/.test(x.trim())))return alertField('models','[data-key=filterChain]','请检查过滤器名称');
 if(cfg.pace==='manual'&&(cfg.minAudio>cfg.targetAudio||cfg.targetAudio>cfg.maxAudio))return alertField('audio','[data-key=targetAudio]','分段长度需满足最短 ≤ 目标 ≤ 最长');
 const invalid=all('#audio input[type=number]').find(el=>!el.closest('#manualSlicing[hidden]')&&(!el.value||!el.validity.valid));
 if(invalid)return alertField(invalid.closest('.settingsPage').id,'[data-key='+invalid.dataset.key+']','请检查数值范围');
 if(cfg.service==='gemini'&&legacyGemini())return alertField('services','#useGoogle','请先处理旧版 Gemini 地址');
 if(['custom','gpt'].includes(cfg.service)&&cfg.extraBody.trim()){
  try{const extra=JSON.parse(cfg.extraBody);if(!extra||typeof extra!=='object'||Array.isArray(extra))throw Error()}
  catch{return alertField('services','[data-key=extraBody]','扩展请求体须为 JSON 对象')}
 }
 for(const [bad,field] of [[cfg.sendCq&&!validBase(cfg.cqUrl.split('?')[0]),'cqUrl'],[cfg.sendTelegram&&(!saved('chatId')||!saved('telegramToken')),'telegramToken'],[cfg.sendDiscord&&!saved('discordHook'),'discordHook']]){
  if(bad)return alertField('push','[data-key='+(field==='telegramToken'&&saved(field)?'chatId':field)+']','请补齐已启用的推送设置')
 }
 if(cfg.useTerms&&cfg.service!=='off'&&!termsValid()){
  chooseTab('dictionary');termList.openBatch();notice(tr('请检查术语词典'));return false
 }
 if(cfg.source==='system'&&cfg.sceneBook&&cfg.captureAppName&&!cfg.captureAppPid){
  command('audioApps');return fail(tr('场景中的应用不可用，请重新选择'),'main')
 }
 if(!(cfg.tabAudio&&cfg.source==='system')&&machine&&['system','mic'].includes(cfg.source)&&cfg[cfg.source+'Device']&&machine.devices[cfg.source].filter(d=>d.id===cfg[cfg.source+'Device']).length!==1){
  focusDevice();notice(tr('指定的设备不可用，请刷新或改用系统默认'));return false
 }
 if(cfg.source==='file'&&!cfg.file)return fail(tr('请先选择音频或视频文件'),'main');
 if(cfg.source==='url'&&!/^https?:\/\/\S+$/i.test(cfg.url.trim()))return fail(tr('请填写完整的 HTTP 或 HTTPS 网址'),'main','url');
 if(cfg.service!=='off'&&cfg.from===cfg.to)return fail(tr('原文和译文相同，请更换语言或选择仅转写'),'main','from');
 if(cfg.asr==='local'&&cfg.multiSpeaker&&!inventory.nemotron3?.ready)return alertField('models','#prepareSpeaker',lookingForModel(inventory.nemotron3)?'正在查找本地模型…':'请在「语音识别」下载或修复 Nemotron 3 说话人模型');
 if(trelisMode(cfg)){
  if(cfg.targetSpeaker&&inventory.trelis?.targetSpeaker===false)return alertField('models','[data-bool=targetSpeaker]','请使用含 TSE 模型的试用版，或关闭目标说话人提取');
  if(inventory.trelis?.runtime===false)return alertField('models','[data-bool=separateOverlap]','请使用含 Trelis 运行库的试用版，或关闭人声分离');
  if(!['auto','cuda'].includes(cfg.accelerator))return alertField('models','[data-bool=separateOverlap]','Trelis 需要 NVIDIA 显卡，请选择自动或 CUDA 加速');
  if(!inventory.trelis?.ready)return alertField('models','#prepareTrelis',lookingForModel(inventory.trelis)?'正在查找本地模型…':'请下载或修复 Trelis 人声分离模型');
 }
 if(maskedMode(cfg)){
  if(!['ja','en'].includes(cfg.from))return fail(tr('Nemotron 3.5 试用版请指定原文为日语或英语'),'main','from');
  if(cfg.source==='system'&&cfg.dualChannel)return alertField('models','[data-bool=maskedAsr]','请关闭双路对话或切回 Whisper');
  if(cfg.service==='local'&&!directPair())return fail(tr('扩展识别搭配离线翻译时请选择支持直译的语言对'),'main','from');
  if(!inventory.nemotron35?.ready)return alertField('models','#prepareMasked',lookingForModel(inventory.nemotron35)?'正在查找本地模型…':'请下载或修复 Nemotron 3.5 ASR 模型');
 }else if(cfg.asr==='local'){
  if(cfg.mode==='folder'&&!cfg.modelDir)return fail(tr('请先选择 Faster-Whisper 模型目录'),'engine','mode');
  if(cfg.mode.endsWith('.en')&&!['en','auto'].includes(cfg.from))return fail(tr('英语专用模型不支持当前原文语言'),'main','from');
  if(cfg.mode==='turbo'&&cfg.service==='local'&&cfg.from!=='en'&&!directPair())return fail(tr('Turbo 不适合英语中转，请选其他模型或翻译服务'),'engine','mode');
  if(cfg.mode!=='folder'&&lookingForModel(inventory[cfg.mode]))return fail(tr('正在查找本地模型…'),'engine','mode');
  if(inventory[cfg.mode]?.ready===false)return fail(cfg.mode==='tiny'?tr('请从完整安装包恢复内置模型'):tr('请先下载当前模型，或切回内置 Tiny'),'engine','mode');
 }
 const required=neededModel();
 if(required&&lookingForModel(translationModels?.[required]))return fail(tr('正在查找本地模型…'),'engine','service');
 if(required&&translationModels?.[required]?.ready===false){
  selectedPairId=required;pairStamp='';translationLibrary();
  chooseTab('engine');section('services');
  $('#pairLibraryDetails').open=true;
  revealSetting($('#pairManageActions [data-op=download]')||$('#packLibrary'));
  notice(tr('请先下载或修复翻译模型')+' · '+translationName(required));
  return false
 }
 if(cfg.asr==='speech'){
  const clean=normalizeBaseUrl(cfg.speechEndpoint,'speech');
  if(clean!==cfg.speechEndpoint){cfg.speechEndpoint=clean;modelInput('speechEndpoint').value=clean}
  if(!validBase(cfg.speechEndpoint,'speech'))return fail(tr('请填写有效的转写地址'),'engine','speechEndpoint');
 }
 for(const k of ['asrParallel','asrTimeout','translationParallel']){
  const el=modelInput(k);
  const translation=k==='translationParallel';
  const enabled=translation?['gpt','gemini','custom'].includes(cfg.service):['api','speech','geminiAsr'].includes(cfg.asr);
  if(enabled&&!el.validity.valid)return alertField(translation?'services':'models','[data-key="'+k+'"]','请检查数值范围')
 }
 if(cfg.asr==='geminiAsr'&&!checkGeminiAsr())return false;
 if(['api','speech','geminiAsr'].includes(cfg.asr)){
  const k=cfg.asr==='api'?'asrModel':cfg.asr+'Model';
  if(!cfg[k].trim())return fail(tr('请填写识别模型名称'),'engine',k)
 }
 if(extensionAsr(cfg.asr)&&cfg.asr!=='hf'&&cfg.whisperModel.endsWith('.en')&&!['en','auto'].includes(cfg.from))return fail(tr('英语专用模型不支持当前原文语言'),'main','from');
 if(cfg.asr==='api'&&!saved('asrKey')&&!(cfg.inheritKey&&saved('gptKey')))return fail(tr('请填写语音识别密钥'),'engine','asrKey');
 if(cfg.asr!=='local'&&cfg.service==='local'&&cfg.from!=='en'&&!directPair())return fail(tr('请为接口识别选择支持离线直译的语言对。'),'main','from');
 if(['gpt','gemini'].includes(cfg.service)&&!saved(cfg.service+'Key'))return fail(tr('请填写翻译服务密钥'),'engine',cfg.service+'Key');
 if(['custom','gpt','gemini','ollama'].includes(cfg.service)&&!cfg[cfg.service+'Model'].trim())return fail(tr('请填写翻译模型名称'),'engine',cfg.service+'Model');
 if(cfg.service==='ollama'){
  if(!cfg.ollamaEndpoint.trim())cfg.ollamaEndpoint='http://127.0.0.1:11434/v1';
  const clean=normalizeBaseUrl(cfg.ollamaEndpoint,'custom');
  if(clean!==cfg.ollamaEndpoint){cfg.ollamaEndpoint=clean;modelInput('ollamaEndpoint').value=clean}
  if(!validBase(cfg.ollamaEndpoint,'custom'))return fail(tr('请使用 HTTPS 或本机服务地址'),'engine','ollamaEndpoint');
 }
 if(cfg.service==='custom'){
  const clean=normalizeBaseUrl(cfg.endpoint,'custom');
  if(clean!==cfg.endpoint){cfg.endpoint=clean;modelInput('endpoint').value=clean}
  if(!validBase(cfg.endpoint,'custom'))return fail(tr('请使用 HTTPS 或本机服务地址'),'engine','endpoint');
 }
 return true
}
all('[data-tab]').forEach(b=>b.onclick=()=>chooseTab(b.dataset.tab));
all('[data-cycle=captionDisplay]').forEach(b=>b.onclick=cycleCaptionDisplay);
all('[data-bool]').forEach(b=>b.onclick=()=>{
 const k=b.dataset.bool;cfg[k]=!cfg[k];
 if(k==='replayAudio'&&!cfg[k])replay.stop();
 if(k==='maskedAsr'&&cfg[k])cfg.separateOverlap=false;
 if(k==='separateOverlap'&&cfg[k])cfg.maskedAsr=false;
 if(k==='sourceOnly'&&cfg.sourceOnly)cfg.translationOnly=false;
 if(k==='translationOnly'&&cfg.translationOnly)cfg.sourceOnly=false;
 if(ASR_PARAM_KEYS.includes(k))syncActiveAsrPreset();
 if(k==='debugMode'&&!cfg[k])clearPromptLogs();
 if(k==='inheritKey')clearList('asr');
 if(k==='inheritGeminiKey')clearList('geminiAsr');
 if(k==='reuseLocal')mergeLocal();
 commit();
 if(k==='reuseLocal')command('chooseDir',{target:'refreshSearch'})
});
all('[data-choice]').forEach(group=>group.querySelectorAll('button').forEach(b=>b.onclick=()=>{
 const key=group.dataset.choice;
 if(key==='proxyMode')return selectProxy(b.dataset.val);
 cfg[key]=b.dataset.val;commit();
 if(key==='source'&&cfg.source==='system')command('audioApps');
 if(key==='source'&&cfg.source==='file'&&!cfg.file)send('file');
 if(key==='source'&&cfg.source==='url')$('[data-key=url]').focus()
}));
let frame=0,ipcTimer=0;
function flushRangeIpc(){
 clearTimeout(ipcTimer);ipcTimer=0;
 studio.checkProfile();
 pending();send('config',true)
}
function scheduleRangeIpc(live){
 if(live){
  // Dragging never waits for native rendering. The release always sends the final value.
  if(!ipcTimer)ipcTimer=setTimeout(()=>{
   ipcTimer=0;send('config',true)
  },72)
 }else{
  clearTimeout(ipcTimer);ipcTimer=setTimeout(flushRangeIpc,180)
 }
}
function syncIdleSettings(){
 const hide=$('[data-key=idleHideSec]');
 for(const opt of hide.options)opt.disabled=+opt.value>0&&+opt.value<=cfg.idleDimSec;
 if(cfg.idleHideSec&&cfg.idleHideSec<=cfg.idleDimSec){
  cfg.idleHideSec=+Array.from(hide.options).find(o=>+o.value>cfg.idleDimSec).value;
  hide.value=cfg.idleHideSec
 }
 const slider=$('[data-key=idleOpacity]');
 slider.disabled=!cfg.idleDimSec;
 $('#idleOpacityValue').textContent=cfg.idleOpacity+'%';
 slider.setAttribute('aria-valuetext',cfg.idleOpacity+'%')
}
function syncReading(){
 const limit=Math.min(48,Math.max(12,cfg.sizeA));
 if(cfg.readingSize)cfg.readingSize=Math.max(6,Math.min(limit,cfg.readingSize));
 const size=cfg.readingSize||Math.round(cfg.sizeA/2);
 $('#readingTools').hidden=cfg.readingMode==='off';
 $('#readingSizeValue').textContent=size;
 const slider=$('#readingSize');
 if(slider.max!==String(limit))slider.max=limit;
 if(slider.value!==String(size))slider.value=size;
 paintRange(slider);
 $('#readingInk').value=cfg.readingColor||cfg.colorA;
 $('#resetReading').disabled=!cfg.readingSize&&!cfg.readingColor
}
$('#resetReading').onclick=()=>{cfg.readingSize=0;cfg.readingColor='';commit()};
function updateStyle(){
 frame=0;preview()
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
 if(el.classList.contains('hasSuggestions')&&/^["“「]/.test(el.value.trim()))return;
 if(k==='terms')return editTerms(el);
 if(k==='proxy'){proxyEditing=true;showProxyError(false);return}
 if(k==='url')$('#formatList').hidden=true;
 if(['endpoint','speechEndpoint','cqUrl','geminiEndpoint','geminiAsrEndpoint'].includes(k))resetEndpoint(k,el.value);
 if(el.type==='number'&&k!=='keepDays'){
  if(!el.value||!el.validity.valid)return;
  cfg[k]=Number(el.value);
  if(ASR_PARAM_KEYS.includes(k))syncActiveAsrPreset();
  if(k==='obsPort'){renderObsStatus();send('config',true);return}
  $('#sliceIssue').hidden=cfg.minAudio<=cfg.targetAudio&&cfg.targetAudio<=cfg.maxAudio;
  pending();send('config',true);return
 }
 if(el.type==='password')clearList(k.slice(0,-3));
  if(k==='keepDays'){
    if(!el.validity.valid||!el.value)return;
    return
 }
 if(k==='bg')setBackground(el.value);
 const prevFrom=cfg.from;
 cfg[k]=el.type==='range'?parseRangeValue(k,el.value):['idleDimSec','idleHideSec'].includes(k)?Number(el.value):el.value;
 if(k==='geminiAsrEndpoint'||k==='geminiEndpoint')updateGeminiInheritance();
 if(k==='from')autoSwitchAsrPreset(prevFrom,cfg.from);
 if(ASR_PARAM_KEYS.includes(k))syncActiveAsrPreset();
 if(k==='filterChain')for(const name of ['filterEmoji','filterRepetition','filterSymbols'])$('[data-bool='+name+']').disabled=!!cfg.filterChain.trim();
 if(el.type==='password'){editedKeys.add(k);keys()}
 if(el.type==='range'){
   paintRange(el);
   const sample=$('#sample');
   if(k==='idleOpacity')syncIdleSettings();
   else if(k==='opacity'){
    $('#opacityValue').textContent=cfg.opacity+'%';studio.background();
    sample.style.background=cfg.bg+Math.round(cfg.opacity*2.55).toString(16).padStart(2,'0')
   }else if(k==='cornerRadius'){
    $('#radiusValue').textContent=cfg.cornerRadius+' px';
    studio.radius()
   }else if(k==='motionMs'){
    studio.motionTiming()
   }else if(k==='width'){
    const wv=$('#widthValue');wv.textContent=cfg.autoWidth?tr('随文字变化'):cfg.width+' px';wv.classList.toggle('is-default',cfg.autoWidth);
    studio.fit()
   }else if(k==='panelFade')$('#panelValue').textContent=cfg.panelFade+'%';
   else if(k==='sizeA'||k==='sizeB'||k==='readingSize'){
    if(k!=='readingSize')$('#'+k).textContent=cfg[k];
    if(k!=='sizeB')syncReading();
    studio.fit()
   }else if(k==='pairs'){
    $('#pairsValue').textContent=tr(cfg.pairs+' 组');
    if(!frame)frame=requestAnimationFrame(updateStyle)
   }else{
    updateSliderLabels();
    const exact=document.querySelector('[data-exact="'+k+'"]');
    if(exact&&document.activeElement!==exact)exact.value=cfg[k]<0?'':String(cfg[k])
   }
   scheduleRangeIpc(k==='panelFade'||!!el.closest('#style'))
 }else if(el.type==='color'){
   if(k==='bg')all('[data-bg]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bg===cfg.bg));
   if(k!=='colorB')syncReading();
   studio.swatches();
   if(!frame)frame=requestAnimationFrame(updateStyle);
   scheduleRangeIpc(true)
 }else if(el.tagName==='SELECT'){commit();if(k==='motion'){if(motionTimer)clearTimeout(motionTimer);motionTimer=setTimeout(()=>replayMotion(true),140)}if(k==='service'&&cfg.service==='local')triggerOfflineBanner(true)}else {if(k.endsWith('Model'))describeModel();pending();send('config',true)}
}));
for(const el of all('input[type=range]:not(#cueSeek):not(#takeSeek),input[type=color]')){
 el.addEventListener('change',()=>{
  if(el.type==='color'&&['colorA','colorB'].includes(el.dataset.key))studio.rememberInk(el.value);
  flushRangeIpc()
 })
}
// For large pastes, perform one textarea update instead of a native edit
// per line. Preserve the selected range and support undoing the whole paste.
const termsEditor=$('#terms');
let pastedBook=null;
// The line-based text remains the sole persisted representation. Only build
// controls for the visible page, even for a multi-megabyte imported dictionary.
const termList=(()=>{
 const form=$('#termForm'),source=$('#termSource'),target=$('#termTarget'),save=$('#termSave'),cancel=$('#termCancel');
 const search=$('#termSearch'),batch=$('#termBatch'),rows=$('#termRows'),problem=$('#termProblem');
 const fields=[source,target],pageSize=60;
 let route='',text='',language='',editing=-1,draft=null,scope='',delay,limit=pageSize;
 function clearIssue(){
  for(const input of fields)input.removeAttribute('aria-invalid');
  problem.hidden=true;problem.textContent=''
 }
 function fail(index,label){
  clearIssue();
  fields[index].setAttribute('aria-invalid','true');
  problem.textContent=tr(label);problem.hidden=false;
  fields[index].focus()
 }
 function controls(){
  const edit=editing!==-1,raw=!termsEditor.hidden;
  cancel.hidden=!edit;
  save.querySelector('span').textContent=tr(edit?'保存':'添加');
  save.querySelector('i').innerHTML=svg(edit?'check':'plus');
  batch.textContent=tr(raw?'返回列表':'批量编辑');
  batch.setAttribute('aria-expanded',String(raw));
  form.hidden=search.hidden=rows.hidden=raw;
  $('#termBatchHint').hidden=!raw;
  const sample={ja:'東京',ko:'도쿄',en:'Tokyo',zh:'东京'};
  const hint=code=>sample[code]?tr('例如 {term}').replace('{term}',sample[code]):'';
  source.placeholder=hint(cfg.from);
  target.placeholder=hint(cfg.to)
 }
 function reset(restore=false){
  [source.value,target.value]=restore&&draft?draft:['',''];
  editing=-1;draft=null;clearIssue();controls()
 }
 function startEdit(index,pair){
  if(editing===-1)draft=fields.map(input=>input.value);
  editing=index;[source.value,target.value]=pair;
  clearIssue();controls();
  for(const row of rows.querySelectorAll('.termEdit'))row.setAttribute('aria-pressed',row.dataset.line===String(index));
  source.focus();source.select()
 }
 function apply(next){
  if(next.length>termLimit/3&&termEncoder.encode(next).length>termLimit){
   fail(1,'词典超过 8 MiB，已保留原内容。');return false
  }
  pastedBook=null;termsEditor.value=next;
  editTerms(termsEditor);flushTerms();text=cfg.terms;
  return true
 }
 function submit(){
  const a=source.value.trim(),b=target.value.trim();
  const issue=termIssue(a,b);
  if(issue)return fail(...issue);
  const lines=cfg.terms.split('\n'),key=a.toLowerCase();
  if(lines.some((line,i)=>i!==editing&&termParts(line)[0].toLowerCase()===key))return fail(0,'原词已存在，点对应词条即可修改。');
  const entry=a+'='+b;
  if(editing===-1){
   if(!apply(cfg.terms?entry+'\n'+cfg.terms:entry))return
  }else{
   lines[editing]=entry;
   if(!apply(lines.join('\n')))return
  }
  if(editing===-1||search.value){search.value='';limit=pageSize;rows.scrollTop=0}
  reset(true);render();source.focus()
 }
 async function remove(index,[a,b]){
  const key=route,previous=text;
  if(!await askAction('删除这条术语？',a+' → '+b,'删除'))return;
  if(key!==bookKey||previous!==cfg.terms)return;
  const lines=previous.split('\n');
  lines.splice(index,1);
  if(!apply(lines.join('\n')))return;
  if(editing===index)reset(true);
  else if(editing>index)editing--;
  render();source.focus()
 }
 function render(){
  clearTimeout(delay);
  if(rows.hidden)return;
  const query=search.value.trim()?searchQuery(search.value):null;
  const frag=document.createDocumentFragment();
  let count=0,index=0;
  for(let start=0;start<text.length;index++){
   const end=text.indexOf('\n',start);
   const line=text.slice(start,end<0?text.length:end);
   start=end<0?text.length:end+1;
   if(!line.trim())continue;
   const pair=termParts(line);
   if(query&&!Number.isFinite(query.score(pair)))continue;
   if(++count>limit){
    const more=document.createElement('button');
    more.type='button';more.className='textlink termMore';more.textContent=tr('显示更多');
    more.onclick=()=>{limit+=pageSize;render();rows.children[count-1]?.querySelector('button')?.focus({preventScroll:true})};
    frag.append(more);break
   }
   const row=document.createElement('div'),edit=document.createElement('button'),del=document.createElement('button');
   const i=index;
   row.className='termRow';edit.type=del.type='button';edit.className='termEdit';del.className='termRemove';
   edit.dataset.line=i;edit.setAttribute('aria-pressed',String(i===editing));
   edit.title=pair.join(' → ');edit.setAttribute('aria-label',tr('编辑')+' '+edit.title);
   del.title=tr('删除');del.setAttribute('aria-label',tr('删除')+' '+pair[0]);
   for(const value of pair){
    const span=document.createElement('span');
    span.textContent=value;span.dir='auto';edit.append(span)
   }
   edit.insertAdjacentHTML('beforeend',svg('editName'));del.innerHTML=svg('trash');
   edit.onclick=()=>startEdit(i,pair);del.onclick=()=>remove(i,pair);
   row.append(edit,del);frag.append(row)
  }
  if(!count){
   const empty=document.createElement('div');
   empty.className='termEmpty';
   empty.textContent=tr(query?'没有匹配的词条':'填好译词后按回车，继续添加下一条');
   frag.append(empty)
  }
  const pos=rows.scrollTop;
  rows.replaceChildren(frag);rows.scrollTop=pos
 }
 function sync(){
  const nextScope=cfg.sceneBook?$('#profileSelect').value:'';
  const changed=bookKey!==route||scope!==nextScope;
  if(!changed&&text===cfg.terms&&language===locale)return;
  if(changed||(text!==cfg.terms&&editing!==-1)){
   reset();search.value='';limit=pageSize;rows.scrollTop=0
  }
  if(changed)termsEditor.hidden=true;
  if(!termsValid())termsEditor.hidden=false;
  route=bookKey;scope=nextScope;text=cfg.terms;language=locale;
  controls();render()
 }
 function openBatch(){
  clearIssue();termsEditor.hidden=false;controls();termsEditor.focus()
 }
 batch.onclick=()=>{
  if(termsEditor.hidden)return openBatch();
  flushTerms();
  if(!termsValid()){termsEditor.focus();return}
  termsEditor.hidden=true;
  if(cfg.terms!==text&&editing!==-1)reset(true);
  text=cfg.terms;controls();render();source.focus()
 };
 search.oninput=()=>{
  limit=pageSize;rows.scrollTop=0;clearTimeout(delay);
  if(text.length>8192)delay=setTimeout(render,140);else render()
 };
 source.onpaste=e=>{
  const value=e.clipboardData?.getData('text/plain')?.trimEnd();
  if(!value||!value.includes('\t')||target.value||source.selectionEnd-source.selectionStart!==source.value.length)return;
  const columns=value.split('\t');
  if(columns.length!==2||/[\r\n]/.test(value))return;
  e.preventDefault();clearIssue();
  [source.value,target.value]=columns;target.focus()
 };
 for(const input of fields){
  input.oninput=clearIssue;
  input.onkeydown=e=>{
   if(e.isComposing||e.keyCode===229||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key==='Enter'){
    e.preventDefault();
    if(input===source){target.focus();target.select()}else submit()
   }else if(e.key==='Escape'&&editing!==-1){e.preventDefault();cancel.click()}
  }
 }
 save.onclick=submit;
 cancel.onclick=()=>{reset(true);render();source.focus()};
 return {sync,openBatch}
})();
function insertBook(event,text){
 if(!event.cancelable||!text)return;
 const columns=text.includes('\t')&&text.split(/\r?\n/).every(line=>!line.trim()||line.split('\t').length===2);
 if(text.length<8192&&!columns)return;
 if(columns)text=text.replaceAll('\t','=');
 event.preventDefault();
 const before=termsEditor.value,start=termsEditor.selectionStart,end=termsEditor.selectionEnd;
 const inserted=text.replace(/\r\n?/g,'\n');
 const after=before.slice(0,start)+inserted+before.slice(end);
 if(after.length>termLimit/3&&termEncoder.encode(after).length>termLimit){
  notice(tr('词典超过 8 MiB，已保留原内容。'));return
 }
 pastedBook={before,after,start,end,caret:start+inserted.length,key:bookKey};
 termsEditor.value=after;
 termsEditor.setSelectionRange(pastedBook.caret,pastedBook.caret);
 editTerms(termsEditor)
}
termsEditor.addEventListener('paste',event=>insertBook(event,event.clipboardData?.getData('text/plain')));
termsEditor.addEventListener('beforeinput',event=>{
 if(!event.isComposing&&['insertText','insertFromPaste'].includes(event.inputType))insertBook(event,event.data)
});
termsEditor.addEventListener('keydown',event=>{
 if(!pastedBook||pastedBook.key!==bookKey||event.isComposing||!event.ctrlKey||event.altKey)return;
 const key=event.key.toLowerCase(),redo=key==='y'||(event.shiftKey&&key==='z');
 if((key!=='z'&&!redo)||termsEditor.value!==(redo?pastedBook.before:pastedBook.after))return;
 event.preventDefault();
 termsEditor.value=redo?pastedBook.after:pastedBook.before;
 termsEditor.setSelectionRange(redo?pastedBook.caret:pastedBook.start,redo?pastedBook.caret:pastedBook.end);
 editTerms(termsEditor)
});
termsEditor.addEventListener('blur',flushTerms);
window.addEventListener('pagehide',flushTerms);
$('#pick').onclick=()=>send('file');
$('#useEngine').onclick=()=>{chooseTab('engine');section('services')};
$('#modeHint').onclick=$('#modelShortcut').onclick=()=>{chooseTab('engine');section('models')};
const dayInput=$('[data-key=keepDays]');
dayInput.onchange=()=>{if(dayInput.validity.valid&&dayInput.value){cfg.keepDays=Number(dayInput.value);send('config',true)}else dayInput.value=cfg.keepDays};
dayInput.onblur=()=>dayInput.value=cfg.keepDays;
for(const [field,kind] of [['endpoint','custom'],['speechEndpoint','speech']]){
 const input=modelInput(field);
 input?.addEventListener('change',()=>{
  const raw=input.value,clean=normalizeBaseUrl(raw,kind);
  if(clean&&clean!==raw.trim()){
   resetEndpoint(field,clean);cfg[field]=clean;input.value=clean;
   renderEndpointQuick();pending();send('config',true);
   notice(tr('已自动整理基础地址'),false)
  }else renderEndpointQuick()
 })
}
$('#playMember').onclick=$('#browserPlay').onclick=()=>send('browserPlay',true);
$('#listenWeb').onclick=$('#listenMember').onclick=()=>{
 if(running||busy||moving||benchmarking)return;
 cfg.source='system';chooseTab('main');commit();
 if(!running&&!$('#start').disabled)$('#start').click()
};
$('#speechManageSelect').onchange=e=>{selectedSpeechId=e.target.value;storageStamp='';storage()};
$('#pairManageSelect').onchange=e=>{selectedPairId=e.target.value;pairStamp='';translationLibrary()};
// Multi-preset ASR parameters & keywords switcher
$('#asrPresetSelect').onchange=e=>{
 const name=e.target.value;
 syncActiveAsrPreset();
 cfg.activeAsrPreset=name;
 if(linkedSchemes.has(name)){
  command('profile',{action:'load',name});return
 }
 const found=(cfg.asrPresets||[]).find(p=>p.name===name);
 if(found)applyAsrPresetData(found);
 else applyAsrPresetData(null);
 asrPresetStamp='';commit();
 if(found)notice(tr('已切换识别参数方案')+' · '+found.name,false)
};
$('#saveAsrPreset').onclick=()=>{
 const active=(cfg.asrPresets||[]).find(p=>p.name===cfg.activeAsrPreset);
 $('#asrPresetName').value=active?active.name:'';
 asrPresetStamp='';renderAsrPresets();
 $('#asrPresetLang').value=active?active.lang:(cfg.from||'');
 $('#asrPresetEditor').hidden=false;
 $('#asrPresetName').focus()
};
$('#cancelAsrPreset').onclick=()=>$('#asrPresetEditor').hidden=true;
$('#confirmAsrPreset').onclick=()=>{
 const name=$('#asrPresetName').value.trim().slice(0,48);
 if(!name){$('#asrPresetName').focus();return notice(tr('请填写方案名称'))}
 if(!schemeReady())return;
 if(!linkedSchemes.has(name)&&Array.from($('#profileSelect').options).some(opt=>opt.value===name)){
  notice(tr('方案已存在，请换一个名字'));return
 }
 const langCode=$('#asrPresetLang').value||'';
 const list=Array.isArray(cfg.asrPresets)?cfg.asrPresets.filter(p=>p.name!==name):[];
 if(list.length>=24)return notice(tr('最多保存 24 套识别方案'));
 cfg.asrPresets=[snapshotAsrParams(name,langCode),...list];
 cfg.activeAsrPreset=name;
 $('#asrPresetEditor').hidden=true;
 asrPresetStamp='';refresh();
 command('profile',{action:'saveAsr',name,config:cfg})
};
$('#asrPresetName').onkeydown=e=>{if(e.key==='Enter'&&!e.ctrlKey)$('#confirmAsrPreset').click()};
$('#deleteAsrPreset').onclick=async()=>{
 const name=cfg.activeAsrPreset;
 if(!name)return;
 if(linkedSchemes.has(name)){
  if(await askAction('移除识别与翻译方案？',name+'\n'+tr('已下载的模型会保留。')))removeScheme(name);
  return
 }
 cfg.asrPresets=(cfg.asrPresets||[]).filter(p=>p.name!==cfg.activeAsrPreset);
 cfg.activeAsrPreset='';
 asrPresetStamp='';commit();
 notice(tr('已删除识别参数方案'),false)
};
// Cookie screenshot click-to-zoom preview
const shotZoomDialog=$('#shotZoomDialog');
for(const btn of all('[data-zoom-shot]'))btn.onclick=()=>{
 const img=btn.querySelector('img');
 if(!img)return;
 $('#shotZoomImg').src=img.src;
 $('#shotZoomImg').alt=img.alt;
 $('#shotZoomTitle').textContent=btn.closest('.cookieStepCard')?.querySelector('.cookieStepHead strong')?.textContent||tr('步骤截图');
 if(!shotZoomDialog.open)shotZoomDialog.showModal()
};
$('#closeShotZoom').onclick=()=>shotZoomDialog.close();
shotZoomDialog.addEventListener('click',e=>{if(e.target===shotZoomDialog)shotZoomDialog.close()});
$('#closeFeedback').onclick=hideModelFeedback;
$('#closeErrorToast').onclick=$('#dismissStatus').onclick=()=>clearErrorToast(true);

// The same help text serves the visible popover and control descriptions.
const helpPopover=$('#helpPopover'),helpPopBody=$('#helpPopBody'),helpPopTitle=$('#helpPopTitle');
const helpClose=$('#closeHelpPop');
let helpTrigger=null,helpAnchor=null;
function labelHelpButtons(){
 for(const btn of all('[data-help-for]')){
  btn.setAttribute('aria-label',tr('查看说明')+' · '+tr(btn.dataset.helpTitle));
  btn.setAttribute('aria-controls','helpPopover');
  btn.setAttribute('aria-haspopup','dialog')
 }
}
function closeHelpPopover(focus=false){
 if(!helpTrigger)return;
 const prev=helpTrigger;helpTrigger=null;helpAnchor=null;
 prev.setAttribute('aria-expanded','false');
 if('hidePopover' in helpPopover&&helpPopover.matches(':popover-open'))helpPopover.hidePopover();
 helpPopover.hidden=true;
 if(helpPopover.parentElement!==document.body)document.body.append(helpPopover);
 if(focus)prev.focus({preventScroll:true})
}
function openHelpPopover(btn,keyboard=false){
 if(helpTrigger===btn){closeHelpPopover(true);return}
 closeHelpPopover();
 const lines=new Map();
 for(const id of btn.dataset.helpFor.split(/\s+/)){
  const node=document.getElementById(id);
  if(!node||node.hidden)continue;
  if(node.querySelector('[data-topic]')){
   for(const part of node.children)lines.set(part.textContent.trim(),tr(part.dataset.topic||''))
  }else for(const text of node.textContent.trim().split(/\n+/))if(text.trim())lines.set(text.trim(),'')
 }
 if(!lines.size)return;
 helpPopTitle.textContent=tr(btn.dataset.helpTitle);
 helpPopover.classList.toggle('topicHelp',[...lines.values()].some(Boolean));
 helpPopBody.replaceChildren(...Array.from(lines,([text,topic])=>{
  const item=document.createElement('li');
  if(topic){
   const label=document.createElement('strong');
   label.textContent=topic;item.append(label)
  }
  const detail=document.createElement('span');detail.textContent=text;item.append(detail);
  return item
 }));
 // A modal makes its siblings inert, including controls in a body-level popover.
 const owner=btn.closest('dialog')||document.body;
 if(helpPopover.parentElement!==owner)owner.append(helpPopover);
 helpTrigger=btn;
 btn.setAttribute('aria-expanded','true');
 helpPopover.hidden=false;
 if('showPopover' in helpPopover)helpPopover.showPopover();
 // Limit the list to the available side of the trigger. Keep its heading in view.
 const pad=12,gap=7,r=btn.getBoundingClientRect();
 helpAnchor=r;
 const top=Math.min(innerHeight-pad,r.top-gap);
 const bottom=Math.max(pad,r.bottom+gap);
 const above=top-pad,below=innerHeight-bottom-pad;
 helpPopover.style.maxHeight='';
 const {width,height}=helpPopover.getBoundingClientRect();
 const up=below<height&&above>below;
 const limit=Math.min(330,Math.max(0,up?above:below));
 Object.assign(helpPopover.style,{
  maxHeight:limit+'px',
  left:Math.max(pad,Math.min(r.left+(r.width-width)/2,innerWidth-width-pad))+'px',
  top:up?'auto':bottom+'px',
  bottom:up?innerHeight-top+'px':'auto'
 });
 helpPopBody.scrollTop=0;
 if(keyboard)helpClose.focus({preventScroll:true})
}
labelHelpButtons();
for(const btn of all('[data-help-for]'))btn.onclick=e=>{
 e.stopPropagation();
 openHelpPopover(btn,e.detail===0)
};
helpClose.onclick=()=>closeHelpPopover(true);
document.addEventListener('pointerdown',e=>{
 if(helpTrigger&&!helpPopover.contains(e.target)&&!e.target.closest('[data-help-for]'))closeHelpPopover()
},true);
document.addEventListener('focusin',e=>{
 if(helpTrigger&&e.target!==helpTrigger&&!helpPopover.contains(e.target))closeHelpPopover()
});
window.addEventListener('resize',()=>closeHelpPopover());
document.addEventListener('scroll',e=>{
 // An earlier scroll into view may be delivered after the click.
 if(!helpAnchor||!e.target.contains(helpTrigger))return;
 const rect=helpTrigger.getBoundingClientRect();
 if(Math.abs(rect.top-helpAnchor.top)>1||Math.abs(rect.left-helpAnchor.left)>1)closeHelpPopover()
},{passive:true,capture:true});
document.addEventListener('close',e=>{
 if(helpTrigger&&e.target.contains(helpTrigger))closeHelpPopover()
},true);


// Model ratings & recommendations dialog
const modelGuideDialog=$('#modelGuideDialog');
let activeGuideTab='speech';
function renderModelGuide(kind){
 activeGuideTab=kind==='translation'?'translation':'speech';
 for(const b of all('[data-guide-tab]'))b.setAttribute('aria-pressed',String(b.dataset.guideTab===activeGuideTab));
 $('#guideIntro').textContent=tr("星级参考速度、负载和用途。\n内存为单个模型的估算值，同时识别和翻译时需相加。");
 const rows=activeGuideTab==='speech'
  ?Object.entries(modelNames).filter(([id])=>id!=='folder').map(([id,label])=>({id,label,size:inventory[id]?.size}))
  :[
   {id:'ja-zh',label:'OPUS-MT · '+tr('按方向直译'),size:translationModels?.['ja-zh']?.download},
   {id:'m2m',label:sharedNames.m2m+' · '+tr('日中双向'),size:translationModels?.m2m?.download},
   {id:'nllb',label:sharedNames.nllb+' · '+tr('日中双向'),size:translationModels?.nllb?.download}
  ];
 $('#guideList').replaceChildren(...rows.map(({id,label,size})=>{
  const profile=modelAdvice[directions.includes(id)?'opus':id.replace(/\.en$/,'')];
  const card=document.createElement('div');card.className='guideCard';
  if(!profile)return card;
  const [score,ram,vram,load,usage]=profile;
  const head=document.createElement('div');head.className='guideCardHead';
  const title=document.createElement('strong');title.textContent=label;
  const rating=document.createElement('span');rating.className='guideScore';
  const stars=document.createElement('span');const filled=Math.max(0,Math.min(5,Math.round(score)));stars.className='stars';stars.textContent='★'.repeat(filled)+'☆'.repeat(5-filled);stars.setAttribute('aria-hidden','true');
  const num=document.createElement('span');num.textContent=score+'/5';
  rating.append(stars,num);head.append(title,rating);
  const desc=document.createElement('div');desc.className='guideUsage';
  desc.textContent=(id.endsWith('.en')?tr('英语专用')+' · ':'')+tr(usage);
  const meta=document.createElement('div');meta.className='guideMeta';
  const tags=[tr(['负载低','负载中等','负载高'][load]),tr('建议至少预留')+' '+ram+' GB RAM',vram?tr('可选显存')+' '+vram+' GB':tr('仅用 CPU')];
  if(size)tags.push(tr('下载量')+' '+modelSize(size));
  for(const text of tags){const tag=document.createElement('span');tag.textContent=text;meta.append(tag)}
  card.append(head,desc,meta);return card
 }))
}
for(const btn of all('[data-guide]'))btn.onclick=()=>{
 closeHelpPopover();renderModelGuide(btn.dataset.guide);
 if(!modelGuideDialog.open)modelGuideDialog.showModal()
};
for(const b of all('[data-guide-tab]'))b.onclick=()=>renderModelGuide(b.dataset.guideTab);
$('#closeModelGuide').onclick=()=>modelGuideDialog.close();
modelGuideDialog.addEventListener('click',e=>{if(e.target===modelGuideDialog)modelGuideDialog.close()});

// Base URL preset & custom endpoint manager dialog
const endpointDialog=$('#endpointDialog');
let activeEndpointKind='custom';
function renderEndpointDialog(){
 const kind=activeEndpointKind,field=endpointFieldFor(kind);
 const current=canonicalEndpoint(field,cfg[field]||'');
 const savedList=(cfg.endpointPresets||[]).filter(x=>x.kind===kind||(kind==='custom'&&x.kind==='gemini'));
 $('#savedEndpointSection').hidden=!savedList.length;
 const makeItem=(item,removable)=>{
  const row=document.createElement('div');row.className='endpointItem';
  const info=document.createElement('div');
  const name=document.createElement('strong');name.textContent=removable?item.name:tr(item.name);
  const code=document.createElement('code');code.textContent=item.url;
  info.append(name,code);
  const acts=document.createElement('div');acts.className='endpointItemActions';
  const use=document.createElement('button');use.type='button';
  use.textContent=current===canonicalEndpoint(field,item.url)?tr('当前使用'):tr('填入');
  use.disabled=current===canonicalEndpoint(field,item.url);
  use.onclick=()=>{applyEndpoint(kind,item.url);endpointDialog.close()};
  acts.append(use);
  if(removable){
   const del=document.createElement('button');del.type='button';del.className='delBtn';del.textContent=tr('删除');
   del.onclick=()=>{
    cfg.endpointPresets=(cfg.endpointPresets||[]).filter(x=>!((x.kind===kind||(kind==='custom'&&x.kind==='gemini'))&&x.url===item.url&&x.name===item.name));
    commit();renderEndpointDialog()
   };
   acts.append(del)
  }
  row.append(info,acts);return row
 };
 $('#savedEndpointList').replaceChildren(...savedList.map(item=>makeItem(item,true)));
 $('#builtinEndpointList').replaceChildren(...(builtinEndpoints[kind]||[]).map(item=>makeItem(item,false)))
}
for(const btn of all('[data-endpoint-manager]'))btn.onclick=()=>{
 closeHelpPopover();
 activeEndpointKind=btn.dataset.endpointManager||'custom';
 const field=endpointFieldFor(activeEndpointKind);
 $('#endpointSaveName').value='';
 $('#endpointSaveUrl').value=normalizeBaseUrl(cfg[field]||'',activeEndpointKind);
 renderEndpointDialog();
 if(!endpointDialog.open)endpointDialog.showModal();
 $('#endpointSaveName').focus()
};
$('#closeEndpointDialog').onclick=()=>endpointDialog.close();
endpointDialog.addEventListener('click',e=>{if(e.target===endpointDialog)endpointDialog.close()});
$('#saveEndpointBtn').onclick=()=>{
 const kind=activeEndpointKind;
 const name=$('#endpointSaveName').value.trim();
 const clean=normalizeBaseUrl($('#endpointSaveUrl').value,kind);
 if(!name){$('#endpointSaveName').focus();return notice(tr('请填写地址名称'))}
 if(!validBase(clean,kind)){$('#endpointSaveUrl').focus();return notice(tr('请填写 HTTPS 或本机 HTTP 基础地址'))}
 const list=(cfg.endpointPresets||[]).filter(x=>!(x.kind===kind&&x.url===clean));
 if(list.length>=24)return notice(tr('最多保存 24 个常用地址'));
 cfg.endpointPresets=[{name:name.slice(0,64),url:clean,kind},...list];
 applyEndpoint(kind,clean);
 $('#endpointSaveName').value='';$('#endpointSaveUrl').value=clean;
 renderEndpointDialog();notice(tr('已保存并填入基础地址'),false)
};
$('#rescanLocal').onclick=()=>command('chooseDir',{target:'refreshSearch'});
$('#swap').onclick=()=>chooseRoute(cfg.to,cfg.from);
for(const b of all('[data-route]'))b.onclick=()=>chooseRoute(...b.dataset.route.split('-'));
$('#bookShortcut').onclick=()=>chooseTab('dictionary');
$('#selectDirection').onclick=()=>{chooseTab('main');modelInput('from').focus()};
$('#reset').onclick=()=>{Object.assign(cfg,appearance);commit()};
$('#toggle').onclick=()=>send('toggle',true);
$('#center').onclick=()=>{cfg.anchored=false;studio.place();send('center',true)};
$('#apply').onclick=()=>{if(validate()){latest=null;send('switch',true)}};
$('#start').onclick=()=>{
 if(running){send('stop');return}
 if(!validate())return;
 latest=null;$('#start').disabled=true;$('#message').textContent=tr('正在加载引擎…');send('start',true);
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&helpTrigger&&!e.isComposing){
  e.preventDefault();e.stopImmediatePropagation();closeHelpPopover(true);return
 }
 if($('.workDialog[open]')||$('#profileManager').open||$('#scenePicker').open||$('#motionPanel').matches(':popover-open'))return;
 if(e.defaultPrevented||e.isComposing||actionDialog.open||closeApp.open||onboardingDialog.open||modelGuideDialog.open||endpointDialog.open||shotZoomDialog.open||updateDialog.open||e.target.matches('input.hasSuggestions')&&e.key==='Escape')return;
 if(CSS.supports('selector(select:open)')&&document.querySelector('select:open'))return;
 if(e.ctrlKey&&e.key==='Enter')$('#start').click();
 if(e.key==='Escape'){
  const panel=$('.recordActions details[open]');
  if(tab==='records'&&panel){panel.open=false;panel.querySelector('summary').focus({preventScroll:true})}
  else if(!drawer.hidden)toggleLog(false);
  else chooseTab('main')
 }
});

const command=(kind,extra={})=>postPanel({kind,...extra});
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
function revealDetails(el){
 if(el.id==='speakerMode')studio.expandConfig('speakerSetup',true);
 const content=el.closest('.foldContent');
 if(content?.hidden)studio.expandConfig(content.id,true);
 for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
}
function revealSetting(target){
 if(!target)return;
 revealDetails(target);
 const block=target.closest('.group,.restorePanel,.versionPanel')||target;
 block.classList.add('is-target');
 setTimeout(()=>block.classList.remove('is-target'),1400);
 const focus=target.matches('button,select,input,textarea,summary,[tabindex]')?target:
   target.querySelector('summary,button:not(:disabled),input,select,textarea');
 focus?.focus({preventScroll:true});
 if(target.id==='cookieGuide')focus?.scrollIntoView({block:'start'});
 else target.scrollIntoView({block:'center'});
}
// Share the actual model controls with the library. Moving the two sections
// keeps selections, progress and confirmation actions tied to a single job.
const modelPanels=[$('#modelFiles'),$('#packLibrary')].map(node=>{
 const slot=document.createComment(node.id);
 node.before(slot);
 return {node,slot,details:node.querySelector('details'),open:false}
});
function speechTitle(id){
 return modelNames[id]||({nemotron3:'Nemotron 3',nemotron35:'Nemotron 3.5 ASR',trelis:'Trelis'})[id]||id
}
function renderDownloaded(){
 const area=$('#downloadedLists'),drawer=$('#downloadedModels');
 const groups=[['speech','本地识别模型',inventory],['pair','离线翻译模型',translationModels]];
 const ready=groups.map(([, ,items])=>Object.entries(items||{}).filter(([,m])=>m.ready));
 const summary=ready.map((list,i)=>tr(i?'翻译':'识别')+' '+list.length).join(' · ');
 $('#downloadedCount').textContent=lastScan?summary:tr('待检测');
 if(!drawer.open)return;
 area.replaceChildren();
 groups.forEach(([kind,label],index)=>{
  const block=document.createElement('div'),head=document.createElement('h3');
  head.textContent=tr(label);block.append(head);area.append(block);
  if(!ready[index].length){
   const empty=document.createElement('small');
   empty.textContent=tr(!lastScan?'正在查找本地模型…':'暂无已下载的模型');
   block.append(empty)
  }
  for(const [id,item] of ready[index]){
   const row=document.createElement('button'),title=document.createElement('span'),meta=document.createElement('small');
   row.type='button';row.dataset.model=id;
   title.textContent=index?translationName(id):speechTitle(id);
   const size=item.external?item.size:item.bytes;
   meta.textContent=[tr(item.external?'本地复用':id==='tiny'?'已内置':'已下载'),size?modelSize(size):''].filter(Boolean).join(' · ');
   const arrow=document.createElement('i');arrow.innerHTML=svg('right');
   row.append(title,meta,arrow);block.append(row);
   row.onclick=()=>{
    const select=$('#'+kind+'ManageSelect');
    if(!Array.from(select.options).some(o=>o.value===id))return;
    select.closest('details').open=true;
    select.value=id;select.dispatchEvent(new Event('change',{bubbles:true}));
    select.focus({preventScroll:true});select.scrollIntoView({block:'center',behavior:studio.reduced()?'instant':'smooth'})
   }
  }
 })
}
$('#refreshDownloads').onclick=()=>command('modelScan');
$('#downloadedModels').ontoggle=e=>{
 if(!e.target.open)return;
 renderDownloaded();command('modelScan')
};
function placeLibrary(active){
 for(const item of modelPanels){
  const {node,slot,details}=item;
  if((node.parentNode===$('#assetDeck'))===active)continue;
  if(active){
   item.open=details.open;
   $('#assetDeck').append(node);
   details.open=false
  }else{
   slot.after(node);
   const list=node.querySelector('.installedList');
   list.hidden=true;list.replaceChildren();
   details.open=item.open
  }
 }
 if(active){installedChoices('speech');installedChoices('pair');renderDownloaded()}
}
function installedChoices(kind){
 const speech=kind==='speech',list=$('#'+kind+'Installed'),select=$('#'+kind+'ManageSelect');
 if(!$('#assetDeck').contains(list))return;
 const items=speech?inventory:translationModels;
 const ready=Array.from(select.options).filter(o=>items?.[o.value]?.ready);
 list.hidden=!ready.length;
 list.setAttribute('role','group');
 list.setAttribute('aria-label',tr('选择已安装的模型'));
 const label=document.createElement('span');
 label.textContent=tr('已安装')+' · '+ready.length;
 const buttons=ready.map(o=>{
  const b=document.createElement('button');
  b.type='button';b.textContent=speech?speechTitle(o.value):translationName(o.value);
  b.dataset.installed=o.value;b.setAttribute('aria-pressed',o.value===select.value);
  b.disabled=select.disabled||busy||moving;
  b.onclick=()=>{
   select.value=o.value;select.dispatchEvent(new Event('change',{bubbles:true}));
   Array.from(list.querySelectorAll('button')).find(x=>x.dataset.installed===o.value)?.focus({preventScroll:true})
  };
  return b
 });
 list.replaceChildren(label,...buttons)
}
function section(name,scroll=true){
 if(name==='library')name='models';
 if(name==='slicing')name='audio';
 if(name==='accounts')name='streams';
 if(scroll)clearFoldSpace();
 if(typeof closeHelpPopover==='function')closeHelpPopover();
 if(!$('#'+name)?.classList.contains('settingsPage'))return;
 const leavingUpdates=sectionName==='updates'&&name!=='updates';
 if(sectionName!==name)$('#errorToast').hidden=true;
 sectionName=name;
 const current=$('[data-section="'+name+'"]');
 $('#sectionPicker').value=name;
 $('#sectionTitle h2').textContent=current.textContent.trim();
 $('#showUpdates').hidden=name!=='updates';
 $('#settingsProfile').hidden=name!=='models'&&name!=='services';
 $('#assetLink').hidden=!['models','services','performance','storage'].includes(name);
 $('#assetPath').hidden=name!=='assets';
 placeLibrary(name==='assets');
 if(['assets','models','services','storage','performance'].includes(name)&&scroll)command('modelScan');
 all('.settingsPage').forEach(panel=>panel.hidden=panel.id!==name);
 all('[data-section]').forEach(b=>b.setAttribute('aria-pressed',b===current));
 if(scroll){
  closeFinder();$('main').scrollTop=0;
  if(current.offsetWidth)current.scrollIntoView({block:'nearest',inline:'nearest'});
  if(name==='streams'){
   renderStreams();
   if(!busy&&!streamState)taskStart('streamInfo')
  }
  if(name==='services'&&cfg.service==='local')triggerOfflineBanner(true);
  if(name==='updates'||leavingUpdates)renderUpdates();
  if(leavingUpdates){clearUpdatePrompt();$('#releaseDetails').open=false}
 }
}
all('[data-go]').forEach(b=>b.onclick=()=>{
 if(b.dataset.go==='library'){libraryView(b.dataset.target||'modelFiles');return}
 section(b.dataset.go);
 if(b.dataset.target)revealSetting($('#'+b.dataset.target));
});
$('#libraryShortcut').onclick=()=>{chooseTab('engine');section('assets')};
$('#assetLink').onclick=()=>{
 const translation=sectionName==='services';
 section('assets');
 if(translation)revealSetting($('#packLibrary'))
};
$('#exportShortcut').onclick=()=>{
 chooseTab('records');$('#exportPanel').open=true;revealSetting($('#exportPanel'))
};
$('#pushShortcut').onclick=()=>section('push');
$('#sectionPicker').onchange=e=>section(e.target.value);
all('[data-section]').forEach(b=>b.onclick=()=>section(b.dataset.section));
section('general');
$('#member').onclick=()=>{chooseTab('engine');section('streams');revealSetting($('#sessionGroup'))};
for(const name of ['youtube','clearSession','importSession'])$('#'+name).onclick=()=>command(name);
function renderMove(){
 for(const box of all('[data-move]')){
  const match=box.dataset.move===moveStatus.target;
  box.hidden=!match;
  if(!match)continue;
  const percent=Math.min(100,Math.max(0,Number(moveStatus.percent)||0));
  box.classList.toggle('error',!!moveStatus.error);
  box.querySelector('span').textContent=tr(moveStatus.text)+(moving?' · '+percent+'%':'');
  const bar=box.querySelector('progress');
  bar.hidden=!moving;bar.value=percent;
 }
}
function handleMove(msg){
 const changed=moving!==msg.busy;
 moving=msg.busy;moveStatus=msg;
 if(moveErrorTimer){clearTimeout(moveErrorTimer);moveErrorTimer=0}
 renderMove();
 if(!moving&&msg.error){
  moveErrorTimer=setTimeout(()=>{
   if(!moving&&moveStatus?.error){moveStatus=null;for(const box of all('[data-move]'))box.hidden=true}
   moveErrorTimer=0
  },10000)
 }
 if(!changed)return;
 for(const b of all('[data-folder]'))b.disabled=moving||busy;
 sourceStatus();
 $('#backup').disabled=moving;
 $('#start').disabled=(moving||benchmarking)&&!running;
 storage();translationLibrary();
}
all('[data-folder]').forEach(b=>b.onclick=()=>command('chooseDir',{target:b.dataset.folder}));
all('[data-open]').forEach(b=>b.onclick=()=>command('showDir',{target:b.dataset.open}));
$('#openRecords').onclick=()=>command('showDir',{target:'records'});
$('#backup').onclick=()=>{$('#backup').disabled=true;command('backup')};
const promptLogs=[];
let logs=[],recent=[],offset=0,archived=[],cursor=0,exporting=false;
const list=$('#transcript'), sessions=$('#sessions'), drawer=$('#logDrawer'), output=$('#logText');
const recordFollower=captionFollower(list);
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
 return (logLevel==='ALL'||el.dataset.severity===logLevel)&&(!logQuery.value.trim()||
  Number.isFinite(textSearch(logQuery).score([el.dataset.source])));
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
 if(drawer.hidden||panelHidden)return;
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
 else{if(logQuery.value==='[Model]')logQuery.value='';setExpanded(false);if(returnFocus)$('#logs').focus({preventScroll:true})}
}
// Changing drawer height or width must not leave Follow pointing at an older row.
let logBoxW=0,logBoxH=0;
const logSizeObserver=new ResizeObserver(()=>{
 logBoxW=output.clientWidth;logBoxH=output.clientHeight;
 if(follow&&!drawer.hidden)output.scrollTop=output.scrollHeight
});
logSizeObserver.observe(output);
output.addEventListener('scroll',()=>{
 if(output.clientWidth!==logBoxW||output.clientHeight!==logBoxH){
  logBoxW=output.clientWidth;logBoxH=output.clientHeight;
  if(follow&&!drawer.hidden)output.scrollTop=output.scrollHeight;
  return
 }
 if(follow&&output.scrollTop+output.clientHeight<output.scrollHeight-12)setFollow(false)
});
followButton.onclick=()=>setFollow(!follow);
expandButton.onclick=()=>setExpanded(!drawer.classList.contains('expanded'));
all('#levels button').forEach(b=>b.onclick=()=>{logLevel=b.dataset.level;drawLog(true)});
logQuery.oninput=()=>drawLog(true);
$('#modelLog').onclick=()=>{
 if(!drawer.hidden&&logQuery.value==='[Model]'){toggleLog(false);return}
 logQuery.value='[Model]';logLevel='ALL';setFollow(true);toggleLog(true)
};
$('#logs').onclick=()=>toggleLog(drawer.hidden);
$('#closeLog').onclick=()=>toggleLog(false);
function timeLabel(n){
 const p=x=>String(Math.floor(x)).padStart(2,'0');
 return p(n/3600000)+':'+p(n/60000%60)+':'+p(n/1000%60)+','+String(n%1000).padStart(3,'0');
}
function rowNode(item){
 const row=document.createElement('article');
 row.dataset.begin=item.start;row.dataset.end=item.end;row.dataset.lane=item.speaker==='local'?'mic':'main';
 for(const [tag,cls,content] of [['time','clock',item.timing||timeLabel(item.start)+' → '+timeLabel(item.end)],['small','latencyValue',latencyText(item)],['div','original',item.a],['div','translated',item.b]]){
  if(!content)continue;
  const node=document.createElement('div'===tag?'div':tag);node.className=cls;node.textContent=content;
  if(cls==='original'&&speakerLabel(item.speaker)){
   const pill=document.createElement('span');
   pill.className='speakerPill '+(['remote','local'].includes(item.speaker)?item.speaker:'voice');
   pill.textContent=speakerLabel(item.speaker);
   node.prepend(pill)
  }
  row.append(node)
 }
 const actions=document.createElement('div');actions.className='cueActions';
 const clip=replay.button(item);if(clip)actions.append(clip);
 if(item.corrected){
  const mark=document.createElement('span');mark.className='cueCorrected';
  mark.textContent=tr('已纠错');mark.title=item.heard;row.querySelector('time')?.append(mark)
 }
 const edit=document.createElement('button');edit.className='cueEdit textlink';edit.innerHTML=svg('editName');
 edit.title=tr(recordManager.ready()?'编辑字幕':'记住纠错');edit.setAttribute('aria-label',edit.title);
 if(item.a?.startsWith('🎵'))edit.classList.add('musicEdit');
 edit.onclick=()=>recordManager.show(item);actions.append(edit);row.append(actions);
 return row
}
function hint(){
 recordManager.sync();list.classList.toggle('readOnly',!recordManager.ready());
 const live=!sessions.value;
 const hasRows=Boolean(live?recent.length:archived.length);
 $('#exportNow').disabled=exporting||!hasRows;
 $('#summarizeNow').disabled=busy||!hasRows;
 if(!recording.navigation()){
  $('#older').disabled=!live||!recent.length||offset>=recent.length-1;
  $('#newer').disabled=!live||offset===0;
  $('#older').title=tr('悬浮窗上一句');$('#newer').title=tr('悬浮窗下一句')
 }
 $('#recordHint').textContent=live?
  (offset?tr('悬浮窗回看中 · 距最新 ')+offset+tr(' 句'):tr('本次 ')+recent.length+tr(' 句 · 最近 2,000 句可回看，完整时间轴见保存目录')):
  (tr('历史记录 · ')+archived.length+tr(' 句'));
}
let visibleRows=[],tail=0;
function earlier(){
 const before=list.scrollHeight;
 const frag=document.createDocumentFragment();
 const begin=Math.max(0,cursor-100);
 for(let i=begin;i<cursor;i++)frag.append(rowNode(visibleRows[i]));
 cursor=begin;list.prepend(frag);list.scrollTop+=list.scrollHeight-before;
}
function renderRecords(){
 if(tab!=='records')return;
 recording.sync();
 recordFollower.cancel();
 const source=sessions.value?archived:recent;
 const input=$('#search'),query=textSearch(input);
 visibleRows=input.value.trim()?source.filter(r=>Number.isFinite(query.score([r.a,r.b]))):source.slice();
 list.replaceChildren();tail=0;cursor=visibleRows.length;earlier();
 recording.indexRows();
 if(!visibleRows.length){
  const empty=document.createElement('div');empty.className='empty';
  empty.textContent=input.value.trim()?tr('没有匹配的字幕'):tr('暂无字幕');list.append(empty);
 }
 list.scrollTop=list.scrollHeight;hint();
}
list.onscroll=()=>{
 if(list.scrollTop<32&&cursor>0)earlier();
 if(tail&&list.scrollTop+list.clientHeight>list.scrollHeight-48){
  const end=Math.min(tail+100,visibleRows.length),frag=document.createDocumentFragment();
  for(let i=tail;i<end;i++)frag.append(rowNode(visibleRows[i]));
  list.append(frag);tail=end===visibleRows.length?0:end
 }
};
function revealRow(i){
 if(i<0||i>=visibleRows.length)return null;
 if(i<cursor||tail&&i>=tail){
  // A seek to the beginning of a long archive must not build every later row.
  list.replaceChildren();cursor=Math.min(visibleRows.length,i+60);
  tail=cursor===visibleRows.length?0:cursor;earlier()
 }
 const row=list.children[i-cursor];if(!row)return null;
 const r=row.getBoundingClientRect(),b=list.getBoundingClientRect();
 if(r.top<b.top||r.bottom>b.bottom)list.scrollTop+=r.top-b.top-(b.height-r.height)/2;
 return row
}
function addCaption(item){
 replay.expire(item.replayFloor);
 recent.push(item);const expired=recent.length>2000?recent.shift():null;
 if(tab!=='records'||sessions.value||recordsPending)return;
 const bottom=list.scrollHeight-list.clientHeight-list.scrollTop<45;
 if(panelHidden&&bottom){recordsPending=true;return}
 const search=$('#search');
 if(search.value.trim()){
  if(expired&&visibleRows[0]===expired){renderRecords();return}
  if(!Number.isFinite(textSearch(search).score([item.a,item.b]))){hint();return}
 }
 if(!visibleRows.length){renderRecords();return}
 visibleRows.push(item);list.append(rowNode(item));
 if(visibleRows.length>2000){visibleRows.shift();if(cursor>0)cursor--;else list.firstElementChild?.remove()}
 if(bottom)recordFollower.follow();
 hint()
}
$('#search').oninput=renderRecords;
$('#exportNow').onclick=()=>{
 if(moving)return notice('请等待目录迁移完成');
 if(exporting)return;
 exporting=true;hint();
 $('#exportHint').hidden=false;
 $('#exportHint').textContent=tr('正在导出…');
 command('export',{name:sessions.value,format:$('#exportType').value,lines:$('#exportLines').value})
};
sessions.onchange=()=>{
 replay.stop();resetStreamContext();
 $('#search').value='';
 if(sessions.value){archived=[];renderRecords();command('history',{name:sessions.value})}else renderRecords()
};
$('#latest').onclick=()=>{
 replay.stop();if(sessions.value)resetStreamContext();
 sessions.value='';$('#search').value='';renderRecords();
 if(recent.length)command('scroll',{step:0})
};
$('#older').onclick=()=>{if(!recording.step(-1))command('scroll',{step:1})};
$('#newer').onclick=()=>{if(!recording.step(1))command('scroll',{step:-1})};
function archive(body){
 return body.replace(/\r/g,'').trim().split(/\n{2,}/).map(block=>{
  const [,timing,a,...lines]=block.split('\n');
  const tagPrefix=a?.match(/^\[(?:[A-H?]\+?|我|对方)\] /)?.[0]||'';
  const tag=tagPrefix.slice(1,-2),speaker=tag==='我'?'local':tag==='对方'?'remote':tag;
  const ms=t=>{const m=t.trim().match(/^(\d{2,}):(\d{2}):(\d{2})[,.](\d{3})$/);
    return m?((+m[1]*60 + +m[2])*60 + +m[3])*1000 + +m[4]:NaN};
  const [start,end]=(timing||'').split('-->').map(ms);
  return {start,end,timing:timing?.replace('-->','→'),a:a?.slice(tagPrefix.length),b:lines.join(' '),speaker,tagPrefix,before:[a,...lines].join('\r\n')}
 }).filter(row=>row.timing&&row.a)
}
function catalog(items,titles={},current=''){
 const selected=sessions.value;
 const live=titles[current]?tr('本次字幕')+' · '+titles[current]:tr('本次字幕');
 fillMenu(sessions,[new Option(live,''),...items.map(n=>new Option((titles[n]?titles[n]+' · ':'')+n.slice(5,15)+' · '+n.slice(16,24).replaceAll('-',':')+(n.length===32?' · '+n.slice(29):''),n))]);
 if(items.includes(selected))sessions.value=selected;
}
function sessionInfo(expires){
 $('#membership').textContent=expires?tr('已保存至 ')+new Date(expires*1000).toLocaleDateString(document.documentElement.lang):tr('未导入会话');
 $('#clearSession').disabled=!expires;
}

// Only the installed version ships in the client. Earlier releases live in CHANGELOG*.md.
const currentRelease=[
 "1.0.0",
 [
  "译浮if 1.0 正式版。直播、会议和本地视频都能显示实时双语字幕。原文先显示，译文随后补上。",
  "在「电脑声音」里可以只收一个浏览器标签页的音频。开始后选择要共享的标签页，勾选共享音频并保留共享页。",
  "一套方案可同时切换识别和翻译模型。多组字幕、字号、动效和静默时的淡出与隐藏时间都能在「字幕样式」里预览或调整。",
  "开启原音回放后，可在字幕记录中逐句回听、纠错和重译。术语词典支持按上下文修正假名和罗马音。请在获得许可后录音。",
  "内置直播译员、二次元字幕译员和直播纪要 Skill。支持指令的模型可按场景使用，也可以拖入自己的 Skill。",
  "歌回可用唱词反查歌曲。匹配到带时间轴的歌词后，自动校准进度，默认提前 0.5 秒显示。联网反查会发送短句，双语覆盖取决于歌词来源。",
  "升级前请备份数据。更新器保留已有模型和设置，模型分散存放时可添加多个目录。多人识别仍为实验功能，会增加计算负载。"
 ],
 [
  "YiFuIF 1.0 brings live bilingual captions to streams, meetings and local videos. The original appears first, followed by the translation.",
  "To capture a single browser tab, choose it under computer audio. Share the tab with audio enabled and keep the sharing page open.",
  "Switch speech and translation models together with a preset. Preview multiple caption pairs, tune motion and set when idle captions dim or disappear.",
  "Enable audio replay to review, correct and retranslate individual lines. Use the glossary to fix kana or romaji in context. Get permission before recording.",
  "Choose a built-in Skill for VTuber streams, anime subtitles or stream notes. Drag in your own instructions for compatible models.",
  "Find a song from sung phrases and follow timed lyrics with automatic alignment and a default 0.5 s lead. Online lookup sends short phrases. Translation coverage varies by source.",
  "Back up your data first. The updater preserves settings and models. Add multiple model folders if needed. Experimental speaker detection adds processing load."
 ],
 [
  "译浮if 1.0 正式版。配信、会議、ローカル動画にリアルタイムで二言語字幕を表示します。原文を先に表示し、後から訳文を追加します。",
  "PC 音声からブラウザーのタブを一つ選べます。共有時にタブの音声を有効にし、共有ページは開いたままにしてください。",
  "認識と翻訳のモデルをセットで切り替えられます。複数組の字幕やアニメーションを確認し、無音時の減光と非表示までの時間を設定できます。",
  "原音再生を有効にすると、字幕履歴から一文ずつ聞き直して修正、再翻訳できます。辞書で文脈に応じてふりがなやローマ字も修正できます。録音前に許可を得てください。",
  "VTuber 配信、アニメ字幕、配信の要約向けの Skill を搭載しました。指示に対応するモデルでは自作の Skill もドラッグして使えます。",
  "歌詞の一部から曲を検索し、時刻付き歌詞に合わせて表示を自動補正します。初期設定では 0.5 秒早く表示します。オンライン検索では短いフレーズを送信します。対訳の有無は取得先によります。",
  "更新前にデータをバックアップしてください。設定と既存のモデルは保持され、複数のモデルフォルダーを追加できます。話者識別は負荷の高い実験機能です。"
 ]
];
const updateDialog=$('#updateDialog');
const updateCommand=(action,extra={})=>moving?notice('请等待目录迁移完成'):command('updates',{action,...extra});
let updates={auto:true,autoInstall:false},downloadRequested=false,renderedLanguage;
const updatePhases={backup:'正在更新前备份数据…',rollback:'正在校验本地备份…',install:'正在准备更新…',download:'正在下载更新…',verify:'正在校验更新包…',extract:'正在解压更新…',inspect:'正在核对程序文件…',restart:'已校验，即将自动重启…',startup:'正在检查程序能否正常启动…'};
const updateMessages={signature:'发布者数字签名缺失或无效，已停止更新。',noBackup:'备份已过期、损坏或不可用，当前版本未更改。',backupFailed:'更新前自动备份失败，请检查外部备份目录权限和空间，已取消更新。',recoveryPending:'请退出并重新打开程序，以完成上次更新的恢复。',reverted:'回滚完成，已自动重启。',installed:'更新成功，已自动重启。',rollback:'更新未完成，已恢复旧版。请检查运行日志。',inUse:'请先结束翻译或等待模型、备份和导出任务完成，再点击更新。',overlap:'保存路径与程序文件夹重叠，请先将数据移到独立目录。',current:'你正在使用最新版本。',empty:'暂无正式发布的版本。',access:'暂时无法读取 GitHub 发布信息，请稍后重试。',offline:'请检查网络和代理，稍后重试。',invalid:'更新信息或文件校验失败，未安装。',changed:'发布内容已变化，请重新检查。',saved:'已校验。请退出程序，将压缩包解压到新目录。保留旧版，确认运行正常后再迁移数据。',storage:'请检查保存目录权限和剩余空间。',runtime:'更新组件不可用，请检查便携包是否完整。'};
Object.assign(updateMessages,{
 awaitingStable:'当前安装的是公测版。有可升级的正式版时会在这里显示。',
 manualBeta:'Beta 1 仅供在 GitHub 手动下载，不支持自动安装。',
 manualCpu:'当前为 ARM64 或 x86 兼容测试版。请手动使用同架构的压缩包更新。',
 localConflict:'无法安全使用当前安装目录。请检查程序目录和残留的更新文件，或将便携包解压到新目录。',
 inspectFailed:'未能核对待安装的程序文件。请关闭其他译浮窗口，检查目录权限后重试。'
});
const channelInputs=document.querySelectorAll('input[name="updateChannel"]');
function renderUpdates(){
 const {result,busy,auto,autoInstall=false,dismissed,current}=updates;
 const {tag,state,notes,size}=result||{};
 const available=state==='available';
 const label=available?tr('发现新版本')+' · '+tag:'';
 const installed=current||'v'+currentRelease[0];
 $('#installed').textContent='译浮if · '+installed;
 $('#releaseLabel').textContent=label;
 $('#localVersion').textContent=installed;
 $('#changeVersion').textContent=installed;
 $('#updateToast').hidden=!available||updatePageVisible()||dismissed===tag||busy;
 $('[data-section=updates]').classList.toggle('unread',available&&dismissed!==tag);
 $('#checkUpdates').classList.toggle('unread',available&&dismissed!==tag);
 $('[data-tab=engine]').classList.toggle('unread',available&&dismissed!==tag);
 const {phase,percent}=updates.progress||{};
 const progress=$('#updateProgress');
 const measured=Number.isInteger(percent)&&percent>=0&&percent<=100;
 progress.hidden=!busy||!updatePhases[phase];
 if(measured)progress.value=percent;else progress.removeAttribute('value');
 const pendingText=tr(updatePhases[phase]||(downloadRequested?'正在下载并校验…':'正在检查 GitHub…'));
 const beta=updates.channel==='beta';
 const waiting=!beta&&state==='current'&&installed.includes('-beta.');
 $('#updateState').textContent=busy?pendingText+(measured?' '+percent+'%':''):available?label+' · '+sizeText(size):tr(updateMessages[waiting?'awaitingStable':state]||'');
 $('#updateState').classList.toggle('updateFailure',!busy&&['signature','noBackup','backupFailed','recoveryPending','invalid','localConflict','inspectFailed','rollback','storage','inUse','offline','overlap','runtime','access'].includes(state));
 for(const input of channelInputs){
  input.checked=input.value===(beta?'beta':'stable');
  input.disabled=!!busy;
 }
 $('#channelHint').textContent=tr(beta?'同时接收正式版和公测版。公测功能可能有较大变化。':'只接收正式版更新。');
 renderRestore();
 $('#autoUpdates').checked=auto;
 $('#autoInstallUpdates').checked=auto&&autoInstall===true;
 $('#installActions').hidden=!available||busy;
 $('#installNote').hidden=!available||busy;
 $('#checkRelease').hidden=available||!!updatePhases[phase];
 $('#openRelease').hidden=state!=='saved';
 for(const id of ['checkRelease','fetchRelease','installRelease','autoUpdates','autoInstallUpdates'])$('#'+id).disabled=!!busy;
 const localNotes=notes?.split(/^## (zh|en|ja)\s*$/m);
 const segment=localNotes?.indexOf(locale);
 $('#remoteNotes').textContent=available&&notes?(segment>0?localNotes[segment+1]:notes).trim():'';
 $('#remoteNotes').hidden=!$('#remoteNotes').textContent;
 if(renderedLanguage===locale)return;
 renderedLanguage=locale;
 const lines=currentRelease[{zh:1,en:2,ja:3}[locale]||1];
 $('#changes').replaceChildren(...lines.map(text=>{
  const item=document.createElement('li');item.textContent=text;return item
 }))
}
let restoreRequest=null;
const retentionInput=$('#retentionDays');
function resetRestore(){
 restoreRequest=null;
 $('#restorePrompt').hidden=true;
 $('#rollbackRelease').hidden=!updates.previous?.id||!!updates.previous?.expired;
}
function renderRestore(){
 const {previous,busy,retentionDays=7}=updates;
 if(busy||restoreRequest?.id!==previous?.id)resetRestore();
 if(retentionInput.dataset.saved!==String(retentionDays)){
  retentionInput.value=retentionInput.dataset.saved=String(retentionDays);
 }
 $('#saveRetention').hidden=retentionInput.valueAsNumber===retentionDays;
 for(const el of [retentionInput,$('#saveRetention'),$('#rollbackRelease'),$('#confirmRestore')])el.disabled=!!busy;
 $('#restoreBadge').textContent=previous?.invalid?tr('无法验证本地备份'):previous?.expired?tr('备份已过期'):previous?.tag||tr('暂无备份');
 $('#snapshotRow').hidden=!previous;
 $('#noSnapshot').hidden=!!previous;
 $('#rollbackRelease').hidden=!!restoreRequest||!previous?.id||!!previous.expired;
 $('#previousVersion').textContent=previous?.invalid?tr('无法验证本地备份'):previous?.tag?tr('上一个版本')+' · '+previous.tag:'';
 $('#previousExpiry').textContent=previous?.expired?tr('备份已过期'):previous?.expires?
   tr('到期时间')+' · '+new Date(previous.expires*1000).toLocaleString({zh:'zh-CN',en:'en-US',ja:'ja-JP'}[locale],{dateStyle:'medium',timeStyle:'short'}):'';
}
$('#restoreDetails').addEventListener('toggle',()=>{
 if(!$('#restoreDetails').open)clearUpdatePrompt()
});
function promptRestore(request){
 $('#restoreDetails').open=true;
 restoreRequest=request;
 const rollback=request.action==='rollback';
 $('#restoreQuestion').textContent=rollback?updates.previous.tag+' · '+tr('回滚后将重启程序，保留当前设置、模型、词典和记录。'):tr('缩短保存期限会立即删除现有版本备份。仍要保存吗？');
 $('#confirmRestore').textContent=tr(rollback?'确认回滚并重启':'保存并清理');
 $('#rollbackRelease').hidden=true;
 $('#restorePrompt').hidden=false;
 $('#cancelRestore').focus();
}
retentionInput.oninput=()=>{resetRestore();$('#saveRetention').hidden=retentionInput.valueAsNumber===(updates.retentionDays??7)};
retentionInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#saveRetention').click()}};
$('#saveRetention').onclick=()=>{
 if(!updates.busy&&retentionInput.reportValidity()){
  resetRestore();updateCommand('retention',{days:retentionInput.valueAsNumber});
 }
};
$('#rollbackRelease').onclick=()=>{
 if(!updates.busy&&updates.previous?.id&&!updates.previous.expired)promptRestore({action:'rollback',id:updates.previous.id});
};
$('#cancelRestore').onclick=()=>{
 if(restoreRequest?.action==='retention'){retentionInput.value=String(updates.retentionDays??7);$('#saveRetention').hidden=true;}
 const target=restoreRequest?.action==='rollback'?$('#rollbackRelease'):retentionInput;
 resetRestore();target.focus();
};
$('#confirmRestore').onclick=()=>{
 if(!restoreRequest||updates.busy)return;
 const {action,id,days}=restoreRequest;
 resetRestore();
 if(action==='rollback'){
  updates={...updates,busy:true,progress:{phase:'rollback'}};renderUpdates();updateCommand('rollback',{id});
 }else updateCommand('retention',{days,confirm:id});
};
function updatePageVisible(){
 return updateDialog.open||(tab==='engine'&&sectionName==='updates')
}
function openUpdates(){
 chooseTab('engine');section('updates')
}
// Startup verification needs a modal before the rest of the app is enabled.
// Move the same controls so progress, retention and rollback never diverge.
function openUpdateDialog(){
 if(updateDialog.open)return;
 closeHelpPopover();
 const body=$('.updateBody');
 updateDialog.append(body);updateDialog.showModal();renderUpdates();body.scrollTop=0;
}
function clearUpdatePrompt(){
 $('#restoreDetails').open=false;
 resetRestore();retentionInput.value=String(updates.retentionDays??7);$('#saveRetention').hidden=true
}
function checkForUpdates(){
 if(updates.busy)return;
 updates={...updates,busy:true};
 renderUpdates();
 updateCommand('check')
}
$('#checkUpdates').onclick=()=>{openUpdates();checkForUpdates()};
const releaseDetails=$('#releaseDetails');
releaseDetails.addEventListener('toggle',()=>{
 $('#showUpdates').setAttribute('aria-expanded',String(releaseDetails.open))
});
$('#showUpdates').onclick=()=>{
 if(releaseDetails.open)releaseDetails.open=false;
 else revealSetting($('#changeTitle'))
};
$('#seeUpdate').onclick=openUpdates;
$('#closeUpdates').onclick=()=>updateDialog.close();
updateDialog.oncancel=e=>{if(helpTrigger){e.preventDefault();closeHelpPopover(true);return}if($('#closeUpdates').disabled)e.preventDefault()};
updateDialog.onclose=()=>{
 closeHelpPopover();
 releaseDetails.open=false;
 $('#updates').append($('.updateBody'));
 clearUpdatePrompt();renderUpdates();
 if(updates.result?.state==='available'&&!updates.busy)updateCommand('dismiss');
};
$('#laterUpdate').onclick=()=>updateCommand('dismiss');
for(const input of channelInputs)input.onchange=()=>{
 if(!input.checked)return;
 if(updates.busy||moving){renderUpdates();return}
 updates={...updates,busy:true,result:null,channel:input.value};
 renderUpdates();
 updateCommand('channel',{channel:input.value});
};
$('#autoUpdates').onchange=e=>updateCommand('auto',{enabled:e.target.checked});
$('#autoInstallUpdates').onchange=e=>updateCommand('autoInstall',{enabled:e.target.checked});
$('#checkRelease').onclick=checkForUpdates;
$('#installRelease').onclick=()=>{
 if(updates.busy||updates.result?.state!=='available')return;
 updates={...updates,busy:true,progress:{phase:'install'}};renderUpdates();updateCommand('install')
};
$('#fetchRelease').onclick=()=>{downloadRequested=true;updateCommand('download')};
$('#openRelease').onclick=()=>updateCommand('folder');
const bootSplash=$('#bootSplash'),bootBarFill=$('#bootBarFill'),bootStage=$('#bootStage'),bootPct=$('#bootPct');
let bootFinished=false,bootTimer=0,bootSafety=0;
function setBootProgress(pct,label){
 if(!bootSplash||bootSplash.hidden)return;
 const v=Math.max(0,Math.min(100,Math.round(pct)));
 bootBarFill.style.width=v+'%';
 bootPct.textContent=v+'%';
 if(label)bootStage.textContent=tr(label);
}
function finishBoot(immediate=false){
 if(!bootSplash||bootSplash.hidden)return;
 if(immediate){
  bootFinished=true;
  if(bootTimer){clearTimeout(bootTimer);bootTimer=0}
  if(bootSafety){clearTimeout(bootSafety);bootSafety=0}
  bootSplash.hidden=true;return
 }
 if(bootFinished)return;
 bootFinished=true;
 if(bootTimer){clearTimeout(bootTimer);bootTimer=0}
 if(bootSafety){clearTimeout(bootSafety);bootSafety=0}
 const run=()=>{
  if(!bootSplash||bootSplash.hidden)return;
  setBootProgress(100,'准备就绪');
  bootTimer=setTimeout(()=>{
   bootSplash.classList.add('is-done');
   bootTimer=setTimeout(()=>{bootSplash.hidden=true},300)
  },260)
 };
 let ran=false;
 const once=()=>{if(!ran){ran=true;run()}};
 requestAnimationFrame(once);
 setTimeout(once,250)
}
let trialHealthySent=false;
function sendTrialHealthy(){
 if(trialHealthySent)return;
 trialHealthySent=true;
 command('updates',{action:'healthy'})
}
if(!window.ipc){
 finishBoot(true)
}else{
 setBootProgress(30,'正在加载界面…');
 bootSafety=setTimeout(()=>finishBoot(false),3600)
}
window.receive=msg=>{
 switch(msg.kind){
  case 'skillDrag':case 'skillDrop':case 'skillFile':library.nativeDrop(msg);break;
  case 'reviewInput':
   if(active)active.isolatedReplay=msg.isolated;
   if(!msg.isolated)replay.stop();else replay.refreshButtons();
   break;
  case 'recordStatus':recording.status(msg);break;
  case 'reviewClip':if(String(msg.id).startsWith('take|'))recording.receive(msg);else replay.receive(msg);break;
  case 'reviewList':corrections.load(msg);break;
  case 'reviewResult':corrections.result(msg);break;
  case 'reviewCleared':replay.stop();replay.expire(msg.floor);break;
  case 'panelVisibility':
   panelHidden=msg.hidden===true;
   if(panelHidden)replay.stop();
   if(!panelHidden){
    preview();
    if(!drawer.hidden)drawLog();
    if(recordsPending){recordsPending=false;renderRecords()}
   }
   break;
  case 'bootDone':finishBoot(false);break;
  case 'confirmExpiry':if(updatePageVisible())promptRestore({action:'retention',days:msg.days,id:msg.id});break;
  case 'updateTrial':
   finishBoot(true);
   openUpdateDialog();
   $('#closeUpdates').disabled=true;
   requestAnimationFrame(sendTrialHealthy);
   setTimeout(sendTrialHealthy,250);
   break;
  case 'updateOutcome':
   finishBoot(true);
   $('#closeUpdates').disabled=false;
   openUpdateDialog();
   break;
  case 'updateBlocked':
   updates={...updates,busy:false,progress:null};renderUpdates();
   $('#updateState').textContent=tr(updateMessages[msg.reason]||updateMessages.inUse);
   $('#updateState').classList.add('updateFailure');break;
  case 'updates':updates=msg;if(!msg.busy)downloadRequested=false;renderUpdates();break;
  case 'hardware':hardwareResult(msg);if(onboardingDialog.open)renderOnboarding();break;
  case 'audioApps':audioAppsData=msg;renderAudioApps();break;
  case 'obsState':{
   const started=msg.running&&(!obsState.running||obsState.port!==msg.port);
   obsState=msg;
   if(!msg.running||started){lanInfo={};$('#renewConfirm').hidden=true}
   renderObsStatus();
   if(started&&$('#obsLan').open)command('obsLan',{action:'list'});
   break
  }
  case 'obsLan':
   lanInfo=msg;obsState.lan=msg.lan;
   $('#renewConfirm').hidden=true;
   renderObsStatus();break;
  case 'summarySaved':
   lastSummarySavedMsg=msg;
   $('#summaryHint').hidden=false;$('#summaryHint').classList.remove('failed');
   $('#summaryHint').textContent=tr('已保存摘要')+' · '+msg.dir+'\\'+msg.file;
   notice(tr('已保存摘要')+' · '+msg.file,false);
   break;
  case 'migration':handleMove(msg);break;
  case 'searchRefresh':
   probing=true;if(machine){machine.localAssets=null;machine.ollamaLocal=[]}showDiskModels();mergeLocal();describeModel();sourceStatus();break;
  case 'modelScan':
   setBootProgress(94,'正在完成初始化…');
   lastScan=msg;cfg.searchDirs=msg.searchDirs||[];cfg.reuseLocal=msg.reuseLocal!==false;
   mergeLocal();freeSpace=msg.free;storage();$('#cachePath').textContent=msg.cache;populateModels();describeModel();translationLibrary();break;
  case 'modelStatus':taskState(msg);break;
  case 'modelDir':
   cfg[msg.target]=msg.path;
   if(msg.target==='modelCache')for(const k of ['modelDir','packDir'])if(typeof msg[k]==='string')cfg[k]=msg[k];
   commit();break;
  case 'sceneImage':studio.sceneImage(msg);break;
  case 'profileNames':
   syncSchemeChange(msg.change);
   if(msg.change?.action==='save'&&cfg.sceneBook&&!msg.scenes?.includes(msg.change.name)){
    leaveScene();commit()
   }
   if(msg.change&&['save','update'].includes(msg.change.action)&&msg.scenes?.includes(msg.change.name)&&!cfg.sceneBook){
    if(bookKey)books.set(bookKey,{terms:cfg.terms,useTerms:cfg.useTerms});
    cfg.sceneBook=true;send('config',true)
   }
   linkedSchemes=new Set(msg.linked||[]);
   asrPresetStamp='';renderAsrPresets();
   studio.updateProfiles(msg);
   if(!['rename','move','delete'].includes(msg.change?.action)){
    $('#profileEditor').hidden=true;$('#saveProfile').setAttribute('aria-expanded','false');$('#profileName').value=''
   }
   break;
  case 'profileLoaded':
   const profileKeys={endpoint:'customKey',speechEndpoint:'speechKey',geminiAsrEndpoint:'geminiAsrKey',geminiEndpoint:'geminiKey'};
   const changedAddress=Object.keys(profileKeys).some(k=>k in msg.config&&msg.config[k]!==cfg[k]&&saved(profileKeys[k]));
   for(const k of Object.keys(profileKeys))if(k in msg.config)resetEndpoint(k,msg.config[k]);
   cfg.activeAsrPreset=msg.linked?msg.name:'';asrPresetStamp='';
   leaveScene();flushTerms();
   if(msg.scene){
    if(bookKey)books.set(bookKey,{terms:cfg.terms,useTerms:cfg.useTerms});
    pastedBook=null;cfg.sceneBook=true;cfg.captureAppPid=0;
    bookKey='';command('audioApps')
   }
   Object.assign(cfg,msg.config);studio.setProfile(msg.name||$('#profileSelect').value,Object.keys(msg.config));commit();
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
  case 'catalog':catalog(msg.items,msg.titles,msg.current);recordManager.catalog(msg);recording.catalog(msg);hint();break;
  case 'recordResult':recordManager.complete(msg);break;
  case 'exported':
   exporting=false;lastExportMsg=msg;hint();
   $('#exportHint').hidden=false;
   $('#exportHint').textContent=msg.file?tr('已导出')+' · '+msg.dir+'\\'+msg.file:tr('未能导出，请检查记录内容、目录权限和剩余空间。');
   break;
  case 'passThrough':cfg.passThrough=msg.enabled;refresh();break;
  case 'archive':if(msg.name===sessions.value){
   archived=archive(msg.body);recording.archive(msg);recordManager.bindCurrent(msg.name);renderRecords()
  }break;
  case 'newSession':replay.stop();recording.start(msg);recordManager.catalog({});followDesk=true;resetStreamContext();drafts.clear();clearPromptLogs();recent=[];offset=0;latest=null;sessions.value='';renderRecords();preview();break;
  case 'offset':if(offset!==msg.value){offset=msg.value;hint();preview()}break;
  case 'fontList':setBootProgress(84,'正在检查模型状态…');systemFonts=msg.items;customFonts=new Set(msg.custom);listFonts();break;
  case 'fontData':receiveFont(msg);break;
  case 'fontSelected':
   if(!['fontA','fontB'].includes(msg.key))break;
   customFonts.add(msg.name);cfg[msg.key]=msg.name;listFonts();commit();break;
  case 'init':books=new Map(Object.entries(msg.books||{}));bookKey='';recent=msg.recent||[];offset=msg.offset||0;Object.assign(cfg,{terms:'',useTerms:true},msg.config);if(!msg.config?.songProvider)cfg.songProvider=cfg.songLookup&&saved('auddKey')?'audd':'player';if(!msg.config?.motionMs)cfg.motionMs=appearance.motionMs;studio.begin(msg.nativeLayout);listFonts();latest=msg.latest;show=msg.show;active=msg.active;if(active?.recording)recording.start({record:true,name:active.recordSession});state(msg.state);inspectMachine(true);if(cfg.source==='system')command('audioApps');chooseTab(msg.tab||'main');setBootProgress(66,'正在读取配置与字体…');if(window.ipc&&!bootFinished){if(bootSafety)clearTimeout(bootSafety);bootSafety=setTimeout(()=>finishBoot(false),1200)}if(msg.config?.onboarded===false){setTimeout(()=>{if(!onboardingDialog.open&&!updateDialog.open)openOnboarding()},450)}break;
  case 'actualBackend':if(active){active.backend=msg.value;pending();gpuStatus()}break;
  case 'active':active=msg.config;updateMetrics({},true);editedKeys.clear();pending();break;
  case 'confirmRemoval':
   askAction('移除模型文件？',msg.text).then(accept=>command('removalAnswer',{id:msg.id,accept}));
   break;
  case 'previewLayout':studio.layoutResult(msg);break;
  case 'askClose':if(!closeApp.open){closeApp.returnValue='';closeApp.showModal()}break;
  case 'startupWait':
   if(running&&!lastState.error)$('#message').textContent=tr(msg.text)+' · '+Number(msg.seconds)+' s';
   break;
  case 'performance':updateMetrics(msg);break;
  case 'songStatus':songStatus(msg);break;
  case 'state':if(!msg.running)drafts.clear();state(msg);break;
  case 'notice':if(busy&&msg.text.includes('输入内容过长'))taskState({busy:false,error:true,text:msg.text});notice(msg.text,msg.error??true);break;
  case 'file':cfg.file=msg.path;commit();break;
  case 'visible':visibility(msg.show);break;
  case 'pin':cfg.pin=msg.pin;refresh();break;
  case 'overlayMoved':cfg.anchored=false;studio.place();break;
  case 'partial':{
   const fresh=!drafts.has(msg.seq);
   const translated=msg.b&&!drafts.get(msg.seq)?.b;
   if(msg.discard)drafts.delete(msg.seq);
   else{
    // Mirror the native overlay's limit for unfinished rows.
    if(fresh&&drafts.size>=128)drafts.delete(drafts.keys().next().value);
    drafts.set(msg.seq,msg)
   }
   if(tab==='main'||!offset)preview(fresh||translated,fresh);break
  }
  case 'caption':{
   if(!msg.lyric)updateMetrics(msg);
   const shown=!!drafts.get(msg.seq)?.b||!!drafts.get(msg.seq)?.singleLyric;
   const fresh=!drafts.delete(msg.seq);
   addCaption(msg);latest=msg;if(tab==='main'||!offset)preview(!drafts.size&&!shown,fresh);
  }
  if(msg.warn){$('#message').textContent=tr(msg.warn);showErrorAlert(msg.warn)}
  else{$('#message').textContent=tr('正在识别');clearErrorToast(false);$('.status').classList.remove('error');$('#dismissStatus').hidden=true}
  break;
 }
};
// --- Per-App Audio, OBS Browser Source, Ollama Context, AI Summary & 30s Onboarding ---
let audioAppsData={supported:true,apps:[]},obsState={running:false,port:18765,url:'http://127.0.0.1:18765/overlay'},lastExportMsg=null,lastSummarySavedMsg=null;
let captureStamp='',captureList;
function renderAudioApps(){
 const sel=$('#captureAppSelect');
 if(!sel)return;
 const stamp=JSON.stringify([cfg.tabAudio,cfg.captureAppName,cfg.captureAppPid,cfg.sceneBook,locale]);
 if(captureStamp===stamp&&captureList===audioAppsData)return;
 captureStamp=stamp;captureList=audioAppsData;
 const supported=audioAppsData?.supported!==false;
 const apps=Array.isArray(audioAppsData?.apps)?audioAppsData.apps:[];
 const opts=[new Option(tr('全部电脑声音'),'0'),new Option(tr('浏览器单标签页'),'tab')];
 opts[0].dataset.exe='';
 let reboundPid=0;
 for(const app of apps){
  if(!app)continue;
  const exe=String(app.exe||app.name||'');
  const title=String(app.title||'');
  const tag=(app.audioActive||app.active)?' ['+tr('播放中')+']':'';
  const base=exe.replace(/\.exe$/i,'')||title||('PID '+app.pid);
  const label=(title&&title!==base?base+' · '+title:base)+tag;
  const o=new Option(label,String(app.pid));
  o.dataset.exe=exe;
  opts.push(o);
  if(cfg.captureAppPid===app.pid&&(!cfg.captureAppName||exe.toLowerCase()===cfg.captureAppName.toLowerCase()))reboundPid=app.pid;
  else if(!reboundPid&&cfg.captureAppName&&exe&&exe.toLowerCase()===cfg.captureAppName.toLowerCase())reboundPid=app.pid;
 }
 if(!supported){
  sel.title=tr('单应用音频需 Windows 10 Build 20348 及以上版本，当前使用全部电脑声音');
 }else{
  sel.title=tr('选择单个应用仅采集该软件声音，避免系统通知音混入');
 }
 const missing=cfg.sceneBook&&cfg.captureAppName&&(!supported||!reboundPid);
 if(missing)opts.push(new Option(cfg.captureAppName+' · '+tr('未运行'),'missing'));
 fillMenu(sel,opts);
 sel.disabled=false;
 $('[data-bool=dualChannel]').disabled=!!cfg.tabAudio;
 if(cfg.tabAudio){
  sel.value='tab';sel.title=tr('开始翻译后请在默认浏览器选择标签页并共享音频');
  cfg.captureAppPid=0;cfg.captureAppName='';cfg.dualChannel=false
 }else if(missing){
  cfg.captureAppPid=0;sel.value='missing'
 }else if(supported&&reboundPid){
  sel.value=String(reboundPid);
  if(cfg.captureAppPid!==reboundPid){cfg.captureAppPid=reboundPid;send('config',true);pending()}
 }else{
  sel.value='0';
  if(cfg.captureAppPid!==0&&apps.length){cfg.captureAppPid=0}
 }
}
$('#captureAppSelect').onchange=e=>{
 if(e.target.value==='missing'){command('audioApps');return}
 cfg.tabAudio=e.target.value==='tab';
 if(cfg.tabAudio)cfg.dualChannel=false;
 const pid=Number(e.target.value)||0;
 const opt=e.target.selectedOptions[0];
 cfg.captureAppPid=pid;
 cfg.captureAppName=pid?(opt?.dataset.exe||''):'';
 commit()
};
$('#refreshApps').onclick=()=>command('audioApps');

let lanInfo={};
function renderLan(){
 const enabled=cfg.obsEnabled&&obsState.running;
 const lan=enabled&&obsState.lan;
 const ips=lanInfo.addresses||[];
 const select=$('#lanAddress');
 const previous=select.value;
 const status=$('#obsLanBadge');
 status.textContent=lan?lan.ip+':'+obsState.port:tr('未启用');
 status.classList.toggle('active',!!lan);
 const errors={
  address:'所选网卡已不可用，请刷新后重选。',
  bind:'局域网端口不可用，请更换端口或网卡。',
  key:'无法读取共享密钥，请检查数据目录权限或重置链接。'
 };
 const hint=!enabled?'请先开启上方的 OBS 字幕服务。':errors[lanInfo.error]||
   (!lan&&!ips.length?'未找到可用的私有 IPv4 地址，请连接局域网后刷新。':
   '仅限可信的同一网段。链接含密钥，HTTP 未加密，退出程序后停止共享。');
 $('#lanHint').textContent=tr(hint);
 $('#lanSetup').hidden=!enabled||!!lan;
 $('#lanLive').hidden=!lan;
 if(!lan&&enabled){
  if(Array.from(select.options,o=>o.value).join()!==ips.join()){
   fillMenu(select,ips.map(ip=>new Option(ip,ip)));
   if(ips.includes(previous))select.value=previous
  }
  select.hidden=!ips.length;
  $('#startLan').disabled=!ips.length;
  $('#startLan').textContent=tr(lanInfo.error==='key'?'重置链接':'开启共享')
 }
}
$('#obsLan').ontoggle=()=>{
 $('#renewConfirm').hidden=true;
 if($('#obsLan').open&&obsState.running)command('obsLan',{action:'list'})
};
$('#refreshLan').onclick=()=>command('obsLan',{action:'list'});
$('#startLan').onclick=()=>{
 if(lanInfo.error==='key')$('#renewConfirm').hidden=false;
 else command('obsLan',{action:'start',ip:$('#lanAddress').value})
};
$('#stopLan').onclick=()=>command('obsLan',{action:'stop'});
$('#renewLan').onclick=()=>{$('#renewConfirm').hidden=false;$('#keepLan').focus()};
$('#keepLan').onclick=()=>{$('#renewConfirm').hidden=true;$('#renewLan').focus()};
$('#resetLan').onclick=()=>command('obsLan',{action:'renew',ip:obsState.lan?.ip||$('#lanAddress').value});
$('#copyLan').onclick=async()=>{
 if(!obsState.lan?.url)return;
 try{
  await navigator.clipboard.writeText(obsState.lan.url);
  notice(tr('已复制局域网链接，请勿公开分享。'),false)
 }catch{notice(tr('无法写入剪贴板，请检查权限后重试。'),true)}
};
function renderObsStatus(){
 renderLan();
 const port=Number(cfg.obsPort)||18765;
 const url=obsState?.running&&obsState.url?obsState.url:`http://127.0.0.1:${port}/overlay`;
 $('#obsUrl').textContent=url;
 const st=$('#obsStatus');
 st.classList.remove('active','failed');
 if(obsState?.error&&cfg.obsEnabled){
  st.textContent=tr('端口不可用');st.classList.add('failed');
 }else if(obsState?.running&&cfg.obsEnabled){
  st.textContent=tr('运行中 · 端口')+' '+(obsState.port||port);st.classList.add('active');
 }else{
  st.textContent=tr('未启用');
 }
 $('#previewObs').disabled=!obsState?.running;
}
$('#copyObsUrl').onclick=async()=>{
 const url=$('#obsUrl').textContent;
 try{await navigator.clipboard.writeText(url);notice(tr('已复制 OBS 字幕地址'),false)}
 catch{notice(url,false)}
};
$('#previewObs').onclick=()=>command('obsPreview');
$('#openOllamaContext').onclick=()=>{
 $('#advancedTranslation').open=true;
 revealSetting($('[data-key=historySize]'))
};

// History AI Summary
function resetStreamContext(){
 if(contextToken?.task==='summarize')contextToken.name=null;
 $('#summaryTopic').value='';
 $('#summaryTerms').checked=false;
 resetSummary();
}
function resetSummary(){
 lastSummarySavedMsg=null;
 $('#summaryResult').hidden=true;
 $('#summaryText').textContent='';
 $('#summaryHint').hidden=true;
}
const streamFocus={
 stream:'综合直播中的互动、剧情讨论和游戏进展',
 vtuber:'关注嘉宾联动、粉丝梗、新衣装和已确认的告知',
 anime:'区分剧情、声优与观众推测，标记剧透',
 game:'保留关卡、技能、比分与抽卡结果，区分目标和实际进展'
};
let summaryScope='';
function updateSummaryTarget(){
 const scope=JSON.stringify([cfg.service,cfg.from,cfg.to,cfg[cfg.service+'Endpoint'],cfg.service==='custom'?cfg.endpoint:undefined]);
 if(scope!==summaryScope)$('#summaryTerms').checked=false;
 summaryScope=scope;
 const enabled=cfg.useTerms!==false&&Boolean(cfg.terms?.trim());
 $('#summaryTerms').disabled=!enabled||Boolean(busy);
 if(!enabled)$('#summaryTerms').checked=false;
 const focus=streamFocus[$('#summaryStyle').value]||library.find(cfg.summaryChoice)?.body.slice(0,140);
 $('#streamSummaryOptions').hidden=!focus;
 $('#streamFocus').textContent=focus?tr(focus):'';
 const local=['local','off'].includes(cfg.service);
 let address=cfg.service==='custom'?cfg.endpoint:cfg.ollamaEndpoint||'http://127.0.0.1:11434/v1';
 let host='';
 try{host=new URL(address).hostname}catch{}
 const provider=cfg.service==='gpt'?'OpenAI':cfg.service==='gemini'?'Google Gemini':local?'Ollama':host;
 $('#summaryDestination').textContent=tr('摘要服务')+' · '+(local?tr('仅本机 Ollama'):provider)+' · '+(focus?tr('长直播分时段选取片段，可能遗漏细节'):tr('最多处理前 36,000 个字符'));
 return !local||['localhost','127.0.0.1','[::1]'].includes(host)
}
$('#summarizeNow').onclick=()=>{
 if(busy||moving)return;
 if(!updateSummaryTarget())return notice(tr('离线模式仅使用本机 Ollama 生成摘要'));
 if(cfg.service==='gemini'&&legacyGemini())return notice(tr('请先处理旧版 Gemini 地址'));
 resetSummary();
 const hasRows=Boolean(sessions.value?archived.length:recent.length);
 if(!hasRows)return notice(tr('当前没有可用于总结的字幕记录'));
 $('#summaryHint').hidden=false;$('#summaryHint').classList.remove('failed');
 $('#summaryHint').textContent=tr('正在生成 AI 重点摘要…');
 $('#summarizeNow').disabled=true;
 const style=library.find(cfg.summaryChoice)?'stream':$('#summaryStyle').value;
 taskStart('summarize',null,{name:sessions.value,style,...(streamFocus[style]?{
  topic:$('#summaryTopic').value.trim(),includeTerms:$('#summaryTerms').checked
 }:{})})
};
$('#copySummary').onclick=async()=>{
 const text=$('#summaryText').textContent;
 if(!text)return;
 try{await navigator.clipboard.writeText(text);notice(tr('已复制 AI 摘要'),false)}
 catch{notice(tr('复制失败，请手动选中文本复制'))}
};
$('#saveSummary').onclick=()=>{
 const text=$('#summaryText').textContent;
 if(!text)return;
 command('saveSummary',{name:sessions.value,markdown:text})
};

// 30-Second First-Run Onboarding Wizard
const onboardingDialog=$('#onboarding');
let obStep=1,obPreset='recommended',obScene='ja-zh',obAudio='system';
function obHardwarePlan(){
 const g=machine?.gpu,ram=machine?.ram||0,threads=machine?.threads||4;
 const gpuOK=g?.driverOK&&g.available;
 if(gpuOK&&(g.vram||0)>=6000){
  return {mode:'turbo',accelerator:'cuda',label:tr('推荐：Large v3 Turbo + NVIDIA CUDA'),detail:tr('检测到高性能 NVIDIA 显卡，适合极速高精度多语实时翻译')};
 }
 if(gpuOK&&(g.vram||0)>=3000){
  return {mode:'small',accelerator:'cuda',label:tr('推荐：Small + NVIDIA CUDA'),detail:tr('检测到 NVIDIA 显卡，兼顾速度、准确度与低显存占用')};
 }
 if(g?.amd?.available&&ram>=12000&&machine.free>=3500){
  return {mode:'small',accelerator:'amd',label:'Small + AMD ROCm',detail:amdSummary(g.amd)};
 }
 if(g?.vulkan?.available&&!g.driverOK&&ram>=8000&&machine.free>=2500){
  return {mode:'small',accelerator:'vulkan',label:'Small + Vulkan',detail:vkSummary(g.vulkan)};
 }
 if(threads>=8&&ram>=12000){
  return {mode:'small',accelerator:'cpu',label:tr('推荐：Small + CPU INT8'),detail:tr('多核 CPU 环境，无需独立显卡也能流畅离线识别')};
 }
 return {mode:'tiny',accelerator:'cpu',label:tr('推荐：Tiny + CPU INT8'),detail:tr('轻量即用，零下载等待且资源占用极低')};
}
function obModel(plan){
 return obPreset==='lite'||(obPreset==='ollama'&&!inventory[plan.mode]?.ready)?'tiny':plan.mode
}
function renderOnboarding(){
 for(const tag of all('[data-ob-tab]')){
  const n=Number(tag.dataset.obTab);
  if(n===obStep)tag.setAttribute('aria-current','step');
  else tag.removeAttribute('aria-current');
 }
 for(const n of [1,2,3])$('#obStep'+n).hidden=obStep!==n;
 $('#obPrev').hidden=obStep===1;
 $('#obNext').textContent=tr(obStep===3?'应用并开始使用':'下一步');
 const plan=obHardwarePlan();
 $('#obRecName').textContent=plan.label;
 $('#obRecDesc').textContent=plan.detail;
 if(machine){
  const g=machine.gpu||{};
  const gpuLine=g.name?[g.name,g.vram?(g.vram/1024).toFixed(1)+' GB':'',g.vendor==='amd'&&g.vulkan?.card&&!g.amd?.available?vkSummary(g.vulkan):g.vendor==='amd'&&g.amd?.name?amdSummary(g.amd):g.reason?tr(g.reason):''].filter(Boolean).join(' · '):tr('使用 CPU INT8 本地识别');
  $('#obHwTitle').textContent=g.driverOK&&g.name?tr('检测到 NVIDIA 显卡 · ')+g.name:g.amd?.available?g.amd.name:g.vulkan?.available?g.vulkan.card.name:g.vendor==='amd'?tr('检测到 AMD 显卡 · 自动优化 CPU INT8'):tr('本机硬件检测完成');
  $('#obHwDetail').textContent=`${machine.cpu} · ${machine.threads} ${tr('线程')} · ${(machine.ram/1024).toFixed(1)} GiB RAM\n${gpuLine}`;
 }else{
  $('#obHwTitle').textContent=tr('正在检测本机硬件…');
  $('#obHwDetail').textContent=tr('你也可以直接按下方方案继续，之后随时在设置中调整。');
 }
 for(const b of all('[data-ob-preset]'))b.setAttribute('aria-pressed',String(b.dataset.obPreset===obPreset));
 for(const b of all('[data-ob-scene]'))b.setAttribute('aria-pressed',String(b.dataset.obScene===obScene));
 for(const b of all('[data-ob-audio]')){
  b.disabled=obScene==='dual';
  b.setAttribute('aria-pressed',String(obScene==='dual'?b.dataset.obAudio!=='url':b.dataset.obAudio===obAudio))
 }
 if(obStep===3){
  const asrText=modelNames[obModel(plan)]+' · '+(obPreset==='lite'||plan.accelerator==='cpu'?'CPU INT8':plan.accelerator==='amd'?'AMD ROCm':plan.accelerator==='vulkan'?'Vulkan':'CUDA');
  $('#obEnableObs + span').textContent=tr('同时开启 OBS 透明浏览器源（127.0.0.1:18765）').replace('18765',String(Number(cfg.obsPort)||18765));
  const trText=obPreset==='ollama'?tr('本地大模型 (Ollama)')+' · '+(cfg.ollamaModel||'qwen2.5:3b'):tr('离线直译模型（零联网免费用）');
  const sceneText={
   'ja-zh':tr('日语直播 / 番剧')+' (JA → ZH)',
   'en-zh':tr('英语视频 / 会议')+' (EN → ZH)',
   'zh-en':tr('中文发声英译')+' (ZH → EN)',
   'dual':tr('双路对话同传')+' (EN ↔ ZH)'
  }[obScene];
  const audioText=obScene==='dual'?tr('电脑声音 + 麦克风（双路对话）'):tr({system:'电脑声音（支持单应用捕获）',mic:'麦克风',url:'直播链接'}[obAudio]);
  const rows=[
   [tr('语音识别'),asrText],
   [tr('翻译服务'),trText],
   [tr('翻译场景'),sceneText],
   [tr('音频来源'),audioText]
  ];
  $('#obSummaryList').replaceChildren(...rows.map(([k,v])=>{
   const div=document.createElement('div');div.className='obSummaryRow';
   const s=document.createElement('span');s.textContent=k;
   const b=document.createElement('strong');b.textContent=v;
   div.append(s,b);return div
  }))
 }
}
function openOnboarding(){
 obStep=1;
 $('#obEnableObs').checked=!!cfg.obsEnabled;
 renderOnboarding();
 if(!onboardingDialog.open)onboardingDialog.showModal();
 if(!machine)inspectMachine(true);
}
function finishOnboarding(apply){
 cfg.onboarded=true;
 if(apply){
  const plan=obHardwarePlan();
  cfg.asr='local';
  cfg.mode=obModel(plan);
  cfg.accelerator=obPreset==='lite'?'cpu':plan.accelerator;
  cfg.service=obPreset==='ollama'?'ollama':'local';
  if(cfg.service==='ollama')cfg.historySize=Math.max(cfg.historySize||0,3);
  if(obScene==='ja-zh'){cfg.from='ja';cfg.to='zh';cfg.dualChannel=false}
  else if(obScene==='en-zh'){cfg.from='en';cfg.to='zh';cfg.dualChannel=false}
  else if(obScene==='zh-en'){cfg.from='zh';cfg.to='en';cfg.dualChannel=false}
  else{cfg.from='en';cfg.to='zh';cfg.source='system';cfg.tabAudio=false;cfg.dualChannel=true;cfg.dualReverse=true}
  if(obScene!=='dual')cfg.source=obAudio;
  cfg.obsEnabled=$('#obEnableObs').checked;
  commit();
  if(cfg.source==='system')command('audioApps');
  onboardingDialog.close();
  if(cfg.asr==='local'&&inventory[cfg.mode]?.ready===false){
   chooseTab('engine');section('models');$('#speechFilesDetails').open=true;
   notice(tr('已应用推荐配置，请先下载所选识别模型即可开始'),false);
  }else{
   chooseTab('main');
   notice(tr('已应用推荐配置，点击「开始翻译」即可使用'),false);
  }
  return
 }
 send('config',true);
 onboardingDialog.close();
}
$('#openOnboarding').onclick=openOnboarding;
onboardingDialog.oncancel=e=>{e.preventDefault();finishOnboarding(false)};
$('#obClose').onclick=$('#obSkip').onclick=()=>finishOnboarding(false);
onboardingDialog.addEventListener('click',e=>{if(e.target===onboardingDialog)finishOnboarding(false)});
$('#obPrev').onclick=()=>{if(obStep>1){obStep--;renderOnboarding()}};
$('#obNext').onclick=()=>{if(obStep<3){obStep++;renderOnboarding()}else finishOnboarding(true)};
for(const b of all('[data-ob-preset]'))b.onclick=()=>{obPreset=b.dataset.obPreset;renderOnboarding()};
for(const b of all('[data-ob-scene]'))b.onclick=()=>{obScene=b.dataset.obScene;if(obScene==='dual')obAudio='system';renderOnboarding()};
for(const b of all('[data-ob-audio]'))b.onclick=()=>{obAudio=b.dataset.obAudio;renderOnboarding()};

// Plain-text guides are selected by stable ID, independent of display names.
function confirmWork(title,detail,action){
 const d=$('#workConfirm');
 $('#workQuestion').textContent=tr(title);$('#workDetail').textContent=detail;
 $('#workYes').onclick=()=>{d.close();action()};
 d.showModal()
}
for(const b of all('.workDialog [data-dismiss]'))b.onclick=()=>b.closest('dialog').close();
const library=(()=>{
 const style=$('#summaryStyle'),defaults=[...style.options],select=modelInput('translationSkill');
 const dialog=$('#guideDialog'),binding=$('#linkedGuide'),name=$('#guideName'),body=$('#guideBody'),issue=$('#guideIssue');
 const rows=()=>cfg.promptLibrary||[];
 const stock=JSON.parse($('#builtins').textContent);
 const activeTerms=terms=>cfg.from==='auto'?
  ['ja','zh','en','ko'].map(src=>terms?.[src+'-'+cfg.to]).filter(Boolean).join('\n'):terms?.[direction()];
 const skills=()=>stock.map(({id,name,body,terms,scope,hint})=>({
  id,kind:'skill',builtin:true,name:tr(name),scope,hint:tr(hint),body:[body,activeTerms(terms)].filter(Boolean).join('\n')
 }));
 const find=id=>rows().find(row=>row.id===id)||skills().find(row=>row.id===id);
 const ofKind=k=>[...(k==='skill'?skills():[]),...rows().filter(row=>row.kind===k)];
 const options=k=>ofKind(k).map(g=>new Option(g.name,g.id));
 function fill(el,value){
  const scope=el===select?'translation':'summary';
  // Retain explicit older bindings. Custom Skills are available in both lists.
  const items=ofKind('skill').filter(g=>!g.scope||g.scope===scope||g.id===value);
  fillMenu(el,[new Option(tr('不引用'),''),...items.map(g=>new Option(g.name,g.id))]);
  el.value=items.some(g=>g.id===value)?value:''
 }
 let editing='',kind='',stamp='',importId=0;
 function editor(type,row){
  importId++;$('#saveGuide').disabled=false;editing=row?.id||'';kind=type;const skill=kind==='skill';
  $('#guideTitle').textContent=tr(skill?(row?'编辑 Skill':'新建 Skill'):(row?'编辑预设':'新建预设'));
  $('#guideBinding').hidden=skill;$('#importGuide').hidden=!skill;
  $('#guideLabel').textContent=tr(skill?'规则与术语':'纪要格式与要求');
  name.value=row?.name||'';body.value=row?.body||'';issue.textContent='';
  body.placeholder=tr(skill?'你是游戏剧情译员。保留角色称呼，不补写剧情。\n每行可写一条 原词=译词。':'例如：按时间列出结论、负责人和待办，未提及的内容留空。');
  fill(binding,row?.skill??cfg.summarySkill);dialog.showModal();name.focus()
 }
 function chooseSummary(value){
  const next=find(value);
  if(next?.kind==='preset'){
   if(find(cfg.summaryChoice)?.kind!=='preset')cfg.summaryBaseSkill=cfg.summarySkill;
   cfg.summarySkill=next.skill
  }else if(cfg.summaryBaseSkill!==undefined){
   cfg.summarySkill=cfg.summaryBaseSkill;
   delete cfg.summaryBaseSkill
  }
  cfg.summaryChoice=value
 }
 function remove(row){
  confirmWork(row.kind==='skill'?'删除 Skill？':'删除预设？',row.name+' · '+tr('已有引用将取消，已生成的记录不受影响。'),()=>{
   if(cfg.summaryChoice===row.id)chooseSummary('stream');
   cfg.promptLibrary=rows().filter(g=>g.id!==row.id).map(g=>g.skill===row.id?{...g,skill:''}:g);
   for(const key of ['translationSkill','summarySkill','summaryBaseSkill'])if(cfg[key]===row.id)cfg[key]='';
   resetSummary();commit()
  })
 }
 function render(kind,container){
  const fragment=document.createDocumentFragment();
  for(const item of ofKind(kind)){
   const row=document.createElement('div'),info=document.createElement('div'),title=document.createElement('strong'),hint=document.createElement('small');
   title.textContent=item.name;
   const tags=[];
   if(item.builtin)tags.push('内置');
   if(kind==='skill'&&item.id===cfg.translationSkill&&cfg.service!=='off')tags.push('翻译引用');
   if(kind==='skill'&&item.id===cfg.summarySkill)tags.push('摘要引用');
   for(const label of tags){
    const tag=document.createElement('span');tag.className='skillTag';tag.textContent=tr(label);title.append(tag)
   }
   if(item.builtin)hint.className='builtinHint';
   hint.textContent=item.builtin?item.hint:
    (find(item.skill)?.name?find(item.skill).name+' · ':'')+item.body.replace(/\s+/g,' ').slice(0,100);
   info.append(title,hint);row.append(info);
   const copy=()=>{
    editor('skill');name.value=item.name+' · '+tr('副本');body.value=item.body;
    $('#guideTitle').textContent=tr('另存为');name.select()
   };
   for(const [text,action] of item.builtin?[['另存为',copy]]:[['编辑',()=>editor(kind,item)],['删除',()=>remove(item)]]){
    const btn=document.createElement('button');btn.className='textlink';btn.textContent=tr(text);btn.onclick=action;row.append(btn)
   }
   fragment.append(row)
  }
  if(!fragment.childNodes.length){
   const empty=document.createElement('p');empty.textContent=tr(kind==='skill'?'还没有 Skill':'还没有自定义预设');fragment.append(empty)
  }
  container.replaceChildren(fragment)
 }
 function sync(){
  const next=JSON.stringify([locale,cfg.promptLibrary,cfg.translationSkill,cfg.summarySkill,cfg.service==='off',direction()]);
  if(next!==stamp){
   stamp=next;render('skill',$('#skillRows'));render('preset',$('#presetRows'));
   fillMenu(style,[...defaults,...options('preset')]);
   fill(select,cfg.translationSkill);fill($('#summarySkill'),cfg.summarySkill)
  }
  style.value=cfg.summaryChoice||'stream';if(!style.value)style.value='stream';
  $('#summarySkill').value=cfg.summarySkill||'';
  if(find(cfg.translationSkill)?.kind!=='skill')cfg.translationSkill='';
  if(find(cfg.summarySkill)?.kind!=='skill')cfg.summarySkill='';
  select.value=cfg.translationSkill;
  $('#translationGuide').hidden=cfg.service==='off';
  const player=cfg.songProvider==='player',trial=cfg.songProvider==='trial',sidecar=cfg.songProvider==='sidecar',cover=cfg.songProvider==='cover';
  const details=$('#songServices');
  details.hidden=!cfg.songLookup;
  if(details.hidden)details.open=false;
  $('#songToken').hidden=player||trial||sidecar||cover;
  $('#coverLookup').hidden=!cover;
  $('#coverPrivacy').textContent=tr(cfg.coverOnline?"本地未匹配时，发给网易云的短句可能含对话。\n必要时向 LRCLIB 发送歌名和歌手。":"当前仅匹配本地歌词。\n开启后，网易云音乐可能收到含谈话的短句，LRCLIB 可能收到歌名和歌手。");
  $('#clearReplay').disabled=cfg.replayAudio===false;
  $('[data-bool=musicMarker]').firstChild.nodeValue=tr(cfg.songLookup&&cover?'识曲前先显示 🎵':'音乐片段只显示 🎵');
  $('#songSync').hidden=false;
  $('[data-bool=songLyrics]').hidden=sidecar||cover;
  $('#lyricTools').hidden=!sidecar&&!cover&&!cfg.songLyrics;
  $('#openLyrics').hidden=!cfg.songLookup||sidecar||(!cover&&!cfg.songLyrics);
  const lookup=$('#lyricFetch');
  lookup.dataset.bool=player?'playerLyricOnline':'lyricOnline';
  $('#songAlign').hidden=$('#songFetch').hidden=sidecar||cover;
  $('#songTranslation').hidden=cfg.service==='off'||cfg.sourceOnly;
  $('#translationHint').textContent=tr(cfg.to==='en'?"优先使用现有英译。开启后只补译缺失的句子。\n英文唱词只显示一行。":'优先使用已有译文，关闭后缺译的行只显示原文。');
  $('#songInfo').textContent=tr(cover?'无需录音。按唱词查歌，双语歌词跟随歌声同步。':
   sidecar?'读取音频旁的同名 .lrc，可搭配 .en.lrc 或 .zh.lrc。匹配后只显示歌词。':
   player?"读取 Windows 播放信息，音频留在本机。\n请在播放器中开启系统媒体控件（SMTC）。":
   trial?"向 AudD 发送约 8 秒的音乐片段。\n每天最多试用 10 次，用完即停。":
   '向 AudD 发送约 8 秒音乐片段，使用自己的账户额度，可能产生费用。');
  const blocked=cfg.source==='mic'||(cfg.source==='system'&&cfg.dualChannel);
  $('#songUnavailable').hidden=!cfg.songLookup||(!blocked&&(!player||cfg.source==='system')&&(!sidecar||cfg.source==='file'));
  $('#songUnavailable').textContent=tr(blocked?'麦克风和双路对话不启用识曲。':sidecar?'请在主页选择本地文件。':'本机播放器仅适用于电脑声音。直播链接和本地文件可选择在线识曲。');
  const selected=find(cfg.translationSkill);
  $('#skillUsage').textContent=[selected?.hint,tr(['local','pack'].includes(cfg.service)?
   '本地翻译包只用词对，个人词典优先。要使用角色和语气规则，请选大语言模型。':
   '模型会收到角色要求和本句命中的词对。个人词典优先。切换后请应用或重新开始听译。')].filter(Boolean).join('\n')
 }
 $('#openLyrics').onclick=()=>command('openLyrics');
 $('#newSkill').onclick=()=>editor('skill');$('#newPreset').onclick=()=>editor('preset');
 const pick=$('#guideFile'),drop=$('#skillDrop');
 const invalid='请选择 UTF-8 文本，最多 16,000 个字符。';
 const invalidType='请一次拖入一个 .md、.txt 文件或含 SKILL.md 的文件夹。';
 async function importRule(read){
  if(!dialog.open)editor('skill');
  if(kind!=='skill')return;
  const id=++importId;
  const original=[name.value,body.value];
  issue.textContent='';$('#saveGuide').disabled=true;
  try{
   const file=await read();
   if(!file||!/\.(?:md|txt)$/i.test(file.name))throw Error(invalidType);
   if(!file.size||file.size>49152)throw Error(invalid);
   const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
   if(id!==importId||!dialog.open||kind!=='skill')return;
   if(name.value!==original[0]||body.value!==original[1])return;
   const meta=raw.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
   const clean=raw.slice(meta?.[0].length||0).trim();
   if(!clean||clean.length>16000||/[\0-\x08\x0b\x0c\x0e-\x1f]/.test(clean))throw Error(invalid);
   const title=meta?.[1].match(/^name:[ \t]*(.+)$/m)?.[1]?.trim().replace(/^['"]|['"]$/g,'')
       ||clean.match(/^#\s+(.+)$/m)?.[1]||file.name.replace(/\.[^.]+$/,'');
   if(body.value&&body.value!==clean&&!await askAction('替换编辑中的规则？','保存后才会更新 Skill 库。','替换规则','download'))return;
   if(id!==importId||!dialog.open||kind!=='skill')return;
   name.value=title.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,38);
   body.value=clean;issue.textContent='';body.scrollTop=0;
   name.focus();name.select()
  }catch(err){
   if(id===importId&&dialog.open)issue.textContent=tr(err.message===invalidType?invalidType:invalid)
  }finally{if(id===importId)$('#saveGuide').disabled=false}
 }
 $('#importGuide').onclick=drop.onclick=()=>pick.click();
 pick.onchange=()=>{
  const file=pick.files[0];pick.value='';
  if(file)importRule(()=>file)
 };
 // Request the file handle during drop. Only read the root SKILL.md of a folder.
 function droppedFile(data){
  if(data.files.length!==1)throw Error(invalidType);
  const entry=data.items[0]?.webkitGetAsEntry?.();
  if(!entry?.isDirectory)return data.files[0];
  return new Promise((resolve,reject)=>{
   const fail=()=>reject(Error(invalidType));
   entry.getFile('SKILL.md',{create:false},item=>item.file(resolve,fail),fail)
  })
 }
 const dropTarget=()=>dialog.open?(kind==='skill'&&!actionDialog.open?dialog:null):
   (!document.querySelector('dialog[open]')&&drop.getClientRects().length?drop:null);
 const resetDrop=()=>{dialog.classList.remove('dropping');drop.classList.remove('dropping')};
 let pendingDrop=null;
 function nativeDrop(msg){
  const target=dropTarget();
  resetDrop();
  if(msg.kind==='skillDrag'){
   if(msg.active)target?.classList.add('dropping')
  }else if(msg.kind==='skillDrop'){
   pendingDrop=target?{id:msg.id,target,version:importId}:null;
   command('resolveSkillDrop',{id:msg.id,accept:!!target})
  }else if(pendingDrop?.id===msg.id){
   const pending=pendingDrop;pendingDrop=null;
   if(!target||pending.target!==target||pending.version!==importId)return;
   importRule(()=>msg.file&&new File([msg.file.body],msg.file.name))
  }
 }
 for(const ev of ['dragenter','dragover','drop'])document.addEventListener(ev,e=>{
  if(!e.dataTransfer?.types.includes('Files'))return;
  e.preventDefault();
  const target=dropTarget();
  if(ev==='drop'){
   resetDrop();
   if(target)importRule(()=>droppedFile(e.dataTransfer))
  }else{
   e.dataTransfer.dropEffect=target?'copy':'none';
   target?.classList.add('dropping')
  }
 },true);
 document.addEventListener('dragleave',e=>{if(!e.relatedTarget)resetDrop()});
 window.addEventListener('blur',resetDrop);
 dialog.addEventListener('close',()=>{importId++;resetDrop()});
 $('#saveGuide').onclick=()=>{
  const n=name.value.trim(),text=body.value.trim();issue.textContent='';
  if(!n||!text||ofKind(kind).some(g=>g.id!==editing&&g.name===n)){issue.textContent=tr('请填写内容并使用不重复的名称。');return}
  const entry={kind,id:editing||'g-'+Date.now().toString(36),name:n,body:text,skill:kind==='preset'?binding.value:''};
  const next=editing?rows().map(g=>g.id===editing?entry:g):[...rows(),entry];
  if(next.length>48||new TextEncoder().encode(JSON.stringify(next)).length>96*1024){issue.textContent=tr('最多 48 项，合计不能超过 96 KB。');return}
  cfg.promptLibrary=next;
  if(kind==='preset'&&entry.id===cfg.summaryChoice)cfg.summarySkill=entry.skill;
  dialog.close();resetSummary();commit()
 };
 for(const b of all('[data-library]'))b.onclick=()=>{chooseTab('engine');section('guides')};
 style.onchange=()=>{
  chooseSummary(style.value);
  sync();updateSummaryTarget();resetSummary();send('config',true)
 };
 $('#summarySkill').onchange=e=>{cfg.summarySkill=e.target.value;sync();resetSummary();send('config',true)};
 return {sync,find,nativeDrop}
})();
// The native process owns the session cache. Request only the cue chosen by the user.
// Saved WAVs are independent of the five-minute, in-memory cue cache.
function decodePcm(ctx,pcm){
 const raw=atob(pcm);
 if(!raw.length||raw.length%2||raw.length>1952000)throw new Error('Invalid PCM');
 const buffer=ctx.createBuffer(1,raw.length/2,16000),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++){
  const sample=raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8);
  data[i]=(sample<<16>>16)/32768
 }
 return buffer
}
const recording=(()=>{
 const arm=$('#recordAudio'),bar=$('#takeBar'),play=$('#takePlay'),laneButton=$('#takeLane');
 const seek=$('#takeSeek'),clock=$('#takeTime');
 const stamp=ms=>timeLabel(ms).slice(ms<3600000?3:0,-4);
 const scope=()=>JSON.stringify([cfg.source,cfg.tabAudio,cfg.captureAppPid,cfg.dualChannel,cfg.systemDevice,cfg.micDevice]);
 let armed='',live=false,current={},history={},lane='main',view='',stopped=false;
 let position=-1,rows=[],tracks={main:[],mic:[]};
 let ctx,playing=false,generation=0,waiting=null,timeout=0,timer=0,drag=false,highlight=null;
 const nodes=[];
 const selected=()=>!sessions.value||sessions.value===current.name?current:history;
 const available=()=>['system','mic','url'].includes(cfg.source);
 function reflect(){
  if(armed!==scope()||!available())armed='';
  arm.hidden=running?!live:!available();
  arm.disabled=!live&&(moving||benchmarking);
  arm.classList.toggle('live',live);
  arm.setAttribute('aria-pressed',!!armed||live);
  arm.querySelector('span').textContent=tr(live?'录音中':armed?'已开启录音':'录音');
  const time=arm.querySelector('time');
  time.hidden=!live;time.textContent=stamp(Math.max(current.main||0,current.mic||0));
  arm.title=tr(live?'停止录音，继续听译':armed?'取消本次录音':'随听译开始录音，保存在字幕目录，每路约 29 MB/小时。');
  arm.setAttribute('aria-label',arm.title)
 }
 arm.onclick=()=>{
  if(live){command('endRecording');return}
  if(running||!available())return;
  armed=armed?'':scope();reflect();
  if(armed)notice(tr('开始听译时同步录音，音频保存在字幕目录。'),false)
 };
 function start(msg){
  pause();armed='';stopped=false;live=!!msg.record;current={name:msg.name};history={};view='';
  reflect()
 }
 function status(msg){
  if(msg.session!==current.name)return;
  const errors={fallback:'指定应用收音失败，已停止录音。',space:'剩余空间不足 256 MB，已停止录音。',
   slow:'磁盘写入跟不上，已停止录音。',write:'录音写入失败，请检查保存目录。',limit:'已达单条录音时长上限。'};
  current[msg.lane]=Math.max(current[msg.lane]||0,msg.ms);
  if(errors[msg.state]){
   live=false;stopped=true;notice(tr(errors[msg.state]))
  }else if(msg.state==='saved'&&msg.finished!==false){
   if(live&&!stopped)notice(tr('录音已结束，可在字幕记录中回听。'),false);
   live=false;stopped=true
  }
  if(msg.finished&&(!sessions.value||sessions.value===current.name))renderRecords();
  reflect()
 }
 function catalog(msg){
  const prev=current;
  current={name:msg.current,...msg.audio};
  if(!sessions.value&&(prev.name!==current.name||!live&&(prev.main!==current.main||prev.mic!==current.mic)))renderRecords();
  sync()
 }
 function archive(msg){history={name:msg.name,...msg.audio};sync()}
 function cue(item){
  if(!item)return item;
  const data=item.timing?selected():current,track=item.speaker==='local'?'mic':'main';
  const start=item.start,end=Math.min(data[track]||0,item.end);
  if(!data.name||!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(end)||end<=start||end-start>61000)return item;
  return {...item,disk:{session:data.name,lane:track,start,end},replayId:[data.name,track,start,end].join('|'),replayMs:end-start}
 }
 function paint(ms){
  if(!drag)seek.value=String(ms);
  paintRange(seek);clock.textContent=stamp(seek.valueAsNumber)+' / '+stamp(+seek.max);
  seek.setAttribute('aria-valuetext',clock.textContent)
 }
 function controls(){
  play.innerHTML=playing?'<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M4 3h4v14H4zm8 0h4v14h-4z"/></svg>':svg('play');
  play.title=tr(playing?'暂停录音回放':'播放录音');
  play.setAttribute('aria-label',play.title);play.setAttribute('aria-pressed',playing)
 }
 function sync(){
  const data=selected(),name=data.name||'';
  bar.hidden=!name||!(data.main||data.mic)||!!(sessions.value&&name!==sessions.value)||(data===current&&live);
  if(bar.hidden){if(playing)pause();return}
  if(view!==name){pause();view=name;lane=data.main?'main':'mic';seek.value='0'}
  if(!data[lane])lane=data.main?'main':'mic';
  laneButton.hidden=!(data.main&&data.mic);$('#takeLabel').hidden=!laneButton.hidden;
  laneButton.textContent=tr(lane==='mic'?'麦克风':'电脑声音')+' ⇄';
  laneButton.title=tr('切换录音声道');
  seek.max=String(data[lane]);paint(seek.valueAsNumber);controls()
 }
 function pause(){
  generation++;clearInterval(timer);clearTimeout(timeout);waiting=null;playing=false;
  for(const n of nodes){n.audio.onended=null;n.audio.stop();n.audio.disconnect()}
  nodes.length=0;highlight?.classList.remove('listening');highlight=null;controls()
 }
 function fail(){pause();notice(tr('录音无法读取，请检查原文件。'))}
 function request(start){
  const end=Math.min(+seek.max,start+15000);
  if(waiting||start>=end)return;
  const id='take|'+view+'|'+lane+'|'+start;
  waiting={id,start,end};
  timeout=setTimeout(fail,6000);
  command('reviewClip',{id,session:view,lane,start,end,ticket:generation})
 }
 function indexRows(){
  rows=[];tracks={main:[],mic:[]};position=-1;
  if(bar.hidden||running&&!sessions.value)return;
  visibleRows.forEach((item,i)=>{
   const row=cue(item);if(!row.disk)return;
   tracks[row.disk.lane].push({i,start:row.start,end:row.disk.end,at:rows.length});
   rows.push(i)
  });
  for(const group of Object.values(tracks))group.sort((a,b)=>a.start-b.start)
 }
 function navigation(){
  if(bar.hidden||running&&!sessions.value||!rows.length)return false;
  $('#older').disabled=position<=0;$('#newer').disabled=position===rows.length-1;
  $('#older').title=tr('上一句');$('#newer').title=tr('下一句');return true
 }
 function locate(item){
  if(!item.disk||bar.hidden||tab!=='records')return;
  const at=rows.findIndex(i=>visibleRows[i].start===item.start&&visibleRows[i].speaker===item.speaker);
  if(at<0)return;
  position=at;lane=item.disk.lane;sync();paint(item.start);navigation()
 }
 function step(delta){
  if(!navigation())return false;
  const i=rows[position+delta];
  if(i!==undefined)revealRow(i)?.querySelector('.playCue')?.click();
  return true
 }
 function follow(ms){
  if(highlight&&highlight.isConnected&&ms>=+highlight.dataset.begin&&ms<+highlight.dataset.end)return;
  highlight?.classList.remove('listening');
  highlight=null;
  const group=tracks[lane];let lo=0,hi=group.length;
  while(lo<hi){
   const mid=(lo+hi)>>1;
   if(group[mid].start<=ms)lo=mid+1;else hi=mid
  }
  const match=group[lo-1];
  if(match&&match.end>ms){
   position=match.at;navigation();
   highlight=revealRow(match.i);highlight?.classList.add('listening')
  }
 }
 function tick(){
  const n=nodes[0];if(!n||drag)return;
  const ms=Math.min(n.end,n.start+Math.max(0,Math.round((ctx.currentTime-n.when)*1000)));
  paint(ms);follow(ms);
  if(nodes.length===1&&n.end-ms<2000)request(n.end)
 }
 function receive(msg){
  if(!playing||msg.ticket!==generation||waiting?.id!==msg.id)return;
  clearTimeout(timeout);
  if(!msg.pcm||replay.blocked())return fail();
  const {start,end}=waiting;waiting=null;
  try{
   const audio=ctx.createBufferSource();audio.buffer=decodePcm(ctx,msg.pcm);
   const last=nodes.at(-1),when=last?Math.max(ctx.currentTime,last.when+last.audio.buffer.duration):ctx.currentTime;
   nodes.push({audio,when,start,end});
   audio.connect(ctx.destination);
   audio.onended=()=>{
    audio.disconnect();nodes.shift();
    if(end>=+seek.max){pause();paint(0)}
    else if(!nodes.length)request(end)
   };
   audio.start(when);tick()
  }catch{fail()}
 }
 function begin(){
  replay.stop();
  if(replay.blocked())return notice(tr('请先停止听译再回放，避免重复收音。'),false);
  if(seek.valueAsNumber>=+seek.max)paint(0);
  playing=true;controls();
  const token=generation;
  try{
   ctx=replay.audio();ctx.resume().catch(()=>{if(token===generation)fail()});
   request(seek.valueAsNumber);timer=setInterval(tick,80)
  }catch{fail()}
 }
 play.onclick=()=>playing?pause():begin();
 seek.oninput=()=>{drag=true;paint(seek.valueAsNumber)};
 seek.onchange=()=>{drag=false;if(playing)begin()};
 laneButton.onclick=()=>{
  const resume=playing;pause();lane=lane==='main'?'mic':'main';sync();if(resume)begin()
 };
 return {reflect,start,status,catalog,archive,cue,pause,receive,sync,indexRows,navigation,step,locate,
  request:()=>!running&&available()&&armed===scope(),
  stopped(){if(live||stopped){live=false;stopped=false;view='';renderRecords()}reflect()}
 }
})();

const replay=(()=>{
 const player=$('#cuePlayer'),play=$('#cuePlay'),seek=$('#cueSeek'),speed=$('#cueSpeed'),elapsed=$('#cueElapsed');
 let ctx,source,buffer,opened=null,selected=0,floor=1,ticket=0,position=0,start=0,rate=1,frame=0,timeout=0,drag=false;
 const blocked=()=>running&&((active||cfg).source==='mic'||((active||cfg).source==='system'&&!active?.isolatedReplay));
 const valid=item=>!!item?.disk||cfg.replayAudio!==false&&item?.replayId>=floor;
 function audio(){
  if(!ctx||ctx.state==='closed')ctx=new AudioContext();
  return ctx
 }
 const seconds=n=>Math.max(0,n).toFixed(1)+'s';
 const label=()=>tr(blocked()?'请先停止听译再回放，避免重复收音。':'回放原音');
 function mark(btn,hot){
  btn.innerHTML=svg(hot?'stop':'play');
  btn.setAttribute('aria-pressed',hot);
  btn.title=hot?tr('停止回放'):label()+(btn.dataset.ms?' · '+seconds(btn.dataset.ms/1000):'');
  btn.setAttribute('aria-label',btn.title)
 }
 function tick(){
  if(opened&&selected===opened.replayId){
   const len=opened.replayMs/1000,t=Math.min(len,source?(ctx.currentTime-start)*rate+position:position);
   if(!drag){seek.value=Math.round(t*1000);paintRange(seek);elapsed.textContent=seconds(t)+' / '+seconds(len)}
  }
  if(source&&opened)frame=requestAnimationFrame(tick)
 }
 function refreshButtons(){
  for(const btn of all('.playCue')){
   const id=btn.dataset.disk?btn.dataset.replay:Number(btn.dataset.replay);
   btn.hidden=!btn.dataset.disk&&(id<floor||cfg.replayAudio===false);
   mark(btn,id===selected)
  }
  if(opened){
   player.hidden=!valid(opened)||blocked();
   $('#cueReplayNote').hidden=!valid(opened)||!blocked();
   $('#cueReplayNote').textContent=label();
   mark(play,opened.replayId===selected)
  }
 }
 function halt(){
  clearTimeout(timeout);cancelAnimationFrame(frame);
  if(source){source.onended=null;source.stop();source.disconnect();source=null}
 }
 function stop(){
  recording.pause();++ticket;halt();selected=position=0;buffer=null;drag=false;
  seek.value=0;paintRange(seek);
  if(opened)elapsed.textContent='0.0s / '+seconds(opened.replayMs/1000);
  refreshButtons()
 }
 function fail(){
  stop();const error=tr('原音已过期或当前设备无法播放。');
  if(opened){$('#cueReplayNote').textContent=error;$('#cueReplayNote').hidden=false}
  else notice(error)
 }
 function begin(){
  halt();
  if(!buffer||!selected)return;
  if(position>=buffer.duration)position=0;
  source=ctx.createBufferSource();source.buffer=buffer;source.playbackRate.value=rate;
  source.connect(ctx.destination);source.onended=stop;start=ctx.currentTime;
  source.start(0,position);tick()
 }
 function toggle(item){
  if(selected===item.replayId)return stop();
  if(blocked())return notice(label(),false);
  if(!valid(item))return fail();
  const offset=opened===item?seek.valueAsNumber/1000:0;
  stop();recording.locate(item);selected=item.replayId;position=offset;
  const request=++ticket;
  try{
   audio().resume().catch(()=>{if(ticket===request)fail()});
   timeout=setTimeout(()=>{if(ticket===request)fail()},5000);
   refreshButtons();tick();command('reviewClip',{id:selected,ticket:request,...item.disk})
  }catch{fail()}
 }
 function receive(msg){
  if(ticket!==msg.ticket||selected!==msg.id)return;
  if(!msg.pcm||blocked())return fail();
  try{
   buffer=decodePcm(ctx,msg.pcm);
   begin()
  }catch{fail()}
 }
 function button(item){
  item=recording.cue(item);
  if(!valid(item))return null;
  const b=document.createElement('button');b.type='button';b.className='playCue';
  if(item.disk)b.dataset.disk='1';
  b.dataset.replay=item.replayId;b.dataset.ms=item.replayMs;mark(b,item.replayId===selected);
  b.onclick=()=>toggle(item);return b
 }
 function open(item){
  stop();opened=item=recording.cue(item);player.hidden=true;$('#cueReplayNote').hidden=true;
  if(!item)return;
  seek.max=String(item.replayMs||1);seek.value=0;paintRange(seek);
  elapsed.textContent='0.0s / '+seconds((item.replayMs||0)/1000);
  speed.setAttribute('aria-label',tr('回放速度')+' '+rate+'×');
  refreshButtons()
 }
 play.onclick=()=>{if(opened)toggle(opened)};
 speed.onclick=()=>{
  if(source)position+=(ctx.currentTime-start)*rate;
  rate=rate===1?.75:rate===.75?1.25:1;
  speed.textContent=rate+'×';speed.setAttribute('aria-label',tr('回放速度')+' '+rate+'×');
  if(source)begin()
 };
 seek.oninput=()=>{
  drag=true;paintRange(seek);
  elapsed.textContent=seconds(seek.valueAsNumber/1000)+' / '+seconds(seek.max/1000)
 };
 seek.onchange=()=>{
  position=seek.valueAsNumber/1000;drag=false;
  if(source)begin()
 };
 function expire(n){
  if(!Number.isFinite(n)||n<=floor)return;
  floor=n;
  if(selected&&selected<floor)stop();
  else refreshButtons()
 }
 $('#clearReplay').onclick=()=>confirmWork('清空本次原音？',tr('字幕记录和纠错规则会保留。'),()=>command('clearReplay',{confirmed:true}));
 $('#recordDialog').addEventListener('close',()=>{opened=null;stop()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {stop,open,receive,button,expire,refreshButtons,blocked,audio}
})();

const corrections=(()=>{
 const editor=$('#ruleDialog'),status=$('#ruleStatus');
 let rows=[],readings=[],unavailable=false,readingsUnavailable=false,waiting=false,previous=null,route='',done=null;
 let type='exact',filter='all',fromCue=false,revision=0,renderKey='',cueRule=null,removing=false;
 const kind=r=>r.word!=null?'reading':r.phrase?'word':'exact';
 const types={exact:'整句匹配',word:'词语替换',reading:'注音纠错'};
 const name=key=>key.split('-').map(s=>lang[s]||s).join(' → ');
 const find=(key,heard,word)=>rows.find(r=>r.route===key&&r.heard===heard&&r.phrase===word);
 const errors={
  unavailable:'纠错库无法读取，已保留原文件。',
  changed:'记录已变化，请重新打开。',
  duplicate:'已有相同规则，请编辑原规则。',
  full:'纠错库已满，请删除不再使用的规则。',
  save:'纠错保存失败，请检查数据目录。',
  invalid:'请检查纠错内容和长度。'
 };
 function render(){
  const box=$('#ruleRows'),q=$('#ruleSearch').value.trim().toLocaleLowerCase();
  const key=JSON.stringify([revision,locale,filter,q,cfg.useCorrections]);
  if(renderKey===key)return;
  renderKey=key;
  const fragment=document.createDocumentFragment();
  for(const button of all('[data-rule-filter]'))button.setAttribute('aria-pressed',filter===button.dataset.ruleFilter);
  let count=0;
  for(const r of [...readings,...rows]){
   const k=kind(r);
   if(filter!=='all'&&k!==filter)continue;
   const reading=k==='reading',label=tr(types[k]);
   const meta=reading?[label,r.context].filter(Boolean).join(' · '):name(r.route)+' · '+label;
   const before=reading?r.word:r.heard;
   const after=(reading?[r.kana,r.romaji]:[r.source!==r.heard?r.source:'',r.target]).filter(Boolean).join(' · ');
   if(q&&![meta,before,after].some(s=>s.toLocaleLowerCase().includes(q)))continue;
   const card=document.createElement('button');card.type='button';card.className='ruleCell';
   for(const [tag,text] of [['small',meta],['span',before],['strong',after]]){
    const el=document.createElement(tag);el.textContent=text;el.title=text;card.append(el)
   }
   card.onclick=()=>edit(r);fragment.append(card);count++
  }
  box.replaceChildren(fragment);
  const broken=filter==='reading'?readingsUnavailable:filter==='all'?unavailable&&readingsUnavailable:unavailable;
  $('#ruleNew').disabled=broken;
  $('#ruleNew span').textContent=tr(filter==='reading'?'新增注音':'新增纠错');
  $('#emptyRules').hidden=!!count;
  $('#emptyRules span').textContent=tr(broken?errors.unavailable:q?'没有匹配的纠错':filter==='reading'?'还没有注音纠错':'还没有纠错记录');
  $('#addReading').hidden=readingsUnavailable||!!q||filter!=='all';
  status.textContent=broken?'':tr(cfg.useCorrections?'正在应用纠错':'已暂停纠错')+' · '+count
 }
 function selectFilter(next){
  filter=next;$('#ruleSearch').value='';render()
 }
 function readingValues(){
  return {word:$('#readingWord').value.trim(),kana:$('#readingKana').value.trim(),
   romaji:$('#readingRoman').value.trim(),context:$('#readingContext').value.trim()}
 }
 function previewNote(){
  const {word,kana,romaji}=readingValues(),example=$('#readingExample');
  example.replaceChildren();example.hidden=!word||!(kana||romaji);
  for(const note of [kana,romaji].filter(Boolean)){
   const ruby=document.createElement('ruby'),rt=document.createElement('rt');
   rt.textContent=note;ruby.append(word,rt);example.append(ruby)
  }
  $('#readingFeedback').textContent=tr(!cfg.useCorrections?'纠错已暂停，可在术语词典中开启。':
    cfg.readingMode==='off'?'可在「字幕样式」开启日语注音。':'')
 }
 const heardField=$('#ruleHeard'),sourceField=$('#ruleSource'),targetField=$('#ruleTarget');
 const clean=field=>field.value.replace(/[\r\n\t]+/g,' ').trim();
 function exampleText(){
  const box=$('#ruleExample'),before=clean(heardField),after=clean(sourceField),fixed=clean(targetField);
  box.hidden=type==='reading'||!before||!(type==='exact'&&fixed||after&&after!==before);
  box.replaceChildren();
  if(box.hidden)return;
  const label=document.createElement('small'),result=document.createElement('strong');
  let example=type==='exact'&&fixed?fixed:after;
  if(type==='word'&&route===direction()&&before.length<=80&&after.length<=120){
   // Match the same word and single-kanji boundaries as the correction engine.
   const left=/^\w/.test(before),right=/\w$/.test(before);
   const single=/^[\u3400-\u4dbf一-鿿\uf900-\ufaff\u{20000}-\u{323af}々〆ヶ]$/u.test(before);
   const han=/[\u3400-\u4dbf一-鿿\uf900-\ufaff\u{20000}-\u{323af}々〆ヶ]/u;
   for(const cue of recent.slice(-60).reverse()){
    if(!cue.a?.includes(before)||(cue.route&&cue.route!==route))continue;
    const changed=cue.a.replaceAll(before,(word,i,text)=>{
     const end=i+word.length;
     if(single){
      const prev=Array.from(text.slice(Math.max(0,i-2),i)).at(-1);
      if(han.test(prev||'')||han.test(String.fromCodePoint(text.codePointAt(end)||0))||/[ぁ-ゖ]/.test(text[end]||''))return word
     }
     return (left&&/\w/.test(text[i-1]||''))||(right&&/\w/.test(text[end]||''))?word:after
    });
    if(changed!==cue.a){example=changed;break}
   }
  }
  label.textContent=tr(type==='exact'&&fixed?'固定译文':'校正预览');
  result.textContent=example;
  box.append(label,result)
 }
 function placeholders(word){
  const samples={ja:['星なぎ駅','星凪駅','次は星なぎ駅です。','次は星凪駅です。'],ko:['서울 역','서울역','다음 역은 서울 역입니다.','다음 역은 서울역입니다.'],zh:['星云站','星凪站','下一站是星云站。','下一站是星凪站。'],en:['sea side','Seaside','Next stop is sea side.','Next stop is Seaside.']};
  const pair=samples[route.split('-')[0]]||samples.en;
  $('#heardLabel').textContent=tr(word?'识别错的词':'识别到的整句');
  $('#sourceLabel').textContent=tr(word?'正确写法':'校正原文（可选）');
  heardField.placeholder=tr('例如 {term}').replace('{term}',pair[word?0:2]);
  sourceField.placeholder=word?tr('例如 {term}').replace('{term}',pair[1]):tr('只改译文时可留空');
  $('#rulePair').classList.toggle('wordPair',word);
  exampleText()
 }
 function changeType(next){
  type=next;
  const reading=type==='reading',word=type==='word';
  for(const [key,id] of [['exact','#ruleExact'],['word','#ruleWord'],['reading','#ruleReading']]){
   const el=$(id);
   el.setAttribute('aria-pressed',type===key);
   el.disabled=(previous&&((kind(previous)==='reading')!==(key==='reading')))||fromCue&&key!=='reading'
  }
  $('#ruleTypes').hidden=!!previous&&reading||fromCue;
  $('#ruleTitle').textContent=tr(reading?(previous?'编辑注音':'新增注音'):previous?'编辑纠错':'新增纠错');
  $('#ruleDirection').textContent=reading?tr('假名和罗马音至少填一项，留空的沿用自动注音。'):name(route);
  $('#textRuleFields').hidden=reading;$('#readingRuleFields').hidden=!reading;
  $('#ruleTargetBox').hidden=word;$('#ruleError').textContent='';
  $('#ruleAgain').hidden=!!previous||fromCue;
  placeholders(word);
  $('#ruleHint').textContent=tr(reading?'只修改日语读音，不改原文和译文。\n多音词可填写含该词的短语，例如「人気のない」。':word?'只替换完全相同的词语，区分大小写。\n原词最多 80 字，校正后最多 120 字。':'优先匹配整条字幕。多人对白中也会匹配分隔清晰的完整句。\n固定译文留空时，命中后重新翻译。');
  if(reading)previewNote()
 }
 function edit(row,next='exact',cue=null){
  previous=row||null;route=row?.route||direction();fromCue=!!cue;cueRule=null;
  $('#ruleHeard').value=row?.heard||'';$('#ruleSource').value=row?.source||'';
  $('#ruleTarget').value=row?.target||'';$('#ruleError').textContent='';
  $('#readingWord').value=row?.word||'';$('#readingKana').value=row?.kana||'';
  $('#readingRoman').value=row?.romaji||'';$('#readingContext').value=row?.context||'';
  $('#ruleRemove').hidden=!row;changeType(row?kind(row):next);
  const choices=$('#readingChoices');choices.replaceChildren();choices.hidden=!cue;
  if(cue){
   const input=$('#cueA'),text=input.value,selected=text.slice(input.selectionStart,input.selectionEnd);
   const selection=selected.trim(),position=input.selectionStart+selected.indexOf(selection);
   const words=[...new Set([selection,...(cue.reading||[]).map(m=>m[1]),...(text.match(/[一-鿿々]+/gu)||[])])]
    .filter(w=>w&&w.length<=80&&text.includes(w)&&/[ぁ-ヿ一-鿿々]/u.test(w)).slice(0,32);
   const pick=word=>{
    // The same spelling can have two readings on the same line. Match the
    // selected occurrence, using the longest applicable context as in the overlay.
    const at=selection===word?position:text.indexOf(word);
    const unique=selection===word||at===text.lastIndexOf(word);
    const candidates=readings.filter(r=>r.word===word&&r.context&&unique&&
     at>=r.context.indexOf(word)&&text.startsWith(r.context,at-r.context.indexOf(word)));
    previous=candidates.sort((a,b)=>Array.from(b.context).length-Array.from(a.context).length)[0]
     ||readings.find(r=>r.word===word&&!r.context)||null;
    cueRule=previous;
    $('#readingWord').value=word;$('#readingContext').value=previous?.context||'';
    $('#readingKana').value=previous?.kana||'';$('#readingRoman').value=previous?.romaji||'';
    $('#ruleTitle').textContent=tr(previous?'编辑注音':'新增注音');
    $('#ruleRemove').hidden=!previous;$('#ruleError').textContent='';
    for(const el of choices.children)el.setAttribute('aria-pressed',el.textContent===word);
    previewNote()
   };
   for(const word of words){
    const button=document.createElement('button');button.type='button';button.textContent=word;
    button.onclick=()=>pick(word);choices.append(button)
   }
   if(words.length)pick(words[0]);else choices.hidden=true
  }
  if(!editor.open)editor.showModal();
  editor.scrollTop=0;
  $(type==='reading'?$('#readingWord').value?'#readingKana':'#readingWord':'#ruleHeard').focus()
 }
 function readingIssue(row){
  if(readingsUnavailable)return tr(errors.unavailable);
  if(!/[ぁ-ヿ一-鿿々]/u.test(row.word))return tr('请填写日语词语。');
  if(!row.kana&&!row.romaji)return tr('请填写假名或罗马音。');
  if(row.kana&&(!/^[ぁ-ヿ 　]+$/u.test(row.kana)||!/[ぁ-ゖァ-ヺ]/u.test(row.kana)))return tr('假名请使用平假名或片假名。');
  if(row.romaji&&(!/^[a-zāīūēōâîûêô'’ -]+$/iu.test(row.romaji)||!/[a-zāīūēōâîûêô]/iu.test(row.romaji)))return tr('罗马音请使用拉丁字母。');
  if(row.context&&row.context.split(row.word).length!==2)return tr('限定搭配中需包含一次该词。');
  if(readings.some(r=>r!==previous&&r.word===row.word&&r.context===row.context))return tr(errors.duplicate);
  return ''
 }
 function issue(row){
  if(unavailable)return tr(errors.unavailable);
  if(!row.heard||!row.source)return tr('原文不能为空。');
  if(row.source===row.heard&&!row.target)return tr('请校正原文或填写译文。');
  if([row.heard,row.source,row.target].some(s=>Array.from(s).length>2048||/[\u0000-\u001f]/.test(s))||
      row.phrase&&(Array.from(row.heard).length>80||Array.from(row.source).length>120))return tr(errors.invalid);
  return ''
 }
 function send(entry,before,callback){
  if(waiting)return;
  waiting=true;done=callback;removing=!entry;$('#ruleSave').disabled=$('#ruleRemove').disabled=$('#ruleAgain').disabled=true;
  command('reviewEdit',{scope:kind(entry||before)==='reading'?'reading':'text',action:entry?'save':'remove',entry,before,confirmed:!entry})
 }
 function result(msg){
  waiting=false;$('#ruleSave').disabled=$('#ruleRemove').disabled=$('#ruleAgain').disabled=false;
  const callback=done;done=null;
  callback?.(msg.error?tr(errors[msg.error]||errors.save):'')
 }
 function finished(error){
  if(error){$('#ruleError').textContent=error;return}
  editor.close();
  if(fromCue){
   const message=tr(removing?'注音规则已删除。':'注音规则已保存。');
   if($('#cueA').value===$('#cueA').defaultValue&&$('#cueB').value===$('#cueB').defaultValue){
    $('#recordDialog').close();notice(message,false)
   }else{
    $('#cueReadingSaved').hidden=false;$('#cueReadingSaved').textContent=message
   }
  }
  else if(filter!=='all'&&filter!==type)selectFilter(type);
  else render()
 }
 $('#recordLearn').onclick=()=>{chooseTab('dictionary');selectFilter('all');$('#ruleSearch').focus()};
 for(const button of all('[data-rule-filter]'))button.onclick=()=>selectFilter(button.dataset.ruleFilter);
 $('#ruleSearch').oninput=render;
 $('#ruleNew').onclick=()=>edit(null,filter==='all'?unavailable?'reading':'exact':filter);
 $('#addReading').onclick=()=>edit(null,'reading');
 $('#ruleWord').onclick=()=>changeType('word');$('#ruleExact').onclick=()=>changeType('exact');
 $('#ruleReading').onclick=()=>changeType('reading');
 $('#textRuleFields').oninput=()=>{$('#ruleError').textContent='';exampleText()};
 heardField.onpaste=e=>{
  const data=e.clipboardData?.getData('text/plain')?.trimEnd();
  if(!data||/[\r\n]/.test(data)||sourceField.value||targetField.value||heardField.selectionEnd-heardField.selectionStart!==heardField.value.length)return;
  const cols=data.split('\t');
  if(cols.length!==2&&(type!=='exact'||cols.length!==3))return;
  e.preventDefault();[heardField.value,sourceField.value,targetField.value='']=cols;
  $('#ruleError').textContent='';exampleText();sourceField.focus()
 };
 editor.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing||e.keyCode===229||e.altKey||e.shiftKey||waiting)return;
  const inputs=type==='reading'?['#readingWord','#readingContext','#readingKana','#readingRoman'].map($):
   type==='word'?[heardField,sourceField]:[heardField,sourceField,targetField];
  const i=inputs.indexOf(e.target);if(i<0)return;
  e.preventDefault();
  if(e.ctrlKey||e.metaKey||i===inputs.length-1)$('#ruleSave').click();
  else{inputs[i+1].focus();inputs[i+1].select()}
 });
 $('#readingRuleFields').oninput=()=>{
  $('#ruleError').textContent='';
  if(fromCue){
   // Scoping a general rule from a cue must not replace the global entry.
   const {word,context}=readingValues();
   previous=cueRule&&cueRule.word===word&&cueRule.context===context?cueRule:null;
   $('#ruleRemove').hidden=!previous;
   $('#ruleTitle').textContent=tr(previous?'编辑注音':'新增注音');
   for(const el of $('#readingChoices').children)el.setAttribute('aria-pressed',el.textContent===word)
  }
  previewNote()
 };
 $('#ruleRemove').onclick=()=>confirmWork('删除这条纠错？',tr('已保存的字幕不会改变。'),()=>send(null,previous,finished));
 function saveRule(again){
  const heard=clean(heardField),source=clean(sourceField)||heard,phrase=type==='word';
  const row=type==='reading'?readingValues():{route,heard,source,target:phrase?'':clean(targetField),phrase};
  const problem=type==='reading'?readingIssue(row):phrase&&source===heard?tr('请填写不同的正确写法。'):
   rows.some(r=>r!==previous&&r.route===route&&r.heard===heard&&r.phrase===phrase)?tr(errors.duplicate):issue(row);
  if(problem){
   $('#ruleError').textContent=problem;
   if(type!=='reading')(!heard||problem===tr(errors.duplicate)?heardField:sourceField).focus();
   return
  }
  const savedType=type;
  send(row,previous,error=>{
   if(error||!again||!editor.open)return finished(error);
   if(filter!=='all'&&filter!==savedType)selectFilter(savedType);
   edit(null,savedType);
   $('#ruleDirection').textContent=tr('已保存，可继续添加')+' · '+$('#ruleDirection').textContent
  })
 }
 $('#ruleSave').onclick=()=>saveRule(false);
 $('#ruleAgain').onclick=()=>saveRule(true);
 return {send,issue,result,find,name,render,fromRecord:item=>edit(null,'reading',item),get revision(){return revision},load(msg){
  rows=msg.rows||[];unavailable=!!msg.unavailable;replay.expire(msg.floor);
  readings=msg.readings||[];readingsUnavailable=!!msg.readingsUnavailable;revision++;
  if(tab==='dictionary')render();
  if(tab==='style'||tab==='main')studio.fit()
 }}
})();

let revisionJob=null;
function clearRevision(){
 revisionJob=null;$('#revisionOffer').hidden=true;$('#revisionText').textContent='';
 $('#revisionState').textContent='';
 $('#translateCue').disabled=$('#polishCue').disabled=false
}
function revisionState(msg){
 if(!revisionJob||!$('#recordDialog').open||msg.busy)return;
 if(msg.token!==undefined&&msg.token!==revisionJob.token)return;
 const job=revisionJob;
 clearRevision();
 if($('#cueA').value!==job.source||$('#cueB').value!==job.draft)return;
 if(msg.error||!msg.revision){
  $('#revisionState').textContent=tr(msg.text||'未收到候选译文');return
 }
 $('#revisionText').textContent=msg.revision;$('#revisionOffer').hidden=false;
 $('#revisionState').textContent=tr('采用后仍需保存')
}
async function revise(polish){
 const status=$('#revisionState'),source=$('#cueA').value,draft=$('#cueB').value;
 if(busy||moving){status.textContent=tr('请等待当前任务完成');return}
 clearRevision();
 if(!source.trim()||polish&&!draft.trim()){status.textContent=tr('请检查原文和译文');return}
 if(cfg.service==='off'){status.textContent=tr('请先选择翻译服务');return}
 const offline=['local','pack'].includes(cfg.service);
 const where=offline?'Ollama · localhost':({gemini:'Gemini',gpt:'OpenAI',ollama:'Ollama',custom:tr('自定义')})[cfg.service];
 const address=offline?'':({custom:cfg.endpoint,gemini:cfg.geminiEndpoint,ollama:cfg.ollamaEndpoint})[cfg.service];
 let host='';
 if(address)try{host=' · '+new URL(address).host}catch{}
 const route=lang[cfg.from]+' → '+lang[cfg.to];
 if((polish||!offline)&&!await askAction(polish?'润色译文':'重新翻译',
  route+' · '+where+host+'\n'+tr(polish?'发送本句原文和译文，并使用已启用的词典和翻译指引。':'发送本句原文，并使用已启用的词典和翻译指引。'),'继续','refresh'))return;
 if(!$('#recordDialog').open||busy||moving||$('#cueA').value!==source||$('#cueB').value!==draft)return;
 revisionJob={source,draft,token:token+1};
 $('#translateCue').disabled=$('#polishCue').disabled=true;
 status.textContent=tr('正在处理…')+' · '+route;
 taskStart('revise',null,{sourceText:source,draftText:polish?draft:'',polish})
}
$('#recordDialog').addEventListener('close',clearRevision);
for(const id of ['#cueA','#cueB'])$(id).addEventListener('input',clearRevision);
$('#translateCue').onclick=()=>revise(false);
$('#polishCue').onclick=()=>revise(true);
$('#takeRevision').onclick=()=>{
 $('#cueB').value=$('#revisionText').textContent;
 $('#cueB').dispatchEvent(new Event('input',{bubbles:true}))
};
const recordManager=(()=>{
 const dialog=$('#recordDialog'),issue=$('#recordIssue'),remember=$('#cueLearn');
 let current='',labels={},draft=null,waiting=false,learningOnly=false,pendingLearn=null,editStamp='';
 const ready=()=>!!(sessions.value||current)&&!(running&&(!sessions.value||current===sessions.value));
 function sync(){
  $('#manageRecord').disabled=!ready()||waiting||moving||exporting;
  list.classList.toggle('liveLearning',!!running&&(!sessions.value||sessions.value===current));
  const stamp=locale+ready();if(stamp===editStamp)return;
  editStamp=stamp;
  for(const button of list.querySelectorAll('.cueEdit')){
   button.title=tr(ready()?'编辑字幕':'记住纠错');button.setAttribute('aria-label',button.title)
  }
 }
 const clean=id=>$(id).value.replace(/[\r\n]+/g,' ').trim();
 function rule(){
  const row=draft.item,heard=row.heard||row.a,route=row.route||direction();
  const source=clean('#cueA'),b=clean('#cueB');
  const old=corrections.find(route,heard,false);
  const target=b!==String(row.b||'')||old?.target===b?b:'';
  return {entry:{heard,route,source,target,phrase:false},before:old||null}
 }
 function explain(){
  if(!draft?.item)return;
  const {entry,before}=rule();
  $('#cueDirection').textContent=corrections.name(entry.route);
  const notes=[];
  if(learningOnly)notes.push(tr('听译中仅学习纠错，不改写正在保存的记录。'));
  $('#cueLearnHelp').textContent=tr(!remember.checked?'仅修改这句字幕。':
   entry.target?'整句再次命中时，直接使用校正后的原文和译文。':'整句再次命中时校正原文，未修改的译文会重新翻译。');
  if(remember.checked){
   if(before)notes.push(tr('将更新已有纠错。'));
   if(!cfg.useCorrections)notes.push(tr('纠错已暂停，可在术语词典中开启。'));
   if(!draft.item.route)notes.push(tr('历史记录使用当前语言方向。'))
  }
  $('#cueLearnNote').textContent=notes.join('\n');
  $('#cueLearnNote').hidden=!notes.length
 }
 remember.onchange=explain;$('#cueB').oninput=explain;
 function show(item){
  if(waiting)return;
  learningOnly=!!item&&!ready()&&running;
  if(!ready()&&!learningOnly)return notice(tr('请先结束当前听译再编辑。'));
  const name=sessions.value||current,live=!sessions.value;
  const index=item?(live?recent:archived).indexOf(item):-1;
  if(item&&index<0)return;
  draft={name,index,live,item,timing:item?.timing||'',before:item?.before||[item?.a,item?.b].filter(Boolean).join('\r\n')};
  pendingLearn=null;
  $('#recordDialogTitle').textContent=tr(learningOnly?'记住纠错':item?'编辑字幕':'管理记录');
  $('#recordNameLabel').hidden=!!item;$('#cueFields').hidden=!item;
  $('#removeRecord').hidden=learningOnly;$('#removeRecord').textContent=tr(item?'删除本句':'删除记录');
  $('#removeRecord').disabled=!!item&&(live?recent:archived).length<=1;
  $('#recordTitle').value=labels[name]||'';
  $('#cueTime').textContent=item?[speakerLabel(item.speaker),item.timing||timeLabel(item.start)+' → '+timeLabel(item.end)].filter(Boolean).join(' · '):'';
  $('#cueA').value=$('#cueA').defaultValue=item?.a||'';$('#cueB').value=$('#cueB').defaultValue=item?.b||'';
  $('#cueReadingSaved').hidden=true;
  clearRevision();$('#reviseCue').hidden=!item||learningOnly||item.a.startsWith('🎵');
  remember.checked=remember.disabled=learningOnly;
  $('#cueLearnBox').hidden=!item||item.a.startsWith('🎵');
  const source=(item?.route||direction()).split('-')[0];
  const japanese=['ja','auto'].includes(source)||/[ぁ-ヿ]/u.test(item?.a);
  $('#cueReading').hidden=!item||!japanese||!/[ぁ-ヿ一-鿿々]/u.test(item.a);
  $('#cueReading').onclick=()=>corrections.fromRecord(item);
  $('#storeRecord').textContent=tr(learningOnly?'记住纠错':'保存');
  replay.open(item);explain();issue.textContent='';dialog.showModal();$(item?'#cueA':'#recordTitle').focus()
 }
 function lock(value){
  waiting=value;sync();$('#storeRecord').disabled=value;
  dialog.querySelectorAll('[data-dismiss]').forEach(b=>b.disabled=value)
 }
 dialog.addEventListener('cancel',event=>{if(waiting)event.preventDefault()});
 function learned(error){
  lock(false);
  if(error){
   if(learningOnly){issue.textContent=error;return}
   dialog.close();notice(tr('字幕已保存，但未能记住纠错。')+' '+error);return
  }
  dialog.close();notice(tr('已记住纠错'),false)
 }
 function sendEdit(removing){
  if(!draft||waiting)return;
  const {name,index,live,timing,before,item}=draft;
  const cue=index>=0,a=clean('#cueA'),b=clean('#cueB');
  if(cue&&!removing&&!a){issue.textContent=tr('原文不能为空。');return}
  pendingLearn=null;
  if(cue&&!removing&&remember.checked&&!$('#cueLearnBox').hidden){
   const change=rule(),error=corrections.issue(change.entry);
   if(error){issue.textContent=error;return}
   pendingLearn=change
  }
  lock(true);
  if(learningOnly){
   if(!pendingLearn){lock(false);return}
   corrections.send(pendingLearn.entry,pendingLearn.before,learned);return
  }
  command('editRecord',{name,index,live,timing,before,action:cue?(removing?'removeCue':'cue'):(removing?'remove':'title'),title:clean('#recordTitle'),a:(item?.tagPrefix||'')+a,b,confirmed:removing})
 }
 $('#manageRecord').onclick=()=>show(null);
 $('#storeRecord').onclick=()=>sendEdit(false);
 $('#removeRecord').onclick=()=>confirmWork(draft.index<0?'删除这条记录？':'删除这句字幕？',tr('修改前的原件保留在保存目录下的 RecordHistory 中。独立导出和备份不变。'),()=>sendEdit(true));
 function complete(msg){
  if(msg.error){lock(false);issue.textContent=tr('保存失败，请重新打开记录，检查文件是否已更改或被占用。');return}
  resetSummary();
  if(msg.recent){recent=msg.recent;latest=recent.at(-1)||null;offset=msg.offset||0}
  if(msg.action==='remove'){sessions.value='';archived=[];resetStreamContext()}
  else if(sessions.value===msg.name&&msg.action!=='title')command('history',{name:msg.name});
  renderRecords();
  if(pendingLearn){corrections.send(pendingLearn.entry,pendingLearn.before,learned);return}
  lock(false);dialog.close();notice(tr(msg.action==='remove'||msg.action==='removeCue'?'已移至记录回收目录':'记录已保存'),false)
 }
 function bindCurrent(name){
  if(current!==name)return;
  const start=archived.length-recent.length;
  for(const [index,row] of recent.entries()){
   const saved=archived[start+index];
   if(saved&&saved.timing===timeLabel(row.start)+' → '+timeLabel(row.end)&&saved.a===row.a&&saved.b===(row.b||'')){
    for(const key of ['replayId','replayMs','route','corrected','heard'])saved[key]=row[key]
   }
  }
 }
 return {sync,show,complete,ready,bindCurrent,catalog(msg){current=msg.current||'';labels=msg.titles||{};sync()}}
})();

studio.mount();
refresh();chooseTab('main');send('ready');
