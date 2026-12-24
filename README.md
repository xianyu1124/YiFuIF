<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-zh-active.svg" width="91" alt="简体中文"></a>
  <a href="README.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="354"><br><strong>Windows 实时双语悬浮字幕</strong></h1>

<p align="center">面向直播、会议与视频的轻量桌面字幕工具。支持本地离线识别与翻译、自定义多主题悬浮窗、可检索历史记录及时间轴字幕导出。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.4.0/YiFuIF-0.4.0-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-zh.svg" width="140" alt="下载软件"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="GUIDE.zh.md#build"><img src="docs/assets/readme/build-zh.svg" width="140" alt="源码构建"></a>
  <a href="GUIDE.zh.md#help"><img src="docs/assets/readme/help-zh.svg" width="140" alt="常见问题"></a>
</p>

<p align="center"><a href="GUIDE.zh.md#captions"><img src="docs/assets/cover-zh.png" alt="日语原文与中文字幕预览，点击查看字幕样式" width="886"></a></p>

## 版本与下载 · v0.4.0（Windows x64）

| 版本 | 下载链接 | 内置组件 | 适用场景 |
| --- | --- | --- | --- |
| **Full 完整版** | [YiFuIF-0.4.0-full-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.4.0/YiFuIF-0.4.0-full-portable-windows-x64.zip) | YouTube 组件 + NVIDIA CUDA 运行库（cuBLAS 12） | 开箱即用，推荐有 NVIDIA 显卡的用户 |
| **Lite 轻量版** | [YiFuIF-0.4.0-lite-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.4.0/YiFuIF-0.4.0-lite-portable-windows-x64.zip) | YouTube 组件（不含 NVIDIA 运行库，可按需检测/导入） | 体积更小，适合 CPU 用户或已有本地 CUDA 环境 |

> 支持 CPU 与 NVIDIA 显卡加速（暂不支持 AMD 显卡加速）。v0.2.0 起可在「设置 → 软件更新」一键更新并自动备份；从 v0.1.0 升级请先[手动安装](GUIDE.zh.md#updates)。

## 核心特性

| 模块 | 能力一览 |
| --- | --- |
| **多音源低延迟识别** | 支持电脑声音、麦克风、本地音视频文件与 YouTube 直播链接；内置 Faster-Whisper 本地识别及在线/自定义接口，支持多套语言识别参数方案。 |
| **离线直译与高速词典** | 日中、日英双向离线直译 + 英译中离线直译（可选 OPUS-MT / M2M100 / 非商用 NLLB），同时支持 Gemini、OpenAI 与自定义接口；Radix-Trie 高速术语词典支持译文后置自动替换。 |
| **高颜值悬浮窗与多主题** | 提供「晴空蓝 / 晨雾翠 / 暖阳橙 / 暗夜墨」四套高对比度主题；支持双语 / 仅原文 / 仅译文单键循环切换、平滑动效、静默 10 秒淡出 / 30 秒隐藏、边缘吸附、点击穿透与 ClearType 原生右键菜单。 |
| **回看、导出与推送** | 滚轮回看历史字幕，自动保存时间轴 SRT / Markdown，按需导出 SRT / VTT / TXT，支持推送至 Discord / Telegram / CQHTTP 及外部目录自动备份。 |

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> 三步快速开始

1. **解压启动**：将便携包完整解压到可写目录，双击 **YiFuIF.exe**（自带无缝主题启动进度条）。
2. **选择音源与方向**：在「实时翻译」选择「电脑声音」与目标语言（如「日语 → 简体中文」），按提示下载离线模型或配置在线接口。
3. **显示悬浮窗**：点击「开始翻译」并开启「显示悬浮窗」；滚轮可回看历史，右键菜单支持置顶、点击穿透与返回最新字幕。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> v0.4.0 主要更新

- 新增晴空蓝、晨雾翠、暖阳橙和暗夜墨四套主题，标题栏和右键菜单随主题切换。启动时显示加载进度，减少白屏。
- 显示组数、线程数和翻译参数等设置可用滑块调整。下拉框支持直接输入和模糊搜索，允许自定义的字段可保留列表之外的值。
- 字幕可在双语、仅原文和仅译文之间切换，双语历史保持完整。修复渐显和展开动效只播放一次的问题，并增加预览按钮。
- 识别和翻译模型可在各自的设置页下载。新增识别参数方案，整理音频、YouTube 登录和性能设置。Gemini 使用 Google 官方地址，旧版第三方地址需确认后再切换。
- 优化大词典匹配和离线翻译调度。翻译期间可继续识别并先显示原文，再按顺序补齐译文。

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

> 本地浏览源码时可直接打开 [交互介绍页](docs/index.html) 或 [可搜索指南](docs/guide.html)。

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> 开源许可与致谢

本项目新增代码采用 **[Apache-2.0](LICENSES.md#apache)** 许可，上游复用代码保留原 **[MIT](LICENSES.md#mit)** 许可；各开源模型、运行库与第三方组件遵循其原始协议。

| 类别 | 核心开源项目 | 说明 |
| --- | --- | --- |
| **上游基础** | [stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964) · [stream-translator](https://github.com/fortypercnt/stream-translator) | 音频流解析、VAD 分段与上下文翻译核心架构（MIT） |
| **语音与翻译** | [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper) · [CTranslate2](https://github.com/OpenNMT/CTranslate2) · [Silero VAD](https://github.com/snakers4/silero-vad) · [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT) · [Argos Translate](https://github.com/argosopentech/argospm-index) · [M2M100](https://huggingface.co/facebook/m2m100_418M) · [NLLB](https://huggingface.co/facebook/nllb-200-distilled-600M) | 本地语音识别、语音检测与多方向离线翻译模型 |
| **桌面与媒体** | [Wry](https://github.com/tauri-apps/wry) · WebView2 · [windows-sys](https://github.com/microsoft/windows-rs) · [yt-dlp](https://github.com/yt-dlp/yt-dlp) · [Deno](https://github.com/denoland/deno) · [FFmpeg](https://ffmpeg.org/) · NVIDIA cuBLAS | Rust / WebView2 / Python 桌面宿主、音视频解码与 GPU 加速 |

<p align="center">
  <a href="NOTICE.md#zh"><img src="docs/assets/readme/credits.svg" width="20" align="absmiddle" alt=""> <strong>完整鸣谢与第三方清单</strong></a>　·　
  <a href="LICENSES.md"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>开源许可</strong></a>　·　
  <a href="TERMS.md"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>使用协议</strong></a>　·　
  <a href="SECURITY.md"><img src="docs/assets/readme/secure.svg" width="20" align="absmiddle" alt=""> <strong>安全反馈</strong></a>
</p>
