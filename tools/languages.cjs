/* Exercise localized panels, two independent books, and compact navigation offline. */
const {chromium}=require('playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync('ui/'+f,'utf8');
const html=read('index.html').replace('<!--ICON-->',read('icon.svg')).replace('/*STYLE*/',read('style.css')).replace('/*LANGUAGE*/',read('locale.js')).replace('/*EXAMPLES*/',read('examples.json')).replace('/*APP*/',read('app.js'));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const errors=[],leaks=new Set(),out='.checks/languages';
 fs.mkdirSync(out,{recursive:true});
 try {
 const p=await browser.newPage({reducedMotion:'reduce',viewport:{width:810,height:740}});
 p.setDefaultTimeout(3500);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route('**/*',r=>r.abort());
 await p.setContent(html);
 await p.evaluate(()=>{
   window.receive({kind:'init',config:{from:'ja',to:'en',terms:'星=star',asr:'local',mode:'small',service:'local',uiLanguage:'ja',useTerms:true},books:{'en-ja':{terms:'star=星',useTerms:false}},tab:'main',state:{running:false,text:'就绪'}});
   window.receive({kind:'hardware',info:{cpu:'Test CPU',threads:16,ram:32768,free:12000,gpu:{name:'NVIDIA',vram:8192,available:true,version:'12.8.4.1',missing:[],driverOK:true,reason:'独立运行库已校验 · CUDA FP16'},devices:{mic:[],system:[]}}});
 });
 const active=()=>p.evaluate(()=>[cfg.from,cfg.to,cfg.terms,cfg.useTerms]);
 const click=s=>p.locator(s).click();
 assert.equal(await p.locator('html').getAttribute('lang'),'ja');
 assert.equal(await p.locator('#start span').innerText(),'翻訳開始');
 await click('#swap');
 assert.deepEqual(await active(),['en','ja','star=星',false]);
 await click('#quickTerms');
 await p.locator('#terms').fill('star=星\nmoon=月');
 await click('#termsPanel [data-route=ja-en]');
 assert.deepEqual(await active(),['ja','en','星=star',true]);
 await click('[data-section=general]');
 for(const theme of ['forest','amber','dark','sky']){
  await click('[data-choice=uiTheme] [data-val='+theme+']');
  assert.deepEqual(await p.evaluate(()=>[cfg.uiTheme,document.documentElement.dataset.theme]),[theme,theme]);
 }
 await click('[data-choice=uiLanguage] [data-val=en]');
 assert.deepEqual(await active(),['ja','en','星=star',true]);
 await p.keyboard.press('Control+k');
 await p.locator('#findSetting').fill('glossary');
 await p.keyboard.press('Enter');
 assert.ok(await p.locator('#terms').isVisible());
 await click('#termsPanel [data-route=en-ja]');
 assert.deepEqual(await active(),['en','ja','star=星\nmoon=月',false]);
 await p.evaluate(()=>window.receive({kind:'profileLoaded',config:{from:'ja',to:'en'}}));
 assert.deepEqual(await active(),['ja','en','星=star',true]);
 await p.evaluate(()=>{cfg.terms='東京=Tokyo\n字幕=caption';refresh()});
 const manifest=JSON.parse(fs.readFileSync('engine/translations.json','utf8'));
 const inventory=Object.fromEntries(Object.entries(manifest).map(([pair,spec])=>{
   const size=Object.values(spec.files).reduce((s,f)=>s+f[0],0),ready=['ja-zh','zh-ja'].includes(pair);
   return [pair,{ready,download:spec.archive?.[0]||size,bytes:ready?size:0,size,managed:ready}]
 }));
 const scan=translations=>p.evaluate(translations=>window.receive({kind:'modelScan',translations,items:{tiny:{ready:true,size:75000000},small:{ready:true,size:486200000}},cache:'Data / models'}),translations);
 await scan(inventory);
 await click('#termsPanel [data-route=ja-zh]');
 await p.locator('#terms').fill('キップ=车票');
 await click('#termsPanel [data-route=zh-ja]');
 assert.deepEqual(await active(),['zh','ja','',true]);
 await p.locator('#terms').fill('车票=切符');
 await click('[data-bool=useTerms]');
 await click('[data-tab=main]');
 await click('#swap');
 assert.deepEqual(await active(),['ja','zh','キップ=车票',true]);
 await click('#swap');
 assert.deepEqual(await active(),['zh','ja','车票=切符',false]);
 await click('#main [data-route=ja-en]');
 await click('#getTranslation');
 assert.deepEqual(await p.evaluate(()=>[contextToken.task,contextToken.pair,cfg.mode]),['prepareTranslation','ja-en','small']);
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'prepareTranslation',busy:false,text:'翻译模型就绪 · ja-en'}));
 assert.equal(await p.locator('#speechFilesDetails').evaluate(el=>el.open),false);
 assert.equal(await p.locator('#pairLibraryDetails').evaluate(el=>el.open),false);
 await p.evaluate(()=>{section('services');$('#pairLibraryDetails').open=true});
 await p.locator('#pairManageSelect').selectOption('ja-zh');
 await click('#pairManageActions [data-op=remove]');
 assert.equal(await p.evaluate(()=>contextToken.task),'removeTranslation');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'removeTranslation',busy:false,text:'已取消'}));
 await p.evaluate(()=>{section('services');chooseRoute('ja','zh');cfg.terms='キップ=车票';refresh()});
 assert.deepEqual(await active(),['ja','zh','キップ=车票',true]);
 await p.locator('#directSelect').selectOption('m2m');
 assert.equal(await p.evaluate(()=>neededModel()),'m2m');
 await click('[data-bool=textCpu]');
 assert.equal(await p.evaluate(()=>cfg.textCpu),true);
 await click('[data-bool=textCpu]');
 await click('#directInstall');
 assert.equal(await p.evaluate(()=>contextToken.pair),'m2m');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'prepareTranslation',busy:false,text:'已取消'}));
 await p.evaluate(()=>{section('services');chooseRoute('zh','ja')});
 assert.equal(await p.evaluate(()=>neededModel()),'zh-ja');
 await p.locator('#directSelect').selectOption('nllb');
 assert.equal(await p.evaluate(()=>neededModel()),'nllb');
 assert.match(await p.locator('#directDetail').textContent(),/Noncommercial|非商用|非商业/);
 await p.evaluate(()=>chooseRoute('ja','zh'));
 assert.deepEqual(await p.evaluate(()=>[neededModel(),cfg.zhJaModel,cfg.terms]),['m2m','nllb','キップ=车票']);
 await p.locator('#directSelect').selectOption('opus');
 assert.equal(await p.evaluate(()=>neededModel()),'ja-zh');
 let count=0;
 for(const locale of ['en','ja','zh']){
   await p.evaluate(l=>{chooseTab('engine');section('general');cfg.uiLanguage=l;refresh();state({running:false,text:'就绪'})},locale);
   for(const width of [320,375,480,520,650,760,900,1240]){
    await p.setViewportSize({width,height:width<500?585:768});
    for(const page of ['main','general','streams','audio','models','performance','push','updates','services','shared','dictionary','network','storage','style','records','logs','advanced']){
      const result=await p.evaluate(page=>{
        toggleLog(false);
        cfg.service=page==='advanced'?'custom':'local';cfg.asr='local';
        cfg.jaZhModel=page==='shared'?'nllb':'opus';
        chooseTab(['main','style','records'].includes(page)?page:'engine');
        if(page==='logs')toggleLog(true);
        else if(tab==='engine')section(['advanced','shared'].includes(page)?'services':page);
        $('#advancedTranslation').open=page==='advanced';
        refresh();
        const bad=[];
        for(const el of document.querySelectorAll('main, #engine, header,footer,.group,.settingsPage,.title,button,.type,.wrap,.choices,.languages,.presetRow,.folderRow,.rowActions,#logs,#logDrawer,.logHead,.logFilters')){
          if(!el.offsetWidth)continue;
          if(el.scrollWidth>el.clientWidth+2)bad.push([el.id||el.className||el.tagName,el.scrollWidth-el.clientWidth]);
          if(el.tagName==='BUTTON'&&el.scrollHeight>el.clientHeight+2)bad.push([el.innerText,'height'])
        }
        const leftover=locale==='en'?document.body.innerText.split('\n').filter(x=>/[\u3400-\u9fff]/.test(x)&&!/(译浮|^简体中文|^日本語|東京|山の|字幕=caption|日本語|星=|キップ=|下一|太阳缓缓落到山后。|山の向こう)/.test(x)):[];
        return {bad,leftover}
      },page);
      count++;
      if(result.bad.length)errors.push({locale,width,page,issues:result.bad});
      result.leftover.forEach(i=>leaks.add(i));
      if([375,900].includes(width)&&['main','general','dictionary','models','services','shared','style','logs'].includes(page))await p.screenshot({path:out+'/'+locale+'-'+page+'-'+width+'.png'});
    }
   }
 }
 await p.setViewportSize({width:375,height:640});
 await p.evaluate(()=>{chooseTab('engine');section('general')});
 await p.locator('#sectionPicker').selectOption('dictionary');
 assert.ok(await p.locator('#terms').isVisible());
 if(await p.evaluate(()=>richMenus)){
  await click('#sectionPicker');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Escape');
  assert.deepEqual(await p.evaluate(()=>[tab,sectionName]),['engine','dictionary']);
  await p.setViewportSize({width:900,height:740});
  await p.evaluate(()=>{section('models');cfg.mode='small';refresh()});
  const mode=p.locator('select[data-key=mode]');
  await mode.click();
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>cfg.mode),'medium');
  await p.evaluate(()=>{section('services');cfg.service='gpt';refresh()});
  const field=p.locator('input[data-key=gptModel]');
  await field.click();
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>cfg.gptModel),'gpt-4.1-mini');
  await field.fill('gpt-5');
  assert.equal(await p.locator('#gptModelsMenu:popover-open [role=option]').count(),1);
  await click('#gptModelsMenu [role=option]');
  assert.equal(await p.evaluate(()=>cfg.gptModel),'gpt-5-mini');
  await field.fill('my-custom-model');
  assert.equal(await p.evaluate(()=>cfg.gptModel),'my-custom-model');
  await field.click();await p.keyboard.press('Escape');
  assert.deepEqual(await p.evaluate(()=>[tab,sectionName]),['engine','services']);
 }
 await p.evaluate(()=>{
  busy=false;streamState=null;$('#modelFeedback').hidden=true;
  window.actions=[];
  window.ipc={postMessage(s){actions.push(JSON.parse(s))}};
  Object.assign(cfg,{source:'system',mode:'small',asr:'local',service:'local',from:'ja',to:'zh',jaZhModel:'opus',accelerator:'cuda',uiLanguage:'zh'});
  chooseTab('main');
  window.device=structuredClone(machine);
  device.checks={vad:true,audio:true,stream:true,speech:true,text:true,ffmpeg:true};
  device.gpu={driver:12080,name:'NVIDIA',vram:8192,available:false,driverOK:true,missing:['cublas64_12.dll'],coreMissing:[],cudaMissing:['cublas64_12.dll'],downloadBytes:563660944,reason:'待安装或修复 · 1 个组件'};
  window.receive({kind:'hardware',info:device});refresh()
 });
 const fault=async(gpu,checks={})=>p.evaluate(([g,c])=>window.receive({kind:'hardware',info:{...device,gpu:{...device.gpu,...g},checks:{...device.checks,...c}}}),[gpu,checks]);
 await p.setViewportSize({width:880,height:820});
 await p.screenshot({path:out+'/setup-home.png'});
 assert.match(await p.locator('#setupTitle').innerText(),/CUDA.*564/);
 assert.equal(await p.evaluate(()=>validate()),false);
 await click('#setupDetails');
 assert.ok(await p.locator('#healthRows').isVisible());
 assert.doesNotMatch(await p.locator('#hardwareDetail').innerText(),/undefined|NaN/);
 // Missing speech model notice must route "检查详情" to Speech Recognition (#models), NOT Performance.
 await p.evaluate(()=>{
  inventory.small={ready:false,size:480000000,bytes:0};
  chooseTab('main');cfg.asr='local';cfg.mode='small';refresh();
 });
 assert.match(await p.locator('#setupTitle').innerText(),/识别模型未安装/);
 await click('#setupDetails');
 assert.equal(await p.evaluate(()=>sectionName),'models');
 assert.ok(await p.locator('#speechFilesDetails').evaluate(el=>el.open));
 await p.evaluate(()=>{inventory.small={ready:true,size:480000000,bytes:480000000};chooseTab('main');refresh()});
 await click('#setupDetails');
 await fault({lite:true});
 assert.ok(await p.locator('#cudaSource').isVisible());
 await p.screenshot({path:out+'/setup-details.png'});
 await click('[data-help=cublas]');
 assert.equal(await p.evaluate(()=>actions.at(-1).page),'cublas');
 for(const [button,kind] of [['#cudaFolder','folder'],['#cudaZip','zip'],['#installGPU','local']]){
  await fault({lite:true,localCuda:kind==='local'?'zip':''});
  const original=await p.evaluate(()=>cfg.mode);
  await click(button);
  assert.deepEqual(await p.evaluate(()=>[contextToken.task,contextToken.candidate]),['gpuInstall',kind]);
  await p.evaluate(()=>window.receive({kind:'modelStatus',task:'gpuInstall',busy:false,text:'ok',token:contextToken.token}));
  assert.equal(await p.evaluate(()=>cfg.mode),original);
 }
 await fault({lite:true});
 await click('[data-tab=main]');
 await click('#setupAction');
 assert.equal(await p.evaluate(()=>contextToken.task),'gpuInstall');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'gpuInstall',error:true,busy:false,text:'已取消'}));
 await fault({available:true,state:'detected',cudaMissing:[],missing:[]});
 await p.evaluate(()=>{chooseTab('main');running=true;active={...cfg};window.receive({kind:'actualBackend',value:'CPU INT8'})});
 assert.ok(await p.locator('#startupIssue').isVisible());
 assert.match(await p.locator('#setupTitle').innerText(),/CPU/);
 await p.evaluate(()=>{running=false;active=null;refresh()});
 assert.ok(await p.locator('#startupIssue').isHidden());
 assert.match(await p.locator('#acceleratorSupport').textContent(),/CPU.*NVIDIA.*AMD/);
 await fault({driverOK:false,state:'cpu',available:false,missing:[],cudaMissing:[]});
 await p.evaluate(()=>{chooseTab('main');cfg.accelerator='cuda';refresh()});
 assert.match(await p.locator('#setupText').textContent(),/AMD/);
 await fault({driverOK:false,state:'driverMissing',missing:[],cudaMissing:[]});
 await click('[data-tab=main]');
 await click('#setupAction');
 assert.deepEqual(await p.evaluate(()=>actions.at(-1)),{kind:'setupHelp',page:'driver'});
 await click('#setupCPU');
 assert.equal(await p.evaluate(()=>cfg.accelerator),'cpu');
 assert.ok(await p.locator('#startupIssue').isHidden());
 await fault({coreMissing:['msvcp140.dll'],coreBytes:0});
 await click('#setupAction');
 assert.equal(await p.evaluate(()=>contextToken.task),'coreRepair');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'coreRepair',busy:false,text:'已取消'}));
 await fault({driverOK:false,state:'cpu',missing:[],cudaMissing:[]},{ffmpeg:false});
 await p.evaluate(()=>{chooseTab('main');cfg.source='file';refresh()});
 assert.match(await p.locator('#setupText').innerText(),/FFmpeg/);
 await p.evaluate(()=>window.receive({kind:'hardware',error:true,missingFile:'runtime/python.exe'}));
 assert.match(await p.locator('#setupText').innerText(),/python.exe/);
 await click('[data-tab=style]');await click('[data-bool=passThrough]');
 assert.equal(await p.evaluate(()=>cfg.passThrough),true);
 await p.evaluate(()=>window.receive({kind:'passThrough',enabled:false}));
 assert.equal(await p.evaluate(()=>cfg.passThrough),false);
 await p.evaluate(()=>{recent=[{a:'こんにちは',b:'你好',start:0,end:960,latencyMs:145}];chooseTab('records');$('#exportPanel').open=true});
 await p.locator('#exportLines').selectOption('translated');
 await click('#exportNow');
 assert.deepEqual(await p.evaluate(()=>actions.at(-1)),{kind:'export',format:'vtt',name:'',lines:'translated'});
 await p.evaluate(()=>window.receive({kind:'exported',file:'sample.vtt',dir:'Records'}));
 await p.screenshot({path:out+'/setup-records.png'});
 for(const l of ['zh','en','ja']){
  for(const width of [320,390,510,680,900,1200]){
   await p.setViewportSize({width,height:690});
   for(const page of ['main','engine','records','style']){
    const bad=await p.evaluate(([l,page])=>{
     cfg.uiLanguage=l;cfg.source='system';cfg.accelerator='cuda';
     window.receive({kind:'hardware',info:device});chooseTab(page);refresh();
     if(page==='engine'){section('performance');$('#readiness').open=true}
     return [...document.querySelectorAll('main,.tab,#startupIssue,.setupButtons,#readiness,#healthRows,#gpuNotice,.exportRow,#passBar,.setupButtons button,.helpLinks button')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className||e.innerText)
    },[l,page]);
    if(bad.length)errors.push([l,width,page,bad]);count++
   }
  }
 }
 await p.evaluate(()=>{
   Object.assign(cfg,{uiLanguage:'zh',source:'url',url:'https://example.org/live',asr:'local',service:'gpt',pace:'manual',accelerator:'cpu'});
   chooseTab('engine');section('audio');refresh();$('#streamOptions').open=true;
 });
 await p.setViewportSize({width:900,height:890});
 assert.equal(await p.locator('[data-key=from] option').count(),101);
 await click('[data-section=audio]');
 await p.locator('[data-key=targetAudio]').fill('35');
 assert.ok(await p.locator('#sliceIssue').isVisible());
 await click('#resetSlice');
 assert.equal(await p.evaluate(()=>cfg.targetAudio),5);
 await p.evaluate(()=>{$('#streamOptions').open=true});
 await click('#loadFormats');
 assert.equal(await p.evaluate(()=>actions.at(-1).task),'formats');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'formats',token:contextToken.token,formats:{'140':'140 · AAC'},busy:false,text:'就绪'}));
 await p.locator('#formatList').selectOption('140');
 assert.equal(await p.evaluate(()=>cfg.streamFormat),'140');
 await click('[data-section=streams]');
 assert.equal(await p.evaluate(()=>actions.at(-1).task),'streamInfo');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'streamInfo',streamTools:{current:'2026.1.1'},busy:false}));
 assert.ok(await p.isDisabled('[data-stream=streamUpdate]'));
 await click('[data-stream=streamCheck]');
 assert.equal(await p.evaluate(()=>actions.at(-1).task),'streamCheck');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'streamCheck',streamTools:{current:'2026.1.1',latest:'2026.1.1',available:false},busy:false}));
 assert.ok(await p.isDisabled('[data-stream=streamUpdate]'));
 assert.equal((await p.innerText('[data-stream=streamUpdate]')).trim(),'已是最新');
 await click('[data-stream=streamCheck]');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'streamCheck',streamTools:{current:'2026.1.1',latest:'2026.2.1',available:true},busy:false}));
 assert.ok(await p.isEnabled('[data-stream=streamUpdate]'));
 await click('[data-stream=streamUpdate]');
 assert.equal(await p.evaluate(()=>actions.at(-1).task),'streamUpdate');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'streamUpdate',busy:true,received:1,total:2,text:'下载 yt-dlp'}));
 assert.equal(await p.locator('#modelFeedback progress').evaluate(p=>p.value),50);
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'streamUpdate',streamTools:{current:'2026.2.1',latest:'2026.2.1',available:false,external:true},busy:false}));
 assert.ok(await p.isDisabled('[data-stream=streamUpdate]'));
 await click('[data-stream=streamInstall]');
 assert.equal(await p.evaluate(()=>actions.at(-1).task),'streamInstall');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'streamInstall',streamTools:{current:'2026.2.1',external:true,deno:'2.9.9',ejs:'0.9.0',size:104000000},busy:false}));
 assert.ok(await p.isVisible('[data-stream=streamReset]'));
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'streamInfo',streamTools:{current:'2026.1.1',external:false,bundled:true,deno:'2.9.9',ejs:'0.9.0'},busy:false}));
 assert.match(await p.locator('#ytTools').innerText(),/内置版.*Deno.*EJS/);
 for(const id of ['streamInstall','streamRemove','streamReset'])assert.ok(await p.isHidden('[data-stream='+id+']'));
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'streamInfo',streamTools:{current:'2026.1.1',external:false,bundled:false,deno:'2.9.9',ejs:'0.9.0'},busy:false}));
 assert.ok(await p.isVisible('[data-stream=streamRemove]'));
 await click('[data-bool=streamReconnect]');
 assert.equal(await p.evaluate(()=>cfg.streamReconnect),false);
 await click('[data-bool=streamReconnect]');
 await p.evaluate(()=>{section('models');refresh()});
 await p.locator('select[data-key=asr]').selectOption('simul');
 assert.ok(await p.locator('#extension').isVisible());
 await click('#installAsr');
 assert.equal(await p.evaluate(()=>actions.at(-1).task),'asrInstall');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'asrInstall',text:'已取消',busy:false}));
 await click('[data-section=push]');
 await click('[data-bool=sendTelegram]');
 assert.ok(await p.locator('#telegramFields').isVisible());
 await click('[data-bool=sendTelegram]');
 await p.evaluate(()=>{cfg.geminiKey=null;cfg.geminiEndpoint='';cfg.service='gemini';section('services');refresh()});
 assert.equal(await p.locator('#gemini .endpointHeader').count(),0);
 assert.equal(await p.locator('[data-key=geminiEndpoint]').count(),0);
 assert.ok(await p.locator('#legacyGemini').isHidden());
 await p.evaluate(()=>{cfg.geminiEndpoint='https://example.org/v1beta';refresh()});
 assert.ok(await p.locator('[data-key=geminiKey]').isDisabled());
 await p.locator('[data-fetch=gemini]').click();
 assert.deepEqual(await p.evaluate(()=>[cfg.geminiEndpoint,cfg.geminiKey,busy]),['https://example.org/v1beta',null,false]);
 await p.locator('#useGoogle').click();
 assert.deepEqual(await p.evaluate(()=>[cfg.geminiEndpoint,cfg.geminiKey]),['','']);
 assert.ok(await p.locator('[data-key=geminiKey]').isEnabled());
 await p.evaluate(()=>{cfg.customKey=null;cfg.endpoint='http://127.0.0.1:11434/v1';cfg.service='custom';refresh()});
 await p.locator('[data-key=endpoint]').fill('https://example.org/v1');
 assert.equal(await p.evaluate(()=>cfg.customKey),'');
 assert.equal((await p.locator('[data-section=streams]').innerText()).trim(),'YouTube 与登录');
 await p.evaluate(()=>{notice(tr('就绪'),false);$('#readiness').open=false;
    if(!inventory.base)inventory.base={ready:false,size:145000000}});
 await p.evaluate(()=>{cfg.service='gpt';refresh();$('#advancedTranslation').open=true;$('#precisionSettings').open=true});
 const fine=p.locator('[data-exact=temperature]');
 await fine.fill('0.42');await fine.blur();
 assert.equal(await p.evaluate(()=>cfg.temperature),.42);
 assert.equal((await p.locator('#temperatureValue').innerText()).trim(),'0.42');
 // Dragging range sliders updates cfg, live readout, and exact input immediately.
 await p.locator('input[type=range][data-key=temperature]').fill('-0.05');
 assert.equal(await p.evaluate(()=>cfg.temperature),-1);
 assert.equal((await p.locator('#temperatureValue').innerText()).trim(),'模型默认');
 await p.locator('input[type=range][data-key=topP]').fill('0.85');
 assert.equal(await p.evaluate(()=>cfg.topP),0.85);
 assert.equal((await p.locator('#topPValue').innerText()).trim(),'0.85');
 await p.locator('input[type=range][data-key=topP]').fill('0');
 assert.equal(await p.evaluate(()=>cfg.topP),-1);
 assert.equal((await p.locator('#topPValue').innerText()).trim(),'模型默认');
 await p.locator('input[type=range][data-key=timeout]').fill('45');
 assert.equal(await p.evaluate(()=>cfg.timeout),45);
 await p.locator('input[type=range][data-key=historySize]').fill('6');
 assert.equal(await p.evaluate(()=>cfg.historySize),6);
 await p.evaluate(()=>{cfg.service='gemini';refresh()});
 await p.locator('input[type=range][data-key=topK]').fill('40');
 assert.equal(await p.evaluate(()=>cfg.topK),40);
 await p.locator('input[type=range][data-key=topK]').fill('0');
 assert.equal(await p.evaluate(()=>cfg.topK),-1);
 await p.evaluate(()=>{cfg.service='gpt';refresh()});
 await p.evaluate(()=>{cfg.debugMode=true;window.receive({kind:'debugPrompt',text:'local only test'});window.receive({kind:'logs',lines:[]});$('#precisionSettings').open=false});
 assert.ok(await p.evaluate(()=>logs.some(line=>line.includes('local only test'))));
 await p.evaluate(()=>{for(let i=0;i<40;i++)window.receive({kind:'debugPrompt',text:'fixture #'+i})});
 assert.equal(await p.evaluate(()=>logs.filter(x=>x.includes('fixture #')).length),32);
 await p.evaluate(()=>{$('[data-bool=debugMode]').click();window.receive({kind:'debugPrompt',text:'after switch'})});
 assert.ok(await p.evaluate(()=>!logs.length&&!promptLogs.length));
 for(const language of ['zh','en','ja']){
  for(const width of [320,390,560,720,940]){
   await p.setViewportSize({width,height:870});
   for(const page of ['audio','streams','simul','hf','services','network','storage','push','performance']){
    const bad=await p.evaluate(([language,page])=>{
      Object.assign(cfg,{uiLanguage:language,service:'custom',pace:'manual',source:'url',asr:['hf','simul'].includes(page)?page:'local',
       liveTxt:true,saveTranslatedSrt:true,sendTelegram:true,sendDiscord:true,sendCq:true,proxyMode:'manual'});
      $('#gpuNotice').hidden=true;chooseTab('engine');
      section(['hf','simul'].includes(page)?'models':page);
      refresh();
      for(const id of ['streamOptions','advancedTranslation','tlsOptions'])$('#'+id).open=true;
      const center={simul:'#recognition',hf:'#recognition',services:'#advancedTranslation',storage:'#liveOutput',push:'#sendSettings'}[page];
      if(center)$(center).scrollIntoView({block:'start'});
      const bad=[];
      for(const el of document.querySelectorAll('main,.settingsPage,.optBox,.optFields,.optFields label,.group,button,.choices,summary')){
        if(!el.offsetWidth)continue;
        if(el.scrollWidth>el.clientWidth+2||el.tagName==='BUTTON'&&el.scrollHeight>el.clientHeight+2)bad.push([el.id||el.className||el.tagName,el.innerText.slice(0,25)]);
      }
      if(/undefined|NaN/.test($('#engine').innerText))bad.push('undefined');
      return bad;
    },[language,page]);
    if(bad.length)errors.push([language,width,page,bad]);count++;
    if(language==='zh'&&[940,390].includes(width))await p.screenshot({path:out+'/advanced-'+page+'-'+width+'.png'})
   }
  }
 }
 // A manual check must work with automatic checks off. Reading the changelog stays offline.
 for(const [language,label] of [['zh','检查更新'],['en','Check for updates'],['ja','更新を確認']]){
  for(const width of [320,390,510,560,760,1090]){
   await p.setViewportSize({width,height:650});
   await p.evaluate(language=>{
    cfg.uiLanguage=language;chooseTab('engine');section('general');refresh();
    window.receive({kind:'updates',auto:false,busy:false,result:{state:'current'}});
    actions.length=0;
   },language);
   assert.ok(await p.isVisible('#checkUpdates'));
   if(width<650)await p.selectOption('#sectionPicker','updates');
   else await p.click('[data-section=updates]');
   assert.equal((await p.innerText('#checkRelease')).trim(),label);
   assert.ok(await p.isVisible('#showUpdates'));
   assert.ok(await p.evaluate(()=>['#sectionTitle','#checkRelease','#showUpdates'].every(s=>{
    const el=$(s),r=el.getBoundingClientRect();
    return r.left>=0&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1
   })),language+' '+width);
   assert.equal(await p.isVisible('#changes'),false);
   assert.equal(await p.locator('#releaseDetails').evaluate(e=>e.open),false);
   await p.click('#showUpdates');
   assert.ok(await p.isVisible('#changes'));
   await p.waitForSelector('#showUpdates[aria-expanded=true]',{state:'attached'});
   const current=await p.evaluate(()=>currentRelease);
   assert.equal(await p.innerText('#changeVersion'),'v'+current[0]);
   assert.deepEqual(await p.locator('#changes li').allTextContents(),current[{zh:1,en:2,ja:3}[language]]);
   assert.equal(await p.locator('#changes article').count(),0);
   assert.ok(await p.evaluate(()=>$('#changes').scrollWidth<=$('#changes').clientWidth+1));
   await p.focus('#changeTitle');
   await p.keyboard.press('Enter');
   assert.equal(await p.isVisible('#changes'),false);
   await p.keyboard.press('Space');
   assert.ok(await p.isVisible('#changes'));
   await p.click('#showUpdates');
   assert.equal(await p.isVisible('#changes'),false);
   await p.click('#changeTitle');
   assert.ok(await p.isVisible('#changes'));
   assert.deepEqual(await p.evaluate(()=>actions.filter(a=>a.kind==='updates')),[]);
   await p.click('#checkRelease');
   assert.ok(await p.isVisible('#updates'));
   assert.ok(await p.isDisabled('#checkRelease'));
   assert.ok(!await p.isChecked('#autoUpdates'));
   assert.ok(!await p.isChecked('#autoInstallUpdates'));
   await p.evaluate(()=>window.receive({kind:'updates',auto:false,busy:false,result:{state:'current'}}));
   assert.equal(await p.innerText('#updateState'),await p.evaluate(()=>tr('你正在使用最新版本。')));
   await p.evaluate(()=>section('general'));
   assert.deepEqual(await p.evaluate(()=>actions.filter(a=>a.kind==='updates')),[{kind:'updates',action:'check'}]);
   count++;
  }
  await p.keyboard.press('Control+k');
  await p.fill('#findSetting',label);
  await p.press('#findSetting','Enter');
  assert.ok(await p.isVisible('#updates'));
  assert.equal(await p.evaluate(()=>actions.filter(a=>a.action==='check').length),2);
  await p.evaluate(()=>window.receive({kind:'updates',auto:false,busy:false,result:{state:'offline'}}));
  assert.ok(await p.isEnabled('#checkRelease'));
  await p.evaluate(()=>{
    actions.length=0;
    window.receive({kind:'updates',auto:false,busy:false,result:{state:'available',tag:'v1.0.0',size:2e8,notes:'## zh\n测试\n## en\nExample\n## ja\nテスト'}});
  });
  assert.ok(await p.isVisible('#installRelease'));
  assert.ok(await p.isVisible('#fetchRelease'));
  assert.equal(await p.evaluate(()=>actions.length),0);
  await p.click('#installRelease');
  assert.deepEqual(await p.evaluate(()=>actions),[{kind:'updates',action:'install'}]);
  assert.ok(!await p.isVisible('#installActions'));
  await p.evaluate(()=>window.receive({kind:'updateBlocked'}));
  assert.ok(await p.isEnabled('#installRelease'));
  await p.evaluate(()=>window.receive({kind:'updates',auto:false,busy:true,progress:{phase:'download',percent:65}}));
  assert.equal(await p.getAttribute('#updateProgress','value'),'65');
  await p.evaluate(()=>window.receive({kind:'updates',auto:false,busy:false,result:{state:'rollback'}}));
  assert.ok(!await p.isVisible('#updateProgress'));
  assert.ok(await p.isEnabled('#checkRelease'));
  assert.equal(await p.innerText('#updateState'),await p.evaluate(()=>tr(updateMessages.rollback)));
  await p.evaluate(()=>{chooseTab('main');window.receive({kind:'updateTrial'})});
  assert.ok(await p.isVisible('#updateDialog #installed'));
  assert.ok(await p.isDisabled('#closeUpdates'));
  const dialogHelpMetrics=await p.evaluate(()=>all('#updateDialog .helpBtn').map(el=>{const r=el.getBoundingClientRect();return {w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10}}));
  assert.equal(dialogHelpMetrics.length,2);
  for(const m of dialogHelpMetrics){
   assert.ok(Math.abs(m.w-26)<=0.5&&Math.abs(m.h-26)<=0.5,'updateDialog helpBtn distorted: '+JSON.stringify(m));
  }
  await p.click('#updateDialog .versionPanel .helpBtn');
  assert.ok(await p.isVisible('#helpPopover'));
  await p.keyboard.press('Escape');
  assert.ok(await p.isHidden('#helpPopover'));
  assert.ok(await p.isVisible('#updateDialog'));
  await p.evaluate(()=>window.receive({kind:'updateOutcome'}));
  await p.click('#closeUpdates');
  await p.waitForSelector('#updates #installed',{state:'attached'});
 }

 // The quick switch, settings, search and chat all use the same saved proxy.
 await p.setViewportSize({width:810,height:740});
 await p.evaluate(()=>{chooseTab('main');$('#tlsOptions').open=false;actions.length=0});
 assert.equal(await p.locator('[data-key=proxy]').count(),1);
 await click('#proxyQuick');
 await p.keyboard.press('Escape');
 assert.equal(await p.evaluate(()=>[tab,document.activeElement.id].join('/')),'main/proxyQuick');
 await click('#proxyQuick');
 await click('#manageProxy');
 assert.equal(await p.evaluate(()=>sectionName),'network');
 const address=p.locator('[data-key=proxy]');
 await address.fill('socks5h://127.0.0.1:1080');
 await address.press('Enter');
 await click('[data-choice=proxyMode] [data-val=direct]');
 await click('[data-tab=records]');
 await click('#proxyQuick');
 await click('[data-proxy-mode=manual]');
 assert.deepEqual(await p.evaluate(()=>[tab,cfg.proxyMode,cfg.proxy]),['records','manual','socks5h://127.0.0.1:1080']);
 await click('#proxyQuick');
 await click('[data-proxy-mode=system]');
 await p.keyboard.press('Control+k');
 await p.locator('#findSetting').fill('SOCKS');
 await p.keyboard.press('Enter');
 assert.equal(await p.evaluate(()=>sectionName),'network');
 assert.ok(await p.locator('#tlsOptions [data-bool]').isHidden());
 await address.fill('http://invalid@example.invalid:1080');
 await click('[data-choice=proxyMode] [data-val=manual]');
 assert.ok(await p.locator('#proxyError').isVisible());
 assert.equal(await p.evaluate(()=>cfg.proxyMode),'system');
 assert.equal(await p.evaluate(()=>JSON.stringify(actions).includes('invalid@example.invalid')),false);
 await address.press('Escape');
 assert.equal(await address.inputValue(),'socks5h://127.0.0.1:1080');
 await p.evaluate(()=>{section('push');active={...cfg};state({running:true,text:'运行中'});actions.length=0});
 await click('#pushFormat [data-go=network]');
 await click('#proxyQuick');
 await click('[data-proxy-mode=direct]');
 assert.ok(await p.isVisible('#proxyPending'));
 assert.ok(await p.isVisible('#apply'));
 assert.equal(await p.evaluate(()=>actions.some(x=>['switch','stop','start'].includes(x.kind))),false);
 await click('[data-choice=proxyMode] [data-val=system]');
 assert.ok(await p.isHidden('#proxyPending'));
 await p.evaluate(()=>{active=null;state({running:false,text:'就绪'});chooseTab('main');cfg.source='url';refresh()});
 await click('#member');
 assert.equal(await p.evaluate(()=>sectionName),'streams');
 assert.ok(await p.isVisible('#sessionGroup'));

 // Collapsible dropdown model management works inside Speech Recognition & Translation.
 const catalog=JSON.parse(fs.readFileSync('engine/models.json','utf8'));
 const speech=Object.fromEntries(Object.entries(catalog).map(([id,spec])=>{
  const size=Object.values(spec.files).reduce((a,b)=>a+b[0],0);
  return [id,{size,ready:id==='tiny',bytes:id==='tiny'?size:0,partial:id==='medium'?26000000:0,managed:id==='medium'}]
 }));
 await p.evaluate(items=>{
  window.receive({kind:'modelScan',items,cache:'Data / models',free:23750000000,translations:translationModels});
  Object.assign(cfg,{uiLanguage:'zh',asr:'api',mode:'tiny'});chooseTab('main');refresh();
 },speech);
 await click('#libraryShortcut');
 assert.equal(await p.evaluate(()=>sectionName),'models');
 assert.equal(await p.locator('#speechFilesDetails').evaluate(el=>el.open),true);
 assert.equal(await p.locator('#speechManageSelect option').count(),11);
 // When ASR is API and Tiny is selected in dropdown, 1-click "Use" switches back to local.
 await p.locator('#speechManageSelect').selectOption('tiny');
 assert.equal(await p.locator('#speechManageActions [data-op=use]').count(),1);
 await p.locator('#speechManageSelect').selectOption('medium');
 assert.ok(await p.isVisible('#speechManageActions [data-op=remove]'));
 await click('#speechGuideBtn');
 assert.ok(await p.isVisible('#modelGuideDialog'));
 assert.equal(await p.locator('#guideList .guideCard').count(),11);
 await click('[data-guide-tab=translation]');
 assert.equal(await p.locator('#guideList .guideCard').count(),3);
 await click('#closeModelGuide');
 assert.ok(!await p.isVisible('#modelGuideDialog'));
 await p.locator('#speechManageSelect').selectOption('small');
 assert.ok(await p.isVisible('#speechManageActions [data-op=download]'));
 await click('#speechManageActions [data-op=download]');
 const req=await p.evaluate(()=>actions.at(-1));
 assert.deepEqual(req,{kind:'modelTask',task:'downloadModel',token:req.token,mode:'small'});
 assert.ok(await p.isVisible('#modelFeedback progress:not([value])'));
 assert.ok(await p.isDisabled('#speechManageActions [data-op=download]'));
 const transfer=()=>p.evaluate(()=>window.receive({kind:'modelStatus',busy:true,target:'small',task:'downloadModel',received:220000000,total:500000000,text:'下载 small · 44%'}));
 await transfer();
 assert.equal(await p.locator('#modelFeedback progress').getAttribute('value'),'44');
 assert.ok((await p.innerText('#modelFeedback')).includes('220.0 / 500.0 MB'));
 await click('#modelLog');
 await p.evaluate(()=>window.receive({kind:'logs',lines:['10:00:01.001  INFO   [Model] 下载 small · 40%','10:00:01.002  INFO   unrelated']}));
 assert.equal(await p.locator('.logRow').count(),1);
 assert.ok((await p.innerText('#logText')).includes('40%'));
 await click('#closeLog');
 await click('#cancelTask');
 assert.equal(await p.evaluate(()=>actions.at(-1).kind),'modelCancel');
 await p.evaluate(()=>window.receive({kind:'modelStatus',busy:false,target:'small',task:'downloadModel',cancelled:true,text:'操作已取消'}));
 assert.ok(await p.isHidden('#modelFeedback progress'));
 assert.ok(await p.isEnabled('#speechManageActions [data-op=download]'));
 await click('#speechManageActions [data-op=download]');
 await p.evaluate(()=>window.receive({kind:'modelStatus',busy:false,error:true,target:'small',task:'downloadModel',text:'文件校验失败，请重试下载'}));
 assert.ok(await p.isVisible('#modelFeedback.failed'));
 assert.ok(await p.isVisible('#closeFeedback'));
 await click('#closeFeedback');
 assert.ok(await p.isHidden('#modelFeedback'));
 await click('#speechManageActions [data-op=download]');
 await transfer();
 for(const language of ['zh','ja','en']){
  await p.evaluate(lang=>{cfg.uiLanguage=lang;refresh()},language);
  for(const width of [320,375,510,650,760,810,1100]){
   await p.setViewportSize({width,height:width<600?540:700});
   for(const view of ['services','storage','models']){
    await p.evaluate(name=>{section(name);if(name==='models')$('#speechFilesDetails').open=true;if(name==='services')$('#pairLibraryDetails').open=true},view);
    const overflow=await p.evaluate(()=>all('main,#modelFeedback,#modelFeedback button,#modelFiles,#packLibrary,#modelLocation,#localSources,#modelFiles button,#packLibrary button,.modelDropRow,.pairActions').filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.innerText.slice(0,30)));
    if(overflow.length)errors.push({language,width,view,overflow});
    count++;
   }
  }
 }
 await p.evaluate(items=>{
  items.small={...items.small,bytes:items.small.size,managed:true,ready:true};
  window.receive({kind:'modelScan',items,cache:'Data / models',translations:translationModels});
  window.receive({kind:'modelStatus',task:'downloadModel',target:'small',busy:false,text:'识别模型已就绪'});
 },speech);
 await p.locator('#speechManageSelect').selectOption('small');
 assert.ok(await p.isVisible('#speechManageActions [data-op=verify]'));
 assert.ok(await p.isVisible('#speechManageActions [data-op=use]'));
 assert.deepEqual(await p.evaluate(()=>[cfg.mode,cfg.asr]),['tiny','api']);
 // 1-click "Use" switches directly inside Speech Recognition without leaving the page.
 await click('#speechManageActions [data-op=use]');
 assert.deepEqual(await p.evaluate(()=>[sectionName,cfg.mode,cfg.asr]),['models','small','local']);
 assert.equal(await p.locator('#speechManageActions [data-op=use]').count(),0);
 // Multi-preset ASR parameters & keywords auto-switch cleanly by source language without conflict.
 await p.evaluate(()=>{$('#asrDetails').open=true;chooseRoute('ja','zh')});
 await p.locator('[data-key=keywords]').fill('ホロライブ, さくらみこ');
 await p.locator('input[type=range][data-key=beam]').fill('3');
 await click('#saveAsrPreset');
 await p.locator('#asrPresetName').fill('日语直播');
 await click('#confirmAsrPreset');
 await p.evaluate(()=>chooseRoute('en','zh'));
 assert.equal(await p.evaluate(()=>cfg.keywords),'');
 await p.locator('[data-key=keywords]').fill('Kubernetes, TypeScript');
 await click('#saveAsrPreset');
 await p.locator('#asrPresetName').fill('英语技术');
 await click('#confirmAsrPreset');
 await p.evaluate(()=>chooseRoute('ja','zh'));
 assert.deepEqual(await p.evaluate(()=>[cfg.activeAsrPreset,cfg.keywords,cfg.beam]),['日语直播','ホロライブ, さくらみこ',3]);
 await p.evaluate(()=>chooseRoute('en','zh'));
 assert.deepEqual(await p.evaluate(()=>[cfg.activeAsrPreset,cfg.keywords]),['英语技术','Kubernetes, TypeScript']);
 // 1-click "Use" and dropdown download inside Translation Service without leaving the page.
 await click('[data-section=services]');
 await p.evaluate(()=>{cfg.service='gpt';$('#pairLibraryDetails').open=true;pairStamp='';translationLibrary()});
 await p.locator('#pairManageSelect').selectOption('zh-ja');
 await click('#pairManageActions [data-op=use]');
 assert.deepEqual(await p.evaluate(()=>[sectionName,cfg.service,cfg.from,cfg.to,cfg.zhJaModel]),['services','local','zh','ja','opus']);
 // Offline info banner appears when selecting offline translation, then auto-hides after 5s.
 assert.ok(await p.isVisible('#offlineModel'));
 await p.locator('#pairManageSelect').selectOption('nllb');
 assert.ok(await p.isVisible('#pairManageActions [data-op=download]'));
 await p.keyboard.press('Control+k');
 await p.fill('#findSetting','small');
 await p.keyboard.press('Enter');
 assert.ok(await p.isVisible('#modelFiles'));
 await p.keyboard.press('Control+k');
 await p.fill('#findSetting','download folder');
 await p.keyboard.press('Enter');
 assert.ok(await p.isVisible('#modelLocation'));
 // Real screenshots in Cookie export guide + click-to-zoom dialog + allowlisted store links.
 await p.keyboard.press('Control+k');
 await p.fill('#findSetting','cookies.txt');
 await p.keyboard.press('Enter');
 assert.equal(await p.evaluate(()=>sectionName),'streams');
 assert.ok(await p.locator('#cookieGuide').evaluate(el=>el.open));
 assert.equal(await p.locator('#cookieGuide img.cookieShot').count(),3);
 await click('[data-zoom-shot=step3]');
 assert.ok(await p.isVisible('#shotZoomDialog'));
 await click('#closeShotZoom');
 assert.ok(await p.isHidden('#shotZoomDialog'));
 for(const key of ['cookiesChrome','cookiesFirefox','cookiesGithub']){
  await click('[data-help='+key+']');
  assert.deepEqual(await p.evaluate(()=>actions.at(-1)),{kind:'setupHelp',page:key});
 }

 // Native folder operations must keep paths and user actions consistent.
 for(const lang of ['en','ja','zh']){
  await p.setViewportSize({width:438,height:690});
  await p.evaluate(lang=>{cfg.uiLanguage=lang;refresh();section('storage')},lang);
  await p.evaluate(()=>window.receive({kind:'migration',target:'modelCache',busy:true,percent:46,text:'正在迁移并校验文件'}));
  const status=p.locator('[data-move=modelCache]');
  assert.ok(await status.isVisible());
  assert.ok((await status.innerText()).includes('46%'));
  assert.equal(await status.locator('progress').evaluate(el=>el.value),46);
  assert.equal(await p.isDisabled('[data-folder=modelCache]'),true);
  assert.equal(await p.isDisabled('[data-folder=backup]'),true);
  assert.ok(await status.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  if(lang!=='zh')assert.ok(!(await status.innerText()).includes('正在迁移'));
  await p.evaluate(()=>window.receive({kind:'migration',target:'modelCache',busy:false,error:true,text:'新目录有同名文件且内容不同，请换用其他目录'}));
  assert.ok(await status.evaluate(el=>el.classList.contains('error')&&el.scrollWidth<=el.clientWidth+1));
  assert.equal(await p.isDisabled('[data-folder=modelCache]'),false);
  await p.evaluate(()=>{section('storage');window.receive({kind:'migration',target:'recordDir',busy:true,percent:8,text:'正在迁移并校验文件'})});
  assert.ok(await p.locator('[data-move=recordDir] progress').isVisible());
  await p.evaluate(()=>window.receive({kind:'migration',target:'recordDir',busy:false,text:'迁移完成，已切换目录'}));
  assert.equal(await p.isDisabled('[data-folder=records]'),false);
  assert.ok(!await p.locator('[data-move=recordDir] progress').isVisible());
 }
 // A large, direction-specific book must survive chunking, immediate navigation
 // and editing the reverse direction. Neither individual messages nor repeated edits resend it all.
 await p.setViewportSize({width:810,height:740});
 await p.evaluate(()=>{
  cfg.asr='local';cfg.service='local';cfg.uiLanguage='zh';chooseRoute('ja','zh');
  chooseTab('engine');section('dictionary');actions.length=0
 });
 const bigBook=Array.from({length:10000},(_,n)=>'用語'+n+'=翻译'+n+'🐈').join('\n');
 const edit=p.locator('#terms');
 await edit.focus();
 await p.keyboard.press('ControlOrMeta+a');
 const beforePaste=await edit.inputValue();
 await p.keyboard.insertText(bigBook);
 assert.ok(await edit.inputValue()===bigBook);
 await edit.press('Control+z');
 assert.equal(await edit.inputValue(),beforePaste);
 await edit.press('Control+y');
 await click('#termsPanel [data-route=zh-ja]');
 const stream=await p.evaluate(()=>actions.filter(x=>x.kind==='termChunk'||x.kind==='config'));
 const chunks=stream.filter(m=>m.kind==='termChunk'&&m.revision===stream.filter(v=>v.kind==='termChunk').at(-1)?.revision);
 assert.ok(chunks.length>1);
 let rebuilt='';
 for(const chunk of chunks){
  assert.ok(Buffer.byteLength(JSON.stringify(chunk))<=96*1024);
  assert.equal(chunk.offset,Buffer.byteLength(rebuilt));rebuilt+=chunk.text
 }
 assert.ok(rebuilt===bigBook);
 const savedBook=stream.find(msg=>msg.config?.from==='ja'&&msg.config?.to==='zh'&&msg.config?.terms?.revision===chunks.at(-1).revision);
 assert.deepEqual(savedBook.config.terms,{revision:chunks.at(-1).revision,bytes:Buffer.byteLength(rebuilt)});
 await edit.fill('翻译=翻訳');
 await click('#termsPanel [data-route=ja-zh]');
 assert.ok(await edit.inputValue()===bigBook);
 assert.equal(await edit.getAttribute('aria-invalid'),'false');
 assert.match(await p.innerText('#termStatus'),/10000/);
 await p.evaluate(()=>{actions.length=0;send('config',true)});
 assert.equal(await p.evaluate(()=>actions.some(m=>m.kind==='termChunk')),false);
 await edit.focus();await edit.press(process.platform==='darwin'?'Meta+ArrowDown':'Control+End');await p.keyboard.insertText('\n用語9999=重复');
 await edit.blur();
 assert.equal(await edit.getAttribute('aria-invalid'),'true');
 assert.match(await p.innerText('#termStatus'),/10001/);
 await edit.focus();await edit.press('ControlOrMeta+a');await p.keyboard.insertText(bigBook);
 await edit.blur();
 await p.evaluate(()=>{section('storage')});
 assert.equal(await p.innerText('#sectionTitle h2'),'存储与导出');
 await click('#exportShortcut');
 assert.ok(await p.isVisible('#records #exportLines'));
 // The font controls, editable sample and ten-pair setting are independent.
 await p.evaluate(()=>{
  recent=[];latest=null;offset=0;Object.assign(cfg,appearance,{from:'ja',to:'zh',service:'local',uiLanguage:'zh'});
  chooseTab('style');refresh();
  window.receive({kind:'fontList',items:['Microsoft YaHei UI','Arial','Yu Gothic UI','Test Family'],custom:[]});
 });
 await click('#nextExample');
 assert.ok((await p.innerText('#sample .lineA')).length>30);
 assert.ok((await p.innerText('#sample .lineB')).length>24);
 await click('.boldFont[data-bool=boldA]');
 await click('.boldFont[data-bool=boldB]');
 assert.deepEqual(await p.evaluate(()=>[cfg.boldA,cfg.boldB,getComputedStyle($('#sample .lineA')).fontWeight,getComputedStyle($('#sample .lineB')).fontWeight]),[true,false,'700','400']);
 await p.selectOption('[data-key=fontB]','Test Family');
 assert.equal(await p.evaluate(()=>cfg.fontB),'Test Family');
 await click('#types .type:first-child .chooseFont');
 assert.deepEqual(await p.evaluate(()=>actions.at(-1)),{kind:'pickFont',key:'fontA'});
 await p.locator('input[type=range][data-key=pairs]').fill('10');
 await p.waitForFunction(()=>document.querySelectorAll('.captionPair').length===10);
 assert.equal((await p.locator('#pairsValue').innerText()).trim(),'10 组');
 assert.equal(await p.evaluate(()=>cfg.pairs),10);
 await click('#reset');
 assert.deepEqual(await p.evaluate(()=>[cfg.pairs,cfg.boldA,cfg.boldB]),[1,false,true]);
 // Do not commit interim ASR text, even when translations arrive late.
 await p.evaluate(()=>{
  chooseTab('main');Object.assign(cfg,{asr:'local',mode:'medium',pairs:2,service:'local',translationOnly:false});
  receive({kind:'newSession'});receive({kind:'state',text:'',running:true});
  receive({kind:'partial',a:'draft',seq:0,draft:true});
  receive({kind:'partial',a:'one',seq:0,draft:false});
  receive({kind:'partial',a:'two',seq:1,draft:false});
 });
 assert.equal(await p.locator('[data-choice=mode] [data-val=custom]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(await p.locator('.lineA').allTextContents(),['one','two']);
 assert.equal(await p.evaluate(()=>recent.length),0);
 await p.evaluate(()=>{
  receive({kind:'caption',a:'one',b:'I',seq:0});
  receive({kind:'caption',a:'two',b:'II',seq:1});
  receive({kind:'partial',a:'three',seq:2,draft:true})
 });
 assert.deepEqual(await p.locator('.lineA').allTextContents(),['two','three']);
 assert.equal(await p.evaluate(()=>recent.length),2);
 await p.evaluate(()=>receive({kind:'partial',seq:2,discard:true}));
 assert.deepEqual(await p.locator('.lineB').allTextContents(),['I','II']);
 await p.setViewportSize({width:375,height:660});
 assert.equal(await p.locator('nav button i:visible').count(),4);
 assert.equal(await p.locator('nav button span:visible').count(),0);
 await p.evaluate(()=>receive({kind:'askClose'}));
 assert.ok(await p.locator('#closeApp').isVisible());
 await click('#closeApp [value=minimize]');
 await p.waitForFunction(()=>actions.at(-1).kind==='minimize');
 await p.setViewportSize({width:900,height:720});
 await p.evaluate(()=>{chooseTab('engine');section('models')});
 // Verify popup has NO internal search input; typing happens inline inside the select box.
 assert.equal(await p.locator('#choiceSearch input').count(),0);
 assert.equal(await p.locator('select[data-key=asr] option[value=speech]').textContent(),'自定义接口');
 assert.equal(await p.locator('select[data-key=service] option[value=custom]').textContent(),'自定义接口');
 await click('select[data-key=mode]');
 assert.ok(await p.locator('#choiceInline').isVisible());
 await p.locator('#choiceInline').fill('lrgv3');
 await p.keyboard.press('Enter');
 assert.equal(await p.evaluate(()=>cfg.mode),'large-v3');
 await click('select[data-key=mode]');
 await p.locator('#choiceInline').fill('my-ASR-model');
 await p.keyboard.press('Enter');
 assert.deepEqual(await p.evaluate(()=>[cfg.asr,cfg.speechModel]),['speech','my-ASR-model']);
 // Unmatched input in provider dropdowns automatically converts to Custom API.
 await click('select[data-key=asr]');
 await p.locator('#choiceInline').fill('whisper-custom-v9');
 await p.keyboard.press('Enter');
 assert.deepEqual(await p.evaluate(()=>[cfg.asr,cfg.speechModel]),['speech','whisper-custom-v9']);
 await p.evaluate(()=>{section('services');cfg.service='local';refresh()});
 await click('select[data-key=service]');
 await p.locator('#choiceInline').fill('deepseek-chat');
 await p.keyboard.press('Enter');
 assert.deepEqual(await p.evaluate(()=>[cfg.service,cfg.customModel]),['custom','deepseek-chat']);
 // Verify compact multi-per-row toggle chips inside Speech Recognition options.
 await p.evaluate(()=>{section('models');$('#asrDetails').open=true;refresh()});
 const asrRowCount=await p.evaluate(()=>{
  const tops=new Set(all('#asrToggles .toggleBtn').map(b=>Math.round(b.getBoundingClientRect().top)));
  return tops.size
 });
 assert.ok(asrRowCount<=3,'Expected compact multi-per-row ASR toggles, got '+asrRowCount+' rows');
 // Verify real-time source-first preview with blank reserved translation slot, then fast fill.
 await p.evaluate(()=>{
  chooseTab('main');cfg.service='local';cfg.translationOnly=false;running=true;recent=[];latest=null;drafts.clear();
  window.receive({kind:'partial',seq:99,a:'Live source text',draft:false,latencyMs:80});
 });
 assert.equal(await p.locator('#sample .lineA').last().textContent(),'Live source text');
 assert.ok(await p.locator('#sample .lineB.pendingSlot').count()>=1);
 await p.evaluate(()=>{
  window.receive({kind:'caption',seq:99,a:'Live source text',b:'实时译文输出',latencyMs:175,start:0,end:1200});
  running=false;
 });
 assert.equal(await p.locator('#sample .lineB').last().textContent(),'实时译文输出');
 // External assets stay read-only. A browser that's already playing needs no URL or import.
 await p.evaluate(items=>{
  Object.assign(cfg,modelDefaults,slicingDefaults,{asr:'local',service:'off',mode:'tiny',from:'en',to:'zh',source:'url',url:'',uiLanguage:'zh',reuseLocal:true,proxyMode:'system',pace:'normal'});
  machine.checks={audio:true,vad:true,speech:true};machine.gpu={state:'cpu',driverOK:false,missing:[],coreMissing:[],cudaMissing:[]};
  running=false;busy=false;probing=false;moving=false;benchmarking=false;
  machine.localAssets={speech:{small:'D:/local/small'},translation:{'ja-zh':'D:/local/ja-zh'}};
  window.receive({kind:'modelScan',items,translations:{'ja-zh':{ready:false,size:999,download:999,bytes:0}},cache:'Data/models',searchDirs:['D:/'+'本地目录'.repeat(20)]});
  chooseTab('engine');section('storage');refresh()
 },speech);
 assert.ok(await p.isVisible('#localSources'));
 assert.equal(await p.evaluate(()=>inventory.small.ready&&translationModels['ja-zh'].ready),true);
 assert.equal(await p.locator('#sourcePaths button').count(),1);
 await click('#sourcePaths button');
 assert.equal(await p.evaluate(()=>actions.at(-1).target),'forgetSearch');
 await click('[data-folder=searchDirs]');
 assert.equal(await p.evaluate(()=>actions.at(-1).target),'searchDirs');
 await p.evaluate(()=>{section('models');$('#speechFilesDetails').open=true});
 await p.locator('#speechManageSelect').selectOption('small');
 assert.equal(await p.locator('#speechManageActions [data-op=remove]').count(),0);
 await p.evaluate(()=>section('storage'));
 await click('[data-bool=reuseLocal]');
 assert.equal(await p.evaluate(()=>inventory.small.ready),false);
 // Verify base URL auto-normalization, endpoint manager, ? help popover, and dismissible error toast.
 await p.evaluate(()=>{chooseTab('engine');section('services');cfg.service='custom';refresh()});
 await p.locator('[data-key=endpoint]').fill('https://api.deepseek.com/v1/chat/completions');
 await p.locator('[data-key=endpoint]').dispatchEvent('change');
 assert.equal(await p.evaluate(()=>cfg.endpoint),'https://api.deepseek.com/v1');
 await click('[data-endpoint-manager=custom]');
 assert.ok(await p.isVisible('#endpointDialog'));
 await p.locator('#endpointSaveName').fill('My Relay');
 await p.locator('#endpointSaveUrl').fill('https://relay.example.test/v1/chat/completions');
 await click('#saveEndpointBtn');
 assert.equal(await p.evaluate(()=>cfg.endpoint),'https://relay.example.test/v1');
 await click('#closeEndpointDialog');
 await click('#translation > .title .helpBtn[data-help-for]');
 assert.ok(await p.isVisible('#helpPopover'));
 await click('#closeHelpPop');
 assert.ok(await p.isHidden('#helpPopover'));
 await p.evaluate(()=>notice('测试错误弹窗',true));
 assert.ok(await p.isVisible('#errorToast'));
 await click('#closeErrorToast');
 assert.ok(await p.isHidden('#errorToast'));
 assert.equal(await p.evaluate(()=>$('.status').classList.contains('error')),false);
 // The endpoint test deliberately leaves a custom provider without a model.
 await p.evaluate(()=>{cfg.service='local';chooseTab('engine');section('accounts');refresh();actions=[]});
 await click('#listenMember');
 assert.equal(await p.evaluate(()=>cfg.source),'system');
 assert.equal(await p.evaluate(()=>actions.filter(x=>x.kind==='start').length),1,await p.locator('#message').textContent());
 assert.equal(await p.evaluate(()=>actions.some(x=>x.kind==='importSession'||x.kind==='browserPlay')),false);
 // Post-update trial must dismiss the boot splash and send healthy even if rAF is paused (occluded window).
 await p.evaluate(()=>{
  actions=[];trialHealthySent=false;bootFinished=false;bootSplash.hidden=false;bootSplash.classList.remove('is-done');
  window._origRAF=window.requestAnimationFrame;
  window.requestAnimationFrame=()=>0;
  window.receive({kind:'updates',current:'v0.4.0',auto:true,autoInstall:false,result:null,previous:null,retentionDays:7,dismissed:null,busy:true,progress:{phase:'startup'}});
  window.receive({kind:'updateTrial'});
 });
 await p.waitForTimeout(350);
 assert.deepEqual(await p.evaluate(()=>({
  bootHidden:bootSplash.hidden,
  dialogOpen:updateDialog.open,
  closeDisabled:$('#closeUpdates').disabled,
  healthyCount:actions.filter(x=>x.kind==='updates'&&x.action==='healthy').length
 })),{bootHidden:true,dialogOpen:true,closeDisabled:true,healthyCount:1});
 await p.evaluate(()=>{
  window.requestAnimationFrame=window._origRAF;
  window.receive({kind:'updates',current:'v0.4.0',auto:true,autoInstall:false,result:{state:'installed'},previous:null,retentionDays:7,dismissed:null,busy:false,progress:null});
  window.receive({kind:'updateOutcome'});
 });
 assert.equal(await p.evaluate(()=>$('#closeUpdates').disabled),false);
 await click('#closeUpdates');
 assert.equal(await p.evaluate(()=>updateDialog.open),false);

 // v0.5.0 E2E: Onboarding wizard, Per-app audio, Dual-channel speaker pills, OBS source, Ollama & AI summary.
 await p.setViewportSize({width:900,height:740});
 await p.evaluate(()=>{
  chooseTab('engine');section('general');cfg.uiLanguage='zh';cfg.obsEnabled=false;cfg.dualChannel=false;
  machine.gpu={name:'AMD Radeon RX 7800 XT',vram:0,vendor:'amd',available:false,driverOK:false,state:'cpu',missing:[],reason:'检测到 AMD 显卡，暂不支持 CUDA 加速，已使用 CPU INT8'};
  refresh();actions=[];
 });
 await click('#openOnboarding');
 assert.ok(await p.isVisible('#onboarding'));
 assert.match(await p.locator('#obHwTitle').innerText(),/AMD/);
 await p.screenshot({path:out+'/v050-onboarding-step1.png'});
 await click('[data-ob-preset=ollama]');
 await click('#obNext');
 assert.ok(await p.isVisible('#obStep2'));
 await click('[data-ob-scene=dual]');
 await click('#obNext');
 assert.ok(await p.isVisible('#obStep3'));
 await p.locator('#obEnableObs').check();
 await p.screenshot({path:out+'/v050-onboarding-step3.png'});
 await click('#obNext');
 assert.equal(await p.evaluate(()=>onboardingDialog.open),false);
 assert.deepEqual(await p.evaluate(()=>[cfg.onboarded,cfg.service,cfg.dualChannel,cfg.obsEnabled]),[true,'ollama',true,true]);

 // Per-app audio dropdown + dual-channel speaker pills on Home & Records.
 await p.evaluate(()=>{
  chooseTab('main');
  window.receive({kind:'audioApps',supported:true,apps:[{pid:4242,exe:'chrome.exe',title:'YouTube Live',audioActive:true},{pid:5151,exe:'PotPlayerMini64.exe',title:'Movie.mkv',audioActive:false}]});
  refresh();
 });
 assert.ok(await p.isVisible('#systemAudioBar'));
 assert.ok(await p.isVisible('#dualReverseToggle'));
 await p.locator('#captureAppSelect').selectOption('4242');
 assert.deepEqual(await p.evaluate(()=>[cfg.captureAppPid,cfg.captureAppName]),[4242,'chrome.exe']);
 await p.evaluate(()=>{
  recent=[];latest=null;drafts.clear();running=true;
  window.receive({kind:'caption',seq:1,a:'Welcome everyone',b:'欢迎大家',speaker:'remote',latencyMs:140,start:0,end:1200});
  window.receive({kind:'caption',seq:2,a:'谢谢邀请',b:'Thank you for having me',speaker:'local',latencyMs:165,start:1500,end:2800});
  running=false;
 });
 assert.equal(await p.locator('#sample .speakerPill.local').count(),1);
 await p.screenshot({path:out+'/v050-home-perapp-dual.png'});

 // OBS Transparent Browser Source in Push & OBS section.
 await p.evaluate(()=>{chooseTab('engine');section('push');window.receive({kind:'obsState',running:true,port:18765,url:'http://127.0.0.1:18765/overlay'});refresh();actions=[]});
 assert.ok(await p.isVisible('#obsPanel'));
 assert.match(await p.locator('#obsStatus').innerText(),/18765/);
 await click('#previewObs');
 assert.equal(await p.evaluate(()=>actions.at(-1).kind),'obsPreview');
 await p.screenshot({path:out+'/v050-obs-panel.png'});

 // First-class Ollama Local LLM panel in Translation Service.
 await p.evaluate(()=>{section('services');cfg.service='ollama';refresh();actions=[]});
 assert.ok(await p.isVisible('#ollama'));
 assert.ok(await p.isHidden('#keyHelp'));
 assert.ok(await p.isVisible('#advancedTranslation'));
 await click('[data-fetch=ollama]');
 assert.equal(await p.evaluate(()=>actions.at(-1).task),'ollama');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'ollama',token:contextToken.token,busy:false,models:['qwen2.5:3b','qwen3:4b'],text:'ok'}));
 await p.screenshot({path:out+'/v050-ollama-panel.png'});

 // AI Meeting Notes / Highlights summary in History tab.
 await p.evaluate(()=>{chooseTab('records');$('#summaryPanel').open=true;actions=[]});
 await click('#summarizeNow');
 assert.equal(await p.evaluate(()=>actions.at(-1).task),'summarize');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'summarize',token:contextToken.token,busy:false,summary:'## 重点摘要\n- [00:00:00] 欢迎大家参加会议',text:'AI 摘要生成完成'}));
 assert.ok(await p.isVisible('#summaryResult'));
 await click('#saveSummary');
 assert.equal(await p.evaluate(()=>actions.at(-1).kind),'saveSummary');
 await p.evaluate(()=>window.receive({kind:'summarySaved',file:'Luma-summary.md',dir:'Records'}));
 await p.screenshot({path:out+'/v050-ai-summary.png'});

 // Check English & Japanese leak-free translation across all new v0.5.0 panels.
 for(const lang of ['en','ja']){
  await p.evaluate(l=>{cfg.uiLanguage=l;cfg.service='ollama';cfg.source='system';cfg.dualChannel=true;refresh()},lang);
  for(const view of ['main','push','services','records','onboarding']){
   const res=await p.evaluate(v=>{
    if(onboardingDialog.open)onboardingDialog.close();
    if(v==='onboarding')openOnboarding();
    else if(v==='main'||v==='records'){chooseTab(v);if(v==='records')$('#summaryPanel').open=true}
    else{chooseTab('engine');section(v)}
    refresh();
    const leaked=locale==='en'?document.body.innerText.split('\n').filter(x=>/[\u3400-\u9fff]/.test(x)&&!/(译浮|^简体中文|^日本語|欢迎大家|谢谢邀请|重点摘要|欢迎大家参加会议|太陽|山の)/.test(x)):[];
    return {leaked,overflow:document.documentElement.scrollWidth>innerWidth+2}
   },view);
   if(res.overflow)errors.push({lang,view,overflow:true});
   res.leaked.forEach(x=>leaks.add(x));
  }
  await p.evaluate(()=>{if(onboardingDialog.open)onboardingDialog.close()});
 }

 console.log('Layouts',count,'errors',errors.length,JSON.stringify(errors.slice(0,15)),'untranslated',Array.from(leaks).slice(0,20));
 fs.writeFileSync(out+'/issues.json',JSON.stringify(errors,null,2));
 assert.equal(errors.length,0);
 assert.equal(leaks.size,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
