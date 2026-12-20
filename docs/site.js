'use strict';
const messages={
  "zh": {
    "features": "功能",
    "start": "快速开始",
    "terms": "使用条款与隐私",
    "h1": "听见原声，",
    "h2": "看见双语。",
    "intro": "译浮if把原文和译文放在同一扇悬浮窗里。日中、日英双向及英译中可在下载对应模型后离线完成，错过一句，滚动鼠标就能找回来。",
    "code": "查看源码",
    "example": "排版示例",
    "translation": "今日天气晴朗。",
    "tone": "深色背景",
    "align": "左对齐",
    "delay": "延迟",
    "f1": "日中、日英双向直译",
    "f2": "可调节悬浮字幕",
    "f3": "SRT · VTT · TXT · Markdown",
    "s1": "字幕，放在你想看的地方。",
    "p1": "拖动字幕窗，靠近屏幕或窗口边缘就能吸附。选择 1 至 5 组字幕，分别调整原文和译文的颜色、字号与对齐方式。窗口变窄时，长句会自动换行。",
    "p2": "每句开头的毫秒数表示从最后一帧音频进入程序到生成字幕的处理时间。它可以隐藏，也不会写进字幕文件。页面中的数值仅作排版演示。",
    "s2": "回看一句，留下一份字幕。",
    "p3": "向上滚动回看，右键返回最新。每次会话自动生成带时间码的 SRT 和 Markdown。按需导出原文、译文或双语，也可保存为 VTT 或 TXT。",
    "p4": "日志可按信息、调试、警告或错误筛选。控制面板收进托盘后，字幕依然显示。界面支持简体中文、英语和日语。",
    "how1": "在 Windows x64 上按仓库 README 构建程序，保留程序旁的引擎、模型和运行库。",
    "how2": "启动译浮if，选择电脑声音、麦克风、本地文件或支持的直播链接。先在「翻译服务」选择并下载所需模型。日中两个方向可分别切换 OPUS-MT、M2M100 或 NLLB（仅限非商业研究）。「设置 → 识别与 GPU」可按本机配置推荐模型、安装 GPU 运行库并测速。",
    "how3": "点「开始翻译」。打开「字幕样式」微调显示，进入「记录」查找字幕文件。",
    "build": "阅读构建说明",
    "project": "关于本项目",
    "credits": "来源、许可与鸣谢",
    "creditText": "译浮if是独立的 Windows 桌面项目。新增代码采用 Apache-2.0，保留所用上游代码的 MIT 许可。感谢源项目和社区维护者。模型、解码器与其他依赖各自适用其许可。完整清单见仓库 NOTICE 和 NOTICE.md。",
    "top": "回到顶部 ↑",
    "agreement": [
      "权限。请仅处理你有权使用的内容。录音、转写、翻译或分享前，按适用法律和平台约定取得必要授权和同意。系统声音可能包含通知及其他应用的音频。",
      "数据。默认本地英译中由本机处理。接口转写会发送音频片段及所选的术语和上文，接口翻译会发送文字、指令、命中词条和所选上下文。获取模型列表会使用对应服务的地址和密钥。网络音源、模型下载和第三方服务需要联网，可能产生费用。请先核对服务方的数据政策。",
      "保存与分享。配置与导入会话使用 Windows 当前账户加密。字幕、备份和诊断日志为可读文件。请保护保存位置，反馈前移除账号、密钥、私有链接、字幕和可识别信息。",
      "准确性。自动结果可能含误译、漏字和时间偏差，重要内容请人工核对。软件按适用许可提供。本页说明使用场景与风险，不减少软件许可授予的权利或法律不可排除的权利。"
    ]
  },
  "en": {
    "features": "Features",
    "start": "Get started",
    "terms": "Use & privacy",
    "h1": "One voice.",
    "h2": "Two lines.",
    "intro": "Keep the original and its translation together in a floating window. Download one language pair at a time for direct offline Japanese ↔ Chinese, Japanese ↔ English and English → Chinese translation.",
    "code": "Source code",
    "example": "Layout preview",
    "translation": "今日天气晴朗。",
    "tone": "Dark backdrop",
    "align": "Align left",
    "delay": "Latency",
    "f1": "Offline JA ↔ ZH · JA ↔ EN",
    "f2": "Floating captions",
    "f3": "SRT · VTT · TXT · Markdown",
    "s1": "Put captions where you need them.",
    "p1": "Drag to a window or screen edge to snap. Show one to five pairs and set the font, color and alignment of each language separately. Longer sentences wrap as you narrow the window.",
    "p2": "The optional time in milliseconds measures processing from the last incoming audio frame to the generated caption. It stays out of exported files. The preview value is illustrative.",
    "s2": "Find a line. Keep a transcript.",
    "p3": "Scroll back, then right-click to go live. Search either language. Each session produces a timed SRT and Markdown transcript. Export either language or both as SRT, VTT or TXT.",
    "p4": "Filter the log by severity and minimize to the system tray while captions stay visible. Switch between Simplified Chinese, English and Japanese in Settings.",
    "how1": "Build on Windows x64 using the repository README. Keep the engine, models and runtime next to the executable.",
    "how2": "Choose system audio, a microphone, a file or a supported stream. Download models in Settings → Translation. For Japanese ↔ Chinese, choose OPUS-MT, M2M100 or NLLB (noncommercial research only). Manage GPU acceleration under Speech & GPU.",
    "how3": "Select 开始翻译 to start. Adjust the overlay under 字幕样式 and find your transcript under 记录.",
    "build": "Read the build guide",
    "project": "About this project",
    "credits": "Credits and licensing",
    "creditText": "译浮if is an independent Windows project. Original additions use Apache-2.0. Adapted upstream code retains its MIT notice. Our thanks to the projects below and their maintainers. Models, codecs and libraries have separate licenses. See NOTICE and NOTICE.md in the repository.",
    "top": "Back to top ↑",
    "agreement": [
      "Permission. Only process content you are entitled to use. Obtain the permissions and consent required by law and platform terms before recording, transcribing, translating or sharing. System output can include notifications and other apps.",
      "Data flow. The default offline English-to-Chinese mode processes audio on your PC. Transcription APIs receive audio, selected terms and optional context. Translation APIs receive text, instructions, matching glossary entries and selected context. Model lookup uses the selected endpoint and its key. Streams, downloads and remote providers use a network and may incur fees. Review each provider’s data policy.",
      "Storage and sharing. Windows user encryption protects settings and imported sessions. Transcripts, backups and logs are readable files. Protect their folders. Remove account details, keys, private URLs, transcripts and personal information before reporting an issue.",
      "Accuracy. Review important output for omissions, mistranslations and timing errors. The software is offered under its applicable licenses. This guidance does not restrict rights under those licenses or mandatory law."
    ]
  },
  "ja": {
    "features": "機能",
    "start": "使い始める",
    "terms": "利用条件とプライバシー",
    "h1": "音声を聞いて、",
    "h2": "二言語で読む。",
    "intro": "原文と訳文を一つの字幕ウィンドウに表示。日中・中日・日英・英日・英中の各モデルを必要な分だけ取得し、オフラインで翻訳できます。聞き逃したらスクロールで戻れます。",
    "code": "ソースコード",
    "example": "表示サンプル",
    "translation": "今日天气晴朗。",
    "tone": "暗い背景",
    "align": "左揃え",
    "delay": "処理時間",
    "f1": "日中・日英の双方向直接翻訳",
    "f2": "字幕ウィンドウ",
    "f3": "SRT · VTT · TXT · Markdown",
    "s1": "見やすい位置に字幕を。",
    "p1": "画面やウィンドウの端にドラッグすると吸着します。1〜5 組の字幕を表示でき、原文と訳文の書体、色、配置を個別に調整できます。長文は幅に合わせて折り返します。",
    "p2": "冒頭のミリ秒は、その区間の最後の音声フレームがアプリに届いてから字幕が生成されるまでの時間です。非表示にでき、出力ファイルには入りません。上の数値は表示例です。",
    "s2": "聞き逃した言葉を、後から検索。",
    "p3": "スクロールで戻り、右クリックで最新の字幕へ。原文と訳文を検索でき、時間情報付きの SRT と Markdown が自動で保存されます。原文、訳文、両方を選び、SRT、VTT、TXT で書き出せます。",
    "p4": "ログは種類別に絞り込めます。トレイに最小化しても字幕は残ります。表示言語は簡体字中国語、英語、日本語から選べます。",
    "how1": "Windows x64 で README の手順に従ってビルドし、エンジン、モデル、ランタイムを実行ファイルの隣に置きます。",
    "how2": "PC の音声、マイク、ファイル、または対応する配信を選びます。「翻訳サービス」で必要なモデルを取得します。日中・中日では OPUS-MT、M2M100、NLLB（非商用の研究限定）を切り替えられます。「設定 → 認識と GPU」で推奨モデルの確認、GPU ライブラリの導入、速度測定ができます。",
    "how3": "「开始翻译」で開始します。「字幕样式」で表示を調整し、「记录」で保存した字幕を確認できます。",
    "build": "ビルド手順を読む",
    "project": "プロジェクトについて",
    "credits": "出典・ライセンス・謝辞",
    "creditText": "译浮ifは独立した Windows アプリです。新規コードには Apache-2.0 が適用され、上流コードの MIT 表示は維持されます。各プロジェクトの開発者の皆様に感謝いたします。モデルやコーデック、ライブラリには個別のライセンスがあります。詳細はリポジトリの NOTICE と NOTICE.md をご覧ください。",
    "top": "先頭へ ↑",
    "agreement": [
      "許可。利用権限のあるコンテンツのみを扱い、録音、文字起こし、翻訳、共有の前に、法令やサービス規約で必要とされる許諾と同意を得てください。PC の音声には他のアプリの音や通知も含まれます。",
      "データ。標準のオフライン英中翻訳は PC 内で処理されます。文字起こし API に音声と指定した用語・文脈が、翻訳 API にテキスト、指示、一致した用語・文脈が送信されます。モデル一覧の取得には選択した接続先とそのキーを使います。配信、モデルの取得、外部サービスには通信が必要で、料金が発生する場合があります。各社の規約を確認してください。",
      "保存。設定と読み込んだセッションは Windows アカウントに紐づけて暗号化されます。字幕、バックアップ、ログは平文です。保存先を保護し、不具合の報告前に個人情報、鍵、非公開 URL、字幕などを削除してください。",
      "精度。誤訳や認識漏れ、時間のずれが生じることがあります。重要な内容は人が確認してください。適用されるライセンスおよび強行法規上の権利は、この説明により制限されません。"
    ]
  }
};

const $=s=>document.querySelector(s);
const select=$('#lang');
function render(lang){
 const m=messages[lang];
 document.documentElement.lang=lang==='zh'?'zh-Hans':lang;
 select.value=lang;
 document.title='译浮if — '+m.h1+' '+m.h2;
 document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=m[el.dataset.i]});
 $('#agreement').replaceChildren(...m.agreement.map(t=>{
    const p=document.createElement('p');p.textContent=t;return p;
 }));
 const owner=location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
 const repo=location.pathname.split('/')[1];
 const base=owner&&/^[a-z0-9_-][\w.-]*$/i.test(repo)?'https://github.com/'+owner[1]+'/'+repo+'/blob/main/':'../';
 const guide=lang==='zh'?'README.md':'README.'+lang+'.md';
 document.querySelectorAll('[data-repo]').forEach(a=>a.href=base+guide);
}
const preferred=new URL(location.href).searchParams.get('lang')||navigator.language.split('-')[0];
render(['zh','en','ja'].includes(preferred)?preferred:'en');
select.onchange=()=>{
 render(select.value);
 if(location.protocol==='https:'||location.protocol==='http:'){
    const url=new URL(location.href);url.searchParams.set('lang',select.value);history.replaceState(null,'',url)
 }
};
for(const [id,fn] of Object.entries({tone:b=>$('#captions').classList.toggle('dark',b),align:b=>$('#captions').classList.toggle('left',b),delay:b=>$('#ms').hidden=!b})){
 const btn=document.getElementById(id);
 btn.onclick=()=>{const active=btn.getAttribute('aria-pressed')!=='true';btn.setAttribute('aria-pressed',active);fn(active)}
}
