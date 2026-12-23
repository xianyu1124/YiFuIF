'use strict';
const messages={
  "zh": {
    "start": "快速开始",
    "terms": "使用条款与隐私",
    "h1": "听见原声，",
    "h2": "看见双语。",
    "intro": "看直播、会议或视频时，原文与译文同时悬浮显示。直播断线自动重连。两版均内置 YouTube 组件，支持 CPU 和 NVIDIA 显卡，暂不支持 AMD 显卡加速。",
    "code": "查看源码",
    "example": "交互示例",
    "tone": "深色",
    "align": "左对齐",
    "delay": "延迟",
    "f1": "五个离线方向",
    "f2": "四种音源",
    "f3": "保留时间轴",
    "s1": "字幕，放在你想看的地方。",
    "p1": "拖到边缘松手即可吸附，静默 10 秒变淡、30 秒自动隐藏并有输出唤醒。可选 1–10 组字幕，原文、译文分别设置字体、粗体、字号、颜色与对齐。支持本地 TTF / OTF 字体、长句换行预览与统一风格右键菜单。",
    "p2": "左侧独立显示的毫秒数表示从最后一帧音频进入程序到生成字幕的处理时间。它可以隐藏，也不会写进字幕文件。页面中的数值仅作排版演示。",
    "s2": "回看一句，留下一份字幕。",
    "p3": "向上滚动回看，右键选择「返回最新字幕」。每次会话自动生成带时间码的 SRT 和 Markdown。按需导出原文、译文或双语，也可保存为 VTT 或 TXT。",
    "p4": "日志可按信息、调试、警告或错误筛选。控制面板收进托盘后，字幕依然显示。界面支持简体中文、英语和日语。",
    "how1": "完整解压便携包，启动 YiFuIF.exe。使用源码时，请先按指南构建。",
    "how2": "选择音源、原文和译文。保留内置 Tiny，按提示下载对应的直译模型。",
    "how3": "点「开始翻译」，打开悬浮窗。想调整字号或颜色，进入「字幕样式」。",
    "project": "关于本项目",
    "credits": "来源与鸣谢",
    "creditText": "译浮if是独立的 Windows 桌面项目。新增代码采用 Apache-2.0，保留所用上游代码的 MIT 许可。感谢源项目和社区维护者。模型、解码器与其他依赖各自适用其许可。完整清单见仓库 NOTICE 和 NOTICE.md。",
    "top": "回到顶部 ↑",
    "agreement": [
      "权限。请仅处理你有权使用的内容。录音、转写、翻译或分享前，按适用法律和平台约定取得必要授权和同意。系统声音可能包含通知及其他应用的音频。",
      "数据。默认本地英译中由本机处理。接口转写会发送音频片段及所选的术语和上文，接口翻译会发送文字、指令、命中词条和所选上下文。获取模型列表会使用对应服务的地址和密钥。网络音源、模型下载和第三方服务需要联网，可能产生费用。请先核对服务方的数据政策。启用消息推送会将字幕发送至所选接收方，使用前请确认授权。",
      "保存与分享。配置与导入会话使用 Windows 当前账户加密。字幕、备份和诊断日志为可读文件。请保护保存位置，反馈前移除账号、密钥、私有链接、字幕和可识别信息。",
      "准确性。自动结果可能含误译、漏字和时间偏差，重要内容请人工核对。软件按适用许可提供。本页说明使用场景与风险，不减少软件许可授予的权利或法律不可排除的权利。"
    ],
    "home": "产品介绍",
    "guide": "使用指南",
    "skip": "跳到正文",
    "step1": "打开程序",
    "step2": "选择语言",
    "step3": "显示字幕",
    "next": "下一句",
    "route": "日语 → 简体中文",
    "sub1": "日中、日英双向，英译中",
    "sub2": "电脑、麦克风、文件、直播",
    "sub3": "SRT · VTT · TXT · Markdown",
    "captions": "调整字幕样式",
    "export": "查看导出步骤",
    "fullTerms": "完整使用条款",
    "guideIntro": "从第一句字幕到导出时间轴，按任务查找操作步骤。",
    "search": "搜索设置或问题，例如 GPU、断句、导出",
    "contents": "本页目录",
    "empty": "没有找到相关步骤，请试试其他关键词。",
    "reset": "清除搜索",
    "copy": "复制命令",
    "copied": "已复制",
    "fallback": "请选中命令手动复制",
    "params": "查看上游参数对照表（中文）",
    "guideFile": "打开文字版指南",
    "samples": [
      [
        "山の向こうに日が沈む。",
        "太阳缓缓落到山后。"
      ],
      [
        "湖の上を風が渡ります。",
        "微风掠过湖面。"
      ],
      [
        "明日もここで会いましょう。",
        "明天还在这里见吧。"
      ]
    ]
  },
  "en": {
    "start": "Get started",
    "terms": "Use & privacy",
    "h1": "Hear the words.",
    "h2": "Read both.",
    "intro": "Follow videos, streams and calls with bilingual captions and automatic stream reconnection. Both editions include YouTube tools and support CPU and NVIDIA GPUs. AMD GPU acceleration is not yet supported.",
    "code": "Source code",
    "example": "Interactive preview",
    "tone": "Dark",
    "align": "Align left",
    "delay": "Latency",
    "f1": "5 offline directions",
    "f2": "4 input sources",
    "f3": "Timed transcripts",
    "s1": "Put captions where you need them.",
    "p1": "Release near an edge to snap; dims to 60% after 10 seconds of silence and hides after 30 seconds until new captions arrive. Show 1–10 caption pairs with custom fonts, weights, colors, alignment, and a unified context menu.",
    "p2": "The time shown on the left measures processing from the last incoming audio frame to the generated caption. It stays out of exported files. The preview value is illustrative.",
    "s2": "Find a line. Keep a transcript.",
    "p3": "Scroll back, then right-click and select Return to live. Search either language. Each session produces a timed SRT and Markdown transcript. Export either language or both as SRT, VTT or TXT.",
    "p4": "Filter the log by severity and minimize to the system tray while captions stay visible. Switch between Simplified Chinese, English and Japanese in Settings.",
    "how1": "Extract the portable folder and launch YiFuIF.exe. If using source, follow the build guide first.",
    "how2": "Select the audio source and language pair. Keep Tiny and download the suggested translation model.",
    "how3": "Start translation and show the overlay. Adjust color and text size in Caption style.",
    "project": "About this project",
    "credits": "Credits",
    "creditText": "译浮if is an independent Windows project. Original additions use Apache-2.0. Adapted upstream code retains its MIT notice. Our thanks to the projects below and their maintainers. Models, codecs and libraries have separate licenses. See NOTICE and NOTICE.md in the repository.",
    "top": "Back to top ↑",
    "agreement": [
      "Permission. Only process content you are entitled to use. Obtain the permissions and consent required by law and platform terms before recording, transcribing, translating or sharing. System output can include notifications and other apps.",
      "Data flow. The default offline English-to-Chinese mode processes audio on your PC. Transcription APIs receive audio, selected terms and optional context. Translation APIs receive text, instructions, matching glossary entries and selected context. Model lookup uses the selected endpoint and its key. Streams, downloads and remote providers use a network and may incur fees. Review each provider’s data policy. If enabled, chat delivery sends captions to selected recipients. Obtain permission first.",
      "Storage and sharing. Windows user encryption protects settings and imported sessions. Transcripts, backups and logs are readable files. Protect their folders. Remove account details, keys, private URLs, transcripts and personal information before reporting an issue.",
      "Accuracy. Review important output for omissions, mistranslations and timing errors. The software is offered under its applicable licenses. This guidance does not restrict rights under those licenses or mandatory law."
    ],
    "home": "Overview",
    "guide": "User guide",
    "skip": "Skip to content",
    "step1": "Open the app",
    "step2": "Pick a direction",
    "step3": "Show captions",
    "next": "Next",
    "route": "Japanese → English",
    "sub1": "JA ↔ ZH · JA ↔ EN · EN → ZH",
    "sub2": "Desktop, mic, files and streams",
    "sub3": "SRT · VTT · TXT · Markdown",
    "captions": "Style your captions",
    "export": "Export instructions",
    "fullTerms": "Read the terms",
    "guideIntro": "From the first caption to a timed export. Find steps by task or setting.",
    "search": "Search the guide, e.g. GPU, audio, export",
    "contents": "On this page",
    "empty": "No matching steps. Try a different search.",
    "reset": "Clear search",
    "copy": "Copy commands",
    "copied": "Copied",
    "fallback": "Select the commands and copy manually",
    "params": "Upstream option map (Chinese)",
    "guideFile": "Open the text guide",
    "samples": [
      [
        "山の向こうに日が沈む。",
        "The sun sets behind the mountains."
      ],
      [
        "湖の上を風が渡ります。",
        "A breeze sweeps across the lake."
      ],
      [
        "明日もここで会いましょう。",
        "Let’s meet here again tomorrow."
      ]
    ]
  },
  "ja": {
    "start": "使い始める",
    "terms": "利用条件とプライバシー",
    "h1": "音声を聴いて、",
    "h2": "二言語で読む。",
    "intro": "動画や配信、通話に二段字幕を表示。配信の切断時には自動で再接続します。両エディションとも YouTube 用ツールを同梱し、CPU と NVIDIA GPU に対応します。AMD GPU による高速化には現在対応していません。",
    "code": "ソースコード",
    "example": "表示サンプル",
    "tone": "ダーク",
    "align": "左揃え",
    "delay": "処理時間",
    "f1": "5 方向のオフライン翻訳",
    "f2": "4 種類の音源",
    "f3": "時刻付きの履歴",
    "s1": "見やすい位置に字幕を。",
    "p1": "端でドラッグを終えると吸着し、10 秒無出力で 60% に淡色化・30 秒で自動非表示（新規出力で復帰）します。1〜10 組の字幕と個別書体・配色・配置、統一デザインの右クリックメニューに対応します。",
    "p2": "左端のミリ秒表示は、その区間の最後の音声フレームがアプリに届いてから字幕が生成されるまでの時間です。非表示にでき、出力ファイルには入りません。上の数値は表示例です。",
    "s2": "聞き逃した言葉を、後から検索。",
    "p3": "スクロールで戻り、右クリックから「最新の字幕に戻る」を選択。原文と訳文を検索でき、時間情報付きの SRT と Markdown が自動で保存されます。原文、訳文、両方を選び、SRT、VTT、TXT で書き出せます。",
    "p4": "ログは種類別に絞り込めます。トレイに最小化しても字幕は残ります。表示言語は簡体字中国語、英語、日本語から選べます。",
    "how1": "すべて展開して YiFuIF.exe を起動します。ソース版は先にビルドしてください。",
    "how2": "音源と言語を選択します。内蔵の Tiny のまま、案内に沿って直訳モデルを取得します。",
    "how3": "翻訳を開始し、字幕ウィンドウを表示します。色と文字サイズは字幕スタイルで変更できます。",
    "project": "プロジェクトについて",
    "credits": "出典と謝辞",
    "creditText": "译浮ifは独立した Windows アプリです。新規コードには Apache-2.0 が適用され、上流コードの MIT 表示は維持されます。各プロジェクトの開発者の皆様に感謝いたします。モデルやコーデック、ライブラリには個別のライセンスがあります。詳細はリポジトリの NOTICE と NOTICE.md をご覧ください。",
    "top": "先頭へ ↑",
    "agreement": [
      "許可。利用権限のあるコンテンツのみを扱い、録音、文字起こし、翻訳、共有の前に、法令やサービス規約で必要とされる許諾と同意を得てください。PC の音声には他のアプリの音や通知も含まれます。",
      "データ。標準のオフライン英中翻訳は PC 内で処理されます。文字起こし API に音声と指定した用語・文脈が、翻訳 API にテキスト、指示、一致した用語・文脈が送信されます。モデル一覧の取得には選択した接続先とそのキーを使います。配信、モデルの取得、外部サービスには通信が必要で、料金が発生する場合があります。各社の規約を確認してください。 外部送信を有効にすると字幕を指定の宛先へ送信します。事前に許可を確認してください。",
      "保存。設定と読み込んだセッションは Windows アカウントに紐づけて暗号化されます。字幕、バックアップ、ログは平文です。保存先を保護し、不具合の報告前に個人情報、鍵、非公開 URL、字幕などを削除してください。",
      "精度。誤訳や認識漏れ、時間のずれが生じることがあります。重要な内容は人が確認してください。適用されるライセンスおよび強行法規上の権利は、この説明により制限されません。"
    ],
    "home": "製品紹介",
    "guide": "使い方",
    "skip": "本文へ移動",
    "step1": "アプリを開く",
    "step2": "言語を選ぶ",
    "step3": "字幕を表示",
    "next": "次の文",
    "route": "英語 → 日本語",
    "sub1": "日中・日英の双方向、英中",
    "sub2": "PC・マイク・ファイル・配信",
    "sub3": "SRT · VTT · TXT · Markdown",
    "captions": "字幕を調整する",
    "export": "書き出し手順",
    "fullTerms": "利用規約の全文",
    "guideIntro": "最初の字幕から書き出しまで、目的や設定名で手順を探せます。",
    "search": "GPU、区切り、書き出しなどを検索",
    "contents": "このページの内容",
    "empty": "該当する手順がありません。別の言葉で検索してください。",
    "reset": "検索をクリア",
    "copy": "コマンドをコピー",
    "copied": "コピー済み",
    "fallback": "コマンドを選択してコピーしてください",
    "params": "上流オプション対応表（中国語）",
    "guideFile": "テキスト版を開く",
    "samples": [
      [
        "The sun sets behind the mountains.",
        "山の向こうに日が沈む。"
      ],
      [
        "A breeze sweeps across the lake.",
        "湖の上を風が渡ります。"
      ],
      [
        "Let’s meet here again tomorrow.",
        "明日もここで会いましょう。"
      ]
    ]
  }
};

const $=s=>document.querySelector(s);
const page=document.body.dataset.page,select=$('#lang');
const languages=['zh','en','ja'];
const owner=location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
const repo=location.pathname.split('/')[1];
const base=owner&&/^[a-z0-9_-][\w.-]*$/i.test(repo)?'https://github.com/'+owner[1]+'/'+repo+'/blob/main/':'../';
let lang,example=0;
function node(tag,text,cls){
 const el=document.createElement(tag);
 if(text!=null)el.textContent=text;
 if(cls)el.className=cls;
 return el
}
function sample(){
 const [a,b]=messages[lang].samples[example];
 $('#line').parentElement.lang=lang==='ja'?'en':'ja';
 $('#line').textContent=a; $('#translation').textContent=b;
 $('#ms').textContent=[281,193,244][example]+' ms'
}
function filter(){
 const term=$('#search').value.trim().toLocaleLowerCase();
 let count=0;
 for(const section of document.querySelectorAll('#chapters section')){
  const match=section.textContent.toLocaleLowerCase().includes(term);
  section.hidden=!match;
  $('#link-'+section.id).hidden=!match;
  count+=Number(match)
 }
 const status=$('#result');status.replaceChildren();
 if(term){
  if(!count)status.append(node('p',messages[lang].empty));
  const clear=node('button',messages[lang].reset);
  clear.onclick=()=>{$('#search').value='';filter();$('#search').focus()};
  status.append(clear)
 }
}
function mark(id=location.hash||'#quick'){
 for(const a of $('#contents').children){
  if(a.hash===id)a.setAttribute('aria-current','location');
  else a.removeAttribute('aria-current')
 }
}
function documentation(){
 const m=messages[lang],article=$('#chapters'),toc=$('#contents');
 article.replaceChildren();toc.replaceChildren();
 $('#search').placeholder=m.search;$('#search').setAttribute('aria-label',m.search);
 chapters[lang].forEach(({id,title,steps},i)=>{
  const n=String(i+1).padStart(2,'0');
  const link=node('a',title);
  link.href='#'+id;link.id='link-'+id;link.prepend(node('span',n));toc.append(link);
  const section=node('section');section.id=id;
  const h=node('h2',title);h.prepend(node('span',n));section.append(h);
  for(let k=0;k<steps.length;k+=2){
   section.append(node('h3',steps[k]),node('p',steps[k+1]))
  }
  if(id==='updates'){
   const link=node('a',({zh:'更新日志',en:'Changelog',ja:'更新履歴'})[lang]+' ↗');
   link.href=base+'CHANGELOG'+(lang==='zh'?'':'.'+lang)+'.md';section.append(link)
  }
  if(id==='build'){
   const pre=node('pre'),code=node('code',commands),copy=node('button',m.copy);
   pre.append(code);copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(commands);copy.textContent=m.copied}
    catch{copy.textContent=m.fallback;window.getSelection().selectAllChildren(code)}
   };
   section.append(pre,copy);
   const files=node('div',null,'footlinks');
   for(const [title,file] of [[m.params,'UPSTREAM.md'],[m.guideFile,'GUIDE.'+lang+'.md']]){
    const item=node('a',title+' ↗');item.href=base+file;files.append(item)
   }
   section.append(files)
  }
  article.append(section)
 });
 filter();mark()
}
function render(code){
 lang=code;select.value=code;
 const m=messages[lang];
 document.documentElement.lang=lang==='zh'?'zh-Hans':lang;
 document.title='译浮if · '+(page==='guide'?m.guide:m.home);
 document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=m[el.dataset.i]});
 for(const el of document.querySelectorAll('a[data-guide],a[data-home]')){
   el.href=(el.hasAttribute('data-guide')?'guide':'index')+'.html?lang='+lang+el.hash
 }
 for(const el of document.querySelectorAll('[data-file]')){
  el.href=base+(el.dataset.file==='README'?(lang==='zh'?'README.md':'README.'+lang+'.md'):el.dataset.file)
 }
 if(page==='guide'){
   documentation();
   const target=document.getElementById(location.hash.slice(1));
   if(target)target.scrollIntoView()
 }else{
   $('#agreement').replaceChildren(...m.agreement.map(t=>node('p',t)));sample()
 }
}
const preferred=new URL(location.href).searchParams.get('lang')||navigator.language.split('-')[0];
render(languages.includes(preferred)?preferred:'en');
select.onchange=()=>{
 if(page==='guide')$('#search').value='';
 render(select.value);
 if(['https:','http:'].includes(location.protocol)){
  const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url)
 }
};
if(page==='guide'){
 $('#search').addEventListener('input',filter);
 const narrow=matchMedia('(max-width:870px)');
 const toc=$('#toc');
 toc.open=!narrow.matches;
 narrow.addEventListener('change',()=>{toc.open=!narrow.matches});
 $('#contents').addEventListener('click',e=>{
  if(e.target.closest('a')&&narrow.matches)toc.open=false
 });
 window.addEventListener('hashchange',()=>mark());
 let frame=0;
 window.addEventListener('scroll',()=>{
   if(frame)return;
   frame=requestAnimationFrame(()=>{
     frame=0;
     const visible=[...$('#chapters').children].filter(el=>!el.hidden);
     if(!visible.length)return;
     const target=window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3?
        visible[visible.length-1]:visible.filter(el=>el.getBoundingClientRect().top<=90).pop()||visible[0];
     mark('#'+target.id)
   })
 },{passive:true});
 document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
   e.preventDefault();$('#search').focus();$('#search').select()
  }
  if(e.key==='Escape'&&document.activeElement===$('#search')){$('#search').value='';filter()}
 })
}else{
 for(const [id,fn] of Object.entries({tone:b=>$('#captions').classList.toggle('dark',b),align:b=>$('#captions').classList.toggle('left',b),delay:b=>$('#ms').hidden=!b})){
  const btn=document.getElementById(id);
  btn.onclick=()=>{const active=btn.getAttribute('aria-pressed')!=='true';btn.setAttribute('aria-pressed',active);fn(active)}
 }
 $('#next').onclick=()=>{example=(example+1)%messages[lang].samples.length;sample()}
}
