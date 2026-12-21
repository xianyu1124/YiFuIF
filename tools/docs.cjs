/* Offline Edge checks for both static pages. No external resources or real captions. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),docs=path.join(root,'docs');
const out=path.resolve(process.env.YIFU_PREVIEW_DIR||path.join(root,'.checks/site'));
const url=(page,lang)=>pathToFileURL(path.join(docs,page+'.html')).href+'?lang='+lang;
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const errors=[];
 const browser=await chromium.launch({executablePath:process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const p=await browser.newPage({reducedMotion:'reduce'});
  p.setDefaultTimeout(4200);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.route(/^https?:/,r=>{errors.push('Unexpected network request');r.abort()});
  let count=0;
  for(const lang of ['zh','en','ja']){
   for(const page of ['index','guide']){
    await p.goto(url(page,lang));
    await p.evaluate(()=>document.fonts.ready);
    for(const width of [320,375,520,768,880,980,1080,1280,1440]){
     await p.setViewportSize({width,height:860});
     const bad=await p.evaluate(()=>{
       const issues=[];
       if(document.documentElement.scrollWidth>innerWidth)issues.push('page overflow');
       for(const el of document.querySelectorAll('main,article,aside,header,footer,button,nav,h1,h2,h3,li,pre,.ribbon a,.controls,.hero,.searchBox,.guideGrid,.playground')){
         if(el.clientWidth&&el.scrollWidth>el.clientWidth+3)issues.push(el.tagName+'/'+el.className);
       }
       if([...document.querySelectorAll('[data-i]')].some(e=>!e.textContent.trim()))issues.push('translation');
       if(/\bundefined\b|\bNaN\b/.test(document.body.innerText))issues.push('missing value');
       for(const a of document.links){
         if(!['file:','https:'].includes(a.protocol))issues.push('protocol');
         if((a.hasAttribute('data-home')||a.hasAttribute('data-guide'))&&new URL(a.href).searchParams.get('lang')!==document.querySelector('#lang').value)issues.push('language');
       }
       return issues
     });
     if(bad.length)errors.push([page,lang,width,bad]);count++;
     if([1280,375].includes(width))await p.screenshot({path:path.join(out,page+'-'+lang+'-'+width+'.png')})
    }
    if(page==='index'){
     const line=await p.locator('#line').innerText();
     for(const id of ['next','delay','align','tone'])await p.locator('#'+id).click();
     assert.notEqual(await p.locator('#line').innerText(),line);
     assert.ok(await p.locator('#ms').isHidden());
     assert.ok(await p.locator('#captions.left.dark').isVisible());
     assert.equal(await p.locator('#agreement p').count(),4);
     await p.locator('.ribbon a').first().click();
     await p.waitForURL('**/guide.html?lang='+lang+'#models');
     assert.ok(await p.locator('#models').isVisible());
    }else{
     await p.keyboard.press('Control+k');
     assert.equal(await p.evaluate(()=>document.activeElement.id),'search');
     await p.locator('#search').fill('SRT');
     assert.ok(await p.locator('#export').isVisible());
     assert.ok(await p.locator('#build').isHidden());
     await p.locator('#search').fill('xxx-not-present-xxx');
     assert.equal(await p.locator('#chapters section:visible').count(),0);
     await p.keyboard.press('Escape');
     assert.equal(await p.locator('#chapters section:visible').count(),10);
     await p.locator('#link-build').click();
     const build=await p.locator('#build pre').innerText();
     assert.ok(build.includes('cargo build --release --locked'));
     assert.ok(build.includes('dist\\YiFuIF\\YiFuIF.exe'));
     await p.locator('#lang').selectOption(lang==='zh'?'ja':'zh');
     assert.equal(await p.locator('#link-build').getAttribute('aria-current'),'location')
    }
   }
  }
  console.log('Page layouts',count,'issues',JSON.stringify(errors));assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
