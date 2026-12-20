/* Exercise localized panels, two independent books, and compact navigation offline. */
const {chromium}=require('playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync('ui/'+f,'utf8');
const html=read('index.html').replace('<!--ICON-->',read('icon.svg')).replace('/*STYLE*/',read('style.css')).replace('/*LANGUAGE*/',read('locale.js')).replace('/*APP*/',read('app.js'));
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
 await click('[data-pair=ja-zh] [data-op=remove]');
 assert.equal(await p.evaluate(()=>contextToken.task),'removeTranslation');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'removeTranslation',busy:false,text:'已取消'}));
 await p.evaluate(()=>{chooseRoute('ja','zh');cfg.terms='キップ=车票';refresh()});
 assert.deepEqual(await active(),['ja','zh','キップ=车票',true]);
 await click('[data-direct=m2m]');
 assert.equal(await p.evaluate(()=>neededModel()),'m2m');
 await click('[data-bool=textCpu]');
 assert.equal(await p.evaluate(()=>cfg.textCpu),true);
 await click('[data-bool=textCpu]');
 await click('#directInstall');
 assert.equal(await p.evaluate(()=>contextToken.pair),'m2m');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'prepareTranslation',busy:false,text:'已取消'}));
 await p.evaluate(()=>chooseRoute('zh','ja'));
 assert.equal(await p.evaluate(()=>neededModel()),'zh-ja');
 await click('[data-direct=nllb]');
 assert.equal(await p.evaluate(()=>neededModel()),'nllb');
 assert.match(await p.locator('#directDetail').textContent(),/Noncommercial|非商用|非商业/);
 await p.evaluate(()=>chooseRoute('ja','zh'));
 assert.deepEqual(await p.evaluate(()=>[neededModel(),cfg.zhJaModel,cfg.terms]),['m2m','nllb','キップ=车票']);
 await click('[data-direct=opus]');
 assert.equal(await p.evaluate(()=>neededModel()),'ja-zh');
 let count=0;
 for(const locale of ['en','ja','zh']){
   await p.evaluate(l=>{chooseTab('engine');section('general');cfg.uiLanguage=l;refresh();state({running:false,text:'就绪'})},locale);
   for(const width of [320,375,480,520,650,760,900,1240]){
    await p.setViewportSize({width,height:width<500?585:768});
    for(const page of ['main','general','audio','models','services','shared','dictionary','network','storage','style','records','logs','advanced']){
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
 await p.screenshot({path:out+'/setup-details.png'});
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
     if(page==='engine'){section('models');$('#readiness').open=true}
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
 await p.locator('[data-key=targetAudio]').fill('35');
 assert.ok(await p.locator('#sliceIssue').isVisible());
 await click('#resetSlice');
 assert.equal(await p.evaluate(()=>cfg.targetAudio),5);
 await click('#loadFormats');
 assert.equal(await p.evaluate(()=>actions.at(-1).task),'formats');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'formats',token:contextToken.token,formats:{'140':'140 · AAC'},busy:false,text:'就绪'}));
 await p.locator('#formatList').selectOption('140');
 assert.equal(await p.evaluate(()=>cfg.streamFormat),'140');
 await p.evaluate(()=>{section('models');document.querySelector('[data-choice=asr] [data-val=simul]').click()});
 assert.ok(await p.locator('#extension').isVisible());
 await click('#installAsr');
 assert.equal(await p.evaluate(()=>actions.at(-1).task),'asrInstall');
 await p.evaluate(()=>window.receive({kind:'modelStatus',task:'asrInstall',text:'已取消',busy:false}));
 await p.evaluate(()=>{section('storage');$('#sendSettings').open=true});
 await click('[data-bool=sendTelegram]');
 assert.ok(await p.locator('#telegramFields').isVisible());
 await click('[data-bool=sendTelegram]');
 await p.evaluate(()=>{cfg.geminiKey=null;cfg.geminiEndpoint='';cfg.service='gemini';section('services');refresh()});
 await p.locator('[data-key=geminiEndpoint]').fill('https://example.org/v1beta');
 assert.equal(await p.evaluate(()=>cfg.geminiKey),'');
 await p.evaluate(()=>{notice(tr('就绪'),false);$('#readiness').open=false;
    if(!inventory.base)inventory.base={ready:false,size:145000000}});
 await p.evaluate(()=>{cfg.service='gpt';refresh();$('#advancedTranslation').open=true;$('#precisionSettings').open=true});
 const fine=p.locator('[data-exact=temperature]');
 await fine.fill('0.42');await fine.blur();
 assert.equal(await p.evaluate(()=>cfg.temperature),.42);
 assert.equal(await p.locator('[data-key=temperature]').inputValue(),'0.42');
 await p.evaluate(()=>{cfg.debugMode=true;window.receive({kind:'debugPrompt',text:'local only test'});window.receive({kind:'logs',lines:[]});$('#precisionSettings').open=false});
 assert.ok(await p.evaluate(()=>logs.some(line=>line.includes('local only test'))));
 await p.evaluate(()=>{for(let i=0;i<40;i++)window.receive({kind:'debugPrompt',text:'fixture #'+i})});
 assert.equal(await p.evaluate(()=>logs.filter(x=>x.includes('fixture #')).length),32);
 await p.evaluate(()=>{$('[data-bool=debugMode]').click();window.receive({kind:'debugPrompt',text:'after switch'})});
 assert.ok(await p.evaluate(()=>!logs.length&&!promptLogs.length));
 for(const language of ['zh','en','ja']){
  for(const width of [320,390,560,720,940]){
   await p.setViewportSize({width,height:870});
   for(const page of ['audio','simul','hf','services','network','storage']){
    const bad=await p.evaluate(([language,page])=>{
      Object.assign(cfg,{uiLanguage:language,service:'custom',pace:'manual',source:'url',asr:['hf','simul'].includes(page)?page:'local',
       liveTxt:true,saveTranslatedSrt:true,sendTelegram:true,sendDiscord:true,sendCq:true,proxyMode:'manual'});
      $('#gpuNotice').hidden=true;chooseTab('engine');
      section(['hf','simul'].includes(page)?'models':page);
      refresh();
      for(const id of ['streamOptions','advancedTranslation','sendSettings','tlsOptions'])$('#'+id).open=true;
      const center={simul:'#recognition',hf:'#recognition',services:'#advancedTranslation',storage:'#liveOutput'}[page];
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
 console.log('Layouts',count,'errors',errors.length,JSON.stringify(errors.slice(0,15)),'untranslated',Array.from(leaks).slice(0,20));
 fs.writeFileSync(out+'/issues.json',JSON.stringify(errors,null,2));
 assert.equal(errors.length,0);
 assert.equal(leaks.size,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
