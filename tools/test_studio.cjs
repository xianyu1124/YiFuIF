// Offline WebView2 control and layout regressions. Run with Node, playwright-core and Edge.
const assert=require('node:assert/strict');
const {launch,html}=require('./panel_fixture.cjs');
async function checkModelRows(page,selector){
 // Both lists must stack even short models, with no ellipsis on long IDs.
 assert.ok(await page.locator(selector).evaluate(list=>{
  const models=[...list.querySelectorAll('.schemeModels')];
  return models.length>0 && list.scrollWidth<=list.clientWidth+1 && models.every(pair=>{
   const [speech,translation]=pair.querySelectorAll('bdi');
   const a=speech.getBoundingClientRect(),b=translation.getBoundingClientRect();
   return a.height>0 && b.top>=a.bottom && Math.abs(b.left-a.left)<1
  }) && [...list.querySelectorAll('.schemeInfo,.schemeName,.schemeModels,.schemeModels span,bdi')].every(el=>
   el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1)
 }),selector)
}
async function checkPanel(browser,width,height,scale,locale){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(5000);
 await page.route('**/*',r=>r.abort());
 await page.setContent(html);
 await page.evaluate(uiLanguage=>{
  window.sent=[];window.ipc={postMessage:s=>sent.push(JSON.parse(s))};
  receive({kind:'init',config:{uiLanguage,from:'ja',to:'zh',onboarded:true},show:false,
   state:{running:false,text:'就绪'},active:null,latest:null,recent:[],tab:'main'});
  finishBoot(true)
 },locale);
 if(width>=928){
  const initial=await page.evaluate(()=>({...cfg}));
  await page.evaluate(()=>{
   Object.assign(cfg,{pairs:5,sizeA:20,sizeB:20,alignA:'left',alignB:'left',
    boldA:true,boldB:true,showLatency:true,autoWidth:true,anchored:true,anchorX:500,anchorY:500});
   refresh()
  });
  for(const key of ['main','style']){
   await page.click('[data-tab='+key+']');
   const layout=await page.evaluate(()=>{
    const box=$('#sample');
    return [all('#sample .captionPair:not([hidden])').length,box.scrollHeight<=box.clientHeight+1,
     box.scrollWidth<=box.clientWidth+1,$('#previewPages').hidden,
     all('#sample .captionPair').every(r=>r.querySelector('.lineA')&&r.querySelector('.lineB')&&r.querySelector('.latencyValue'))]
   });
   assert.deepEqual(layout,[5,true,true,true,true])
  }
  await page.evaluate(()=>{chooseTab('main');cfg.pairs=10;refresh()});
  const groups=new Set();
  for(let i=0;i<10;i++){
   const batch=await page.evaluate(()=>all('#sample .captionPair').flatMap((row,index)=>row.hidden?[]:[index]));
   assert.ok(batch.length);
   for(const index of batch){assert.ok(!groups.has(index));groups.add(index)}
   if(await page.isDisabled('#prevPreview'))break;
   await page.click('#prevPreview')
  }
  assert.equal(groups.size,10);
  assert.equal(await page.evaluate(()=>cfg.pairs),10);
  await page.evaluate(c=>{Object.assign(cfg,c);refresh()},initial);
  assert.ok(await page.isHidden('#previewPages'));
  assert.equal(await page.locator('#homeOverlay').count(),0);
  assert.equal(await page.locator('#translationModel').inputValue(),'opus');
  await page.selectOption('#translationModel','nllb');
  assert.deepEqual(await page.evaluate(()=>[cfg.jaZhModel,$('#directSelect').value]),['nllb','nllb']);
  await page.selectOption('#translationModel','opus');
  await page.selectOption('#serviceQuick','gpt');
  await page.selectOption('#translationModel','gpt-4.1-mini');
  assert.deepEqual(await page.evaluate(()=>[cfg.gptModel,modelInput('gptModel').value,sent.filter(m=>m.kind==='config').at(-1).config.gptModel]),
   ['gpt-4.1-mini','gpt-4.1-mini','gpt-4.1-mini']);
  await page.evaluate(()=>modelMenus.get('gpt').update(['new-model','other-model']));
  await page.selectOption('#translationModel','new-model');
  assert.equal(await page.evaluate(()=>cfg.gptModel),'new-model');
  await page.click('#serviceSetup');
  assert.equal(await page.isVisible('#services'),true);
  await page.click('[data-tab=main]');
  await page.selectOption('#serviceQuick','off');
  assert.ok(await page.isDisabled('#translationModel'));
  await page.selectOption('#serviceQuick','local');
  await page.click('[data-tab=style]');
  for(const key of ['pin','passThrough','snap','showLatency']){
   const target=page.locator('#overlayQuick [data-bool='+key+']');
   const before=await target.getAttribute('aria-pressed');
   await target.click();
   assert.notEqual(await target.getAttribute('aria-pressed'),before);
   await target.click();
   assert.equal(await target.getAttribute('aria-pressed'),before)
  }
  await page.evaluate(()=>{receive({kind:'pin',pin:false});receive({kind:'passThrough',enabled:true})});
  assert.equal(await page.getAttribute('#overlayQuick [data-bool=pin]','aria-pressed'),'false');
  assert.equal(await page.getAttribute('#overlayQuick [data-bool=passThrough]','aria-pressed'),'true');
  await page.evaluate(()=>{receive({kind:'pin',pin:true});receive({kind:'passThrough',enabled:false})});
  await page.click('[data-tab=main]');
  const geometry=await page.evaluate(()=>{
   Object.assign(cfg,{sizeA:18,sizeB:32,cornerRadius:19,pairs:2,autoWidth:false,width:820});
   refresh();$('#fitPreview').click();
   const box=$('#sample'),s=$('#scene').getBoundingClientRect(),r=box.getBoundingClientRect();
   const k=r.width/820,style=getComputedStyle(box);
   return [parseFloat(style.borderRadius),parseFloat(style.paddingTop),parseFloat(style.rowGap),
    ...['A','B'].flatMap(x=>{const line=getComputedStyle(box.querySelector('.line'+x));return [parseFloat(line.fontSize),parseFloat(line.lineHeight)]}),
    Math.abs(r.height-box.offsetHeight*k)<.1,r.width<=s.width,r.height<=s.height]
  });
  assert.deepEqual(geometry,[19,14,12,18,27,32,48,true,true,true]);
  await page.fill('#previewScale','90');
  await page.press('#previewScale','Enter');
  assert.equal(await page.evaluate(()=>cfg.previewZoom),90);
  await page.click('#zoomIn');
  await page.hover('#scene');
  await page.mouse.wheel(0,-100);
  await page.waitForFunction(()=>cfg.previewZoom===100);
  await page.evaluate(()=>{
   const input=modelInput('sizeA');
   input.value=34;
   for(const event of ['input','change'])input.dispatchEvent(new Event(event,{bubbles:true}))
  });
  assert.deepEqual(await page.evaluate(()=>[cfg.previewZoom,$('#previewScale').value,parseFloat($('#sample').dataset.scale),cfg.sizeA]),[100,'100',1,34]);
  await page.click('#zoomOut');
  assert.equal(await page.evaluate(()=>cfg.previewZoom),95);
  if(width>=1000){
   await page.evaluate(()=>{Object.assign(cfg,{pairs:5,width:1200});refresh()});
   await page.fill('#previewScale','150');
   await page.press('#previewScale','Enter');
   await page.waitForFunction(()=>$('#previewViewport').scrollTop>50);
   const position=()=>page.evaluate(()=>[$('#previewViewport').scrollTop,cfg.anchorX,cfg.anchorY,cfg.previewZoom]);
   const before=await position();
   const view=await page.locator('#previewViewport').boundingBox();
   await page.mouse.move(view.x+view.width/2,view.y+view.height/2);
   await page.mouse.down();
   await page.mouse.move(view.x+view.width/2,view.y+view.height/2+50,{steps:8});
   await page.mouse.up();
   const after=await position();
   assert.ok(after[0]<before[0]);
   assert.deepEqual(after.slice(1),before.slice(1))
  }
  await page.click('#fitPreview');
  assert.ok(await page.evaluate(()=>{const v=$('#previewViewport');return v.scrollHeight<=v.clientHeight+1&&v.scrollWidth<=v.clientWidth+1}));
  await page.evaluate(c=>{Object.assign(cfg,c);refresh()},initial)
 }
 if(width>=1000){
  assert.ok(await page.evaluate(()=>sent.some(m=>m.kind==='scene'&&m.name==='lake')));
  await page.selectOption('#homeAsr','native');
  await page.selectOption('#homeModel','small');
  await page.selectOption('#serviceQuick','ollama');
  await page.selectOption('#translationModel','gemma3:4b');
  assert.deepEqual(await page.evaluate(()=>[cfg.asr,cfg.whisperModel,cfg.service]),['native','small','ollama']);
  await page.click('#homeSave');
  await page.fill('#homeName','Test');
  await page.click('#homeConfirm');
  assert.ok(await page.evaluate(()=>sent.some(m=>m.kind==='profile'&&m.action==='save'&&m.name==='Test'&&m.config.service==='ollama'&&m.config.ollamaModel==='gemma3:4b'&&m.config.whisperModel==='small')));
  await page.evaluate(()=>receive({kind:'profileNames',names:['Test','Live','Long','Custom'],models:{
   Test:{asr:'native',whisperModel:'small',service:'ollama',ollamaModel:'gemma3:4b'},
   Live:{asr:'local',mode:'base',service:'local',from:'ja',to:'zh',jaZhModel:'m2m'},
   Long:{asr:'local',mode:'turbo',service:'gemini',geminiModel:'gemini-2.5-flash-lite'},
   Custom:{asr:'hf',hfModel:'x'.repeat(150),service:'custom',customModel:'y'.repeat(140)}
  },fields:['service'],matched:'Test'}));
  for(const id of ['homeProfile','homeModel','translationModel','homeSave','homeUpdate']){
   assert.ok(await page.isVisible('#profileBlock #'+id))
  }
  await page.click('#homeProfile');
  assert.deepEqual(await page.locator('#choiceOptions .schemeModels bdi').allTextContents(),
   ['Whisper · small','gemma3:4b','Faster-Whisper Base','M2M100 418M','Faster-Whisper Large v3 Turbo','gemini-2.5-flash-lite','x'.repeat(150),'y'.repeat(140)]);
  await checkModelRows(page,'#choiceOptions');
  assert.equal(await page.evaluate(()=>sent.some(m=>m.kind==='profile'&&m.action==='load')),false);
  await page.fill('#choiceInline','M2M100');
  assert.equal(await page.locator('#choiceOptions [role=option]').count(),1);
  await page.press('#choiceInline','Escape');
  assert.equal(await page.inputValue('#homeProfile'),'Test');
  await page.click('#manageHome');
  await checkModelRows(page,'#schemeRows');
  await page.click('#managerDone');
  await page.selectOption('#serviceQuick','off');
  await page.selectOption('#homeAsr','local');
  assert.equal(await page.inputValue('#homeProfile'),'Test');
  assert.ok(await page.locator('#homeUpdate').evaluate(el=>el.classList.contains('hasChanges')));
  assert.equal(await page.evaluate(()=>$('#homeProfile').selectedOptions[0].textContent),'Test');
  assert.ok(await page.isVisible('#profileStatus'));
  await page.click('#homeUpdate');
  assert.ok(await page.evaluate(()=>sent.some(m=>m.kind==='profile'&&m.action==='update'&&m.name==='Test'&&m.config.asr==='local'&&m.config.service==='off')));
  await page.selectOption('#homeProfile','');
  await page.click('#homeProfile');
  await page.locator('#choiceOptions [role=option]').filter({hasText:'gemma3:4b'}).click();
  assert.equal(await page.isVisible('#choiceSearch'),false);
  assert.ok(await page.evaluate(()=>sent.some(m=>m.kind==='profile'&&m.action==='load'&&m.name==='Test')));
  await page.evaluate(()=>receive({kind:'profileLoaded',name:'Test',config:{asr:'native',whisperModel:'small',service:'ollama',ollamaModel:'gemma3:4b'}}));
  assert.equal(await page.inputValue('#homeAsr'),'native');
  assert.ok(await page.isHidden('#profileStatus'));
  await page.evaluate(()=>{
   receive({kind:'active',config:{...cfg,asr:'local',mode:'base',service:'local',from:'ja',to:'zh',jaZhModel:'m2m'}});
   receive({kind:'state',running:true,text:'Running'})
  });
  assert.match(await page.innerText('#profileStatus'),/Faster-Whisper Base.*M2M100 418M/);
  assert.ok(await page.isVisible('#apply'));
  await page.evaluate(()=>receive({kind:'active',config:{...cfg}}));
  assert.ok(await page.isHidden('#profileStatus'));
  await page.evaluate(()=>{receive({kind:'state',running:false,text:'Ready'});receive({kind:'active',config:null})});
  assert.equal(await page.inputValue('#homeModel'),'small');
  assert.equal(await page.inputValue('#translationModel'),'gemma3:4b');
  assert.equal(await page.inputValue('#homeProfile'),'Test');
  assert.equal(await page.inputValue('#serviceQuick'),'ollama');
  assert.equal(await page.locator('#serviceQuick option').count(),7);
  for(const id of ['findQuick','sceneLabel','modeHint','useEngine'])assert.equal(await page.isVisible('#'+id),false);
  const heights=await page.evaluate(()=>['#homeProfile','#homeAsr','#homeModel','#serviceQuick','#translationModel','#homeSave'].map(s=>$(s).offsetHeight));
  assert.equal(new Set(heights).size,1);
  await page.evaluate(()=>{chooseTab('engine');section('models');$('#asrDetails').open=true});
  await page.click('#saveAsrPreset');
  await page.fill('#asrPresetName','直播专用');
  await page.click('#confirmAsrPreset');
  const saved=await page.evaluate(()=>sent.find(m=>m.kind==='profile'&&m.action==='saveAsr'));
  assert.deepEqual([saved.name,saved.config.asrPresets[0].name,saved.config.whisperModel,saved.config.ollamaModel],
   ['直播专用','直播专用','small','gemma3:4b']);
  await page.evaluate(()=>{
   window.savedModels={
    Test:{asr:'local',mode:'small',service:'local',from:'ja',to:'zh',jaZhModel:'nllb',zhJaModel:'opus'},
    '直播专用':{asr:'native',whisperModel:'small',service:'ollama',ollamaModel:'gemma3:4b'}
   };
   receive({kind:'profileNames',names:['Test','直播专用'],models:savedModels,linked:['直播专用'],matched:'直播专用',fields:['service','whisperModel','ollamaModel']})
  });
  assert.equal(await page.inputValue('#homeProfile'),'直播专用');
  await page.selectOption('#asrPresetSelect','');
  await page.selectOption('#asrPresetSelect','直播专用');
  assert.ok(await page.evaluate(()=>sent.some(m=>m.kind==='profile'&&m.action==='load'&&m.name==='直播专用')));
  await page.evaluate(()=>receive({kind:'profileLoaded',name:'直播专用',linked:true,config:{asr:'native',whisperModel:'small',service:'ollama',ollamaModel:'gemma3:4b'}}));
  assert.equal(await page.evaluate(()=>cfg.activeAsrPreset),'直播专用');
  const loads=()=>page.evaluate(()=>sent.filter(m=>m.action==='load').length);
  const count=await loads();
  await page.click('#manageProfiles');
  const displayed=()=>page.locator('#schemeRows .schemeModels bdi').allTextContents();
  assert.deepEqual(await displayed(),['Faster-Whisper Small','NLLB 600M','Whisper · small','gemma3:4b']);
  assert.equal(await loads(),count);
  await page.locator('.schemeRow').last().locator('.chevronUp').click();
  assert.ok(await page.evaluate(()=>sent.some(m=>m.action==='move'&&m.name==='直播专用'&&m.index===0)));
  await page.evaluate(()=>receive({kind:'profileNames',names:['直播专用','Test'],models:savedModels,linked:['直播专用'],change:{action:'move',previous:'直播专用',name:'直播专用',linked:true}}));
  assert.deepEqual(await displayed(),['Whisper · small','gemma3:4b','Faster-Whisper Small','NLLB 600M']);
  await page.locator('.schemeRow').first().locator('.editName').click();
  await page.fill('#schemeRows input','Test');
  await page.press('#schemeRows input','Enter');
  assert.ok(await page.innerText('#managerStatus'));
  await page.fill('#schemeRows input','Live');
  await page.press('#schemeRows input','Enter');
  assert.ok(await page.evaluate(()=>sent.some(m=>m.action==='rename'&&m.name==='直播专用'&&m.newName==='Live')));
  await page.evaluate(()=>receive({kind:'profileNames',names:['Live','Test'],models:{Live:savedModels['直播专用'],Test:savedModels.Test},linked:['Live'],change:{action:'rename',previous:'直播专用',name:'Live',linked:true}}));
  assert.deepEqual(await displayed(),['Whisper · small','gemma3:4b','Faster-Whisper Small','NLLB 600M']);
  assert.deepEqual(await page.evaluate(()=>[cfg.activeAsrPreset,cfg.asrPresets[0].name,$('#homeProfile').value,$('#profileSelect').value]),['Live','Live','Live','Live']);
  await page.locator('.schemeRow').first().locator('.trash').click();
  await page.click('#confirmAction button[value=cancel]');
  assert.ok(await page.evaluate(()=>!sent.some(m=>m.action==='delete'&&m.name==='Live')));
  await page.locator('.schemeRow').first().locator('.trash').click();
  await page.click('#actionAccept');
  await page.waitForFunction(()=>sent.some(m=>m.action==='delete'&&m.name==='Live'));
  await page.evaluate(()=>receive({kind:'profileNames',names:['Test'],linked:[],change:{action:'delete',previous:'Live',name:'',linked:true}}));
  assert.deepEqual(await page.evaluate(()=>[cfg.activeAsrPreset,cfg.asrPresets.length,$('#homeProfile').value]),['',0,'']);
  await page.click('#managerDone');
 }
 await page.click('[data-tab=style]');
 const setRange=async(selector,value)=>{
  const range=page.locator(selector);
  await range.scrollIntoViewIfNeeded();
  const rect=await range.boundingBox();
  const [min,max,old]=await range.evaluate(el=>[+el.min,+el.max,el.valueAsNumber]);
  const x=v=>rect.x+9+(rect.width-18)*(v-min)/(max-min);
  const y=rect.y+rect.height/2;
  await page.mouse.move(x(old),y);
  await page.mouse.down();
  await page.mouse.move(x(value),y,{steps:8});
  await page.mouse.up();
  assert.equal(await range.inputValue(),String(value));
 };
 const drag=async(selector,dx,dy=0)=>{
  const {x,y,width,height}=await page.locator(selector).first().boundingBox();
  const sx=x+width/2,sy=y+height/2;
  await page.mouse.move(sx,sy);
  await page.mouse.down();
  await page.mouse.move(sx+dx,sy+dy,{steps:8});
  await page.mouse.up()
 };
 if(width>=1000){
  await drag('#bgOn span',-22);
  assert.equal(await page.evaluate(()=>cfg.opacity),0);
  await drag('#bgOn span',22);
  assert.equal(await page.evaluate(()=>cfg.opacity),32);
  const segment=await page.locator('[data-display=both]').boundingBox();
  await drag('[data-display=both]',segment.width*2);
  assert.deepEqual(await page.evaluate(()=>[cfg.translationOnly,!!$('#sample .lineA'),!!$('#sample .lineB')]),[true,false,true]);
  await page.click('[data-display=both]');
  await setRange('#radiusSet',22);
  assert.equal(await page.evaluate(()=>$('#sample').style.borderRadius),'22px');
  await page.click('#replayMotion');
  await page.click('[data-effect=wipe]');
  await setRange('#motionRange',820);
  assert.deepEqual(await page.evaluate(()=>[cfg.motion,cfg.motionMs,$('#sample').style.getPropertyValue('--duration')]),['wipe',820,'820ms']);
  assert.equal(await page.evaluate(()=>getComputedStyle($('#sample [data-motion=wipe]')).animationDuration),'0.82s');
  await page.click('[data-effect=off]');
  assert.ok(await page.isDisabled('#motionRange'));
  await page.click('#motionReset');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#motionPanel',{state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>[tab,cfg.motion,cfg.motionMs]),['style','fade',420]);
  const inks=await page.evaluate(()=>{
   const color=$('input[data-key=colorA]');
   for(const v of ['#345678','#123456','#298ef8','#bb4a55','#4b71a9','#983198','#bb4a55','#ffffff']){
    color.value=v;
    for(const event of ['input','change'])color.dispatchEvent(new Event(event,{bubbles:true}))
   }
   return cfg.recentInk
  });
  assert.deepEqual(inks,['#bb4a55','#983198','#4b71a9','#298ef8','#123456']);
  await page.click('[data-ink-key=colorB][data-ink="#123456"]');
  assert.deepEqual(await page.evaluate(()=>[cfg.colorB,cfg.recentInk[0],$('#anchorSet').childElementCount]),['#123456','#123456',9]);
  await page.click('[data-anchor="500"]');
  await page.evaluate(()=>Promise.all($('#sample').getAnimations().map(a=>a.finished.catch(()=>{}))));
  await drag('#sample',-80,-28);
  const config=await page.evaluate(()=>sent.filter(m=>m.kind==='config').at(-1).config);
  assert.ok(config.anchored&&config.anchorX<500&&config.anchorY<500);
  assert.equal(config.cornerRadius,22);
  await page.evaluate(()=>receive({kind:'overlayMoved'}));
  assert.equal(await page.evaluate(()=>cfg.anchored),false);
  for(const key of ['motion','width','pairs'])assert.ok(await page.isVisible('#windowSettings [data-key='+key+']'));
  for(const k of ['pin','passThrough','snap','showLatency'])assert.ok(await page.isVisible('#overlayQuick [data-bool='+k+']'));
  await page.click('#latency');
  await page.click('#saveStyle');
  assert.equal(await page.evaluate(()=>sent.at(-1).config.showLatency),true);
  const motion=await page.evaluate(()=>{
   const cursor=$('#navCursor'),start=cursor.style.transform;
   chooseTab('records');
   const enter=$('#records').getAnimations().find(a=>a.id==='panel-in');
   return [cursor.style.transform!==start,getComputedStyle(cursor).transitionProperty,enter?.effect.getTiming().duration]
  });
  assert.deepEqual(motion,[true,'transform',265]);
  await page.evaluate(()=>$('#records').getAnimations().forEach(a=>a.finish()));
  const geometry=()=>page.evaluate(()=>['#summaryPanel','#exportPanel','#transcript','main'].map(s=>{
   const n=$(s);return [n.offsetTop,n.offsetWidth,n.offsetHeight,n.scrollTop]
  }));
  const initial=await geometry();
  await page.click('#summaryPanel summary');
  await page.selectOption('#summaryStyle','meeting');
  assert.deepEqual(await geometry(),initial);
  await page.click('#exportPanel summary');
  await page.waitForSelector('#summaryStyle',{state:'hidden'});
  assert.deepEqual(await geometry(),initial);
  await page.keyboard.press('Escape');
  assert.deepEqual(await page.evaluate(()=>[tab,$('#exportPanel').open]),['records',false]);
  await page.click('[data-tab=style]');
  await page.click('[data-tab=engine]');
  await page.evaluate(()=>section('general'));
  await page.click('[data-bool=lessMotion]');
  assert.equal(await page.evaluate(()=>studio.reduced()),true);
  await page.click('#finishSettings');
  assert.equal(await page.evaluate(()=>tab),'style');
 }
 await page.evaluate(()=>{chooseTab('engine');section('assets')});
 assert.equal(await page.locator('#assetDeck details[open]').count(),0);
 if(width>=928){
  await page.evaluate(()=>{
   const ready={ready:true,size:80000000,bytes:80000000,managed:true};
   receive({kind:'modelScan',cache:'models',free:1e10,items:{tiny:ready,small:ready,base:{ready:false}},
    translations:{'ja-zh':ready,m2m:ready,'en-zh':{ready:false}}})
  });
  const columns=()=>page.evaluate(()=>[$('main').clientWidth,$('#settingsContent').clientWidth,$('#assetDeck').offsetLeft]);
  const before=await columns();
  await page.click('#downloadedModels summary');
  await page.waitForSelector('#downloadedLists button');
  assert.equal(await page.locator('#downloadedLists button').count(),4);
  await page.click('#downloadedLists [data-model=small]');
  assert.equal(await page.inputValue('#speechManageSelect'),'small');
  await page.click('#downloadedLists [data-model=m2m]');
  assert.equal(await page.inputValue('#pairManageSelect'),'m2m');
  assert.deepEqual(await columns(),before);
  await page.evaluate(()=>{
   Object.assign(cfg,{asr:'local',mode:'tiny',multiSpeaker:false});refresh();section('performance');
   machine={gpu:{vendor:'amd',state:'cpu',amd:{name:'Radeon',state:'unsupported'},vulkan:{card:{name:'Radeon',vendor:4098},state:'missing'}}};
   gpuStatus()
  });
  const amd='[data-choice=accelerator] [data-val=amd]';
  assert.ok(await page.isVisible(amd)&&await page.isDisabled(amd));
  assert.match(await page.innerText('#amdSupportNote'),/Radeon.*ROCm.*Vulkan/);
  await page.evaluate(()=>{machine.gpu.amd.state='missing';gpuStatus()});
  assert.ok(await page.isEnabled(amd))
 }
 await page.evaluate(()=>{
  streamState={deno:'test',ejs:'test',bundled:false,external:false,current:'1',latest:'2',available:true};
  section('streams')
 });
 assert.equal(await page.isVisible('[data-stream=streamRemove]'),false);
 await page.click('#streamComponents summary');
 assert.ok(await page.isEnabled('[data-stream=streamUpdate]'));
 await page.click('[data-stream=streamRemove]');
 assert.equal(await page.evaluate(()=>document.activeElement.value),'cancel');
 await page.keyboard.press('Escape');
 assert.ok(await page.isHidden('#confirmAction'));
 assert.equal(await page.evaluate(()=>sent.filter(m=>m.task==='streamRemove').length),0);
 await page.click('[data-stream=streamRemove]');
 await page.click('#actionAccept');
 await page.waitForFunction(()=>sent.some(m=>m.task==='streamRemove'));
 assert.equal(await page.evaluate(()=>sent.filter(m=>m.task==='streamRemove').length),1);
 await page.evaluate(()=>receive({kind:'modelStatus',busy:false,task:'streamRemove',cancelled:true}));
 await page.evaluate(()=>receive({kind:'askClose'}));
 assert.equal(await page.evaluate(()=>document.activeElement.value),'minimize');
 await page.click('#closeApp [value=cancel]');
 assert.ok(await page.evaluate(()=>!sent.some(m=>['quit','minimize'].includes(m.kind))));
 await page.evaluate(()=>{chooseTab('engine');section('push')});
 for(const [field,id] of [['obsEnabled','obsFields'],['sendDiscord','discordFields'],['sendTelegram','telegramFields'],['sendCq','cqFields']]){
  const button='#push .foldButton[aria-controls='+id+']',toggle='#push [data-bool='+field+']';
  assert.equal(await page.isVisible('#'+id),false);
  await page.click(button);
  assert.deepEqual(await page.evaluate(([id,key])=>[$('#'+id).hidden,!!cfg[key]],[id,field]),[false,false]);
  await page.click(button);
  await page.click(toggle);
  assert.deepEqual(await page.evaluate(([id,key])=>[$('#'+id).hidden,!!cfg[key]],[id,field]),[true,true]);
  await page.click(toggle);
 }
 await page.evaluate(()=>revealDetails(modelInput('discordHook')));
 assert.ok(await page.isVisible('#discordFields'));
 await page.evaluate(()=>section('network'));
 for(const mode of ['system','manual','direct','manual','system']){
  await page.click('[data-choice=proxyMode] [data-val='+mode+']');
  assert.equal(await page.isVisible('#proxyRow'),mode==='manual')
 }
 const overflow=await page.evaluate(()=>{
  const issues=[];
  for(const key of ['main','style','records',...all('[data-section]').map(b=>b.dataset.section)]){
   if(['main','style','records'].includes(key))chooseTab(key);
   else {chooseTab('engine');section(key)}
   $('.tab:not([hidden])').getAnimations().filter(a=>a.id==='panel-in').forEach(a=>a.finish());
   for(const el of all('header,footer,main,.tab:not([hidden]),#settingsContent,.settingsPage:not([hidden]),#styleTextCard,#styleOverlayCard,#stageActions,.sessionSheet,.listeningDesk,.studioColors,#types')){
    if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)issues.push([key,el.id||el.className||el.tagName])
   }
  }
  return issues
 });
 assert.deepEqual(overflow,[]);
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(locale,width,scale,'OK')
}
(async()=>{
 const browser=await launch();
 try{
  for(const settings of [[1240,808,1,'zh'],[928,650,1.25,'zh'],[980,724,1.25,'zh'],[800,650,1.5,'en'],[720,580,2,'ja']]){
   await checkPanel(browser,...settings)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
