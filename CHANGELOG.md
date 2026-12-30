<p align="center">
  <a href="CHANGELOG.md"><img src="docs/assets/readme/lang-zh-active.svg" width="91" alt="简体中文"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>更新日志</strong></h1>

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="GUIDE.zh.md#help"><img src="docs/assets/readme/help-zh.svg" width="140" alt="常见问题"></a>
</p>

从 v0.1.0 起记录正式版本。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v1.0.0**

- 1.0.0 Beta 3 仍在测试和调整阶段，后续使用方式和设置可能会有较大变化。
- 说明收进各项旁的问号，按当前模式显示操作要点。优化了窄窗口排版，修复滚动后说明立即关闭的问题。
- 「音乐与歌词」移至「设置 → 语音识别」。日译英优先匹配英文对译和同名 .en.lrc，英文唱词只显示一行。
- 在「电脑声音」中选择浏览器单标签页，开始后共享目标标签页的音频，并保留共享页。完整场景可一起保存音源、词典、模型、Skill 和断句设置。
- 歌回支持唱词反查、双语时间轴与动态校准，默认提前 0.5 秒显示歌词。开启联网反查会发送短句。翻唱、混合语言或伴奏较强时，可能需要多句确认。
- 改善英文歌的语种复核，减少过期语音覆盖歌词。Gemini 实时双语模式可先预览流式译文，在日志中查看请求、排队和识别耗时。
- 字幕样式新增离线日语振假名和罗马音。字幕记录可回放原音、记住纠错、逐句重译或润色。录音按需开启，离线润色需本机 Ollama。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.5.1**

- 直播启动时并行连接音频和加载模型，分阶段显示进度。纯音频 HLS 直播遇到网络波动后可加快读取，减少积压。
- 实时原文预览因负载过高暂停后会自动重试。优化直播断句，减少日语短音节和离线中文译文异常重复。
- 新增直播、VTuber、动画和游戏四种摘要风格，支持主题提示、术语和时间轴。本机 Ollama 生成日语游戏实况的中文摘要时，若发现部分推断缺乏依据，会保留对应原文供核对。
- 新增按需安装的 AMD ROCm 和 Vulkan 语音识别组件。先检测设备并试运行，不兼容时回退 CPU。两种组件均不随安装包分发。
- 模型管理分别统计可用的识别模型和翻译模型，支持查找自定义目录中的 Ollama 模型。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.5.0**

- 新增 30 秒首次启动硬件向导，自动检测本机 CPU、内存与显卡（含 AMD/Intel 明确提示）并一键推荐本地识别与翻译组合。
- 新增 Gemini Transcribe 语音识别，支持独立密钥和自定义词表。在线识别与翻译可分别调整并发数和超时，字幕按原顺序显示。语音活动检测升级至 Silero VAD 6.3。
- 在线翻译支持设置 1–5 次临时失败重试。AMD 和 Intel 显卡设备可直接使用 CPU INT8，避免加载无用的 CUDA 组件。更换自定义字体解析库。
- 新增内置 OBS 透明浏览器源（本机回环 HTTP + SSE），复制地址即可在 OBS 中叠加透明双语实时字幕并支持自定义 CSS。
- 新增按单应用定向捕获音频（Windows 10 Build 20348+ / Win11），可只听指定浏览器、播放器或会议软件，彻底避免通知音干扰。
- 新增一级 Ollama 本地大模型翻译模式（免 API 密钥、自动检测本机模型、过滤思考标签、滑窗上下文记忆）与 SenseVoice / Whisper.cpp 快捷预设。
- 新增双路对话同传（系统/单应用 + 麦克风同时识别与可选反向翻译）以及历史记录一键生成带时间戳的 AI 重点摘要 / 会议纪要。
- 修复软件更新试运行启动卡顿问题，重构关闭确认弹窗并进一步打磨四套主题的原生桌面质感。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.4.0**

- 新增晴空蓝、晨雾翠、暖阳橙和暗夜墨四套主题，标题栏和右键菜单随主题切换。启动时显示加载进度，减少白屏。
- 显示组数、线程数和翻译参数等设置可用滑块调整。下拉框支持直接输入和模糊搜索，允许自定义的字段可保留列表之外的值。
- 字幕可在双语、仅原文和仅译文之间切换，双语历史保持完整。修复渐显和展开动效只播放一次的问题，并增加预览按钮。
- 识别和翻译模型可在各自的设置页下载。新增识别参数方案，整理音频、YouTube 登录和性能设置。Gemini 使用 Google 官方地址，旧版第三方地址需确认后再切换。
- 优化大词典匹配和离线翻译调度。翻译期间可继续识别并先显示原文，再按顺序补齐译文。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.3.3**

- 基础地址自助管理与参数自动兼容：内置常用服务商快捷预设与自定义地址管理，自动整理结尾路径；遇到模型不支持部分高级参数（HTTP 400）自动降级重试，精准区分 Google AI Studio 密钥无效、地区限制与模型指令差异。
- 悬浮窗与交互体验全面升级：静止无输出 10 秒整体变淡至 60%、30 秒自动隐藏并有输出唤醒；重制托盘与悬浮窗右键菜单，采用 2× 超采样抗锯齿绘制，与主界面统一且消除系统淡出重影。
- 直播与 YouTube 组件合并到同一张卡片。登录后可直接听译网页播放的电脑声音，也可手动导入本人账号的会话文件。
- 模型管理、备份与更新流程升级：模型下载默认折叠显示 3 项，模型评价与说明收纳至高清晰「?」弹窗；默认开启自动备份且禁止放在程序目录内，每次软件更新前自动生成 PreUpdate 快照；软件更新与回滚页面更紧凑。
- 错误提示与术语词典增强：红字异常弹窗支持手动关闭及 10 秒自动消失；在线与离线翻译均支持译文后置自动替换，且不改动识别原文、不重复嵌套自包含词条。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.3.1**

- 本地模型优先。自动查找常用缓存，可添加只读搜索目录。匹配的识别模型、翻译模型和扩展安装包通过校验后复用，缺失时按需下载。
- 已登录网页可直接听译电脑声音，无需导出 Cookie。保留手动导入，程序不会读取浏览器登录凭据。
- 完整便携包内置 yt-dlp、FFmpeg、Deno、EJS 和 cuBLAS 12，保留独立更新与修复。支持 CPU 和 NVIDIA GPU，暂不支持 AMD 显卡加速。
- 修复获取在线模型后出现两个选择框的问题。保留已选模型与自定义 ID，去除重复项，忽略旧密钥或地址的过期结果。
- 悬浮窗左侧延迟与首行字幕对齐，移除「总计」字样。
- 新增 Lite 轻量版，保留 YouTube 组件，移除内置 NVIDIA 运行库。优先检测本地 cuBLAS，支持离线导入文件夹或官方 ZIP，也可按需下载。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.3.0**

- 直播字幕先显示原文，再补译文。本地 Faster-Whisper 支持边听边修正，满组后滚动接续。延迟栏区分识别和总耗时。
- 改进字体边缘、悬浮窗菜单和窄窗口导航。最小化后保留页面，关闭窗口时可选择最小化或退出。
- 识别模式新增「自定义」。下拉框支持搜索，模型管理显示用途、推荐度和资源估算。翻译密钥轮换使用，失效或限流时自动切换。
- 更改下载位置时同步迁移模型。手动安装请选择 Portable 压缩包，解压后打开 YiFuIF 文件夹。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.2.2**

- 修复部分 YouTube 长时间直播因播放列表过大而无法接入的问题。
- 断网或代理暂时出错后，优先复用仍有效的音频地址，加快直播恢复。
- 连接直播时并行预热 GPU，减少首句等待。音频中断时及时显示已识别的片段，避免重连后字幕时间轴偏移。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.2.1**

- 新增「直播与 YouTube」设置。可以单独检查和一键更新 yt-dlp，也可恢复内置版。
- Deno 和 EJS 按需下载到程序目录，支持进度显示、校验和移除。
- 直播中断后最多自动重试 5 次，恢复时保留已加载的模型。新增缺片、音频积压和访问权限提示。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.2.0**

- 字幕悬浮窗可显示 1–10 组对照。拖动时继续刷新字幕，松手吸附。用滚轮回看，右键可返回最新字幕或开启点击穿透。
- 原文和译文可分别设置字体、粗体、颜色与对齐方式，支持本地 TTF 和 OTF 字体。长句示例可预览自动换行。
- 网络代理、聊天推送和软件更新有了独立入口。模型管理支持直接下载并查看进度，日志可展开。词典取消了 120 条限制。
- 首次用 GPU 对本地文件进行日中离线互译时，程序会在读入音频前预热，减少开头几句字幕积压。
- 从 v0.1.0 升级需先退出程序，备份原目录，再手动解压并合并新版文件。v0.2.0 起可一键安装后续更新，验证发布者签名和文件摘要，保留用户数据，并支持失败恢复和手动回滚。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.1.0**

- 首个正式版，支持本地音视频、电脑声音、麦克风和直播链接。
- 支持实时双语悬浮字幕、离线直译、按方向管理术语和回看历史。
- 可自动保存带时间轴的纯译文 SRT，导出双语、原文或译文，并按需推送到 Discord、Telegram 和 CQHTTP。
- 提供简体中文、英语和日语界面，支持从 GitHub 检查和下载更新。

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
</p>
