'use strict';
const messages={
  "zh": {
    "start": "快速开始",
    "terms": "使用条款与隐私",
    "h1": "听见原声，",
    "h2": "看见双语。",
    "intro": "在 Windows 上为直播、会议和视频添加双语悬浮字幕。可以只捕获一个应用的声音，在本机完成识别和翻译，或把字幕送到 OBS。",
    "previewLabel": "1.0.0 大版本预告",
    "stableLabel": "当前稳定版",
    "previewNotice": "1.0.0 正式版仍在测试和调整中，界面和操作方式可能有较大变化。本次仅同步源码，不推送应用更新。",
    "previewSource": "查看 1.0.0 源码",
    "previewAlt": "译浮if 1.0.0 测试界面，左侧预览悬浮字幕，右侧设置识别和翻译方案",
    "code": "查看源码",
    "example": "交互示例",
    "tone": "深色",
    "align": "左对齐",
    "delay": "延迟",
    "f1": "离线直译 + Ollama",
    "f2": "单应用与双路音源",
    "f3": "OBS 源与 AI 纪要",
    "archTitle": "译浮if 1.0.0 大版本预告",
    "archDesc": "看直播、开会、练听力，都可以各存一套识别和翻译方案。切换时，两个模型一起换。",
    "archPills": [
      ["一套方案，两个模型","展开方案就能分行查看识别和翻译模型。更换模型后，可以覆盖当前方案或另存为新方案。"],
      ["预览悬浮字幕","滚轮缩放整块字幕。修改字号、行距或圆角时，预览保持原来的缩放比例。"],
      ["边听边回看","本次字幕和悬浮窗预览放在同一页。听漏一句时，直接对照原文和译文。"]
    ],
    "compareTitle": "为什么选择译浮if？",
    "compareDesc": "对比付费云端同传与系统自带字幕：不限时长、隐私留在本地、原生双语体验。",
    "compareHead": ["对比维度", "译浮if (YiFuIF)", "付费云端同传工具", "Windows 实时字幕"],
    "compareRows": [
      ["价格与额度", "100% 免费开源 · 无限时长", "月付订阅或按分钟计费", "免费（仅 Win11）"],
      ["离线与隐私", "全链路本地识别 + 离线/Ollama 意译", "音频上传云端 · 需登录账号", "离线翻译方向有限"],
      ["单应用捕获音频", "支持（只听浏览器/播放器/会议）", "少见，易混入系统通知音", "仅支持全部系统声音"],
      ["OBS 透明浏览器源", "内置本机 HTTP + SSE 字幕页", "需付费版或外部插件", "不支持"],
      ["双路对话 & AI 纪要", "系统+麦克风双路同传 + 一键会议摘要", "仅限高价企业版", "不支持"],
      ["桌面架构与内存", "原生 Rust + WebView2（~35–60 MB）", "Electron 壳（250–500 MB+）", "系统组件"]
    ],
    "benchTitle": "典型硬件延迟与显存参考",
    "benchDesc": "Faster-Whisper（beam=1、自然断句）参考范围，可在程序内「设置 → 性能与加速 → 开始测速」实测你的设备。",
    "benchHead": ["硬件配置", "推荐模型", "加速后端", "典型段延迟", "约占显存 / 内存"],
    "benchRows": [
      ["NVIDIA RTX 4060 (8 GB)", "Large v3 Turbo", "CUDA FP16", "~180–320 ms", "~2.6 GB 显存"],
      ["NVIDIA RTX 3060 (8–12 GB)", "Small / Turbo", "CUDA FP16 / INT8", "~160–420 ms", "~1.2–2.2 GB 显存"],
      ["GTX 1660 / RTX 2060 (6 GB)", "Small", "CUDA INT8/FP16", "~220–480 ms", "~1.0–1.8 GB 显存"],
      ["8 核桌面 / 笔记本 CPU", "Tiny / Base / Small", "CPU INT8", "~260–850 ms", "~0.5–1.6 GB 内存"]
    ],
    "s1": "字幕，放在你想看的地方。",
    "p1": "拖到边缘松手即可吸附，静默 10 秒变淡、30 秒自动隐藏并有输出唤醒。可选 1–10 组字幕，原文、译文分别设置字体、粗体、字号、颜色与对齐。支持本地 TTF / OTF 字体、长句换行预览、OBS 透明源与统一风格右键菜单。",
    "p2": "左侧独立显示的毫秒数表示从最后一帧音频进入程序到生成字幕的处理时间。它可以隐藏，也不会写进字幕文件。页面中的数值仅作排版演示。",
    "s2": "回看一句，留下一份字幕与纪要。",
    "p3": "向上滚动回看，右键选择「返回最新字幕」。每次会话自动生成带时间码的 SRT 和 Markdown，支持导出 VTT / TXT，并可用本地 Ollama 或在线模型一键生成带时间戳的 AI 重点摘要。",
    "p4": "日志可按信息、调试、警告或错误筛选。控制面板收进托盘后，字幕依然显示。界面支持简体中文、英语和日语。",
    "how1": "完整解压便携包，启动 YiFuIF.exe。使用源码时，请先按指南构建。",
    "how2": "跟随 30 秒首次启动向导自动检测显卡，一键套用推荐模型、语言方向与音源。",
    "how3": "点「开始翻译」打开悬浮窗，或在设置中开启 OBS 透明浏览器源直接用于直播录屏。",
    "project": "关于本项目",
    "credits": "来源与鸣谢",
    "creditText": "译浮if是独立的 Windows 桌面项目。新增代码采用 Apache-2.0，保留所用上游代码的 MIT 许可。感谢源项目和社区维护者。模型、解码器与其他依赖各自适用其许可。完整清单见仓库 NOTICE 和 NOTICE.md。",
    "top": "回到顶部 ↑",
    "agreement": [
      "权限。请仅处理你有权使用的内容。录音、转写、翻译或分享前，按适用法律和平台约定取得必要授权和同意。系统声音可能包含通知及其他应用的音频。",
      "数据。默认本地英译中与本机 Ollama 由本机处理。接口转写会发送音频片段及所选的术语和上文，接口翻译或 AI 摘要会发送文字、指令、命中词条和所选上下文。获取模型列表会使用对应服务的地址和密钥。网络音源、模型下载和第三方服务需要联网，可能产生费用。请先核对服务方的数据政策。启用消息推送会将字幕发送至所选接收方，使用前请确认授权。",
      "保存与分享。配置与导入会话使用 Windows 当前账户加密。字幕、摘要、备份和诊断日志为可读文件。请保护保存位置，反馈前移除账号、密钥、私有链接、字幕和可识别信息。",
      "准确性。自动结果可能含误译、漏字和时间偏差，重要内容请人工核对。软件按适用许可提供。本页说明使用场景与风险，不减少软件许可授予的权利或法律不可排除的权利。"
    ],
    "home": "产品介绍",
    "guide": "使用指南",
    "skip": "跳到正文",
    "step1": "解压启动",
    "step2": "30 秒硬件向导",
    "step3": "悬浮窗或 OBS",
    "next": "下一句",
    "route": "日语 → 简体中文",
    "sub1": "5 个离线直译 + 本地大模型意译",
    "sub2": "单应用捕获 · 双路对话 · 直播",
    "sub3": "透明 OBS 字幕 · SRT · AI 摘要",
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
      ["山の向こうに日が沈む。", "太阳缓缓落到山后。"],
      ["湖の上を風が渡ります。", "微风掠过湖面。"],
      ["明日もここで会いましょう。", "明天还在这里见吧。"]
    ]
  },
  "en": {
    "start": "Get started",
    "terms": "Use & privacy",
    "h1": "Hear the words.",
    "h2": "Read both.",
    "intro": "Add bilingual captions to live streams, meetings and videos on Windows. Capture a single app, recognize and translate speech locally, or send captions to OBS.",
    "previewLabel": "1.0.0 preview",
    "stableLabel": "Stable release",
    "previewNotice": "Version 1.0.0 is still in testing. The layout and workflows may change significantly before release. Only source code is available. No app update is rolling out.",
    "previewSource": "View 1.0.0 source",
    "previewAlt": "YiFuIF 1.0.0 preview with a bilingual overlay on the left and a model preset on the right",
    "code": "Source code",
    "example": "Interactive preview",
    "tone": "Dark",
    "align": "Align left",
    "delay": "Latency",
    "f1": "Offline MT + Ollama",
    "f2": "Per-app & dual audio",
    "f3": "OBS source & AI notes",
    "archTitle": "YiFuIF 1.0.0 preview",
    "archDesc": "Save a speech model and a translation model together. Switch from a live stream to a meeting by choosing a single preset.",
    "archPills": [
      ["One preset for both models","See speech and translation models on separate lines. Save changes to the current preset or create a new one."],
      ["Preview the overlay","Zoom with the mouse wheel. The scale stays fixed while you adjust text size, line spacing and corners."],
      ["Catch up as you listen","The overlay preview and session transcript share one screen. Compare a missed line with its translation while the stream continues."]
    ],
    "compareTitle": "Why YiFuIF?",
    "compareDesc": "Compare against paid cloud caption tools and Windows Live Captions: unlimited local hours, private by default.",
    "compareHead": ["Capability", "YiFuIF (译浮if)", "Paid Cloud Captions", "Windows Live Captions"],
    "compareRows": [
      ["Price & quota", "100% Free & Open Source · Unlimited", "$10–$30/mo or per-minute", "Free (Win11 only)"],
      ["Offline & privacy", "Fully local ASR + Offline / Ollama LLM", "Cloud upload · Account required", "Limited offline translation"],
      ["Per-app audio capture", "Yes (isolate browser, player, calls)", "Rare; mixes notification pings", "System-wide only"],
      ["OBS browser source", "Built-in loopback HTTP + SSE overlay", "Paid tier or extra plugin", "Not supported"],
      ["Dual-channel & AI notes", "Remote + Mic simultaneous + AI summary", "Enterprise bots only", "Not supported"],
      ["Desktop footprint", "Native Rust + WebView2 (~35–60 MB)", "Electron (~250–500 MB+)", "System component"]
    ],
    "benchTitle": "Typical hardware latency & VRAM reference",
    "benchDesc": "Reference Faster-Whisper figures (beam=1, natural pacing). Run Settings → Performance & GPU → Run benchmark to test your PC.",
    "benchHead": ["Hardware profile", "Recommended ASR", "Backend", "Typical latency", "Approx. VRAM / RAM"],
    "benchRows": [
      ["NVIDIA RTX 4060 (8 GB)", "Large v3 Turbo", "CUDA FP16", "~180–320 ms", "~2.6 GB VRAM"],
      ["NVIDIA RTX 3060 (8–12 GB)", "Small / Turbo", "CUDA FP16 / INT8", "~160–420 ms", "~1.2–2.2 GB VRAM"],
      ["GTX 1660 / RTX 2060 (6 GB)", "Small", "CUDA INT8/FP16", "~220–480 ms", "~1.0–1.8 GB VRAM"],
      ["8-Core Desktop / Laptop CPU", "Tiny / Base / Small", "CPU INT8", "~260–850 ms", "~0.5–1.6 GB RAM"]
    ],
    "s1": "Put captions where you need them.",
    "p1": "Release near an edge to snap; dims to 60% after 10 seconds of silence and hides after 30 seconds until new captions arrive. Show 1–10 caption pairs with custom fonts, weights, colors, OBS transparent source, and a unified context menu.",
    "p2": "The time shown on the left measures processing from the last incoming audio frame to the generated caption. It stays out of exported files. The preview value is illustrative.",
    "s2": "Find a line. Keep a transcript and summary.",
    "p3": "Scroll back, then right-click and select Return to live. Each session produces a timed SRT and Markdown transcript, exports to SRT/VTT/TXT, and can generate 1-click timestamped AI meeting notes via Ollama or online LLMs.",
    "p4": "Filter the log by severity and minimize to the system tray while captions stay visible. Switch between Simplified Chinese, English and Japanese in Settings.",
    "how1": "Extract the portable folder and launch YiFuIF.exe. If using source, follow the build guide first.",
    "how2": "Complete the 30-second first-run wizard to auto-configure your GPU/CPU preset, languages, and audio source.",
    "how3": "Start translation to show the floating overlay, or enable OBS Browser Source for live streaming.",
    "project": "About this project",
    "credits": "Credits",
    "creditText": "译浮if is an independent Windows project. Original additions use Apache-2.0. Adapted upstream code retains its MIT notice. Our thanks to the projects below and their maintainers. Models, codecs and libraries have separate licenses. See NOTICE and NOTICE.md in the repository.",
    "top": "Back to top ↑",
    "agreement": [
      "Permission. Only process content you are entitled to use. Obtain the permissions and consent required by law and platform terms before recording, transcribing, translating or sharing. System output can include notifications and other apps.",
      "Data flow. The default offline mode and local Ollama run on your PC. Transcription APIs receive audio, selected terms and optional context. Translation or AI summary APIs receive text, instructions, matching glossary entries and selected context. Streams, downloads and remote providers use a network and may incur fees. Review each provider’s data policy. If enabled, chat delivery sends captions to selected recipients. Obtain permission first.",
      "Storage and sharing. Windows user encryption protects settings and imported sessions. Transcripts, summaries, backups and logs are readable files. Protect their folders. Remove account details, keys, private URLs, transcripts and personal information before reporting an issue.",
      "Accuracy. Review important output for omissions, mistranslations and timing errors. The software is offered under its applicable licenses. This guidance does not restrict rights under those licenses or mandatory law."
    ],
    "home": "Overview",
    "guide": "User guide",
    "skip": "Skip to content",
    "step1": "Extract & launch",
    "step2": "30s hardware wizard",
    "step3": "Overlay or OBS",
    "next": "Next",
    "route": "Japanese → English",
    "sub1": "5 offline pairs + Local Ollama LLM",
    "sub2": "Per-app · Dual-channel · Live streams",
    "sub3": "OBS overlay · SRT · AI meeting notes",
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
      ["山の向こうに日が沈む。", "The sun sets behind the mountains."],
      ["湖の上を風が渡ります。", "A breeze sweeps across the lake."],
      ["明日もここで会いましょう。", "Let’s meet here again tomorrow."]
    ]
  },
  "ja": {
    "start": "使い始める",
    "terms": "利用条件とプライバシー",
    "h1": "音声を聴いて、",
    "h2": "二言語で読む。",
    "intro": "Windows でライブ配信や会議、動画に二言語字幕を重ねて表示。アプリごとの音声取得、ローカルでの音声認識と翻訳、OBS への字幕出力に対応しています。",
    "previewLabel": "1.0.0 の新機能を先行紹介",
    "stableLabel": "現行の安定版",
    "previewNotice": "1.0.0 正式版に向けてテストと調整を進めています。画面構成や操作方法が大きく変わる可能性があります。今回はソースコードのみの公開で、アプリの更新は配信しません。",
    "previewSource": "1.0.0 のソースコード",
    "previewAlt": "译浮if 1.0.0 のプレビュー画面。左に二言語字幕、右に音声認識と翻訳のプランを表示",
    "code": "ソースコード",
    "example": "表示サンプル",
    "tone": "ダーク",
    "align": "左揃え",
    "delay": "処理時間",
    "f1": "オフライン + Ollama",
    "f2": "アプリ別・2 チャンネル",
    "f3": "OBS ソース・AI 要約",
    "archTitle": "译浮if 1.0.0 大型アップデート予告",
    "archDesc": "配信や会議、語学学習に合わせて音声認識と翻訳のモデルをセットで保存。プランを選ぶだけで両方を切り替えられます。",
    "archPills": [
      ["2 つのモデルをまとめて管理","プランを開くと、認識と翻訳のモデルが別々の行に表示されます。変更は上書き保存も別名保存もできます。"],
      ["字幕を実際の比率で確認","マウスホイールでプレビューの倍率を調整。文字サイズや行間、角の丸みを変えても倍率はそのままです。"],
      ["聞き逃したらその場で確認","字幕プレビューと今回の字幕を同じ画面に表示。配信を見ながら、原文と訳文を見比べられます。"]
    ],
    "compareTitle": "なぜ YiFuIF を選ぶのか？",
    "compareDesc": "有料クラウド翻訳や OS 標準字幕との比較。時間制限なし、音声はローカル完結。",
    "compareHead": ["比較項目", "YiFuIF (译浮if)", "有料クラウド翻訳ツール", "Windows ライブ キャプション"],
    "compareRows": [
      ["価格と制限", "完全無料・オープンソース・無制限", "月額課金または従量課金", "無料（Win11 のみ）"],
      ["オフライン・保護", "ローカル認識 + オフライン / Ollama", "音声を外部送信・アカウント必須", "オフライン翻訳は限定的"],
      ["アプリ別キャプチャ", "対応（ブラウザーや会議を分離）", "通知音が混入しやすい", "PC 全体のみ"],
      ["OBS 透過ソース", "ローカル HTTP + SSE を内蔵", "有料プランや外部プラグイン", "非対応"],
      ["2 チャンネル・AI 要約", "PC+マイク同時通訳 + AI 議事録", "法人向けボットのみ", "非対応"],
      ["設計とメモリ", "ネイティブ Rust + WebView2 (~35–60 MB)", "Electron (250–500 MB+)", "OS 標準機能"]
    ],
    "benchTitle": "ハードウェア別の遅延・VRAM 目安",
    "benchDesc": "Faster-Whisper（beam=1・自然区切り）の参考値です。「設定 → 性能と高速化 → 速度を計測」で実測できます。",
    "benchHead": ["ハードウェア", "推奨モデル", "バックエンド", "遅延目安", "VRAM / RAM 目安"],
    "benchRows": [
      ["NVIDIA RTX 4060 (8 GB)", "Large v3 Turbo", "CUDA FP16", "~180–320 ms", "~2.6 GB VRAM"],
      ["NVIDIA RTX 3060 (8–12 GB)", "Small / Turbo", "CUDA FP16 / INT8", "~160–420 ms", "~1.2–2.2 GB VRAM"],
      ["GTX 1660 / RTX 2060 (6 GB)", "Small", "CUDA INT8/FP16", "~220–480 ms", "~1.0–1.8 GB VRAM"],
      ["8 コア CPU（GPU なし）", "Tiny / Base / Small", "CPU INT8", "~260–850 ms", "~0.5–1.6 GB RAM"]
    ],
    "s1": "見やすい位置に字幕を。",
    "p1": "端でドラッグを終えると吸着し、10 秒無出力で 60% に淡色化・30 秒で自動非表示（新規出力で復帰）します。1〜10 組の字幕、OBS 透過ソース、統一デザインの右クリックメニューに対応します。",
    "p2": "左端のミリ秒表示は、その区間の最後の音声フレームがアプリに届いてから字幕が生成されるまでの時間です。非表示にでき、出力ファイルには入りません。上の数値は表示例です。",
    "s2": "聞き逃した言葉を、検索して要約。",
    "p3": "スクロールで戻り、右クリックから「最新の字幕に戻る」を選択。時間情報付きの SRT・Markdown 自動保存、VTT/TXT 書き出し、Ollama やオンライン LLM によるワンクリック AI 要約に対応します。",
    "p4": "ログは種類別に絞り込めます。トレイに最小化しても字幕は残ります。表示言語は簡体字中国語、英語、日本語から選べます。",
    "how1": "すべて展開して YiFuIF.exe を起動します。ソース版は先にビルドしてください。",
    "how2": "30 秒の初回ガイドでハードウェア推奨構成・翻訳方向・音源をワンクリック設定します。",
    "how3": "翻訳を開始して字幕を表示、または設定から OBS 透過ブラウザーソースを有効にします。",
    "project": "プロジェクトについて",
    "credits": "出典と謝辞",
    "creditText": "译浮ifは独立した Windows アプリです。新規コードには Apache-2.0 が適用され、上流コードの MIT 表示は維持されます。各プロジェクトの開発者の皆様に感謝いたします。モデルやコーデック、ライブラリには個別のライセンスがあります。詳細はリポジトリの NOTICE と NOTICE.md をご覧ください。",
    "top": "先頭へ ↑",
    "agreement": [
      "許可。利用権限のあるコンテンツのみを扱い、録音、文字起こし、翻訳、共有の前に、法令やサービス規約で必要とされる許諾と同意を得てください。PC の音声には他のアプリの音や通知も含まれます。",
      "データ。標準のオフライン翻訳とローカル Ollama は PC 内で処理されます。文字起こし API に音声と指定した用語・文脈が、翻訳や AI 要約 API にテキスト、指示、一致した用語・文脈が送信されます。配信、モデルの取得、外部サービスには通信が必要で、料金が発生する場合があります。各社の規約を確認してください。外部送信を有効にすると字幕を指定の宛先へ送信します。事前に許可を確認してください。",
      "保存。設定と読み込んだセッションは Windows アカウントに紐づけて暗号化されます。字幕、要約、バックアップ、ログは平文です。保存先を保護し、不具合の報告前に個人情報、鍵、非公開 URL、字幕などを削除してください。",
      "精度。誤訳や認識漏れ、時間のずれが生じることがあります。重要な内容は人が確認してください。適用されるライセンスおよび強行法規上の権利は、この説明により制限されません。"
    ],
    "home": "製品紹介",
    "guide": "使い方",
    "skip": "本文へ移動",
    "step1": "展開して起動",
    "step2": "30 秒初回ガイド",
    "step3": "字幕窓・OBS",
    "next": "次の文",
    "route": "英語 → 日本語",
    "sub1": "5 方向の直訳 + ローカル LLM",
    "sub2": "アプリ別・2 チャンネル・配信",
    "sub3": "OBS 透過字幕・SRT・AI 要約",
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
      ["The sun sets behind the mountains.", "山の向こうに日が沈む。"],
      ["A breeze sweeps across the lake.", "湖の上を風が渡ります。"],
      ["Let’s meet here again tomorrow.", "明日もここで会いましょう。"]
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
function buildTable(table,headers,rows,highlightCol){
 const thead=document.createElement('thead'),hr=document.createElement('tr');
 for(const h of headers)hr.append(node('th',h));
 thead.append(hr);
 const tbody=document.createElement('tbody');
 for(const row of rows){
  const tr=document.createElement('tr');
  row.forEach((cell,i)=>tr.append(node('td',cell,i===highlightCol?'hl':'')));
  tbody.append(tr)
 }
 table.replaceChildren(thead,tbody)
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
 document.title='译浮if · '+(page==='guide'?m.guide:m.home+' · '+m.previewLabel);
 document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=m[el.dataset.i]});
 for(const el of document.querySelectorAll('a[data-guide],a[data-home]')){
   el.href=(el.hasAttribute('data-guide')?'guide':'index')+'.html?lang='+lang+el.hash
 }
 for(const el of document.querySelectorAll('[data-file]')){
  el.href=el.dataset.file==='README'&&lang==='zh'&&base==='../'&&document.querySelector('meta[name="yifu-portable"]')?'README.zh.md':base+(el.dataset.file==='README'?(lang==='en'?'README.md':'README.'+lang+'.md'):el.dataset.file)
 }
 if(page==='guide'){
   documentation();
   const target=document.getElementById(location.hash.slice(1));
   if(target)target.scrollIntoView()
 }else{
   $('#previewImage').src=lang==='zh'?'assets/promo-cover.png':'assets/v1-'+lang+'.png';
   $('#previewImage').alt=m.previewAlt;
   $('#agreement').replaceChildren(...m.agreement.map(t=>node('p',t)));
   $('#archPills').replaceChildren(...m.archPills.map(([title,desc])=>{
    const card=node('div',null,'archPill');
    card.append(node('strong',title),node('p',desc));
    return card
   }));
   buildTable($('#compareTable'),m.compareHead,m.compareRows,1);
   buildTable($('#benchTable'),m.benchHead,m.benchRows,-1);
   sample()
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
