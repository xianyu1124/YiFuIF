// Interaction layer for the desktop panel. The existing controls own configuration,
// service calls, hotkeys and validation. A drag commits through the same path as a click.
const studio=(()=>{
 const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
 const reduced=()=>Boolean(cfg.lessMotion)||motionPreference.matches;
 const clamp=(n,min,max)=>Math.min(max,Math.max(n,min));
 const glyphs={
  moon:'M21 13.5A9.3 9.3 0 0 1 10.5 3 9.2 9.2 0 1 0 21 13.5Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19',
  gear:'M10 2h4l.65 2.55 2.48 1.43 2.52-.7 2 3.46L19.8 10.6v2.8l1.85 1.86-2 3.46-2.52-.7-2.48 1.43L14 22h-4l-.65-2.55-2.48-1.43-2.52.7-2-3.46L4.2 13.4v-2.8L2.35 8.74l2-3.46 2.52.7 2.48-1.43Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
  photo:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 16l4-4 4 4 6-7 4 4M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z',
  pop:'M11 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-6M10 14 21 3M14 3h7v7',
  type:'M5 4h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM6 12h2m3 0h7M6 16h7m3 0h2',
  lang:'M2 5h12M8 2v3m4 0c-1 5-4 9-10 12m3-9c1 3 4 6 7 7m0 6 5-12 5 12m-8-4h6',
  wind:'M3 8h8a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M5 16h9a3 3 0 1 1-3 3',
 };
 const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[name]+'"/></svg>';
 let previous='main',lightTheme='sky',previousOpacity=32,stage,sample,saveTimer,mounted=false;
 function drag(node,start){
  let gesture=null,suppress=false;
  node.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||gesture||e.target.closest(':disabled'))return;
   suppress=false;
   const target=e.target.closest('button')||node,action=start(e);
   if(!action)return;
   gesture={x:e.clientX,y:e.clientY,id:e.pointerId,action,active:false};
   target.setPointerCapture(e.pointerId)
  });
  node.addEventListener('pointermove',e=>{
   if(!gesture||gesture.id!==e.pointerId)return;
   const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
   if(!gesture.active&&(node===sample||node.classList.contains('grip')?Math.hypot(x,y):Math.abs(x))<4)return;
   gesture.active=true;node.classList.add('studioDragging');
   gesture.action.move(x,y,e)
  });
  function finish(e){
   if(!gesture||e.pointerId!==gesture.id)return;
   const {action,active}=gesture;gesture=null;
   if(!active)return;
   node.classList.remove('studioDragging');
   suppress=true;action.end(e.type!=='pointerup')
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(name,finish);
  node.addEventListener('click',e=>{
   if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation();suppress=false}
  },true)
 }
 function slideSwitch(button){
  drag(button,()=>{
   const on=button.getAttribute('aria-pressed')==='true';
   let ratio=Number(on);
   return {
    move(dx){ratio=clamp(Number(on)+dx/18,0,1);button.style.setProperty('--switch',ratio)},
    end(cancel){
     button.style.removeProperty('--switch');
     if(!cancel&&(ratio>=.5)!==on&&button.getAttribute('aria-pressed')===String(on))button.click()
    }
   }
  })
 }
 function selected(group,index){
  for(const [i,b] of [...group.children].entries())b.setAttribute('aria-pressed',String(i===index));
  slideMark(group)
 }
 function slideMark(group){
  const i=[...group.children].findIndex(b=>b.getAttribute('aria-pressed')==='true');
  group.classList.toggle('free',i<0);
  if(!group.classList.contains('studioDragging'))group.style.setProperty('--option',Math.max(i,0))
 }
 function slideGroup(group){
  const count=group.children.length;
  group.classList.add('studioSeg');group.style.setProperty('--count',count);
  drag(group,e=>{
   const btn=e.target.closest('button');
   if(!btn||group.classList.contains('stacked'))return;
   const rect=group.getBoundingClientRect();
   let i=0;
   return {move(dx,dy,event){
      const x=(event.clientX-rect.left-4)/(rect.width-8);
      i=clamp(x*count-.5,0,count-1);
      group.classList.remove('free');group.style.setProperty('--option',i)
     },end(cancel){
      const target=group.children[Math.round(i)];
      if(!cancel&&!target.disabled&&target.getAttribute('aria-pressed')!=='true')target.click();
      slideMark(group)
     }}
  })
 }
 function swatches(){
  for(const b of all('[data-ink]'))b.setAttribute('aria-pressed',String(b.dataset.ink===cfg[b.dataset.inkKey].toLowerCase()));
  for(const el of all('#style input[type=color]')){
   const group=el.closest('.studioColors,.palette');
   el.dataset.custom=String(!group?.querySelector('button[aria-pressed=true]'))
  }
 }
 function background(){
  $('#bgOn').setAttribute('aria-pressed',String(cfg.opacity>0));
  if(cfg.opacity>0)previousOpacity=cfg.opacity;
 }
 function reflect(){
  if(!mounted)return;
  document.documentElement.classList.toggle('quiet',!!cfg.lessMotion);
  if(cfg.uiTheme!=='dark')lightTheme=cfg.uiTheme;
  const theme=$('#themeQuick'),symbol=cfg.uiTheme==='dark'?'sun':'moon';
  if(theme.dataset.symbol!==symbol){theme.innerHTML=icon(symbol);theme.dataset.symbol=symbol}
  const display=cfg.service==='off'?'source':captionDisplayMode();
  selected($('#captionDisplayMode'),['both','source','translation'].indexOf(display));
  for(const b of all('[data-display]'))b.disabled=cfg.service==='off'&&b.dataset.display!=='source';
  for(const [i,row] of all('#types .type').entries()){
   const label=tr(i?'译文':'原文');
   row.querySelector('input[type=range]').setAttribute('aria-label',label+' · '+tr('字号'));
   for(const b of row.querySelectorAll('[data-ink]'))b.setAttribute('aria-label',label+' · '+b.dataset.ink);
  }
  for(const b of $('#anchorSet').children){
   b.title=tr(b.dataset.caption);b.setAttribute('aria-label',b.title)
  }
  homeControls();drawRecent();motionControls();
  $('#previewPaper span').textContent=tr('更换背景');
  for(const group of all('.studioSeg'))slideMark(group);
  background();swatches();place()
 }
 let pageMotion;
 function changePage(id,old){
  if(!mounted)return;
  if(id==='engine'&&old!=='engine')previous=old;
  const host=id==='main'?$('.listeningDesk'):id==='style'?$('#style'):null;
  const previewHost=$('#studioStage');
  if(host&&previewHost.parentElement!==host)host.prepend(previewHost);
  document.body.dataset.workspace=id;
  if(id!==old){
   if(old==='records')for(const item of all('.recordActions details'))item.open=false;
   const panel=$('#motionPanel');
   if(panel.matches(':popover-open'))panel.hidePopover();
   const target=$('#'+id);
   pageMotion?.cancel();
   pageMotion=null;
   if(!reduced()){
    const order=['main','style','records','dictionary','engine'],dx=order.indexOf(id)>order.indexOf(old)?16:-16;
    pageMotion=target.animate([{transform:'translateX('+dx+'px)'},{transform:'translateX(0)'}],
     {id:'panel-in',duration:265,easing:'cubic-bezier(.18,.78,.25,1)'})
   }
  }
 }
 function anchor(){
  return cfg.anchored?[cfg.anchorX,cfg.anchorY]:[500,930]
 }
 // Monitor pixels are converted once at the user's magnification. Reflow,
 // a new caption, and font edits never implicitly request another fit.
 let pageBack=0,previewPages=[],boxW=0,boxH=0,dpi=1;
 let nativeLayout=false,layoutId=0,requestKey='',measured=null;
 const viewport=document.getElementById('previewViewport'),plane=document.getElementById('previewPlane'),zoomField=document.getElementById('previewScale');
 let panX=.5,panY=1;
 function place(){
  if(!mounted)return;
  const [x,y]=anchor();
  showAnchor(x,y);
  if(!stage.clientWidth||!boxW)return;
  const spare=stage.clientWidth-boxW,below=y<500;
  const pages=$('#previewPages');
  const pageWidth=pages.hidden?0:pages.offsetWidth+8;
  const conflict=spare<224+2*pageWidth&&boxH>stage.clientHeight-94;
  stage.classList.toggle('compactPaper',conflict);
  const paper=$('#previewPaper');
  const toolsWidth=paper.offsetWidth+pageWidth+10;
  const inset=spare<2*toolsWidth?Math.max(paper.offsetHeight,pages.offsetHeight)+8:0;
  viewport.style.top=(8+(below?0:inset))+'px';
  viewport.style.bottom=(8+(below?inset:0))+'px';
  const dx=Math.max(0,viewport.clientWidth-boxW);
  const dy=Math.max(0,viewport.clientHeight-boxH);
  sample.style.left=dx*x/1000+'px';
  sample.style.top=dy*y/1000+'px';
  stage.classList.toggle('toolsBelow',below&&dy*y/1000<54);
  stage.classList.toggle('toolsLeft',x>500&&dx*(1-x/1000)<toolsWidth);
  viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)*panX;
  viewport.scrollTop=(viewport.scrollHeight-viewport.clientHeight)*panY
 }
 function scaleFrame(){
  if(!sample.offsetWidth||!sample.offsetHeight)return;
  const ratio=cfg.previewZoom/100/dpi;
  boxW=sample.offsetWidth*ratio;boxH=sample.offsetHeight*ratio;
  plane.style.width=Math.ceil(boxW)+'px';plane.style.height=Math.ceil(boxH)+'px';
  sample.style.transform='scale('+ratio+')';
  sample.dataset.scale=String(cfg.previewZoom/100);
  if(document.activeElement!==zoomField)zoomField.value=cfg.previewZoom;
  zoomField.title=Math.round(sample.offsetWidth/dpi)+' × '+Math.round(sample.offsetHeight/dpi)+' px';
  $('#zoomOut').disabled=cfg.previewZoom<=1;
  $('#zoomIn').disabled=cfg.previewZoom>=200;
  place()
 }
 function setZoom(value){
  const zoom=clamp(Math.round(value)||cfg.previewZoom,1,200);
  zoomField.value=zoom;
  if(cfg.previewZoom===zoom)return;
  cfg.previewZoom=zoom;
  sample.classList.add('zooming');
  scaleFrame();
  requestAnimationFrame(()=>sample.classList.remove('zooming'));
  scheduleRangeIpc(false)
 }
 function setupZoom(){
  const step=direction=>setZoom(cfg.previewZoom+direction*(cfg.previewZoom<=10?1:5));
  $('#zoomOut').onclick=()=>step(-1);
  $('#zoomIn').onclick=()=>step(1);
  $('#fitPreview').onclick=()=>{
   const w=sample.offsetWidth/dpi,h=sample.offsetHeight/dpi;
   if(!w||!h)return;
   const available=stage.clientHeight-16;
   const pages=$('#previewPages');
   const beside=Math.min((stage.clientWidth-110-(pages.hidden?0:2*(pages.offsetWidth+8)))/w,available/h);
   const under=Math.min((stage.clientWidth-16)/w,(available-48)/h);
   panX=.5;panY=1;
   setZoom(Math.max(1,Math.floor(100*Math.max(beside,under))));
   place()
  };
  zoomField.onfocus=()=>zoomField.select();
  zoomField.onclick=()=>zoomField.select();
  zoomField.onblur=()=>setZoom(Number(zoomField.value));
  zoomField.onkeydown=e=>{
   if(e.isComposing)return;
   if(!['Enter','Escape','ArrowUp','ArrowDown'].includes(e.key))return;
   e.stopPropagation();e.preventDefault();
   if(e.key==='Escape')zoomField.value=cfg.previewZoom;
   if(e.key==='ArrowUp'||e.key==='ArrowDown')step(e.key==='ArrowUp'?1:-1);
   else zoomField.blur()
  };
  let delta=0,last=0;
  function wheel(e){
   if(!e.deltaY||e.target.closest('button')&&stage.contains(e.target))return;
   e.preventDefault();
   if(e.timeStamp-last>160||delta*e.deltaY<0)delta=0;
   last=e.timeStamp;
   delta+=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?100:1);
   if(Math.abs(delta)<35)return;
   step(-Math.sign(delta));delta=0
  }
  stage.addEventListener('wheel',wheel,{passive:false});
  $('#zoomTools').addEventListener('wheel',wheel,{passive:false});
  viewport.addEventListener('scroll',()=>{
   const dx=viewport.scrollWidth-viewport.clientWidth,dy=viewport.scrollHeight-viewport.clientHeight;
   if(dx>0)panX=viewport.scrollLeft/dx;
   if(dy>0)panY=viewport.scrollTop/dy
  },{passive:true})
 }
 function radius(){
  sample.style.borderRadius=Math.round(cfg.cornerRadius*dpi)+'px'
 }
 function renderFrame(frame){
  const {a,b,sa,sb,gap,between,inset,right,ms,w,h,start,rows}=frame;
  const px=v=>Math.round(v*dpi);
  sample.style.setProperty('--reading-size',(cfg.readingSize?Math.min(a,px(cfg.readingSize)):a/2)+'px');
  sample.style.setProperty('--reading-color',cfg.readingColor||'inherit');
  sample.style.setProperty('--reading-shift',(sa-Math.floor(a*1.5))/2+'px');
  Object.assign(sample.style,{width:w+'px',height:h?h+'px':'auto',rowGap:gap+'px',
   padding:px(14)+'px '+right+'px '+px(14)+'px '+inset+'px'});
  radius();
  const [r,g,blue]=cfg.bg.slice(1).match(/../g).map(v=>parseInt(v,16));
  const light=r*299+g*587+blue*114>140000;
  for(const [i,row] of Array.from(sample.children).entries()){
   const lines=rows[i-start];
   row.hidden=!lines;
   if(!lines)continue;
   row.style.rowGap=between+'px';
   for(const [index,el] of [row.querySelector('.lineA'),row.querySelector('.lineB')].entries()){
    if(!el)continue;
    const value=lines[index]?.join('\n')??el.title;
    const words=!index&&frame.ruby?.[i-start];
    if(el.annotations||words)paintReading(el,value,words||null);
    else if(el.textContent!==value){
     const count=Number(el.dataset.fixed);
     if(Number.isInteger(count)){
      let rest=Array.from(el.title).slice(0,count).filter(c=>c.trim()).length,cut=0;
      for(const ch of value){if(!rest)break;if(ch.trim())rest--;cut++}
      putLiveText(el,value,cut)
     }else el.textContent=value
    }
    el.style.fontSize=(index?b:a)+'px';
    el.style.lineHeight=(index?sb:sa)+'px'
   }
   const latency=row.querySelector('.latencyValue');
   if(latency)Object.assign(latency.style,{
    left:(px(6)-inset)+'px',width:(inset-px(6)-px(5))+'px',
    fontSize:ms+'px',lineHeight:(row.querySelector('.lineA')?sa:sb)+'px',color:light?'#365474':'#c2dcfc'
   })
  }
  sample.classList.toggle('measured',!!h);
  // The native layout already reserves a slot for each word. During slider
  // drags we size only unmeasured words locally until that frame arrives.
  if(cfg.readingMode!=='off'){
   const marks=Array.from(sample.querySelectorAll('.captionPair:not([hidden]) rt'));
   const gap=Math.max(6,Math.floor(a/3))/2;
   const widths=marks.map(rt=>{
    const base=rt.parentNode,track=base.parentNode;
    const reserve=track.classList.contains('measuredWords')?0:Math.min(track.clientWidth,rt.offsetWidth+gap);
    return [reserve,rt.offsetWidth,reserve||parseFloat(base.style.width)]
   });
   widths.forEach(([reserve,text,space],i)=>{
    const rt=marks[i];
    if(reserve)rt.parentNode.style.minWidth=reserve+'px';
    rt.style.setProperty('--reading-fit',Math.min(1,space/Math.max(1,text)))
   })
  }
  scaleFrame()
 }
 function showPreviewPage(back){
  pageBack=clamp(back,0,Math.max(0,previewPages.length-1));
  $('#previewPages').hidden=previewPages.length<2;
  $('#prevPreview').disabled=pageBack===previewPages.length-1;
  $('#nextPreview').disabled=!pageBack;
  $('#previewPage').textContent=(previewPages.length-pageBack)+' / '+previewPages.length;
  if(previewPages.length)renderFrame(previewPages[pageBack])
 }
 function layoutResult(msg){
  if(msg.id!==layoutId||!msg.frames.length)return;
  measured=msg;
  if(!stage.clientWidth)return;
  dpi=msg.scale;previewPages=msg.frames;
  showPreviewPage(pageBack)
 }
 // Immediate fallback for the first paint and the browser-only test harness.
 const measureText=document.createElement('canvas').getContext('2d');
 function estimate(lines){
  function longest(i,f){
   measureText.font=f;
   return Math.ceil(Math.max(...lines.map((line,index)=>{
    let width=measureText.measureText(line[i]).width;
    const marks=i===0&&sample.children[index].querySelector('.lineA')?.annotations;
    if(marks){
     const reading=Math.min(a,cfg.readingSize||a/2);
     const noteFont='500 '+reading+'px '+fontFamily(cfg.fontA);
     const gap=Math.max(6,Math.floor(a/3))/2;
     for(const [,base,note] of marks){
      const baseWidth=measureText.measureText(base).width;
      measureText.font=noteFont;
      width+=Math.max(0,measureText.measureText(note).width+gap-baseWidth);
      measureText.font=f
     }
    }
    return width
   })))
  }
  const a=cfg.sizeA,b=cfg.sizeB;
  const width=(i,k)=>longest(i,(cfg['bold'+k]?'700 ':'400 ')+cfg['size'+k]+'px '+fontFamily(cfg['font'+k]));
  const latency=longest(2,'500 12px "Segoe UI"');
  const inset=latency?Math.max(52,latency+15):24;
  const max=screen.availWidth||1920;
  const natural=Math.ceil((Math.max(width(0,'A'),width(1,'B'))+inset+38)/12)*12;
  const w=cfg.autoWidth?clamp(natural,320,Math.floor(max*.9)):Math.min(max,cfg.width);
  const annotate=cfg.readingMode!=='off'&&['ja','auto'].includes(cfg.from)&&lines.some(([t])=>/[ぁ-ヿ一-鿿]/u.test(t));
  const extra=annotate?Math.ceil(Math.min(a,cfg.readingSize||a/2)*1.2)+2:0;
  return {a,b,sa:Math.floor(a*1.5)+extra,sb:Math.floor(b*1.5),gap:12,between:3,inset,right:26,ms:12,w,start:0,rows:lines.map(()=>[])}
 }
 function fit(resetPage=false){
  if(!mounted||!stage.clientWidth||!sample.childElementCount)return;
  sample.classList.toggle('textShadow',!!cfg.lineShadow);
  if(resetPage){pageBack=0;if(running)panY=1}
  const lines=Array.from(sample.children,row=>[row.querySelector('.lineA')?.title||'',
   row.querySelector('.lineB')?.title||'',row.querySelector('.latencyValue')?.textContent||'']);
  if(nativeLayout){
   const {sizeA,sizeB,fontA,fontB,boldA,boldB,autoWidth,width}=cfg;
   const style={sizeA,sizeB,fontA,fontB,boldA,boldB,autoWidth,width,readingMode:cfg.readingMode,readingSize:cfg.readingSize,from:cfg.from};
   const annotations=cfg.readingMode==='off'?undefined:Array.from(sample.children,row=>{
    const el=row.querySelector('.lineA');
    return el?.annotations?.map(([offset,word,note])=>[offset+el.prefixLength,word,note])||[]
   });
   const key=JSON.stringify([lines,style,annotations,cfg.useCorrections,corrections.revision,devicePixelRatio,screen.availWidth,screen.availHeight,offset]);
   if(key!==requestKey){
    requestKey=key;measured=null;
    command('previewLayout',{id:++layoutId,lines,style,annotations})
   }
  }
  dpi=measured?.scale||1;
  previewPages=measured?.frames||[estimate(lines)];
  showPreviewPage(pageBack)
 }
 function setupPreviewPages(){
  function turn(step){
   showPreviewPage(pageBack+step);
   sample.scrollTop=0
  }
  $('#prevPreview').onclick=()=>turn(1);
  $('#nextPreview').onclick=()=>turn(-1);
  sample.addEventListener('keydown',e=>{
   if(previewPages.length<2||!['PageUp','PageDown'].includes(e.key))return;
   e.preventDefault();turn(e.key==='PageUp'?1:-1)
  })
 }
 function moveTo(x,y){
  cfg.anchored=true;cfg.anchorX=Math.round(clamp(x,0,1000));cfg.anchorY=Math.round(clamp(y,0,1000));
  place()
 }
 function moveCaption(){
  drag(sample,e=>{
   if(e.altKey||e.ctrlKey||e.shiftKey)return;
   const dx=viewport.clientWidth-boxW,dy=viewport.clientHeight-boxH;
   if(dx<0||dy<0){
    // An oversized preview can be panned without moving the desktop window.
    const left=viewport.scrollLeft,top=viewport.scrollTop;
    return {move(a,b){viewport.scrollLeft=left-a;viewport.scrollTop=top-b},
     end(cancel){if(cancel){viewport.scrollLeft=left;viewport.scrollTop=top}}}
   }
   const [x,y]=anchor(),old=cfg.anchored;
   const gx=$('.guideX'),gy=$('.guideY');
   return {move(a,b){
     const u=dx>1?x+1000*a/dx:x,v=dy>1?y+1000*b/dy:y;
     gx.hidden=dx<=1||!cfg.snap||Math.abs(u-500)*dx>6500;
     gy.hidden=dy<=1||!cfg.snap||Math.abs(v-500)*dy>6500;
     moveTo(gx.hidden?u:500,gy.hidden?v:500)
    },end(cancel){
     gx.hidden=gy.hidden=true;
     if(cancel){cfg.anchored=old;cfg.anchorX=x;cfg.anchorY=y;place()}
     else send('config',true)
    }}
  });
  sample.addEventListener('keydown',e=>{
   const step={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
   if(!step||e.altKey||e.ctrlKey)return;
   e.preventDefault();const [x,y]=anchor(),k=e.shiftKey?50:10;
   moveTo(x+step[0]*k,y+step[1]*k);scheduleRangeIpc(true)
  })
 }
 function setupRanges(){
  for(const el of all('input[type=range]')){
   let state=null,frame=0;
   function draw(){
    frame=0;
    const s=state;
    if(!s)return;
    const ratio=clamp((s.x-s.left-s.grip)/s.span,0,1);
    const value=el.value;
    el.value=String(s.min+ratio*s.space);
    // Keep the real value snapped to its step, while the thumb follows the pointer.
    const snapped=(Number(el.value)-s.min)/s.space;
    el.style.setProperty('--dragOffset',((ratio-snapped)*s.span)+'px');
    el.style.setProperty('--dragFill',(9+ratio*s.span)+'px');
    if(value!==el.value){
     s.changed=true;
     el.dispatchEvent(new Event('input',{bubbles:true}))
    }
   }
   el.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||el.disabled||state)return;
    const r=el.getBoundingClientRect(),span=Math.max(1,r.width-18),left=r.left+9;
    const min=Number(el.min)||0,space=Number(el.max)-min;
    if(!(space>0))return;
    e.preventDefault();el.focus({preventScroll:true});
    const offset=e.clientX-left-(el.valueAsNumber-min)/space*span;
    state={id:e.pointerId,x:e.clientX,min,space,left,span,grip:Math.abs(offset)<8?offset:0,changed:false};
    el.setPointerCapture(e.pointerId);el.classList.add('sliding');
    if(el.closest('#style'))sample.classList.add('resizing');
    draw()
   });
   el.addEventListener('pointermove',e=>{
    if(!state||state.id!==e.pointerId)return;
    state.x=e.clientX;
    if(!frame)frame=requestAnimationFrame(draw)
   });
   function finish(e){
    if(!state||state.id!==e.pointerId)return;
    if(frame)cancelAnimationFrame(frame);
    if(e.type==='pointerup')state.x=e.clientX;
    draw();
    const changed=state.changed;state=null;
    el.classList.remove('sliding');sample.classList.remove('resizing');
    el.style.removeProperty('--dragOffset');el.style.removeProperty('--dragFill');
    if(changed)el.dispatchEvent(new Event('change',{bubbles:true}))
   }
   for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,finish)
  }
 }
 function motionTiming(){
  sample.style.setProperty('--duration',cfg.motionMs+'ms');
  for(const input of all('[data-key=motionMs]')){
   if(input.valueAsNumber!==cfg.motionMs){input.value=cfg.motionMs;paintRange(input)}
   input.nextElementSibling.textContent=cfg.motionMs+' ms'
  }
 }
 function motionControls(){
  $('#radiusValue').textContent=cfg.cornerRadius+' px';
  motionTiming();
  const group=$('#motionChoices');
  selected(group,[...group.children].findIndex(b=>b.dataset.effect===cfg.motion));
  const disabled=cfg.motion==='off'||reduced();
  for(const input of all('[data-key=motionMs]'))input.disabled=disabled;
  $('#motionReplay').disabled=disabled;
  $('#motionEnable').hidden=!cfg.lessMotion||motionPreference.matches;
  const note=$('#motionNote');
  note.hidden=!disabled;
  note.textContent=motionPreference.matches?tr('系统已关闭动画。'):cfg.lessMotion?tr('已开启减少动态效果'):tr('选择一种动效即可预览。')
 }
 function motionPicker(){
  const panel=$('#motionPanel'),trigger=$('#replayMotion');
  function locate(){
   if(!panel.matches(':popover-open'))return;
   const r=trigger.getBoundingClientRect(),w=panel.offsetWidth,h=panel.offsetHeight;
   panel.style.left=clamp(r.left-8,10,innerWidth-w-10)+'px';
   panel.style.top=clamp(r.bottom+6,8,innerHeight-h-8)+'px'
  }
  trigger.popoverTargetElement=panel;
  panel.addEventListener('toggle',()=>{
   const visible=panel.matches(':popover-open');
   trigger.setAttribute('aria-expanded',String(visible));
   if(visible){motionControls();locate();replayMotion(true)}
  });
  new ResizeObserver(locate).observe(panel);
  window.addEventListener('resize',locate);
  document.addEventListener('scroll',locate,true);
  $('#motionClose').onclick=()=>panel.hidePopover();
  $('#motionReplay').onclick=()=>replayMotion(true);
  $('#motionEnable').onclick=()=>{cfg.lessMotion=false;commit();replayMotion(true)};
  for(const b of all('[data-effect]'))b.onclick=()=>{cfg.motion=b.dataset.effect;commit();replayMotion(true)};
  $('#motionReset').onclick=()=>{cfg.motion=appearance.motion;cfg.motionMs=appearance.motionMs;commit();replayMotion(true)};
  for(const input of all('[data-key=motionMs]'))input.addEventListener('change',()=>replayMotion(true));
  motionPreference.addEventListener('change',motionControls)
 }
 const inks=['#ffffff','#ffe477','#91e7ff','#aff3cf','#ffb4c4','#182133'];
 function rememberInk(hex){
  hex=hex.toLowerCase();
  if(!/^#[0-9a-f]{6}$/.test(hex)||inks.includes(hex))return;
  cfg.recentInk=[hex,...cfg.recentInk.filter(c=>c!==hex)].slice(0,5);
  drawRecent();swatches()
 }
 function drawRecent(){
  for(const [i,row] of all('#types .type').entries()){
   const strip=row.querySelector('.inkHistory'),key=i?'colorB':'colorA';
   if(!strip)continue;
   const stamp=JSON.stringify([locale,cfg.recentInk]);
   if(strip.dataset.stamp===stamp)continue;
   strip.dataset.stamp=stamp;strip.hidden=!cfg.recentInk.length;
   const title=document.createElement('small');title.textContent=tr('最近使用');strip.replaceChildren(title);
   for(const hex of cfg.recentInk){
    const b=document.createElement('button');b.dataset.ink=hex;b.dataset.inkKey=key;
    b.style.setProperty('--paint',hex);b.title=hex;
    b.setAttribute('aria-label',tr(i?'译文':'原文')+' · '+hex);
    b.onclick=()=>{cfg[key]=hex;rememberInk(hex);commit()};
    strip.append(b)
   }
  }
 }
 function anchors(){
  const group=$('#anchorSet');
  const labels=['左上','顶部居中','右上','左侧居中','居中','右侧居中','左下','底部居中','右下'];
  for(const y of [70,500,930])for(const x of [30,500,970]){
   const b=document.createElement('button');
   b.dataset.x=x;b.dataset.y=y;b.dataset.caption=labels[group.childElementCount];
   if(x===500)b.dataset.anchor=y;
   b.onclick=()=>{moveTo(x,y);send('config',true)};
   group.append(b)
  }
  group.onkeydown=e=>{
   const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key];
   if(!delta)return;
   e.preventDefault();
   const idx=[...group.children].indexOf(e.target),to=idx+delta;
   if(!group.children[to]||Math.abs(delta)===1&&Math.floor(idx/3)!==Math.floor(to/3))return;
   group.children[to].focus();group.children[to].click()
  }
 }
 function showAnchor(x,y){
  let name=tr('自由位置')+' · '+Math.round(x/10)+'%, '+Math.round(y/10)+'%';
  for(const b of $('#anchorSet').children){
   const pressed=Number(b.dataset.x)===x&&Number(b.dataset.y)===y;
   if(b.getAttribute('aria-pressed')!==String(pressed))b.setAttribute('aria-pressed',String(pressed));
   if(pressed)name=b.title
  }
  if($('#anchorLabel').textContent!==name)$('#anchorLabel').textContent=name
 }
 function slideNav(){
  const b=$('header [data-tab][aria-pressed=true]'),mark=$('#navCursor');
  if(!b)return;
  const label=b.querySelector('span').getBoundingClientRect();
  const rect=label.width>1?label:b.querySelector('i').getBoundingClientRect();
  if(!rect.width)return;
  const origin=mark.parentElement.getBoundingClientRect().left;
  mark.style.width=rect.width+'px';
  mark.style.transform='translate3d('+(rect.left-origin)+'px,0,0)';
  if(!mark.classList.contains('ready'))requestAnimationFrame(()=>mark.classList.add('ready'))
 }
 let scenes=new Set();
 let activeProfile='',savedState=null,profileNames=[],profileModels=new Map(),profileDirty=false;
 const manager=document.getElementById('profileManager'),rows=document.getElementById('schemeRows');
 function setProfile(name,fields){
  activeProfile=name||'';
  savedState=activeProfile?Object.fromEntries(fields.map(k=>[k,JSON.stringify(cfg[k])])):null;
  checkProfile()
 }
 function profileStatus(){
  const status=$('#profileStatus');
  let note='';
  if(running&&active&&!$('#apply').hidden){
   const [speech,translation]=schemeModelLabels(active);
   note=tr('正在使用')+' '+speech+' / '+translation+'\n'+tr(profileDirty?'改动未保存，点击「应用切换」后生效。':'点击「应用切换」后使用上方配置。')
  }else if(profileDirty){
   note=tr(running?'当前改动尚未保存到方案。':'启动时使用上方配置，改动尚未保存到方案。')
  }
  if(status.textContent!==note)status.textContent=note;
  status.hidden=!note
 }
 function checkProfile(){
  const dirty=!!savedState&&Object.entries(savedState).some(([k,v])=>JSON.stringify(cfg[k])!==v);
  profileDirty=dirty;
  profileStatus();
  const label=tr(activeProfile?'另存为':'存为方案');
  for(const id of ['homeSave','saveProfile']){
   const target=$('#'+id+' span');
   if(target.textContent!==label)target.textContent=label
  }
  for(const id of ['homeUpdate','updateProfile']){
   const btn=$('#'+id);
   btn.hidden=!activeProfile;
   btn.classList.toggle('hasChanges',!!dirty);
   btn.title=tr('保存到当前方案')+(activeProfile?' · '+activeProfile:'')
  }
  $('#settingsDirty').hidden=!dirty;
  for(const id of ['homeProfile','profileSelect']){
   const input=$('#'+id);
   if(input.options.length&&input.options[0].text!==tr('自定义'))input.options[0].text=tr('自定义');
   if(input.value!==activeProfile)input.value=activeProfile;
   input.title=input.selectedOptions[0]?.text||''
  }
 }
 function updateProfiles(msg){
  scenes=new Set(msg.scenes||[]);profileNames=msg.names||[];
  profileModels=new Map(Object.entries(msg.models||{}));
  const change=msg.change;
  for(const picker of [$('#homeProfile'),$('#profileSelect')]){
   fillMenu(picker,[new Option(tr('自定义'),''),...profileNames.map(name=>new Option(name,name))])
  }
  if(['rename','delete','move'].includes(change?.action)){
   if(change.previous===activeProfile)activeProfile=change.name;
   if(!profileNames.includes(activeProfile))setProfile('',[]);
   else checkProfile()
  }else{
   setProfile(change?.name||msg.matched,msg.fields||[]);
   if(!$('#homeEditor').hidden&&profileNames.includes($('#homeName').value.trim()))editName(false)
  }
  if(manager.open)renderManager(change?.name)
 }
 function editName(open){
  $('#homeEditor').hidden=!open;
  $('#homeSave').setAttribute('aria-expanded',String(open));
  if(open){$('#homeScene').checked=!!cfg.sceneBook;$('#homeName').focus()}
  else $('#homeName').value=''
 }
 function managerButton(label,glyph,action){
  const b=document.createElement('button');
  b.type='button';b.setAttribute('aria-label',tr(label));b.title=tr(label);
  b.className='schemeAction '+glyph;b.innerHTML=svg(glyph);b.onclick=action;
  return b
 }
 function renameScheme(row,name){
  const field=document.createElement('input');
  field.id='schemeRename';field.maxLength=linkedSchemes.has(name)?48:24;
  field.setAttribute('aria-label',tr('方案名'));field.value=name;
  const cancel=()=>renderManager(name);
  const save=()=>{
   const next=field.value.trim();
   if(next===name)return cancel();
   if(!next||profileNames.includes(next)||cfg.asrPresets.some(p=>p.name===next)){
    field.setAttribute('aria-invalid','true');
    $('#managerStatus').textContent=tr(next?'方案已存在，请换一个名字':'请填写方案名称');
    field.focus();return
   }
   command('profile',{action:'rename',name,newName:next})
  };
  field.onkeydown=e=>{
   if(e.isComposing||!['Enter','Escape'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();(e.key==='Enter'?save:cancel)()
  };
  for(const button of rows.querySelectorAll('button'))button.disabled=true;
  $('#managerStatus').textContent='';
  row.replaceChildren(field,managerButton('保存','check',save),managerButton('取消','close',cancel));
  field.focus();field.select()
 }
 function schemeModelLabels(c){
  let speech=asrLabel(c);
  if(c.asr==='local'&&!maskedMode(c)){
   if(c.mode==='folder')speech=c.modelDir?.split(/[\\/]/).filter(Boolean).pop();
   else if(speech)speech='Faster-Whisper '+speech
  }else if(['native','simul'].includes(c.asr)&&!c.whisperModel)speech='';
  let translation=c[c.service+'Model'];
  if(c.service==='local')translation=offlineModelLabel(c);
  if(c.service==='off')translation=tr('仅转写');
  return [speech||tr('未指定'),translation||tr('未指定')]
 }
 function schemeDescription(name,compact=false,headingText=name){
  const [speech,translation]=schemeModelLabels(profileModels.get(name)||{});
  const info=document.createElement('div');
  info.className='schemeInfo';
  const heading=document.createElement('div'),title=document.createElement('span');
  heading.className='schemeHeading';
  title.className='schemeName';title.textContent=headingText;title.title=headingText;
  heading.append(title);
  if(scenes.has(name)){
   const mark=document.createElement('small');mark.textContent=tr('场景');heading.append(mark)
  }
  if(!compact&&name===activeProfile){
   const mark=document.createElement('small');mark.textContent=tr('当前');heading.append(mark)
  }
  const summary=document.createElement('div');
  summary.className='schemeModels';
  for(const [kind,model] of [['识别',speech],['翻译',translation]]){
   const item=document.createElement('span'),value=document.createElement('bdi');
   value.textContent=model;
   item.append(tr(kind)+' ',value);
   item.title=item.textContent;
   summary.append(item)
  }
  info.append(heading,summary);
  return info
 }
 function renderManager(focusName){
  rows.replaceChildren();
  $('#managerStatus').textContent='';
  if(!profileNames.length){
   const blank=document.createElement('p');blank.textContent=tr('还没有方案。选择识别和翻译模型后，点击「存为方案」。');
   rows.append(blank);return
  }
  profileNames.forEach((name,i)=>{
   const row=document.createElement('div'),grip=document.createElement('i');
   row.className='schemeRow';row.setAttribute('role','listitem');
   grip.className='grip';grip.innerHTML=svg('grip');grip.title=tr('拖动排序');
   const move=index=>{if(!rows.querySelector('input'))command('profile',{action:'move',name,index})};
   const up=managerButton('上移','chevronUp',()=>move(i-1));
   const down=managerButton('下移','chevronDown',()=>move(i+1));
   up.disabled=i===0;down.disabled=i===profileNames.length-1;
   const edit=managerButton('重命名','editName',()=>renameScheme(row,name));
   const remove=managerButton('删除','trash',async()=>{
    if(await askAction('移除识别与翻译方案？',name+'\n'+tr('已下载的模型会保留。')))removeScheme(name)
   });
   row.append(grip,schemeDescription(name));
   for(const button of [up,down,edit,remove])button.id='scheme-'+button.classList[1]+'-'+i;
   row.append(up,down,edit,remove);rows.append(row);
   drag(grip,()=>{
    const elements=Array.from(rows.children),bounds=rows.getBoundingClientRect();
    let index=i;
    return {move(x,y,e){
     if(e.clientY<bounds.top+26)rows.scrollTop-=12;
     if(e.clientY>bounds.bottom-26)rows.scrollTop+=12;
     const hit=elements.findIndex(el=>e.clientY<el.getBoundingClientRect().bottom);
     index=hit<0?elements.length-1:hit;
     row.classList.add('moving');
     elements.forEach((el,j)=>{
      el.classList.toggle('insertBefore',j===index&&index<i);
      el.classList.toggle('insertAfter',j===index&&index>i)
     })
    },end(cancel){
     for(const el of elements)el.classList.remove('moving','insertBefore','insertAfter');
     if(!cancel&&index!==i)move(index)
    }}
   })
  });
  const index=profileNames.indexOf(focusName);
  if(index>=0){
   const row=rows.children[index];
   row.querySelector('.editName').focus({preventScroll:true});row.scrollIntoView({block:'nearest'})
  }else if(manager.open)$('#managerDone').focus()
 }
 function setupProfiles(){
  $('#homeUpdate').onclick=$('#updateProfile').onclick=()=>{
   if(activeProfile&&schemeReady())command('profile',{action:'update',name:activeProfile,config:cfg})
  };
  $('#manageHome').onclick=$('#manageProfiles').onclick=()=>{
   renderManager();manager.showModal();rows.scrollTop=0
  };
  $('#managerClose').onclick=()=>manager.close();
  $('#managerDone').onclick=()=>{
   const save=rows.querySelector('.check');
   if(save)save.click();else manager.close()
  };
  manager.addEventListener('click',e=>{if(e.target===manager)manager.close()})
 }
 function syncPicker(select,src,value){
  const speech=select.id==='homeModel',unique=new Map();
  for(const option of src.options){
   const id=option.value;
   // English-only weights are separate models. Keep an existing selection
   // visible during a language change so it can be corrected explicitly.
   if(speech&&id.endsWith('.en')&&cfg.from!=='en'&&id!==value)continue;
   if(!unique.has(id))unique.set(id,option)
  }
  const options=Array.from(unique.values());
  const stamp=JSON.stringify([locale,options.map(o=>[o.value,o.textContent,o.disabled,o.hidden])]);
  if(select.dataset.menu!==stamp){
   select.dataset.menu=stamp;
   fillMenu(select,options.map(o=>{
    const copy=o.cloneNode(true);
    if(speech){
     copy.dataset.shortName=o.firstChild?.textContent?.trim()||o.value;
     if(o.value.endsWith('.en')){
      const note=document.createElement('small');
      note.textContent=' · '+tr('英语专用');copy.firstChild.after(note)
     }
    }
    return copy
   }))
  }
  select.value=value;select.disabled=src.disabled
 }
 function modelChoices(provider,value){
  const ids=new Map();
  for(const raw of [value,...(modelMenus.get(provider)?.values()||[])]){
   const id=typeof raw==='string'?raw.trim():'';
   if(!id)continue;
   // Ollama resolves an untagged model to :latest. Preserve the selected ID.
   const key=provider==='ollama'?id.replace(/:latest$/,''):id;
   if(!ids.has(key))ids.set(key,raw===value?value:id)
  }
  const choices=Array.from(ids.values(),id=>[id,id]);
  choices.push(['',tr('自定义')+'…']);
  return choices
 }
 function showChoices(list,choices,value,disabled){
  const stamp=JSON.stringify(choices);
  if(list.dataset.menu!==stamp){
   fillMenu(list,choices.map(([id,name])=>new Option(name,id)));
   list.dataset.menu=stamp
  }
  list.value=value;list.disabled=disabled;
  list.title=list.selectedOptions[0]?.text||''
 }
 function homeControls(){
  if(!mounted)return;
  checkProfile();
  const local=cfg.asr==='local',whisper=['native','simul'].includes(cfg.asr);
  syncPicker($('#homeAsr'),modelInput('asr'),cfg.asr);
  const model=$('#homeModel');
  model.hidden=false;
  const remote={api:'asr',geminiAsr:'geminiAsr',speech:'speech',hf:'hf'}[cfg.asr];
  model.setAttribute('aria-label',tr(remote?'识别模型':'本地识别模型'));
  if(maskedMode(cfg)){
   showChoices(model,[['','Nemotron 3.5 ASR']],'',true)
  }else if(remote){
   const key=remote+'Model',value=cfg[key]||'';
   model.dataset.field=key;
   showChoices(model,modelChoices(remote,value),value,modelInput(key).disabled)
  }else if(local||whisper){
   const key=local?'mode':'whisperModel';
   model.dataset.field=key;
   syncPicker(model,modelInput(key),cfg[key])
  }else model.hidden=true;
  const service=$('#serviceQuick');
  syncPicker(service,modelInput('service'),cfg.service);
  const provider=cfg.service;
  for(const [value,text] of [['local',tr('本地离线')],['ollama','Ollama']]){
   const option=service.querySelector('[value="'+value+'"]');
   if(value==='local')option.disabled=machine?.arch==='x86';
   if(option.text!==text)option.text=text
  }
  service.title=service.selectedOptions[0]?.text||'';
  model.title=model.selectedOptions[0]?.text||'';
  const list=$('#translationModel'),direct=activeCjk();
  let choices=[],value='',locked=false;
  if(direct){
   value=cfg[directFields[direct]]||'opus';
   choices=[['opus','OPUS-MT'],['m2m',sharedNames.m2m],['nllb',sharedNames.nllb+' · '+tr('非商用')]];
   locked=busy;
  }else if(provider==='local'){
   const name=offlineModelLabel(cfg);
   choices=[['',name]];locked=true
  }else if(provider==='off'){
   choices=[['',tr('不翻译')]];locked=true
  }else{
   value=cfg[provider+'Model']||'';
   choices=modelChoices(provider,value)
  }
  showChoices(list,choices,value,locked||service.disabled)
 }
 function setField(key,value){
  const input=modelInput(key);
  if(!input||input.disabled||!Array.from(input.options).some(o=>o.value===value&&!o.disabled))return;
  input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
  input.dispatchEvent(new Event('change',{bubbles:true}))
 }
 function homeActions(){
  setupProfiles();
  $('#homeProfile').onchange=e=>{
   const name=e.target.value;
   if(!name){leaveScene();setProfile('',[]);commit();return}
   $('#profileSelect').value=name;
   $('#profileSelect').dispatchEvent(new Event('change',{bubbles:true}))
  };
  $('#homeAsr').onchange=e=>setField('asr',e.target.value);
  $('#homeModel').onchange=e=>{
   const key=e.target.dataset.field,input=modelInput(key);
   if(input.tagName==='INPUT'){
    if(!e.target.value){
     homeControls();$('#homeCustomize').click();revealSetting(input);return
    }
    input.value=e.target.value;input.dispatchEvent(new Event('input',{bubbles:true}));
    homeControls();return
   }
   setField(key,e.target.value);
   if(cfg.asr==='local'&&cfg.mode==='folder'&&!cfg.modelDir)$('#modeHint').click()
  };
  $('#homeCustomize').onclick=()=>$('#modeHint').click();
  $('#homeSave').onclick=()=>editName($('#homeEditor').hidden);
  $('#homeCancel').onclick=()=>editName(false);
  $('#homeName').onkeydown=e=>{
   if(e.isComposing)return;
   if(e.key==='Enter'&&!e.ctrlKey){e.preventDefault();$('#homeConfirm').click()}
   if(e.key==='Escape')editName(false)
  };
  $('#homeConfirm').onclick=()=>{
   const name=$('#homeName').value.trim();
   if(!name)return $('#homeName').focus();
   $('#profileScene').checked=$('#homeScene').checked;
   $('#profileName').value=name;$('#confirmProfile').click()
  };
  $('#serviceSetup').onclick=()=>$('#useEngine').click();
  $('#serviceQuick').onchange=e=>setField('service',e.target.value);
  $('#translationModel').onchange=e=>{
   const select=e.target,value=select.value;
   if(select.disabled)return;
   if(activeCjk()){
    const direct=$('#directSelect');
    direct.value=value;direct.dispatchEvent(new Event('change',{bubbles:true}))
   }else if(['ollama','gpt','gemini','custom'].includes(cfg.service)){
    const input=modelInput(cfg.service+'Model');
    if(!value){
     homeControls();$('#serviceSetup').click();revealSetting(input);return
    }
    input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
    homeControls()
   }
  }
 }
 function expandConfig(id,open){
  const button=$('.foldButton[aria-controls="'+id+'"]');
  const content=document.getElementById(id);
  if(!button||!content)return;
  button.setAttribute('aria-expanded',String(open));
  content.hidden=!open;
  if(open&&!reduced())content.animate([{opacity:.2,transform:'translateY(-4px)'},{opacity:1,transform:'translateY(0)'}],
   {duration:180,easing:'ease-out'})
 }
 function setupDisclosure(){
  for(const button of all('.foldButton')){
   button.onclick=()=>expandConfig(button.getAttribute('aria-controls'),button.getAttribute('aria-expanded')!=='true')
  }
  const panels=all('.recordActions details');
  const layout=()=>{
   for(const panel of panels){
    if(!panel.open)continue;
    const room=$('main').getBoundingClientRect().bottom-panel.getBoundingClientRect().bottom-20;
    panel.style.setProperty('--room',Math.max(145,Math.floor(room))+'px')
   }
  };
  for(const panel of panels){
   panel.addEventListener('toggle',()=>{
    if(!panel.open)return;
    for(const other of panels)if(other!==panel)other.open=false;
    layout()
   })
  }
  const closeOutside=e=>{
   if(e.target.closest('#helpPopover,#choiceInline,#choiceSearch'))return;
   for(const panel of panels)if(panel.open&&!panel.contains(e.target))panel.open=false
  };
  document.addEventListener('pointerdown',closeOutside,true);
  document.addEventListener('focusin',closeOutside);
  const observer=new ResizeObserver(layout);
  observer.observe($('main'));observer.observe($('.recordActions'));
  $('main').addEventListener('scroll',layout,{passive:true})
 }
 const sceneCache=new Map();
 let selectedScene='',sceneExplicit=false;
 function requestScene(name){
  if(sceneCache.has(name))return;
  sceneCache.set(name,null);
  command('scene',{name})
 }
 function setScene(name,url=''){
  stage.dataset.backdrop=name;
  stage.style.backgroundImage=url?'url("'+url+'")':'';
  for(const b of all('#scenePicker>button'))b.setAttribute('aria-pressed',String(b.id===name+'Choice'))
 }
 function showScene(name,explicit=false){
  selectedScene=name;sceneExplicit=explicit;
  if(['lake','dawn','desktop'].includes(name)){
   if(!sceneCache.has(name))requestScene(name);
   const image=sceneCache.get(name);
   if(image===null)return;
   if(image)return setScene(name,image);
   if(sceneExplicit)notice(tr('未找到这张背景，已使用备用图片'),false);
   if(name!=='desktop'&&!sceneExplicit)return showScene('desktop');
   return setScene('coast')
  }
  setScene(name)
 }
 async function sceneImage(msg){
  const name=msg.name;
  if(!sceneCache.has(name))return;
  let data=msg.image||'';
  if(data){
   try{
    const img=new Image();img.src=data;await img.decode();
    if(name!=='desktop')$('#'+name+'Choice span').style.backgroundImage='url("'+data+'")'
   }catch{data=''}
  }
  sceneCache.set(name,data);
  if(selectedScene===name)showScene(name,sceneExplicit)
 }
 function begin(native=false){
  nativeLayout=native;requestKey='';measured=null;
  cfg.motionMs??=appearance.motionMs;
  cfg.recentInk??=[];
  cfg.previewScene??='lake';
  showScene(cfg.previewScene)
 }
 function picker(){
  const dialog=$('#scenePicker'),paper=$('#previewPaper'),photo=$('#localPhoto');
  paper.removeAttribute('aria-pressed');paper.setAttribute('aria-haspopup','dialog');
  paper.innerHTML=icon('photo')+'<span></span>';
  paper.onclick=()=>{
   dialog.showModal();
   requestScene('lake');requestScene('dawn')
  };
  $('#closeScene').onclick=()=>dialog.close();
  for(const name of ['lake','dawn','desktop','coast','light','dark'])$('#'+name+'Choice').onclick=()=>{
   dialog.close();cfg.previewScene=name;
   if(name==='desktop')sceneCache.delete(name);
   showScene(name,true);send('config',true)
  };
  $('#photoChoice').onclick=()=>photo.click();
  photo.onchange=async()=>{
   const file=photo.files[0];if(!file)return;
   photo.value='';
   try{
    if(!/^image\/(png|jpeg|webp|avif)$/.test(file.type)||file.size>32*1024*1024)throw Error();
    const url=await new Promise((resolve,reject)=>{
     const reader=new FileReader();reader.onerror=reject;reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file)
    });
    const img=new Image();img.src=url;await img.decode();
    if(dialog.open){selectedScene='photo';setScene('photo',url);dialog.close()}
   }catch{dialog.close();notice(tr('图片无法打开，请换一张图片'))}
  }
 }
 function mount(){
  stage=$('#scene');sample=$('#sample');mounted=true;
  cfg.lessMotion??=false;cfg.recentInk??=[];cfg.motionMs??=appearance.motionMs;
  document.addEventListener('contextmenu',e=>e.preventDefault());
  const navObserver=new ResizeObserver(slideNav);
  for(const node of all('body>header,header nav,header [data-tab],header [data-tab] span,.headerTools'))navObserver.observe(node);
  document.fonts.ready.then(slideNav);
  new ResizeObserver(([e])=>{
   $('.settingsRail').style.setProperty('--mainHeight',Math.floor(e.contentRect.height)+'px')
  }).observe($('main'));
  for(const bar of all('progress')){
   const sync=()=>bar.style.setProperty('--filled',bar.position<0?'100%':100*bar.position+'%');
   new MutationObserver(sync).observe(bar,{attributes:true,attributeFilter:['value','max']});
   sync()
  }
  $('#stageActions').append($('#overlayTools'));
  $('#finishSettings').onclick=()=>chooseTab(previous);
  setupZoom();
  $('#themeQuick').onclick=()=>{cfg.uiTheme=cfg.uiTheme==='dark'?lightTheme:'dark';commit()};
  for(const [selector,name] of Object.entries({'[data-tab=main] i':'lang','[data-tab=style] i':'type','[data-tab=engine] i':'gear','#toggle i':'pop','#replayMotion i':'wind'}))$(selector).innerHTML=icon(name);
  for(const b of all('[data-display]'))b.onclick=()=>{
   cfg.sourceOnly=b.dataset.display==='source';cfg.translationOnly=b.dataset.display==='translation';commit()
  };
  anchors();homeActions();motionPicker();setupRanges();setupDisclosure();setupPreviewPages();
  for(const [i,row] of all('#types .type').entries()){
   const k='color'+(i?'B':'A'),palette=document.createElement('div');
   palette.className='studioColors';
   for(const hex of inks){
    const b=document.createElement('button');b.dataset.ink=hex;b.dataset.inkKey=k;
    b.style.setProperty('--paint',hex);b.onclick=()=>{cfg[k]=hex;commit()};palette.append(b)
   }
   const strip=document.createElement('div');strip.className='inkHistory';strip.hidden=true;
   palette.append(row.querySelector('input[type=color]'));row.append(palette,strip)
  }
  $('#bgOn').onclick=()=>{cfg.opacity=cfg.opacity?0:previousOpacity;commit()};
  $('#saveStyle').onclick=()=>{
   flushRangeIpc();
   const label=$('#saveStyle span');label.textContent=tr('已应用');
   clearTimeout(saveTimer);saveTimer=setTimeout(()=>label.textContent=tr('保存样式'),1300)
  };
  all('.toggleBtn:has(>span:empty),#bgOn').forEach(slideSwitch);
  all('.studioSeg,.alignSet,[data-choice=uiLanguage],[data-choice=proxyMode]').forEach(slideGroup);
  moveCaption();picker();
  new ResizeObserver(place).observe(sample)
 }
 return {mount,reflect,swatches,background,fit,radius,layoutResult,place,changePage,reduced,slideNav,expandConfig,
  motionTiming,motionControls,homeControls,updateProfiles,setProfile,checkProfile,profileStatus,schemeDescription,rememberInk,begin,sceneImage}
})();
