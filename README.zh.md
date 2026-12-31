<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh-active.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if · YiFuIF" width="354"><br><strong>Windows 实时双语字幕</strong></h1>

<p align="center">看直播、开会、播放本地视频，原文先显示，译文随后补上。可以只听一个浏览器标签页，把双语字幕悬浮在桌面上，也可以送到 OBS。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-zh.svg" width="140" alt="下载软件"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="GUIDE.zh.md#build"><img src="docs/assets/readme/build-zh.svg" width="140" alt="源码构建"></a>
  <a href="GUIDE.zh.md#help"><img src="docs/assets/readme/help-zh.svg" width="140" alt="常见问题"></a>
</p>

**[译浮if 1.0 正式版 · Windows x64](https://github.com/xianyu1124/YiFuIF/releases/tag/v1.0.0)**　·　[1.0 正式版新功能](CHANGELOG.md)

<p align="center"><a href="docs/assets/promo-cover.png"><img src="docs/assets/promo-cover.png" alt="译浮if 1.0 实时翻译工作区和双语悬浮字幕预览" width="920"></a></p>

## 版本与下载 · v1.0.0（Windows x64）

| 版本 | 下载链接 | 内置组件 | 适用场景 |
| --- | --- | --- | --- |
| **Full 完整版** | [YiFuIF-1.0.0-full-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip) | YouTube 组件 + NVIDIA CUDA 运行库（cuBLAS 12） | 开箱即用，推荐有 NVIDIA 显卡的用户 |
| **Lite 轻量版** | [YiFuIF-1.0.0-lite-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-x64.zip) | YouTube 组件（不含 NVIDIA 运行库，可按需检测/导入） | 体积更小，适合 CPU 用户或已有本地 CUDA 环境 |

> CPU 和 NVIDIA CUDA 12 可用于本地识别。两种版本都可按需安装 AMD ROCm 或 Vulkan 识别组件。Radeon 610M 不支持本程序的 ROCm 组件，可在「设置 → 性能与加速」试用 Vulkan 并与 CPU 测速对比。升级请使用「设置 → 软件更新」。

> 0.5.1、Beta 2 和 Beta 3 可在「设置 → 软件更新」升级，更新器保留设置和已下载模型。Beta 1 请手动下载。升级前请先备份数据。

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> 快速开始

1. 在可写目录完整解压，打开 YiFuIF.exe。保留同级 engine、runtime、models。源码包不含可执行程序，需要先按文末步骤构建。
2. 选择「电脑声音」和语言方向，先用内置 Tiny 识别。在「翻译服务」选择本地模型或已配置的服务。模型未安装时按提示下载，仅需原文时选择仅转写。
3. 播放一段有权使用的对话，点「开始翻译」和「显示悬浮窗」。看到第一句后就可以最小化到托盘。按 Ctrl + K 可搜索设置。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> 1.0 正式版亮点

- 在「电脑声音」里可以只收一个浏览器标签页的音频。开始后选择要共享的标签页，勾选共享音频并保留共享页。
- 一套方案可同时切换识别和翻译模型。多组字幕、字号、动效和静默时的淡出与隐藏时间都能在「字幕样式」里预览或调整。
- 开启原音回放后，可在字幕记录中逐句回听、纠错和重译。术语词典支持按上下文修正假名和罗马音。请在获得许可后录音。
- 内置直播译员、二次元字幕译员和直播纪要 Skill。支持指令的模型可按场景使用，也可以拖入自己的 Skill。
- 歌回可用唱词反查歌曲。匹配到带时间轴的歌词后，自动校准进度，默认提前 0.5 秒显示。联网反查会发送短句，双语覆盖取决于歌词来源。

## 选择适合你的收音方式

| 音源 | 适合场景 | 怎样使用 |
| --- | --- | --- |
| 浏览器单标签页 | 直播、网课 | 共享目标标签页并勾选音频 |
| 指定应用 | 播放器、会议软件 | 在电脑声音中选中进程 |
| 电脑声音和麦克风 | 双向对话 | 开启双路并分别检查输入音量 |
| 本地文件 | 录播、听力练习 | 选择音频或视频文件 |

可在本机完成识别和翻译。使用在线服务前，请确认会发送哪些内容。联网唱词反查会发送短句，在线音频识曲会发送音频片段。两项都不需要开启录音存档。录音文件保存在字幕目录。导出或分享前请检查其中是否有私人信息。

在「字幕样式」调整组数、动效、字号和颜色。默认无新字幕 30 秒后淡至 50%，60 秒后隐藏，下一句出现时自动恢复。可修改或关闭计时。歌回反查和歌词同步期间保持显示。

## 典型硬件延迟与显存参考

*以下为 CTranslate2 / Faster-Whisper（`beam=1`、自然断句、约 8 秒语音段）典型参考范围。打开软件内 **「设置 → 性能与加速 → 开始测速」** 即可一键实测你的本机数据。*

| 硬件配置 | 推荐识别模型 | 精度 / 后端 | 典型段延迟 | 约占显存 / 内存 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| **NVIDIA RTX 4060 (8 GB)** | **Large v3 Turbo** | CUDA FP16 | ~180–320 ms | ~2.6 GB 显存 | 高精度多语种直播、VTuber、快语速访谈 |
| **NVIDIA RTX 3060 (8–12 GB)** | **Small** / **Large v3 Turbo** | CUDA FP16 / INT8 | ~160–420 ms | ~1.2–2.2 GB 显存 | 直播观看、外服游戏开黑、跨国会议 |
| **NVIDIA GTX 1660 / RTX 2060 (6 GB)** | **Small**（或 Turbo INT8） | CUDA INT8/FP16 | ~220–480 ms | ~1.0–1.8 GB 显存 | 日常低显存双语悬浮字幕 |
| **8 核桌面 / 轻薄本 CPU** | **Tiny** / **Base** / **Small** | CPU INT8 | ~260–850 ms | ~0.5–1.6 GB 内存 | 无独显轻薄本、办公会议、AMD/Intel 显卡电脑 |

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
