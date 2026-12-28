/* Headless regression for the embedded panel. Run with playwright-core and Edge. */
const assert=require('node:assert/strict'),path=require('node:path');
const {html,launch}=require('./panel_fixture.cjs');
(async()=>{
 const browser=await launch();
 try{
  for(const [language,width,title] of [['zh',810,'多人实时识别'],['ja',375,'リアルタイム話者識別'],['en',430,'Live speaker labels']]){
   const page=await browser.newPage({viewport:{width,height:780},reducedMotion:'reduce'});
   page.setDefaultTimeout(4500);
   const errors=[];
   page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
   await page.route('**/*',r=>r.abort());
   await page.setContent(html);
   await page.evaluate(lang=>{
    window.receive({kind:'init',config:{from:'ja',to:'zh',asr:'local',service:'off',mode:'small',uiLanguage:lang,
     reuseLocal:false,onboarded:true},tab:'engine',state:{running:false,text:'就绪'}});
    window.scan=(ready,masked=false,trelis=false,runtime=true)=>receive({kind:'modelScan',reuseLocal:false,items:{small:{size:480000000,ready:true},
     trelis:{size:2932103078,ready:trelis,managed:trelis,runtime},
     nemotron35:{size:682215471,ready:masked,managed:masked},
     tiny:{size:75000000,ready:true},nemotron3:{size:105564094,ready,managed:ready}},cache:'models',free:1e10});
    scan(false);section('models');
    window.sent=[];window.ipc={postMessage:msg=>window.sent.push(JSON.parse(msg))};
   },language);
   const toggle=page.locator('[data-bool=multiSpeaker]');
   assert.equal((await toggle.locator('strong').innerText()).trim(),title);
   assert.ok(await toggle.locator('em').isVisible());
   assert.match(await page.innerText('#speakerHelp'),/GPU/);
   assert.equal(await toggle.getAttribute('aria-pressed'),'false');
   assert.equal(await page.locator('#speakerSetup').isVisible(),false);
   await toggle.press('Space');
   assert.equal(await toggle.getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#speakerSetup').isVisible(),true);
   assert.equal(await page.locator('#localModeSelect option[value=nemotron3]').count(),0);
   assert.equal(await page.evaluate(()=>validate()),false);
   await page.locator('#prepareSpeaker').click();
   const events=await page.evaluate(()=>sent.map(({kind,task,mode})=>({kind,task,mode})));
   assert(events.some(m=>m.kind==='modelTask'&&m.task==='downloadModel'&&m.mode==='nemotron3'),JSON.stringify(events));
   assert(await page.locator('#prepareSpeaker').isDisabled());
   await page.evaluate(()=>{
    receive({kind:'modelStatus',task:'downloadModel',busy:false,text:'Nemotron 3 说话人模型已就绪'});
    scan(true);section('models')
   });
   assert.equal(await page.evaluate(()=>cfg.mode==='small'&&cfg.multiSpeaker&&validate()),true);
   assert.equal(await page.evaluate(()=>rowNode({a:'原文',b:'译文',speaker:'C+',start:0,end:800}).querySelector('.speakerPill').textContent),'C+');
   assert.equal(await page.evaluate(()=>speakerLabel('I')),'');
   assert(await page.locator('#errorToast').isHidden());
   const mask=page.locator('[data-bool=maskedAsr]');
   await mask.press('Space');
   assert.equal(await mask.getAttribute('aria-pressed'),'true');
   assert(await page.locator('#whisperChoice').isHidden());
   assert(await page.locator('#maskedSetup').isVisible());
   assert.equal(await page.evaluate(()=>validate()),false);
   await page.locator('#prepareMasked').click();
   assert(await page.evaluate(()=>sent.some(e=>e.kind==='modelTask'&&e.mode==='nemotron35')));
   await page.evaluate(()=>{
    receive({kind:'modelStatus',task:'downloadModel',busy:false,text:'Nemotron 3.5 ASR 已就绪'});
    scan(true,true);section('models')
   });
   assert.equal(await page.evaluate(()=>cfg.mode==='small'&&maskedMode(cfg)&&validate()),true);
   assert.equal(await page.locator('#localModeSelect option[value=nemotron35]').count(),0);
   assert.equal(await page.evaluate(()=>asrLabel(cfg)),'Nemotron 3.5 ASR');
   const separator=page.locator('[data-bool=separateOverlap]');
   await page.evaluate(()=>{cfg.accelerator='cuda';refresh()});
   await separator.press('Space');
   assert.equal(await mask.getAttribute('aria-pressed'),'false');
   assert(await page.locator('#whisperChoice').isVisible());
   assert(await page.locator('#trelisSetup').isVisible());
   assert.equal(await page.evaluate(()=>validate()),false);
   await page.locator('#prepareTrelis').click();
   assert(await page.evaluate(()=>sent.some(e=>e.kind==='modelTask'&&e.mode==='trelis')));
   await page.evaluate(()=>{
    receive({kind:'modelStatus',task:'downloadModel',busy:false,text:'Trelis'});
    scan(true,true,true,false);section('models')
   });
   assert(await page.locator('#trelisRuntime').isVisible());
   assert.equal(await page.evaluate(()=>validate()),false);
   await page.evaluate(()=>{scan(true,true,true);section('models');clearErrorToast(true)});
   assert.equal(await page.evaluate(()=>cfg.mode==='small'&&trelisMode(cfg)&&validate()),true);
   assert.equal(await page.locator('#localModeSelect option[value=trelis]').count(),0);
   const cascade=page.locator('[data-bool=multiStage]');
   assert(await cascade.isHidden());
   const rediar=page.locator('[data-bool=secondDiarization]');
   assert(await rediar.isHidden());
   for(const flag of ['voiceReference','targetSpeaker','multiStage','secondDiarization','trackQuality']){
    const control=page.locator('[data-bool='+flag+']');
    assert(await control.isVisible());
    assert.equal(await control.getAttribute('aria-pressed'),'false');
    await control.press('Space');
    assert.equal(await control.getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(k=>cfg[k]&&trelisMode(cfg)&&validate(),flag),true);
   }
   assert(await page.locator('#cascadeHelp').isVisible());
   assert(await page.locator('#rediarHelp').isVisible());
   await cascade.press('Space');
   assert(await rediar.isHidden());
   await cascade.press('Space');
   assert.equal(await rediar.getAttribute('aria-pressed'),'true');
   const target=page.locator('[data-bool=targetSpeaker]');
   await target.press('Space');
   assert(await cascade.isHidden());
   assert(await rediar.isHidden());
   await target.press('Space');
   assert.equal(await cascade.getAttribute('aria-pressed'),'true');
   assert.equal(await page.evaluate(()=>{inventory.trelis.targetSpeaker=false;return validate()}),false);
   await page.evaluate(()=>{inventory.trelis.targetSpeaker=true;clearErrorToast(true)});
   assert.equal(await page.evaluate(()=>validate()),true);
   await page.locator('#speakerMode').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   const size=await page.locator('#speakerMode').evaluate(el=>[el.scrollWidth,el.clientWidth,el.getBoundingClientRect().right]);
   assert(size[0]<=size[1]+1 && size[2]<=width+1,JSON.stringify(size));
   if(process.env.SPEAKER_SHOTS)await page.screenshot({path:path.join(process.env.SPEAKER_SHOTS,language+'.png')});
   await mask.press('Space');
   assert.equal(await separator.getAttribute('aria-pressed'),'false');
   assert(await page.locator('#trelisSetup').isHidden());
   await mask.press('Space');
   assert(await page.locator('#whisperChoice').isVisible());
   assert.equal(await page.evaluate(()=>cfg.mode==='small'&&cfg.multiSpeaker&&!maskedMode(cfg)),true);
   await page.evaluate(()=>{cfg.asr='api';refresh()});
   assert.equal(await toggle.isVisible(),false);
   assert.deepEqual(errors,[]);
   console.log(language,width,'OK');
   await page.close()
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
