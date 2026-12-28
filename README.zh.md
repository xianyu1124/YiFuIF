<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh-active.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if · YiFuIF" width="354"><br><strong>开源、完全本地运行的 Windows 实时双语字幕工具</strong></h1>

<p align="center">在 Windows 上为直播、会议和视频添加双语悬浮字幕。可以只捕获一个应用的声音，在本机完成识别和翻译，或把字幕送到 OBS。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.1/YiFuIF-0.5.1-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-zh.svg" width="140" alt="下载软件"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="GUIDE.zh.md#build"><img src="docs/assets/readme/build-zh.svg" width="140" alt="源码构建"></a>
  <a href="GUIDE.zh.md#help"><img src="docs/assets/readme/help-zh.svg" width="140" alt="常见问题"></a>
</p>

## 译浮if 1.0.0 大版本预告

看直播、开会、练听力，都可以各存一套识别和翻译方案。切换时，两个模型一起换。

> **1.0.0 正式版仍在测试和调整中，界面和操作方式可能有较大变化。本次仅同步源码，不推送应用更新。**
>
> [查看 1.0.0 源码](https://github.com/xianyu1124/YiFuIF/tree/release/v1.0.0) · [当前稳定版 v0.5.1](https://github.com/xianyu1124/YiFuIF/releases/tag/v0.5.1)

<p align="center"><a href="docs/assets/promo-cover.png"><img src="docs/assets/promo-cover.png" alt="译浮if 1.0.0 测试界面，左侧预览悬浮字幕，右侧设置识别和翻译方案" width="920"></a></p>

## 为什么选择译浮if？核心对比一览

| 对比维度 | **译浮if (YiFuIF)** | 收费云端同传插件 / 软件 | Windows 自带实时字幕 |
| --- | --- | --- | --- |
| **费用与额度** | **完全免费开源**（Apache-2.0），无限时长 | 月付订阅或按分钟计费 | 免费（仅限 Win11） |
| **离线与隐私** | **全链路本地运行**（Faster-Whisper + 离线直译 / **Ollama 本地大模型**），音频不离本机 | 音频上传云端服务器，需注册登录 | 本地识别，离线翻译方向有限 |
| **双语悬浮窗** | **原生 GDI 分层透明窗**，双语/仅原文/仅译文单键切换、点击穿透、静默自动淡出/隐藏 | 多为单语或简陋网页浮层 | 单语黑条，样式可调性弱 |
| **按单应用捕获音频** | **支持**（Win10 Build 20348+ / Win11 `PROCESS_LOOPBACK`，只听 Chrome / PotPlayer / Zoom / Discord） | 少见，常混入系统通知音干扰断句 | 仅支持全部系统声音 |
| **OBS 透明浏览器源** | **内置本机 HTTP + SSE**（`127.0.0.1:18765/overlay`），支持自定义 CSS | 需付费解锁或第三方插件 | 不支持 |
| **双路对话同传** | **支持** — 系统/单应用 + 麦克风同时采集，带 `[对方]` / `[我]` 标识与可选反向翻译 | 仅限企业会议机器人 | 不支持 |
| **术语词典与 AI 摘要** | **Radix-Trie 高速术语词典**（译文自动替换）+ **历史记录一键生成时间戳会议纪要** | 基础词库或额外付费功能 | 不支持 |
| **架构与内存占用** | **原生 Rust + WebView2**（宿主仅 ~35–60 MB 内存，原生标题栏与 ClearType 菜单） | 重型 Electron 壳（常驻 250–500 MB+） | 系统内建组件 |

## 为什么坚持 Rust + WebView2（而非 Electron）？

多数 AI 桌面软件直接打包完整的 Chromium + Node.js，空载就吃掉数百 MB 内存，且字幕悬浮窗容易闪烁掉帧。**译浮if** 采用轻量 **Rust Win32 原生宿主**（`YiFuIF.exe`）搭配系统 WebView2：

- **零闪烁原生分层悬浮窗**：平滑渐显/展开动效、窗口边缘吸附、鼠标点击穿透、静默 10 秒淡出至 60% / 30 秒隐藏并自动唤醒。
- **贴合 Windows 的原生质感**：DWM 主题同步标题栏、高 DPI 锐利图标、ClearType 原生右键菜单、DPAPI 当前账户加密凭据与隔离进程作业管理。
- **30 秒新手引导**：首次启动自动检测 CPU / 内存 / 显卡并给出推荐配置，3 步即可直达翻译。

## 版本与下载 · v0.5.1（Windows x64）

| 版本 | 下载链接 | 内置组件 | 适用场景 |
| --- | --- | --- | --- |
| **Full 完整版** | [YiFuIF-0.5.1-full-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.1/YiFuIF-0.5.1-full-portable-windows-x64.zip) | YouTube 组件 + NVIDIA CUDA 运行库（cuBLAS 12） | 开箱即用，推荐有 NVIDIA 显卡的用户 |
| **Lite 轻量版** | [YiFuIF-0.5.1-lite-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.1/YiFuIF-0.5.1-lite-portable-windows-x64.zip) | YouTube 组件（不含 NVIDIA 运行库，可按需检测/导入） | 体积更小，适合 CPU 用户或已有本地 CUDA 环境 |

> CPU 和 NVIDIA CUDA 12 可用于本地识别。两种版本都可按需安装 AMD ROCm 或 Vulkan 识别组件。Radeon 610M 不支持本程序的 ROCm 组件，可在「设置 → 性能与加速」试用 Vulkan 并与 CPU 测速对比。升级请使用「设置 → 软件更新」。

## 典型硬件延迟与显存参考

*以下为 CTranslate2 / Faster-Whisper（`beam=1`、自然断句、约 8 秒语音段）典型参考范围。打开软件内 **「设置 → 性能与加速 → 开始测速」** 即可一键实测你的本机数据。*

| 硬件配置 | 推荐识别模型 | 精度 / 后端 | 典型段延迟 | 约占显存 / 内存 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| **NVIDIA RTX 4060 (8 GB)** | **Large v3 Turbo** | CUDA FP16 | ~180–320 ms | ~2.6 GB 显存 | 高精度多语种直播、VTuber、快语速访谈 |
| **NVIDIA RTX 3060 (8–12 GB)** | **Small** / **Large v3 Turbo** | CUDA FP16 / INT8 | ~160–420 ms | ~1.2–2.2 GB 显存 | 直播观看、外服游戏开黑、跨国会议 |
| **NVIDIA GTX 1660 / RTX 2060 (6 GB)** | **Small**（或 Turbo INT8） | CUDA INT8/FP16 | ~220–480 ms | ~1.0–1.8 GB 显存 | 日常低显存双语悬浮字幕 |
| **8 核桌面 / 轻薄本 CPU** | **Tiny** / **Base** / **Small** | CPU INT8 | ~260–850 ms | ~0.5–1.6 GB 内存 | 无独显轻薄本、办公会议、AMD/Intel 显卡电脑 |

## 核心特性

| 模块 | 能力一览 |
| --- | --- |
| **单应用与多音源捕获** | 支持 **按单应用定向捕获音频**（Win10 Build 20348+ / Win11 `PROCESS_LOOPBACK`，只听 Chrome / PotPlayer / Zoom / Discord，过滤微信通知音），同时支持全部电脑声音、麦克风、本地音视频与 YouTube 直播直连断线重连。 |
| **双路对话同传** | 同时采集对方声音（系统/单应用）与本机麦克风，自动标记 `[对方]` / `[我]`，支持开启我方反向翻译（如对方日→中、我方中→日），适配跨国会议与语音开黑。 |
| **OBS 透明浏览器源** | 内置本机回环 HTTP + SSE 服务（`http://127.0.0.1:18765/overlay`），毫秒级推送实时字幕与样式至 OBS Studio，支持透明描边与自定义 CSS 钩子。 |
| **Ollama 本地大模型 + 离线直译** | 新增一级 **「本地大模型 (Ollama)」** 翻译服务（免 API 密钥、自动拉取本机已装模型、自动清理 Qwen3/R1 思考标签、滑窗上下文记忆），并保留 5 方向离线直译（OPUS-MT / M2M100 / NLLB）、Gemini、OpenAI、自定义接口与高速术语词典。 |
| **历史回看、AI 摘要与导出** | 滚轮回看历史字幕，自动保存时间轴 SRT / Markdown，支持 SRT / VTT / TXT 导出、**一键生成带时间戳的 AI 会议纪要/重点摘要**、Discord / Telegram / CQHTTP 推送及外部目录自动备份。 |

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> 30 秒快速开始

1. **解压启动**：将便携包完整解压到可写目录，双击 **YiFuIF.exe**。
2. **完成 30 秒首次启动向导**：确认本机硬件检测推荐（NVIDIA CUDA 或 CPU），点选常用场景（日语直播、英语会议、双路对话等）及音频来源（电脑声音或单应用捕获）。
3. **开启悬浮窗（或贴入 OBS）**：点击「开始翻译」即可看见实时双语字幕；主播或录屏用户可在设置中开启「OBS 透明浏览器源」，将 `http://127.0.0.1:18765/overlay` 直接贴入 OBS。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> v0.5.1 主要更新

- **直播启动与追赶**　直播启动时并行连接音频和加载模型，分阶段显示进度。纯音频 HLS 直播遇到网络波动后可加快读取，减少积压。
- **日语字幕**　实时原文预览因负载过高暂停后会自动重试。优化直播断句，减少日语短音节和离线中文译文异常重复。
- **直播重点摘要**　新增直播、VTuber、动画和游戏四种摘要风格，支持主题提示、术语和时间轴。本机 Ollama 生成日语游戏实况的中文摘要时，若发现部分推断缺乏依据，会保留对应原文供核对。
- **可选 GPU 加速**　新增按需安装的 AMD ROCm 和 Vulkan 语音识别组件。先检测设备并试运行，不兼容时回退 CPU。两种组件均不随安装包分发。
- **本地模型**　模型管理分别统计可用的识别模型和翻译模型，支持查找自定义目录中的 Ollama 模型。

<p align="center">
  <a href="CHANGELOG.md"><img src="docs/assets/readme/changes-zh.svg" width="140" alt="更新日志"></a>
</p>

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> 功能指南与界面预览

<p align="center">
  <a href="GUIDE.zh.md#models"><img src="docs/assets/readme/models-zh.svg" width="244" alt="模型与 GPU · 离线模型与加速"></a>
  <a href="GUIDE.zh.md#input"><img src="docs/assets/readme/input-zh.svg" width="244" alt="音源与断句 · 设备、直播与 VAD"></a>
  <a href="GUIDE.zh.md#captions"><img src="docs/assets/readme/captions-zh.svg" width="244" alt="悬浮字幕 · 字体、配色与位置"></a>
  <a href="GUIDE.zh.md#online"><img src="docs/assets/readme/online-zh.svg" width="244" alt="在线服务 · 接口、密钥与代理"></a>
  <a href="GUIDE.zh.md#export"><img src="docs/assets/readme/export-zh.svg" width="244" alt="回看与导出 · 时间轴和聊天推送"></a>
  <a href="GUIDE.zh.md#privacy"><img src="docs/assets/readme/privacy-zh.svg" width="244" alt="数据与隐私 · 会话、存储与日志"></a>
</p>

| 悬浮字幕样式 | 历史回看与导出 |
| :---: | :---: |
| [![悬浮字幕](docs/assets/style.png)](GUIDE.zh.md#captions) | [![回看与导出](docs/assets/logs.png)](GUIDE.zh.md#export) |

> 本地浏览源码时可直接打开 [交互介绍页](docs/index.html?lang=zh) 或 [可搜索指南](docs/guide.html?lang=zh)。

## 后续路线图（专注实时翻译）

- **非 NVIDIA 显卡加速**：计划接入 `whisper.cpp`（Vulkan）或 `sherpa-onnx`（DirectML / OpenVINO），让 AMD 独显与 Intel 核显用户流畅离线识别。
- **内置原生 SenseVoice ONNX**：免外部服务开箱运行 SenseVoiceSmall，进一步压低中日韩流式口语延迟。
- **macOS (Apple Silicon)**：规划 Metal 加速原生版本，同时保持 Windows Rust + WebView2 版本极致轻量化。

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> 开源许可与致谢

本项目新增代码采用 **[Apache-2.0](LICENSES.md#apache)** 许可，上游复用代码保留原 **[MIT](LICENSES.md#mit)** 许可；各开源模型、运行库与第三方组件遵循其原始协议。

| 类别 | 核心开源项目 | 说明 |
| --- | --- | --- |
| **上游基础** | [stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/826217934b98ebccebd187dd62bf5958a6501c7a) · [stream-translator](https://github.com/fortypercnt/stream-translator) | 音频流解析、VAD 分段与上下文翻译核心架构（MIT） |
| **语音与翻译** | [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper) · [CTranslate2](https://github.com/OpenNMT/CTranslate2) · [Silero VAD](https://github.com/snakers4/silero-vad) · [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT) · [Argos Translate](https://github.com/argosopentech/argospm-index) · [M2M100](https://huggingface.co/facebook/m2m100_418M) · [NLLB](https://huggingface.co/facebook/nllb-200-distilled-600M) · [Ollama](https://ollama.com/) | 本地语音识别、语音检测、离线翻译与本地大模型意译 |
| **桌面与媒体** | [Wry](https://github.com/tauri-apps/wry) · WebView2 · [windows-sys](https://github.com/microsoft/windows-rs) · [yt-dlp](https://github.com/yt-dlp/yt-dlp) · [Deno](https://github.com/denoland/deno) · [FFmpeg](https://ffmpeg.org/) · NVIDIA cuBLAS | Rust / WebView2 / Python 桌面宿主、WASAPI 单应用回环、音视频解码与 GPU 加速 |

<p align="center">
  <a href="NOTICE.md#zh"><img src="docs/assets/readme/credits.svg" width="20" align="absmiddle" alt=""> <strong>完整鸣谢与第三方清单</strong></a>　·　
  <a href="LICENSES.md"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>开源许可</strong></a>　·　
  <a href="TERMS.md#zh"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>使用协议</strong></a>　·　
  <a href="SECURITY.md#zh"><img src="docs/assets/readme/secure.svg" width="20" align="absmiddle" alt=""> <strong>安全反馈</strong></a>
</p>
