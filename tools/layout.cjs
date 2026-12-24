const {chromium}=require('playwright-core');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync('ui/'+f,'utf8');
const html=read('index.html').replace('<!--ICON-->',read('icon.svg')).replace('/*STYLE*/',read('style.css')).replace('/*LANGUAGE*/',read('locale.js')).replace('/*EXAMPLES*/',read('examples.json')).replace('/*APP*/',read('app.js'));
const manifest=JSON.parse(fs.readFileSync('engine/models.json','utf8'));
const items=Object.fromEntries(Object.entries(manifest).map(([id,spec])=>[id,{ready:id==='tiny',size:Object.values(spec.files).reduce((n,[size])=>n+size,0)}]));
const out='.checks/layout';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,ignoreDefaultArgs:['--hide-scrollbars']});
 const errors=[],views=[];
 try{
  for(const scale of [1,1.5,2]){
   const page=await browser.newPage({deviceScaleFactor:scale,reducedMotion:'reduce'});
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.abort());
   await page.setContent(html);
   assert.ok(await page.evaluate(()=>typeof window.receive==='function'));
   await page.evaluate(items=>{
    items.tiny.bytes=items.tiny.size;
    Object.assign(items['tiny.en'],{ready:true,bytes:items['tiny.en'].size,managed:true});
    Object.assign(items.base,{partial:8900000,managed:true});
    window.receive({kind:'modelScan',items,free:300e9,cache:'Data / models'});
    window.receive({kind:'hardware',info:{cpu:'测试处理器 · Desktop CPU',threads:16,ram:32768,free:16384,
      gpu:{name:'NVIDIA GeForce RTX · 测试显卡',vram:8192,driverOK:true,available:true,version:'12.8.4.1',missing:[],reason:'CUDA · FP16'},
      devices:{mic:[{id:'b'.repeat(64),name:'测试麦克风'}],system:[{id:'a'.repeat(64),name:'音频输出设备'.repeat(18)}]}}});
   },items);
   for(const [width,height] of [[320,430],[375,380],[420,500],[484,503],[570,400],[620,615],[760,699],[980,720],[1280,800],[1440,900]]){
    await page.setViewportSize({width,height});
    for(const tab of ['main','style','multi','engine','models','custom','advanced','folder','pack','hardware','missingGPU','installing','terms','only','cache','live','network','streams','storage','records','logs','logWide','longText','url']){
      await page.evaluate(t=>{
        window.receive({kind:'init',config:{pairs:t==='multi'?5:1,alignA:t==='multi'?'left':'center',alignB:t==='multi'?'right':'center',source:t==='live'?'file':t==='url'?'url':'system',tray:true,service:t==='custom'?'custom':'local',asr:t==='custom'?'api':'local',gptKey:null,from:'en',to:'zh',sizeA:21,sizeB:29},show:false,state:{kind:'state',running:t==='live',text:t==='live'?'测试提示 '.repeat(12):'就绪'},active:t==='live'?{source:'system'}:null,latest:null,tab:t==='multi'?'style':t==='custom'?'engine':['live','url'].includes(t)?'main':t});
        section(['network','streams','storage'].includes(t)?t:['custom','pack'].includes(t)?'services':['models','advanced','folder'].includes(t)?'models':'general');
        cfg.mode=t==='folder'?'folder':'tiny';cfg.service=t==='pack'?'pack':cfg.service;
        if(['models','advanced','folder','pack'].includes(t))chooseTab('engine');
        if(t==='folder'||t==='pack'){
          cfg.modelDir=cfg.packDir='D:/test/'+'long'.repeat(28);
          cfg.packFrom='en';cfg.packTo='zh';
          taskState({busy:true,text:'下载模型 · 50% · 750 / 1500 MB'});
        }else {busy=false;$('#modelFeedback').hidden=true;all('[data-fetch]').forEach(b=>b.disabled=false)}
        refresh();
        cfg.translationOnly=t==='only';cfg.lastBenchmark=null;
        if(t==='only'){chooseTab('style');refresh()}
        if(t==='terms'){chooseTab('engine');section('dictionary');cfg.terms='YiFu=译浮if';refresh();$('#terms').scrollIntoView({block:'center'})}
        const missing=t==='missingGPU'||t==='installing';
        Object.assign(machine.gpu,{available:!missing,missing:missing?['cublas64_12.dll','cublasLt64_12.dll']:[],downloadBytes:missing?563660944:0,reason:missing?'待安装或修复 · 2 个组件':'CUDA · FP16'});
        benchmarking=false;
        if(missing){
          chooseTab('engine');section('performance');refresh();
          if(t==='installing')taskState({busy:true,task:'gpuInstall',text:'下载 cuBLAS · 35% · 197.3 / 563.7 MB'})
        }
        if(t==='hardware'||t==='cache'){
          chooseTab('engine');section(t==='cache'?'models':'performance');
          cfg.lastBenchmark={mode:'tiny',device:'cpu',speed:19.89,average:251,first:291,load:517,memory:166};
          refresh()
        }
        if(t==='advanced'){
          cfg.asr='speech';cfg.service='gemini';cfg.speechKey=null;cfg.geminiKey=null;
          $('#asrDetails').open=$('#advancedTranslation').open=true;
          $('#profileEditor').hidden=false;refresh();
        }else{
          $('#asrDetails').open=$('#advancedTranslation').open=false;$('#profileEditor').hidden=true
        }
        toggleLog(t==='logs'||t==='logWide');
        if(t==='cache'){$('#modelFiles').scrollIntoView({block:'center'})}
        if(t==='hardware')$('#benchResults').scrollIntoView({block:'center'});
        if(t==='longText'){chooseTab('style');cfg.autoWidth=false;cfg.width=380;refresh();window.receive({kind:'caption',a:'Long identifiers '+('abcdef'.repeat(31)),b:'河畔的小路一直通往远方的山谷。'.repeat(5),start:0,end:2900})}else{cfg.autoWidth=true;refresh()}
        if(t==='logs'||t==='records')state({text:'正在识别',running:true});
        if(t==='storage')window.receive({kind:'paths',records:'D:/YiFuIF/Data/Records',backups:'D:/YiFuIF/Data/Backups',data:'D:/YiFuIF/Data'});
        if(['network','streams','storage'].includes(t)){chooseTab('engine')}
        if(t==='multi'){cfg.sizeA=21;cfg.sizeB=29;refresh()}
        if(t==='network'){cfg.proxyMode='manual';refresh()}
        if(['logs','records','logWide'].includes(t)){
           chooseTab('records');
           if(t!=='records'){toggleLog(true);setExpanded(t==='logWide')}
           for(const [i,a,b] of [[0,'Hello, welcome to our meeting.','你好，欢迎参加会议。'],[1,'The weather is beautiful today.','今天天气晴朗。']]){
             window.receive({kind:'caption',a,b,latencyMs:i===0?186:242,start:i*2120,end:i*2120+1840});
           }
           window.receive({kind:'logs',lines:['10:22:37.820  INFO   正在加载本地引擎','10:22:38.100  DEBUG  音频输入已就绪','10:22:38.160  INFO   正在识别','10:22:42.720  DEBUG  字幕段 2120–3960 ms 已处理']});
        }
        if(t==='logWide'){
         window.receive({kind:'log',line:'2026-12-19 10:22:45.030  WARN   网络连接暂时不可用，请检查代理设置。'});
         window.receive({kind:'log',line:'2026-12-19 10:22:46.142  ERROR  打开音频失败，请确认设备仍处于连接状态。'});
         window.receive({kind:'log',line:'2026-12-19 10:22:47.143  DEBUG  '+('TOKEN'.repeat(40))});
        }
      },tab);
      let problems=await page.evaluate(()=>{
        const main=document.querySelector('main'),bad=[];
        for(const el of [document.documentElement,document.body,main,...document.querySelectorAll('button, .group,.languages,.choices,.type,.wrap,header,footer,.fields,.displayRow,.logHead,.logFilters,.logRow,.logRow>div,#sample,#sample>div,#logText')]){
          if(!el.offsetWidth)continue;
          if(el.scrollWidth>el.clientWidth+2)bad.push((el.id||el.className||el.innerText?.slice(0,10)||el.tagName)+' overflow '+(el.scrollWidth-el.clientWidth));
        }
        for(const el of document.querySelectorAll('button,select,input')){
          const r=el.getBoundingClientRect();
          if(r.width&&(r.right>innerWidth+1||r.x<-1||r.width<24||r.height<18))bad.push('control '+(el.dataset.key||el.id||el.closest('select')?.id||el.ariaLabel||el.innerText)+' '+r.width+' x '+r.height);
        }
        const s=document.querySelector('#scene'),p=document.querySelector('#sample');
        if(s.offsetWidth && p.getBoundingClientRect().top<document.querySelector('.top').getBoundingClientRect().bottom)bad.push('preview overlap');
        if(p.offsetWidth && p.getBoundingClientRect().bottom>s.getBoundingClientRect().bottom)bad.push('subtitle cropped');
        if(p.offsetWidth && p.clientHeight<p.scrollHeight && getComputedStyle(p).overflowY!=='auto')bad.push('multiline scrolling unavailable');
        return bad;
      });
      views.push({scale,width,height,tab,problems});
      if(problems.length)errors.push([width,height,scale,tab,...problems]);
      if(scale===1&&[375,760,1280].includes(width))await page.screenshot({path:out+'/'+tab+width+'.png'});
    }
   }
   await page.setViewportSize({width:760,height:699});
   await page.evaluate(()=>window.receive({kind:'init',tab:'style',config:{source:'system',customKey:null,endpoint:'https://example.org/v1',service:'custom',asr:'local'},state:{running:false,text:'就绪'}}));
   await page.evaluate(()=>{toggleLog(false);section('general')});
   const setSlider=async(key,steps)=>{
    const slider=page.locator('[data-key='+key+']');
    await slider.press('Home');
    for(let i=0;i<steps;i++)await slider.press('ArrowRight');
   };
   await setSlider('pairs',3);
   assert.equal(await page.evaluate(()=>cfg.pairs),4);
   await page.waitForFunction(()=>document.querySelectorAll('#sample div').length===8);
   assert.equal(await page.locator('#sample div').count(),8);
   await page.locator('[data-choice=alignA] [data-val=left]').click();
   await page.locator('[data-choice=alignB] [data-val=right]').click();
   assert.deepEqual(await page.evaluate(()=>['.lineA','.lineB'].map(s=>getComputedStyle(document.querySelector(s)).textAlign)),['left','right']);
   assert.ok(await page.locator('[data-key=width]').isDisabled());
   await page.locator('[data-bool=autoWidth]').click();
   await page.locator('[data-key=width]').press('Home');
   assert.equal(await page.evaluate(()=>cfg.width),380);
   await page.locator('[data-bg="#09151e"]').click();
   assert.equal(await page.evaluate(()=>cfg.colorA),'#ffffff');
   await page.locator('[data-key=colorA]').fill('#abcdef');
   await page.locator('[data-bg="#fff0d6"]').click();
   assert.equal(await page.evaluate(()=>cfg.colorA),'#abcdef');
   await page.locator('[data-key=opacity]').press('End');
   assert.equal(await page.evaluate(()=>cfg.opacity),0);
   await page.locator('[data-key=opacity]').press('Home');
   assert.equal(await page.evaluate(()=>cfg.opacity),100);
   await page.locator('#reset').click();
   assert.equal(await page.evaluate(()=>cfg.opacity),76);
   assert.deepEqual(await page.evaluate(()=>[cfg.autoWidth,cfg.bg,cfg.alignA,cfg.alignB]),[true,'#e5e7eb','center','center']);
   await page.evaluate(()=>{window.receive({kind:'caption',a:'Earlier',b:'上一句',latencyMs:0,start:0,end:500});window.receive({kind:'caption',a:'New',b:'下一句',latencyMs:138,start:500,end:1500});window.receive({kind:'offset',value:1})});
   assert.equal(await page.locator('.lineB').textContent(),'上一句');
   await page.evaluate(()=>window.receive({kind:'offset',value:0}));
   assert.equal(await page.locator('.lineB').textContent(),'下一句');
   assert.equal(await page.locator('.lineA').textContent(),'New');
   assert.equal(await page.locator('#sample .latencyValue').textContent(),'138 ms');
   await page.locator('#captionDisplayMode').click();
   assert.equal(await page.locator('.lineA').textContent(),'New');
   assert.equal(await page.locator('.lineB').count(),0);
   await page.locator('#captionDisplayMode').click();
   assert.equal(await page.locator('.lineA').count(),0);
   assert.equal(await page.locator('.lineB').textContent(),'下一句');
   assert.equal(await page.locator('#sample .latencyValue').textContent(),'138 ms');
   await page.locator('#captionDisplayMode').click();
   await page.locator('#latency').click();
   assert.equal(await page.locator('.lineA').textContent(),'New');
   assert.equal(await page.locator('.lineB').textContent(),'下一句');
   await page.locator('#latency').click();
   await page.locator('[data-tab=engine]').click();
   await page.locator('[data-section=services]').click();
   await page.locator('[data-key=endpoint]').fill('https://example.net/v1');
   assert.equal(await page.evaluate(()=>cfg.customKey),'');
   // The editable field is the only picker, even after a keyed provider replies.
   await page.locator('select[data-key=service]').selectOption('gemini');
   const model=page.locator('[data-key=geminiModel]');
   const geminiMenu=page.locator('#geminiModelsMenu');
   await model.fill('my-custom-model');
   await page.locator('[data-key=geminiKey]').fill('example');
   await page.locator('[data-fetch=gemini]').click();
   await page.evaluate(()=>window.receive({kind:'modelStatus',task:'gemini',token:contextToken.token,busy:false,models:['example-a','example-a','example-b'],text:'test'}));
   await geminiMenu.waitFor({state:'visible'});
   assert.equal(await page.locator('#gemini select').count(),0);
   assert.match(await page.locator('#modelFeedback [role=status]').textContent(),/2 个模型/);
   assert.equal(await model.inputValue(),'my-custom-model');
   assert.deepEqual(await geminiMenu.locator('[role=option]').allTextContents(),['example-a','example-b']);
   await page.keyboard.press('ArrowDown');
   await page.keyboard.press('Enter');
   assert.deepEqual(await page.evaluate(()=>[cfg.geminiModel,cfg.geminiKey]),['example-a',null]);
   await page.locator('select[data-key=service]').selectOption('custom');
   await page.locator('[data-section=models]').click();
   await page.locator('select[data-key=asr]').selectOption('speech');
   await page.evaluate(()=>{cfg.speechKey=null;refresh()});
   await page.locator('[data-key=speechEndpoint]').fill('http://127.0.0.1:8001/v1');
   assert.equal(await page.evaluate(()=>cfg.speechKey),'');
   await page.locator('[data-fetch=speech]').click();
   await page.evaluate(()=>window.receive({kind:'modelStatus',task:'speech',token:contextToken.token,busy:false,models:['test-asr'],text:'test'}));
   await page.locator('#speechModelsMenu [role=option]').click();
   assert.equal(await page.evaluate(()=>cfg.speechModel),'test-asr');
   await page.locator('select[data-key=asr]').selectOption('local');
   await page.locator('[data-key=mode]').selectOption('large-v3');
   assert.match(await page.locator('#localState').innerText(),/待下载/);
   await page.locator('#start').click();
   assert.match(await page.locator('#message').innerText(),/下载/);
   await page.locator('[data-key=mode]').selectOption('tiny');
   await page.locator('#asrDetails summary').click();
   await setSlider('threads',4);
   assert.equal(await page.evaluate(()=>cfg.threads),4);
   await page.locator('#resetAsr').click();
   assert.equal(await page.evaluate(()=>cfg.threads),0);
   await page.evaluate(()=>window.receive({kind:'profileLoaded',config:{service:'pack',asr:'local',mode:'folder',packFrom:'ja',packTo:'en'}}));
   assert.deepEqual(await page.evaluate(()=>[cfg.mode,cfg.from,cfg.to]),['folder','ja','en']);
   await page.evaluate(()=>window.receive({kind:'profileLoaded',config:{service:'local',asr:'local',mode:'tiny',from:'en',to:'zh'}}));
   await page.locator('[data-section=performance]').click();
   await page.locator('#recommend').click();
   assert.deepEqual(await page.evaluate(()=>[cfg.mode,cfg.accelerator]),['tiny.en','cpu']);
   await page.locator('#upgradeModel').click();
   await page.evaluate(()=>window.receive({kind:'modelStatus',task:'prepare',token:contextToken.token,busy:false,error:true,text:'test'}));
   assert.equal(await page.evaluate(()=>cfg.mode),'tiny.en');
   await page.locator('#upgradeModel').click();
   await page.evaluate(()=>window.receive({kind:'modelStatus',task:'prepare',token:contextToken.token,busy:false,error:false,text:'test'}));
   assert.equal(await page.evaluate(()=>cfg.mode),'small');
   await page.evaluate(()=>{inventory.small.ready=true;cfg.from='ja';describeHardware()});
   await page.locator('#recommend').click();
   assert.deepEqual(await page.evaluate(()=>[cfg.mode,cfg.accelerator]),['small','cuda']);
   await page.evaluate(()=>{machine.gpu.available=false;machine.gpu.missing=['cublas64_12.dll'];machine.gpu.downloadBytes=563660944;refresh()});
   await page.locator('#installGPU').click();
   assert.equal(await page.evaluate(()=>contextToken.task),'gpuInstall');
   assert.ok(await page.locator('#start').isDisabled());
   await page.evaluate(()=>window.receive({kind:'modelStatus',task:'gpuInstall',busy:true,text:'下载 cuBLAS · 38%'}));
   assert.equal(await page.locator('#modelFeedback progress').getAttribute('value'),'38');
   await page.evaluate(()=>window.receive({kind:'modelStatus',task:'gpuInstall',busy:false,text:'安装结束'}));
   assert.ok(await page.locator('#start').isEnabled());
   await page.evaluate(()=>{machine.gpu.available=true;machine.gpu.missing=[];refresh()});
   assert.ok(await page.locator('#installGPU').isHidden());
   assert.ok(await page.locator('#gpuQuant').isVisible());
   await page.locator('#gpuQuant').click();
   assert.equal(await page.evaluate(()=>cfg.gpuInt8),true);
   await page.locator('[data-section=audio]').click();
   await page.locator('[data-key=micDevice]').selectOption('b'.repeat(64));
   assert.equal(await page.evaluate(()=>cfg.micDevice),'b'.repeat(64));
   await page.locator('[data-section=dictionary]').click();
   await page.locator('#terms').fill('bad line');
   assert.equal(await page.locator('#terms').getAttribute('aria-invalid'),'true');
   await page.locator('#terms').fill('foo=术语');
   assert.equal(await page.locator('#terms').getAttribute('aria-invalid'),'false');
   await page.locator('[data-section=general]').click();
   await page.locator('[data-bool=tray]').click();
   assert.equal(await page.evaluate(()=>cfg.tray),false);
   await page.locator('[data-tab=main]').click();
   await page.locator('[data-choice=source] [data-val=url]').click();
   await page.locator('[data-key=url]').fill('invalid');
   await page.locator('#start').click();
   assert.match(await page.locator('#message').innerText(),/网址/);
   await page.locator('[data-tab=records]').click();
   await page.evaluate(()=>{window.receive({kind:'caption',a:'Good morning',b:'早上好',start:5000,end:6500})});
   await page.locator('#search').fill('早上');
   assert.equal(await page.locator('#transcript article').count(),1);
   await page.locator('#logs').click();
   assert.ok(await page.locator('#logDrawer').isVisible());
   await page.evaluate(()=>window.receive({kind:'logs',lines:['2026-12-19 10:22:36.101  INFO   启动','10:22:37.032  WARN  网络中断','10:22:39.000  DEBUG  <b>文字</b>','10:22:40.011  ERROR  设备超时']}));
   assert.equal(await page.locator('#logText b').count(),0);
   await page.locator('[data-level=ERROR]').click();
   assert.equal(await page.locator('.logRow').count(),1);
   await page.locator('#logQuery').fill('网络');
   assert.ok(await page.locator('#noLogs').isVisible());
   await page.locator('[data-level=ALL]').click();
   assert.equal(await page.locator('.logRow').count(),1);
   await page.locator('#logQuery').fill('');
   await page.locator('#expandLog').click();
   assert.ok(await page.locator('#logDrawer.expanded').isVisible());
   await page.evaluate(()=>{for(let i=0;i<320;i++)window.receive({kind:'log',line:'10:22:41.001  INFO   行'+i})});
   assert.equal(await page.locator('.logRow').count(),300);
   await page.locator('#followLog').click();
   await page.evaluate(()=>{output.scrollTop=0;window.receive({kind:'log',line:'10:22:42.001  DEBUG  更新'})});
   assert.equal(await page.evaluate(()=>output.scrollTop),0);
   await page.locator('#followLog').click();
   assert.ok(await page.evaluate(()=>output.scrollTop>0));

   // A long list used to push the footer outside the viewport just above
   // 530 px, while shorter windows could not toggle the expanded pane.
   await page.locator('#expandLog').click();
   for(const [width,height] of [[320,360],[375,480],[760,529],[760,530],[760,531],[810,740],[980,910]]){
    await page.setViewportSize({width,height});
    for(const expanded of [false,true]){
     if(expanded)await page.locator('#expandLog').click();
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
     const dimensions=await page.evaluate(()=>{
      const main=document.querySelector('main'),footer=document.querySelector('footer');
      return [!!main.offsetHeight,footer.getBoundingClientRect().bottom-innerHeight,
              output.clientHeight,output.scrollHeight-output.clientHeight-output.scrollTop,
              document.body.scrollHeight-innerHeight,follow]
     });
     assert.equal(dimensions[0],!expanded);
     assert.ok(Math.abs(dimensions[1])<=1&&dimensions[2]>32&&Math.abs(dimensions[3])<=1&&dimensions[4]<=1&&dimensions[5],
               JSON.stringify({scale,width,height,expanded,dimensions}));
     if(expanded)await page.locator('#expandLog').click()
    }
   }
   await page.setViewportSize({width:810,height:740});
   await page.keyboard.press('Escape');
   assert.ok(await page.locator('#logDrawer').isHidden());
   await page.locator('[data-tab=style]').click();
   await page.locator('[data-key=motion]').selectOption('wipe');
   await page.locator('#replayMotion').click();
   assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.lineA')).animationName),'none');
   await page.emulateMedia({reducedMotion:'no-preference'});
   for(const [mode,name] of [['fade','caption-in'],['wipe','caption-wipe'],['off','none']]){
     await page.locator('[data-key=motion]').selectOption(mode);
     await page.locator('#replayMotion').click();
     assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.lineA')).animationName),name)
   }

   // On small screens the transition from no scrollbar to a classic scrollbar
   // must not reflow the control, even at the old bottom of the page.
   await page.setViewportSize({width:360,height:560});
   await page.evaluate(()=>{
     chooseTab('engine');section('audio');
     document.querySelector('#streamOptions').open=false;
   });
   const summary=page.locator('#streamOptions summary');
   const before=await summary.boundingBox();
   await summary.click();
   const opened=await summary.boundingBox();
   assert.ok(Math.abs(before.width-opened.width)<=1&&Math.abs(before.x-opened.x)<=1);
   await summary.evaluate(el=>el.scrollIntoView({block:'center'}));
   const anchored=await summary.boundingBox();
   await summary.click();
   const closed=await summary.boundingBox();
   assert.ok(Math.abs(anchored.y-closed.y)<=1);
   await page.evaluate(()=>document.querySelector('main').scrollTop=0);
   await page.waitForFunction(()=>!document.querySelector('#settingsContent').style.minHeight);
   await page.close();
  }
 }finally{await browser.close()}
 fs.writeFileSync(out+'/result.json',JSON.stringify({views,errors},null,2));
 console.log('Combinations:',views.length, 'errors:',errors.length, JSON.stringify(errors.slice(0,10)));
 assert.equal(errors.length,0)
})().catch(e=>{console.error(e);process.exitCode=1})
