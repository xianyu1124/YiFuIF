'use strict';
const commands="uv venv --python 3.12 .runtime\nuv pip install --python .runtime/Scripts/python.exe -r engine/requirements.txt\ncargo build --release --locked\n.runtime/Scripts/python.exe tools/package.py\n.\\dist\\YiFuIF\\YiFuIF.exe";
const chapters={
  "zh": [
    {
      "id": "compatibility",
      "title": "选择 Windows 版本",
      "steps": [
        "x64 · 正式版",
        "Intel 或 AMD 64 位电脑选这一版。Full 内置 NVIDIA 运行库。只用 CPU 或已有兼容运行库时选 Lite。两版均支持自动更新。",
        "ARM64 Lite · 兼容性测试",
        "适用于 Windows 11 ARM64，内置原生识别和本地翻译组件。尚未在 ARM64 实机验证启动、收音和听译。",
        "x86 Lite · 兼容性测试",
        "适用于 32 位 Windows。本地识别使用 whisper.cpp，需 AVX2，仅支持 Tiny 或 Base 系列。翻译需使用 API 或 Ollama，不支持 CTranslate2 离线翻译包。也可仅转写。已在 AMD64 上运行 32 位进程，尚未在 32 位系统验证。",
        "两个测试版的共同限制",
        "仅使用 CPU，需要 WebView2，不支持 x64 扩展和自动更新。请手动下载并完整解压到新目录，保留原版、Data 和模型目录。未内置 Deno，部分直播直链可能无法解析，可改用浏览器单标签页收音。"
      ]
    },
    {
      "id": "quick",
      "title": "第一句字幕",
      "steps": [
        "从完整便携包开始",
        "在可写目录完整解压，打开 YiFuIF.exe。保留同级 engine、runtime、models。源码包不含可执行程序，需要先按文末步骤构建。",
        "选择音源和方向",
        "选择「电脑声音」和语言方向，先用 Tiny 识别。选择本地翻译模型或已配置的服务，x86 版请选择 API 或 Ollama。缺少模型时按提示下载，仅需原文时选择仅转写。",
        "显示浮窗",
        "播放一段有权使用的对话，点「开始翻译」和「显示悬浮窗」。看到第一句后就可以最小化到托盘。按 Ctrl + K 可搜索设置。",
        "首次启动向导",
        "新安装会引导你检查硬件、选择场景和音源、确认配置。升级时会保留已有设置。在「设置 → 界面与窗口」可以重新打开向导。"
      ]
    },
    {
      "id": "models",
      "title": "选模型与 GPU",
      "steps": [
        "先选识别，再选翻译",
        "在「识别与翻译方案」中选择识别模型和翻译服务。修改后可保存到当前方案或另存为新方案。选中「完整场景」还会保存音源与词典等设置。已有模型未显示时，到「设置 → 模型管理 → 本地模型与组件」添加原有目录并重新查找。",
        "离线语言对",
        "本地直译支持日中、日英双向和英译中。支持的模型随语言方向变化，首次下载需要联网。NLLB 仅限非商业研究。术语词典按语言方向保存。",
        "本地模型查找",
        "模型管理会分别显示已就绪的识别和翻译模型数量。若 Ollama 模型放在自定义目录，请把包含 manifests 和 blobs 的目录加入本地搜索路径。磁盘上存在的模型仍需通过正在运行的 Ollama 服务调用。",
        "Vulkan 加速（按需安装）",
        "在「设置 → 性能与加速」检查实际设备。点击「安装 Vulkan 组件」后，程序会下载并校验约 39 MB 的运行库，用 Tiny 验证推理。安装成功后选择 Vulkan。双显卡电脑上，Vulkan 优先选择 AMD 显卡，自动模式优先使用可用的 NVIDIA CUDA。 首次使用标准 Faster-Whisper 模型时，程序会把原权重转换为 GGML，保存在程序的 GPU 目录。转换 Small 会另占约 465 MiB。自定义模型文件夹或不兼容设备会回退 CPU。移除组件和缓存不会删除原模型。离线文字翻译继续使用原译文模型。",
        "AMD 显卡加速（按需安装）",
        "在「设置 → 性能与加速」检查显卡、驱动版本和组件状态。Windows 11 x64 上的部分 Radeon 显卡可选择「一键安装 AMD 组件」。约下载 184 MB，安装前请预留 1 GB。程序只在自身 GPU 目录中安装 ROCm 7.2 和 CTranslate2 4.9.4 的运行文件，复用已有的 Faster-Whisper 模型。系统驱动请通过 AMD 官网安装或更新。通过内置 Tiny 试跑后才会启用新组件。 此组件仅加速本地语音识别。自动模式优先使用可用的 NVIDIA 显卡，Tiny 系列默认使用 CPU。选择 AMD 后，若驱动、显卡或组件不兼容，识别会自动切换到 CPU INT8。Radeon 610M 不在此组件的支持范围内。可在测速结果和日志中查看实际使用的后端。",
        "NVIDIA 加速",
        "CPU 无需安装 NVIDIA 组件。Full 已内置 cuBLAS，Lite 使用 NVIDIA 加速时需兼容的显卡驱动和 cuBLAS 12.8.4.1。打开「设置 → 性能与加速」。程序会检查自身目录、CUDA 12.8 安装位置、默认下载目录和已启用的本地搜索目录。发现候选组件后点「离线导入」，也可选解压目录、bin 文件夹或官方 ZIP。若未找到，请点「下载并安装」或「从 NVIDIA 下载 ZIP」后导入。仅接受与固定版本哈希匹配的完整文件。导入会复制到程序的 GPU 目录，需约 830 MB，原文件不变。联网安装请预留 1.5 GB。",
        "可选识别扩展",
        "原生 Whisper、SimulStreaming、HF ASR 共用 CPU 扩展，约 233 MB，模型另计。选择型号，点「安装扩展并试载」。从早期试用版升级后需重新安装扩展。HF 仅支持公开且兼容的 safetensors 权重。"
      ]
    },
    {
      "id": "input",
      "title": "音源与断句",
      "steps": [
        "电脑、麦克风或本地文件",
        "「音频与断句」分别记住播放与输入设备。换耳机后先刷新设备。处理文件时在首页选本地文件，录音和系统通知可能包含他人信息，请先确认权限。",
        "只收浏览器中的一个标签页",
        "在「电脑声音」选择浏览器单标签页，开始翻译后选择目标标签页，勾选共享音频并保留共享页。浏览器不支持共享标签页音频时可切换为指定应用。",
        "音乐与歌词",
        "在「设置 → 语音识别 → 音乐与歌词」开启识曲，展开详情选择识曲方式。支持使用本地 LRC。匹配到时间轴后根据演唱进度校准，下一句默认提前 0.5 秒显示。双语歌词取决于来源与演唱版本。",
        "直播链接与格式",
        "首页填入获准使用的链接，再到「直播格式与采集间隔」查询格式。默认 ba/wa*，也可选 yt-dlp 格式代码。HLS 间隔 0 表示不限制刷新频率。 便携包内置 yt-dlp、FFmpeg、Deno 和 EJS，首次使用无需另装组件。在「设置 → YouTube 与登录」可单独检查和更新 yt-dlp。独立更新保存在 StreamTools 文件夹中。停止翻译后可恢复内置版，组件损坏时可点「一键修复」。直播断线后按 1、2、4、8、16 秒重试，连续恢复 30 秒后重置次数。断流期间的内容可能缺失。登录和地区限制需要另行检查。",
        "减少等待或避免截断",
        "短对话先用自然断句。等待过长可试快速短句，句子常被拆开可试完整长句。自定义模式先只改连续静音，并保持最短 ≤ 目标 ≤ 最长。采集间隔越短，CPU 唤醒越频繁。",
        "单应用捕获与双路对话",
        "选「电脑声音」并刷新应用列表。单应用捕获需要 Windows Build 20348 或更高版本。捕获不可用时可能回退到全部电脑声音，开始前请关闭无关音源。「双路对话」同时采集麦克风。开启「我方反向翻译」需明确指定原文语言，离线翻译还需要对应的反向模型。"
      ]
    },
    {
      "id": "captions",
      "title": "调整悬浮字幕",
      "steps": [
        "位置、颜色和行数",
        "在「字幕样式」点「切换示例」预览长句和换行。原文和译文可分别设置字体、粗体、字号、颜色与对齐方式。可选 Windows 已安装的字体，或点文件夹按钮载入本地 TTF / OTF 文件（最多 32 MiB）。字体仅供本程序使用，请保留原文件。可选 1–10 组字幕，实际可见组数取决于屏幕高度、字号和换行。",
        "假名、罗马音与读音纠错",
        "在「字幕样式」为日语原文启用假名或罗马音，调整字号与颜色。读音有误时到「术语词典」按搭配修正。例如只改「人気のない」中的读音，避免影响「人気の店」。",
        "点不到字幕怎么办",
        "拖到屏幕或窗口边缘松手即可吸附，按住 Shift 松手可暂时跳过。移到右上角会显示图钉。在「字幕样式」调整组数、动效、字号和颜色。默认无新字幕 30 秒后淡至 50%，60 秒后隐藏，下一句出现时自动恢复。可修改或关闭计时。歌回反查和歌词同步期间保持显示。向上滚动回看历史，右键菜单采用与主界面统一的圆角风格，可选择「返回最新字幕」「保持置顶」「点击穿透」或「隐藏字幕窗」。穿透开启后，在托盘菜单或「字幕样式」中关闭。在「字幕样式」切换「双语显示」「仅显示原文」和「仅显示译文」。单语显示仍保留双语记录。",
        "毫秒数代表什么",
        "左侧数值是从一句话的最后一帧音频进入程序，到该句字幕生成所用的时间，包含排队和推理，不含播放器缓冲和屏幕刷新。可在「字幕样式」中关闭。示例数值不代表实测性能。",
        "连接 OBS",
        "在「设置 → 推送与 OBS」启动字幕服务，复制地址到 OBS 的浏览器源。默认地址为 http://127.0.0.1:18765/overlay 。可加 ?mode=translated&lines=2&align=left 仅显示两组左对齐译文。服务仅在本机监听，其他本机程序也能读取字幕，用完请关闭。"
      ]
    },
    {
      "id": "online",
      "title": "配置在线服务",
      "steps": [
        "选择提供方",
        "「语音识别」配置语音转写，「翻译服务」配置文本。支持一键填入常用服务商基础地址或自定义保存常用地址，并自动整理结尾路径。选择官方接口或填写兼容服务的 HTTPS 基础地址，本机回环也支持 HTTP。点「获取模型列表」或输入模型 ID。遇到模型不支持部分高级参数（HTTP 400）时会自动降级重试，并准确区分 Google AI Studio 的密钥无效、地区限制与指令差异。",
        "选择译员和纪要 Skill",
        "在「设置 → Skill 与预设」选择内置直播译员、二次元字幕译员或直播纪要，也可以拖入自己的 Skill。只有支持指令的模型会使用这些规则。使用云端模型时，选中的规则随请求发送。",
        "Gemini 转写与并发设置",
        "在「语音识别」选择 Gemini Transcribe。音频片段和识别术语会发送到所选接口，不发送上一句。在线识别与翻译默认各允许 2 个并发请求，字幕仍按发言顺序显示。超时分别默认为 15 秒和 20 秒，设为 0 可取消时限。遇到限流可先降到 1。OpenAI 或兼容转写开启「参考上一句」时会自动逐句请求。",
        "密钥与用量",
        "多把密钥用英文逗号分隔，可轮换使用。官方 OpenAI 和 Gemini 转写均可选择沿用同一服务的翻译密钥。使用自定义转写地址时请单独配置密钥，切换地址后需重新填写。请勿将密钥填入高级 JSON。重试可能产生额外费用。",
        "统一代理",
        "顶部「代理」可快速切换模式。「设置 → 网络代理」统一配置直播、下载、接口、聊天推送和更新，可跟随系统、直连或使用带端口的 HTTP、HTTPS、SOCKS 地址。保持 TLS 校验开启。网站会话在「YouTube 与登录」管理。",
        "Ollama 和本地转写服务",
        "先运行 Ollama 并安装模型。在「翻译服务」选择 Ollama，检测并选择模型。默认地址为 http://127.0.0.1:11434/v1 ，无需密钥。可调整上下文句数。「语音识别」中的 SenseVoice 和 Whisper.cpp 预设需要另行启动兼容的转写服务。"
      ]
    },
    {
      "id": "export",
      "title": "回看与导出",
      "steps": [
        "保存一条可编辑的时间轴",
        "每次会话自动保存 SRT 和 Markdown。时间从开始采集算起，中途加入直播时与视频时间轴可能有偏移。打开「存储与导出」可选记录与备份目录，默认开启自动备份，备份保存在程序目录之外。程序放在非 C 盘的子目录中时优先使用同级的 YiFuIF-Backups 文件夹，具体路径以设置页为准，也可点「导出字幕与文本」进入记录页。",
        "回听和纠错",
        "在「设置 → 音频与断句」开启原音回放。最近 5 分钟保存在内存中，新任务开始或退出时清空。用全系统或麦克风收音时，先停止听译再回放。需要留档时请获准后在任务前单独打开录音。本地文件直接回听原文件。可在字幕记录里修正单句并选择是否保存纠错规则。",
        "剪辑、网页或纯文本",
        "「记录 → 导出字幕与文本」可选原文、译文或双语。剪辑用 SRT，网页用 VTT，纯正文用 TXT。「实时输出」可在采集时同步写 TXT，同名文件另存。",
        "发送给接收方",
        "在「聊天推送」选择 CQHTTP、Discord 或 Telegram。默认关闭。启动前核对接收方和分享权限。请以本地记录为准，退出时未发完的消息可能丢失。",
        "自动生成纯译文 SRT",
        "先在「实时翻译 → 本地文件」选择音频或视频，设置原文语言、目标语言和翻译服务。打开「设置 → 存储与导出 → 自动保存译文 SRT」，可填写 result.srt。在开始翻译前选好记录目录。每句译文生成后写入文件，时间轴始终保留，不受浮窗或 TXT 选项影响。缺少译文的句子会跳过，双语历史仍然保留。可在「翻译服务」中开启「临时失败时重试」，设置 1–5 次，默认 1 次。重试逐次延长等待时间，受单句超时限制。密钥或参数错误请直接修正。",
        "配置聊天推送",
        "Discord 填写 Webhook 地址。Telegram 填写机器人令牌与会话 ID。CQHTTP 填写发送地址和可选令牌。所有推送默认关闭，共用程序代理。请先确认发送权限。",
        "生成摘要",
        "在「记录」选择本次或历史记录，展开 AI 摘要，选择风格并核对服务，再生成、复制或保存 Markdown。直播亮点、VTuber 直播、动画同看和游戏实况会按时间段抽取字幕，最多取 36,000 个字符。本机 Ollama 再选取约 1,250 个字符。可填写主题或作品名，也可勾选将本次片段命中的词条发给摘要模型。会议纪要和课程笔记只处理前 36,000 个字符。在线模式会向所选服务发送字幕，离线翻译和仅转写模式只使用本机 Ollama。请核对时间戳与内容。用本机 Ollama 将日语游戏实况总结成中文时，程序会核对部分结果、数字和术语。发现依据不足的内容时，会显示带时间的原文方便回看。仍需人工核对识别结果。"
      ]
    },
    {
      "id": "privacy",
      "title": "数据与隐私",
      "steps": [
        "哪些内容会离开电脑",
        "本地识别和离线翻译可以在模型备齐后断网使用。在线转写会发送音频，在线翻译会发送文字、提示词和选定上下文。网页上的预览使用固定例句，不访问麦克风。",
        "识曲和录音",
        "联网唱词反查会发送短句，在线音频识曲会发送音频片段。两项都不需要开启录音存档。录音文件保存在字幕目录。导出或分享前请检查其中是否有私人信息。",
        "网站会话",
        "在已登录的浏览器里播放有权观看的内容。在「直播链接」或「设置 → YouTube 与登录」点「网页已在播放，听译电脑声音」。这会采集所选播放设备的全部音频，包括通知。程序不读取浏览器的 Cookie。直接解析需要登录的链接时，仍可手动导入自己的 Netscape 文件，仅保留匹配的 HTTPS 站点会话。导入会覆盖上次会话，保留期可设 1–365 天。",
        "反馈前先脱敏",
        "Windows 当前账户加密保护配置与会话。字幕、备份和日志是明文。调试窗口可能显示上下文，关闭调试会清除临时请求。反馈问题请只用虚构示例，勿发送 Data 或完整日志。"
      ]
    },
    {
      "id": "help",
      "title": "常见问题",
      "steps": [
        "没有字幕",
        "先切到仅转写，用本地音频测试。若能出字，再检查音源、设备及翻译方向。若仍无输出，打开底栏日志，按错误级别筛选并运行环境复检。",
        "无法启动或升级",
        "先从托盘完全退出，备份 Data。重新完整解压到可写目录，检查 WebView2 和程序内运行库。若选择了扩展识别，升级后请再次点安装并试载。",
        "翻译接口报错",
        "检查基础地址、模型 ID 和密钥。先恢复高级参数默认值。若服务不支持模型列表，直接填写模型 ID。"
      ]
    },
    {
      "id": "build",
      "title": "从源码构建",
      "steps": [
        "准备 Windows x64 环境",
        "安装 Rust MSVC 工具链、Visual Studio C++ 生成工具、Windows SDK、WebView2 Runtime 和 uv。在源码根目录打开 PowerShell，首次构建需要联网。打包时自动获取并校验固定版本的 cuBLAS、Deno 和 EJS，放入 runtime/bundled。使用 tools/package.py --zip 生成包含这些组件的完整便携包。使用 tools/package.py --lite --zip 生成 Lite 版，跳过 cuBLAS 下载。"
      ]
    },
    {
      "id": "updates",
      "title": "软件更新与备份 · x64",
      "steps": [
        "首次安装",
        "在 x64 电脑上首次安装可选 Full 完整版或 Lite 轻量版。两者均含 YouTube 组件。标有 “updater only” 的两个 ZIP 仅供旧版自动更新。请完整解压到可写目录，打开 YiFuIF 文件夹中的 YiFuIF.exe。旧版解压后的文件夹名称可能不同，无需改名。从 v0.1.0 手动升级时，先从托盘退出并备份原目录。将新版解压到临时目录，把与 YiFuIF.exe 同级的文件和文件夹连同程序一起合并到原目录，保留 Data、GPU 和已下载的模型，再启动 YiFuIF.exe。",
        "检查和下载",
        "默认检查正式版。选择公测通道后也会收到更新的公测版。0.5.1、Beta 2 和 Beta 3 可在「设置 → 软件更新」升级。安装前先备份，结束听译并等待下载、导出任务完成。Beta 1 的内部版本号与正式版相同，检查更新会显示已是最新版。请从托盘退出，备份原目录，将同一版本类型的正式包解压到新目录，再复制原有 Data 文件夹并在模型管理中添加原有模型目录。",
        "保留旧版",
        "从 v0.2.0 起，在「设置 → 软件更新」中检查新版，可按需开启自动检查与空闲自动更新。每次安装更新前都会先在外部备份目录生成 PreUpdate 数据快照（含记录与配置），再验证发布信息的签名、文件大小和 SHA-256，保留设置、模型、词典与翻译记录。更新失败时自动恢复。可设置旧版保留天数，在备份有效期内手动回滚。"
      ]
    }
  ],
  "en": [
    {
      "id": "compatibility",
      "title": "Choose a Windows build",
      "steps": [
        "x64 · Stable",
        "For 64-bit Intel or AMD PCs. Full includes the NVIDIA runtime. Choose Lite for CPU use or if you already have a compatible runtime. Both support automatic updates.",
        "ARM64 Lite · Preview",
        "For Windows 11 on Arm. Includes native speech recognition and local translation components. Startup, capture and translation still need testing on ARM64 hardware.",
        "x86 Lite · Preview",
        "For 32-bit Windows. Local recognition uses whisper.cpp with AVX2 and Tiny or Base models only. Use a translation API or Ollama, or select transcription only. Local CTranslate2 translation packs are unavailable. Tested as a 32-bit process on AMD64. Testing on 32-bit Windows is pending.",
        "Limits of both previews",
        "CPU only. WebView2 is required. Automatic updates and x64 extensions are unavailable. Extract each manual download into a new folder to keep your app, Data and models intact. Deno is not included. If a stream URL fails, capture the browser tab instead."
      ]
    },
    {
      "id": "quick",
      "title": "Your first caption",
      "steps": [
        "Start with the portable folder",
        "Extract everything to a writable folder and run YiFuIF.exe. Keep engine, runtime and models beside it. The source archive needs to be built first.",
        "Choose an input and language pair",
        "Select computer audio and a language pair. Start with Tiny. Choose a local translation model or configured service. On x86, use an API or Ollama. Download missing models when prompted. For source text alone, choose transcription only.",
        "Show the overlay",
        "Play speech you have permission to use, start translation and show the overlay. Once you see a caption, minimize to the tray. Press Ctrl + K in the app to find a setting.",
        "First launch",
        "A new installation walks you through hardware detection, a scenario and audio source, and a final review. Upgrades keep existing settings. Reopen the wizard under Settings → Interface and window."
      ]
    },
    {
      "id": "models",
      "title": "Models and GPU",
      "steps": [
        "Recognition and translation are separate",
        "Pair the speech model and translation service in one preset. Save changes in place or save a copy. A full scene can also store the audio source and glossary. If existing models are missing, add their folders under Local models and components and scan again.",
        "Offline directions",
        "Offline translation supports Japanese ↔ Chinese, Japanese ↔ English and English → Chinese. Models vary by direction and require an initial download. NLLB is for noncommercial research only. Each direction has its own glossary.",
        "Local model discovery",
        "Model management shows separate counts for speech and translation models. For a custom Ollama store, add the directory containing manifests and blobs to the local search paths. An Ollama server must be running and have access to those models to use them.",
        "Vulkan acceleration (optional download)",
        "Open Settings → Performance & GPU to check the detected device. Choose Install Vulkan to download and verify the runtime (about 39 MB) and run a Tiny inference check. Then select Vulkan. On hybrid systems, Vulkan prefers Radeon while Auto prefers available NVIDIA CUDA. The first use of a standard Faster-Whisper model creates a GGML copy under GPU. Small requires about 465 MiB of extra space. Custom model folders and unsupported devices fall back to CPU. Removing the component and cache preserves the original models. Offline text translation uses the existing translation model.",
        "AMD acceleration (optional download)",
        "Go to Settings → Performance & GPU to check your GPU, driver version and runtime. On eligible Windows 11 x64 systems, choose Install AMD runtime. Allow 1 GB of free space for a download of about 184 MB. YiFuIF installs the required ROCm 7.2 and CTranslate2 4.9.4 files in its own GPU folder and reuses your Faster-Whisper models. Use AMD’s website for system driver updates. A Tiny inference check must pass before the app activates the new runtime. The component accelerates local speech recognition only. Auto mode prefers an available NVIDIA GPU and defaults to CPU for Tiny models. If you select AMD and the GPU, driver or component is incompatible, recognition falls back to CPU INT8. This component does not support Radeon 610M. Check the benchmark or log for the actual backend.",
        "NVIDIA acceleration",
        "CPU mode needs no NVIDIA files. Full includes cuBLAS. For GPU acceleration in Lite, use a compatible driver and cuBLAS 12.8.4.1. In Settings → Performance & GPU, YiFuIF checks its own folders, CUDA 12.8 locations, the default Downloads folder and enabled local search folders. Choose Import offline when a match appears, or select the extracted folder, its bin folder or the official ZIP. You can also download and install in the app or get the ZIP directly from NVIDIA. Only files matching the pinned hashes are copied to the app’s GPU folder. Your originals are kept. Allow 830 MB for import or 1.5 GB for online installation.",
        "Optional speech engines",
        "Whisper, SimulStreaming and HF ASR share a CPU extension of about 233 MB, plus model weights. Choose a model and install the extension. Reinstall after upgrading from a preview build. HF requires compatible public safetensors weights."
      ]
    },
    {
      "id": "input",
      "title": "Audio and segmentation",
      "steps": [
        "Desktop, microphone or file",
        "Audio settings remember playback and microphone devices separately. Refresh the list after switching headsets. Choose Local file for recordings. Check permissions and mute unrelated notifications when capturing system audio.",
        "Capture one browser tab",
        "Under computer audio, select browser tab capture and start translation. Share the target tab with audio enabled. Keep the sharing page open. If tab audio is unavailable, switch to application capture.",
        "Music and lyrics",
        "Enable song recognition in Settings → Speech recognition → Music and lyrics. Expand the options to select a method. You can supply local LRC files. When timed lyrics match, the next line appears 0.5 seconds early by default. Alignment and translations depend on the performance and source.",
        "Stream formats",
        "Enter an authorized stream URL on Home, then list formats under Audio. Keep ba/wa* or choose a yt-dlp format code. An HLS interval of 0 disables refresh throttling. The portable build includes yt-dlp, FFmpeg, Deno and EJS. No extra setup is needed. Open Settings → YouTube & login to check for and install yt-dlp updates separately. Updates are stored in StreamTools. Stop translation to restore the bundled version or repair missing tools. Live streams retry after 1, 2, 4, 8 and 16 seconds. The counter resets after 30 seconds of audio. Some content may be lost during an outage. Check sign-in and regional restrictions separately.",
        "Balance delay and cut-offs",
        "Start with natural pauses. Try shorter phrases for less waiting or longer sentences for fewer cuts. In Custom, adjust silence first and keep minimum ≤ target ≤ maximum. Shorter capture intervals wake the CPU more often.",
        "One app or two speakers",
        "Select PC audio and refresh the app list. Capturing one app requires Windows build 20348 or later. If capture fails, all PC audio may be used. Mute unrelated apps first. Dual-channel also captures the microphone. For reverse translation, select a specific source language and, when offline, install the reverse model."
      ]
    },
    {
      "id": "captions",
      "title": "Style the overlay",
      "steps": [
        "Position, color and lines",
        "Select Next sample in Subtitles to check how longer lines wrap. Set the font, bold weight, size, color and alignment separately for each language. Choose an installed Windows font or use the folder button to load a local TTF or OTF file up to 32 MiB. The font stays private to the app. Keep the file in place. Select 1–10 pairs. The number that fits depends on the screen, font size and line breaks.",
        "Kana, romaji and corrections",
        "Enable kana or romaji under Caption style. Adjust size and color separately. In the glossary, limit a correction to a phrase like 人気のない to avoid changing the reading in 人気の店.",
        "When clicks go through",
        "Release near a screen or window edge to snap. Hold Shift while releasing to bypass snapping. Hover in the upper right to reveal the pin. Adjust caption pairs, motion, font size and colors in Caption style. By default the overlay dims to 50% after 30 seconds without output and hides after 60 seconds. A new line restores it. Both timers are optional. The overlay stays visible during lyric lookup and synchronization. Scroll up to review history, or open the unified right-click menu for Return to live, Always on top, Click-through or Hide subtitles. Turn click-through off from the tray menu or Subtitles. In Subtitles, switch between Bilingual, Source only and Translation only. All three modes keep bilingual history.",
        "What the milliseconds mean",
        "The number on the left measures time from receipt of the last audio frame to caption generation. It includes queuing and inference but excludes player buffering and display refresh. Hide it in caption settings. Preview numbers are examples.",
        "Connect OBS",
        "Enable the service under Settings → Push & OBS and paste the copied URL into an OBS browser source. The default is http://127.0.0.1:18765/overlay . Append ?mode=translated&lines=2&align=left for two left-aligned translations. Other programs on the same PC can read the captions while this local service is running. Turn it off when finished."
      ]
    },
    {
      "id": "online",
      "title": "Online services",
      "steps": [
        "Choose the provider",
        "Configure transcription under Speech recognition and text under Translation. Use built-in or custom base URL presets with automatic path normalization, or enter an HTTPS base URL (HTTP allowed on loopback). Fetch the model list or enter an ID. Unsupported HTTP 400 parameters downgrade automatically, and Google AI Studio key, region, and instruction errors are reported accurately.",
        "Choose a Skill",
        "In Settings → Skills and presets, choose a VTuber, anime subtitle or stream notes Skill, or drop in your own. Only instruction-capable models use Skills. Selected instructions go to the provider if you use a cloud model.",
        "Gemini transcription and concurrency",
        "Select Gemini Transcribe under Speech Recognition. The selected endpoint receives audio clips and vocabulary terms, without the previous transcript. By default, transcription and translation each allow two concurrent requests. Captions appear in speech order. The respective timeouts are 15 and 20 seconds. Set a timeout to 0 to disable it. If the service rate-limits requests, reduce concurrency to 1. OpenAI and compatible transcription services process one clip at a time when previous-sentence context is enabled.",
        "Keys and usage",
        "Separate keys with commas to rotate them. Official OpenAI and Gemini transcription can reuse the translation key for the same provider. Configure a separate key for a custom transcription endpoint and re-enter it after changing the address. Keep secrets out of extra JSON. Retries can incur charges.",
        "One proxy setting",
        "Use Proxy at the top to switch modes. Settings → Proxy applies to streams, downloads, APIs, chat delivery and updates. Use system settings, a direct connection, or an HTTP, HTTPS or SOCKS address with a port. Keep TLS checks enabled. Manage sessions under YouTube & login.",
        "Ollama and local transcription",
        "Start Ollama and install a model. In Translation, select Ollama, detect local models and choose one. The default http://127.0.0.1:11434/v1 endpoint needs no key. Adjust the context size as needed. The SenseVoice and Whisper.cpp presets in Speech recognition require separate, compatible transcription servers."
      ]
    },
    {
      "id": "export",
      "title": "History and export",
      "steps": [
        "Keep an editable timeline",
        "Each session saves SRT and Markdown. Timing starts at capture, so joining a live stream late can introduce an offset. In Storage & export, set the history and backup folders or choose Export captions and text to open History. Auto-backup is enabled by default and stores backups outside the app folder. On drives other than C, YiFuIF prefers a sibling folder named YiFuIF-Backups when possible. Check the selected path in settings.",
        "Review and correct a line",
        "Enable replay in audio settings. The last five minutes stay in memory until a new task or exit. Stop system-wide or microphone capture before replay. For a permanent recording, get permission and enable recording before starting. Local files use the original for playback. Corrections can be saved as rules.",
        "Editing, web or plain text",
        "Open History and choose source, translation or both. Export SRT for editing, VTT for the web or TXT for plain text. Live TXT can also be written during capture without overwriting files.",
        "Optional delivery",
        "Under Chat delivery, enable CQHTTP, Discord or Telegram only if you intend to share captions. Verify recipients and consent before starting. Keep the local copy because queued messages may be lost on exit.",
        "Create a translation-only SRT",
        "Choose a local audio or video file, set the source and target languages and enable translation. In Settings → Storage & export, turn on Auto-save translated SRT and optionally enter result.srt. Set the recording folder before you start. Each translated cue is saved with its time range regardless of the overlay or TXT settings. Missing translations are skipped. Bilingual history stays intact. In Translation, enable Retry temporary failures and choose 1–5 retries. The default is one. Delays increase with each attempt and count toward the per-caption timeout. Correct invalid credentials or parameters before trying again.",
        "Configure chat delivery",
        "Use a webhook URL for Discord, a bot token and chat ID for Telegram, or an endpoint and optional token for CQHTTP. Delivery is off by default and uses the app’s proxy settings. Confirm permission to share before sending.",
        "Summarize a session",
        "In History, select a session and open AI summary. Choose a style and check the provider before generating, copying or saving Markdown. Stream, VTuber, anime and gameplay summaries sample up to 36,000 characters across the timeline. Local Ollama uses a further selection of about 1,250 characters. Optionally add a topic or title, or allow matching glossary entries to be sent to the summary model. Meetings and study notes use the first 36,000 characters. Online mode sends captions to the selected provider. Offline and transcription-only modes use Ollama on this PC only. Verify timestamps and details. For Japanese gameplay summarized in Chinese, local Ollama summaries are checked against the source for some outcomes, numbers and terms. When the app finds unsupported claims, it shows timestamped source cues for review. Check the transcript for recognition errors."
      ]
    },
    {
      "id": "privacy",
      "title": "Data and privacy",
      "steps": [
        "What leaves this PC",
        "With weights installed, local recognition and translation can run offline. Cloud transcription sends audio. Cloud translation sends text, prompts and selected context. The website preview uses sample sentences and never accesses the microphone.",
        "Song lookup and recordings",
        "Online lyric search sends short text excerpts. Audio identification sends short audio clips. Neither requires saving a recording. Local recordings go to the caption folder. Check for private content before sharing.",
        "Website sessions",
        "Play authorized content in your signed-in browser. Under the stream URL or in Settings → YouTube & login, select Already playing? Start with PC audio. This captures all audio on the selected playback device, including notifications. YiFuIF does not read browser cookies. For direct link access, you can still import your own Netscape file for a matching HTTPS site. One site session is kept at a time for 1–365 days.",
        "Before sharing diagnostics",
        "Windows user encryption protects settings and sessions. Captions, backups and logs are readable. Disable debugging to clear prompt previews. Use synthetic examples in reports and never share Data or raw logs."
      ]
    },
    {
      "id": "help",
      "title": "Troubleshooting",
      "steps": [
        "No captions",
        "Start with transcription only and a local file. If that works, check the input device and translation direction. Otherwise filter the log for errors and rerun the environment check.",
        "Startup or upgrade fails",
        "Exit through the tray and back up Data. Extract the full package to a writable folder. Check WebView2 and the bundled runtime. If using an optional recognizer, reinstall and test it after the update.",
        "Service errors",
        "Verify the base URL, model ID and key. Restore default advanced parameters. If the service does not offer a model list, type the ID manually."
      ]
    },
    {
      "id": "build",
      "title": "Build from source",
      "steps": [
        "Prepare Windows x64",
        "Install the Rust MSVC toolchain, Visual Studio C++ Build Tools, Windows SDK, WebView2 Runtime and uv. Open PowerShell in the repository root. The first build requires internet access. Packaging downloads and verifies pinned cuBLAS, Deno and EJS files under runtime/bundled. Run tools/package.py --zip to create the full portable ZIP. Run tools/package.py --lite --zip to build Lite without downloading cuBLAS."
      ]
    },
    {
      "id": "updates",
      "title": "Updates and backups · x64",
      "steps": [
        "First installation",
        "On x64, choose Full or Lite. Both include YouTube tools. The two ZIPs marked “updater only” are reserved for older updaters. Extract the portable ZIP to a writable location and run YiFuIF.exe in the YiFuIF folder. Older archives may use a different folder name. You can keep it. To upgrade manually from v0.1.0, quit from the system tray and back up the entire app folder. Extract the ZIP to a temporary location, then merge the contents of the folder containing YiFuIF.exe into your existing app folder. Keep Data, GPU and your downloaded models. Start YiFuIF.exe.",
        "Check and download",
        "Only stable releases are offered by default. Opt into the beta channel to include newer test builds. On 0.5.1, Beta 2 or Beta 3, use Settings → Software updates. Back up first, stop translation and wait for downloads and exports to finish. Beta 1 reports the same version number as the stable release. Quit from the tray, back up the old folder and extract the matching Full or Lite edition into a new folder. Copy your Data folder and add the existing model folders in model management.",
        "Keep the previous version",
        "Starting with v0.2.0, open Settings → Software updates to check for new releases or enable automatic idle updates. Before every update, YiFuIF automatically creates a PreUpdate snapshot (records and settings) in the external backup folder, verifies the signed release metadata, file size and SHA-256, and preserves your settings, models, glossaries and transcripts. It recovers automatically if an update fails. Set how many days to keep the previous version for manual rollback."
      ]
    }
  ],
  "ja": [
    {
      "id": "compatibility",
      "title": "Windows 版の選び方",
      "steps": [
        "x64 · 安定版",
        "Intel / AMD の 64 ビット PC 向けです。Full 版には NVIDIA ランタイムが含まれます。CPU で使う場合や対応ランタイムを導入済みの場合は Lite 版を選べます。どちらも自動更新に対応しています。",
        "ARM64 Lite · 互換性テスト",
        "Windows 11 ARM64 向けです。ネイティブの音声認識とローカル翻訳用のコンポーネントを同梱しています。ARM64 実機での起動、音声入力、翻訳は未検証です。",
        "x86 Lite · 互換性テスト",
        "32 ビット Windows 向けです。ローカル認識は whisper.cpp を使用し、AVX2 と Tiny または Base 系のモデルが必要です。翻訳には API または Ollama を選択してください。CTranslate2 の翻訳パックは使えません。文字起こしのみでも利用できます。AMD64 上で 32 ビットプロセスを確認済みですが、32 ビット OS では未検証です。",
        "両テスト版の制限",
        "CPU 専用で WebView2 が必要です。x64 拡張と自動更新は利用できません。更新は手動で行い、元のアプリ、Data、モデルを残して新しいフォルダーに展開してください。Deno は同梱していません。配信 URL が開けない場合はブラウザーのタブ音声を選択してください。"
      ]
    },
    {
      "id": "quick",
      "title": "最初の字幕を表示する",
      "steps": [
        "ポータブル版から起動",
        "書き込み可能な場所へすべて展開し、YiFuIF.exe を起動します。engine、runtime、models を同じ階層に残してください。ソース版は末尾の手順でビルドします。",
        "音源と言語を選択",
        "PC 音声と言語の組み合わせを選び、まずは Tiny を使います。ローカルの翻訳モデルまたは設定済みのサービスを選びます。x86 版は API または Ollama を使います。必要なモデルをダウンロードし、原文のみの場合は文字起こしを選択します。",
        "字幕を表示",
        "利用許可のある会話を再生し、翻訳を開始して字幕ウィンドウを表示します。字幕が出たらトレイに最小化できます。設定の検索は Ctrl + K です。",
        "初回起動",
        "新規インストール時には、ハードウェアの確認、用途と音源の選択、設定の確認を順に行います。更新時には既存の設定を引き継ぎます。設定の画面とウィンドウの項目から再度開けます。"
      ]
    },
    {
      "id": "models",
      "title": "モデルと GPU",
      "steps": [
        "認識と翻訳を個別に設定",
        "認識モデルと翻訳サービスをプランにまとめて保存します。上書き保存と別名保存ができ、シーンには音源や辞書も保存できます。既存のモデルが見つからないときは保存先のフォルダーを追加して再検索します。",
        "オフラインの言語ペア",
        "オフライン翻訳は日中・日英の双方向と英中に対応します。言語ごとにモデルと辞書が異なります。初回ダウンロードにはネット接続が必要です。NLLB は非商用研究用です。",
        "ローカルモデルの検索",
        "モデル管理画面では、音声認識モデルと翻訳モデルの件数を別々に表示します。Ollama の保存先を変更している場合は、manifests と blobs を含むフォルダーをローカル検索先に追加してください。ディスク上のモデルを使うには、同じ保存先を参照する Ollama サービスを起動してください。",
        "Vulkan による高速化（必要に応じて追加）",
        "「設定 → 性能と高速化」で検出された GPU を確認します。「Vulkan をインストール」を押すと、約 39 MB のランタイムをダウンロードして検証し、Tiny で推論を確認します。完了後に Vulkan を選択してください。複数の GPU がある場合、Vulkan は AMD、自動モードは利用可能な NVIDIA CUDA を優先します。 標準の Faster-Whisper モデルは初回使用時に GGML に変換され、GPU フォルダーに保存されます。Small は追加で約 465 MiB を使います。カスタムモデルや非対応の環境では CPU に切り替わります。コンポーネントとキャッシュを削除しても元のモデルは残ります。オフラインのテキスト翻訳では従来の翻訳モデルを使用します。",
        "AMD GPU による高速化（必要に応じて追加）",
        "「設定 → 性能と高速化」で GPU、ドライバーのバージョン、コンポーネントの状態を確認します。対応する Windows 11 x64 環境では「AMD コンポーネントをインストール」を選択できます。ダウンロードは約 184 MB です。空き容量を 1 GB 確保してください。必要な ROCm 7.2 と CTranslate2 4.9.4 のファイルはアプリ内の GPU フォルダーに保存され、既存の Faster-Whisper モデルを利用できます。ドライバーの更新には AMD 公式サイトをご利用ください。Tiny の推論テストに成功した場合のみ新しいコンポーネントが有効になります。 高速化の対象はローカル音声認識のみです。自動モードは利用可能な NVIDIA GPU を優先し、Tiny 系のモデルは CPU で動作します。AMD を選択しても GPU、ドライバー、コンポーネントが非対応の場合は CPU INT8 に切り替わります。Radeon 610M は非対応です。実際の処理方式はベンチマーク結果またはログで確認できます。",
        "NVIDIA で高速化",
        "CPU では NVIDIA のファイルは不要です。Full 版は cuBLAS を同梱しています。Lite 版で GPU を使うには、対応ドライバーと cuBLAS 12.8.4.1 が必要です。「設定 → 性能と高速化」でアプリ内、CUDA 12.8 のインストール先、標準のダウンロードフォルダー、有効なローカル検索先を確認します。候補が見つかったら「オフラインで取り込む」を選択します。展開先、bin フォルダー、公式 ZIP を手動で選択することもできます。アプリ内でダウンロードしてインストールするか、NVIDIA から ZIP を取得して取り込めます。ハッシュが一致したファイルだけをアプリの GPU フォルダーにコピーし、元のファイルは保持します。取り込みには約 830 MB、オンラインでのインストールには 1.5 GB の空き容量が必要です。",
        "オプションの認識エンジン",
        "Whisper、SimulStreaming、HF ASR は約 233 MB の CPU 拡張を共有します。モデルは別途取得します。モデルを選んで拡張を導入し、試用版からの更新時は再導入してください。HF は互換性のある公開 safetensors 重みのみ対応です。"
      ]
    },
    {
      "id": "input",
      "title": "音源と区切り",
      "steps": [
        "PC・マイク・ファイル",
        "再生機器とマイクは個別に記憶します。ヘッドセットを替えたら一覧を更新してください。録音の処理にはローカルファイルを選び、PC 音声を取り込む際は許可を確認し不要な通知を切ってください。",
        "ブラウザーのタブを一つだけ収音",
        "PC 音声でタブを選び、翻訳を開始します。対象のタブを音声付きで共有し、共有ページは開いたままにしてください。タブの音声を共有できない場合はアプリ単位の収音を選びます。",
        "音楽と歌詞",
        "設定の音声認識で楽曲認識を有効にし、詳細を開いて方式を選びます。ローカルの LRC も使用できます。時刻付き歌詞が見つかると歌唱に合わせて補正し、初期設定では次の行を 0.5 秒早く表示します。対訳の有無は取得先によります。",
        "配信リンクと形式",
        "許可された URL をホームに入力し、音声設定で配信形式を取得します。既定値は ba/wa* です。yt-dlp の形式コードも使えます。HLS 間隔を 0 にすると更新制限を解除します。 ポータブル版には yt-dlp、FFmpeg、Deno、EJS が含まれており、追加のインストールは不要です。「設定 → YouTube とログイン」で yt-dlp を個別に更新できます。更新ファイルは StreamTools に保存されます。翻訳を停止すると、内蔵版への復元やツールの修復ができます。切断時は1、2、4、8、16秒後に再接続を試み、音声が30秒続くと回数をリセットします。切断中の内容は欠落する場合があります。ログインや地域制限は別途確認してください。",
        "遅延と文の切れ目",
        "まず自然な区切りを試します。待ち時間を減らすには短文、文が切れる場合は長文を選びます。カスタムでは連続無音から調整し、最短 ≤ 目標 ≤ 最長を保ちます。録音間隔を短くすると CPU 負荷が増えます。",
        "アプリ別の音声と会話",
        "PC 音声を選び、アプリ一覧を更新します。アプリ別の取得には Windows ビルド 20348 以降が必要です。取得できない場合は PC 全体の音声に切り替わることがあるため、不要な音源は事前にミュートしてください。2 チャンネルではマイクも使用します。逆翻訳には原文言語を明示し、オフラインの場合は逆方向のモデルも用意してください。"
      ]
    },
    {
      "id": "captions",
      "title": "字幕の見た目",
      "steps": [
        "位置・色・行数",
        "「字幕」で「次の例文」を押すと、長文の折り返しを確認できます。原文と訳文ごとに書体、太字、サイズ、色、配置を設定できます。Windows のフォントを選ぶか、フォルダーボタンから 32 MiB 以下の TTF / OTF を読み込みます。アプリ内のみで使用するため、元ファイルは移動しないでください。表示は 1〜10 組から選べます。画面の高さや文字サイズ、折り返しによって表示できる組数が変わります。",
        "ふりがなとローマ字",
        "字幕スタイルで読み方を表示し、サイズと色を調整できます。辞書で「人気のない」のように表現を限定して修正すると「人気の店」の読み方に影響しません。",
        "クリックできないとき",
        "画面やウィンドウの端でドラッグを終えると吸着します。Shift キーを押したまま離すと吸着を一時的に無効にできます。右上にポインターを合わせるとピンが現れます。字幕スタイルで表示組数、動き、文字サイズ、色を調整できます。初期設定では出力がないと 30 秒で不透明度が 50% になり、60 秒で非表示になります。次の字幕で再表示されます。各タイマーは変更・無効化できます。歌詞の検索・同期中は表示を維持します。ホイールで履歴を確認し、主画面統一の右クリックメニューから「最新の字幕に戻る」「最前面に固定」「クリック透過」「字幕を隠す」を選べます。透過はトレイメニューまたは「字幕」で解除できます。「字幕」で「二言語表示」「原文のみ」「訳文のみ」を切り替えても、対訳の履歴は残ります。",
        "ミリ秒表示の意味",
        "左端の数値は、各発話の最後の音声フレームを受け取ってから字幕を生成するまでの時間です。処理待ちと推論の時間を含み、プレーヤーのバッファリングや画面の更新時間は含みません。字幕の設定で非表示にできます。プレビューの値は一例です。",
        "OBS との接続",
        "「設定 → 外部送信と OBS」で字幕サービスを有効にし、コピーした URL を OBS のブラウザソースに貼り付けます。既定の URL は http://127.0.0.1:18765/overlay です。末尾に ?mode=translated&lines=2&align=left を付けると訳文のみを左寄せで 2 組表示します。起動中は同じ PC の他のプログラムからも字幕を読めるため、使用後は停止してください。"
      ]
    },
    {
      "id": "online",
      "title": "オンラインサービス",
      "steps": [
        "サービスを選択",
        "「音声認識」で文字起こし、「翻訳サービス」でテキスト翻訳を設定します。定番サービスのプリセットや独自ベース URL の管理・末尾パス自動整形に対応します。公式サービスか HTTPS のベース URL を指定し（ローカルループバックは HTTP 可）、一覧からモデルを選ぶか ID を入力します。非対応パラメーターによる HTTP 400 は自動で標準設定にフォールバックし、Google AI Studio のキー無効・地域制限も正確に通知します。",
        "Skill の選択",
        "設定で VTuber 配信、アニメ字幕、配信要約向けの Skill を選びます。自作の Skill もドラッグして追加できます。指示に対応するモデルのみが対象です。クラウドモデルでは選択した指示をサービスに送信します。",
        "Gemini による文字起こしと同時リクエスト数",
        "「音声認識」で Gemini Transcribe を選択します。指定した送信先には音声と登録した認識用語を送り、直前の文は送りません。オンラインの文字起こしと翻訳は初期設定でそれぞれ最大 2 件を同時に処理し、字幕は発話順に表示します。タイムアウトは文字起こしが 15 秒、翻訳が 20 秒で、0 にすると無制限になります。利用制限にかかる場合は同時リクエスト数を 1 にしてください。OpenAI または互換 API で直前の文を参照する場合、文字起こしは 1 件ずつ処理します。",
        "キーと使用量",
        "複数のキーを半角カンマで区切ると順番に使われます。OpenAI と Gemini の公式 API では、同じサービスの翻訳用キーを文字起こしにも利用できます。文字起こしの送信先を個別に指定する場合は、専用のキーを設定し、アドレスを変更したら再入力してください。追加 JSON にキーを入力しないでください。再試行で追加料金が発生する場合があります。",
        "共通プロキシ",
        "上部の「プロキシ」で接続方法を切り替えます。「設定 → プロキシ」は配信、ダウンロード、API、チャット送信、更新に共通です。システム設定、直接接続、ポート付きの HTTP・HTTPS・SOCKS から選択します。TLS 検証は有効のままにしてください。セッションは「YouTube とログイン」で管理します。",
        "Ollama とローカル文字起こし",
        "Ollama を起動し、モデルを用意します。「翻訳サービス」で Ollama を選び、検出されたモデルを指定します。既定の http://127.0.0.1:11434/v1 にはキーが不要です。文脈に含める文の数も変更できます。「音声認識」の SenseVoice と Whisper.cpp のプリセットには、別途対応するサーバーが必要です。"
      ]
    },
    {
      "id": "export",
      "title": "履歴と書き出し",
      "steps": [
        "編集用のタイムライン",
        "セッションごとに SRT と Markdown を自動保存します。時刻は取り込み開始が基準です。配信途中からの場合は元動画とずれることがあります。「保存と書き出し」で保存先を設定し、「字幕・テキストの書き出し」から履歴を開けます。自動バックアップは既定で有効で、アプリのフォルダー外に保存されます。C ドライブ以外では、可能な場合は同じ階層の YiFuIF-Backups を優先します。実際の保存先は設定で確認できます。",
        "聞き直しと修正",
        "音声設定で原音再生を有効にします。直近 5 分間の音声はメモリに保持し、新規タスクの開始時や終了時に消去します。PC 全体やマイクの収音は再生前に停止します。保存する場合は許可を得てから事前に録音を有効にします。ローカルファイルは元の音声を再生します。修正内容をルールとして保存できます。",
        "編集・Web・テキスト",
        "「履歴」の書き出しで原文、訳文、両方から選べます。編集には SRT、Web には VTT、テキストには TXT を使います。リアルタイム TXT は既存のファイルを上書きしません。",
        "外部送信",
        "「チャット送信」から CQHTTP、Discord、Telegram を選べます。既定はオフです。宛先と共有の許可を確認してください。終了時に未送信分が残る場合があるため、ローカルの履歴を保管します。",
        "訳文だけの SRT を自動保存する",
        "ローカルの音声または動画ファイルを選び、原文と訳文の言語を指定して翻訳を有効にします。「設定 → 保存と書き出し」で「訳文のみの SRT を自動保存」をオンにします。必要に応じて result.srt などのファイル名を指定し、保存先を選んでから翻訳を開始します。画面表示や TXT の設定にかかわらず、訳文を時刻付きで逐次保存します。訳文がない区間は省き、対訳履歴はそのまま残します。「翻訳サービス」で「一時的なエラー時に再試行」を有効にし、1～5 回の範囲で回数を指定できます。初期設定は 1 回です。待機時間は回を重ねるごとに長くなり、1 文ごとの制限時間に含まれます。認証情報やパラメーターの誤りは修正してください。",
        "チャット転送の設定",
        "Discord には Webhook URL、Telegram にはボットのトークンとチャット ID、CQHTTP には送信先 URL と必要に応じてトークンを入力します。転送は初期状態ではオフで、アプリのプロキシ設定を使用します。送信前に共有の許可を確認してください。",
        "要約の作成",
        "履歴から対象を選び、AI 要約を開きます。形式と送信先を確認してから生成し、コピーまたは Markdown で保存します。配信ハイライト、VTuber 配信、アニメ同時視聴、ゲーム実況では時間帯ごとに字幕を最大 36,000 文字抜粋します。ローカルの Ollama ではさらに約 1,250 文字に絞ります。テーマや作品名の入力、字幕に一致した用語集の項目を要約モデルに送る設定も可能です。議事録と講義ノートは先頭の 36,000 文字までが対象です。オンラインでは選択したサービスに字幕を送信し、オフラインと文字起こしのみの場合はこの PC の Ollama のみを使います。時刻と内容を確認してください。ローカルの Ollama で日本語のゲーム実況を中国語に要約する場合、一部の結果、数値、用語を原文と照合します。根拠が不十分な記述が見つかると、確認用にタイムスタンプ付きの原文を表示します。聞き取りの誤りがないかご確認ください。"
      ]
    },
    {
      "id": "privacy",
      "title": "データとプライバシー",
      "steps": [
        "外部へ送る内容",
        "モデルの取得後はローカル認識と翻訳をオフラインで使えます。クラウド認識は音声を、翻訳は文章・指示・選択した文脈を送信します。紹介ページの例文にマイクは使いません。",
        "楽曲検索と録音",
        "オンライン歌詞検索では短い文字列、音声による楽曲認識では短い音声を送信します。いずれも録音の保存は不要です。録音は字幕フォルダーに保存されます。共有前に個人情報をご確認ください。",
        "サイトのセッション",
        "ログイン済みのブラウザーで視聴権限のあるコンテンツを再生し、配信 URL の下またはYouTube とログインの設定で「再生中の PC 音声で開始」を選びます。通知音を含め、選択した出力デバイスのすべての音声が対象です。ブラウザーの Cookie は読み取りません。URL を直接処理する場合は本人の Netscape ファイルを手動で読み込めます。対象の HTTPS サイト 1 件のセッションを 1～365 日間保持します。",
        "報告する前に",
        "設定とセッションは Windows ユーザー単位で暗号化します。字幕、バックアップ、ログは平文です。デバッグを切ると一時的なリクエスト表示が消えます。報告には架空の例を使い、Data や完全なログを共有しないでください。"
      ]
    },
    {
      "id": "help",
      "title": "困ったとき",
      "steps": [
        "字幕が出ない",
        "まずローカル音声ファイルで文字起こしのみを試します。表示される場合は入力機器と翻訳方向を確認します。表示されない場合はログでエラーを絞り込み、環境を再確認します。",
        "起動や更新に失敗する",
        "トレイから完全に終了して Data をバックアップします。書き込み可能な場所へ再展開し、WebView2 とランタイムを確認します。オプション認識を利用中は更新後に拡張を再導入して試してください。",
        "翻訳 API のエラー",
        "ベース URL、モデル ID、キーを確認します。詳細設定を既定値に戻し、一覧を取得できない場合はモデル ID を直接入力します。"
      ]
    },
    {
      "id": "build",
      "title": "ソースからビルド",
      "steps": [
        "Windows x64 の準備",
        "Rust MSVC ツールチェーン、Visual Studio C++ ビルドツール、Windows SDK、WebView2 Runtime、uv をインストールします。ソースのルートで PowerShell を開きます。初回ビルドにはネット接続が必要です。パッケージ作成時に指定バージョンの cuBLAS、Deno、EJS を取得・検証し、runtime/bundled に保存します。tools/package.py --zip でこれらを含むポータブル版を作成できます。tools/package.py --lite --zip で cuBLAS を取得せずに Lite 版を作成できます。"
      ]
    },
    {
      "id": "updates",
      "title": "更新とバックアップ · x64",
      "steps": [
        "初回インストール",
        "x64 では Full 版または Lite 版を選択してください。どちらも YouTube 用ツールを含みます。「updater only」の ZIP 2 件は旧版の自動更新専用です。書き込み可能な場所に展開し、YiFuIF フォルダーの YiFuIF.exe を起動します。旧版ではフォルダー名が異なる場合がありますが、変更は不要です。v0.1.0 から手動で更新する際は、通知領域からアプリを終了し、元のフォルダー全体をバックアップしてください。ZIP を一時フォルダーに展開し、YiFuIF.exe が入っているフォルダーの中身を元のアプリフォルダーに統合します。Data、GPU、ダウンロード済みのモデルは残し、YiFuIF.exe を起動してください。",
        "更新の確認とダウンロード",
        "初期設定では正式版のみ通知します。ベータチャンネルでは新しいテスト版も対象です。0.5.1、Beta 2、Beta 3 は「設定 → ソフトウェア更新」から更新できます。バックアップを取り、翻訳を停止してダウンロードや書き出しの完了を待ちます。Beta 1 は正式版と内部バージョンが同じです。通知領域から終了し、元のフォルダーをバックアップして、同じ種類の正式版を別のフォルダーに展開してください。Data フォルダーをコピーし、モデル管理で既存のモデルフォルダーを追加します。",
        "旧版を残す",
        "v0.2.0 以降は「設定 → ソフトウェア更新」で新しいバージョンを確認でき、待機中の自動更新も設定できます。すべての更新前に外部バックアップフォルダーへ PreUpdate スナップショット（履歴と設定）を自動作成してから、リリース情報の署名、ファイルサイズ、SHA-256 を検証し、設定・モデル・用語集・翻訳履歴を保持します。更新に失敗した場合は自動で復旧します。旧版の保存日数を設定すると、保存期間中は手動で元に戻せます。"
      ]
    }
  ]
};
