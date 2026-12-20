# 译浮if · 使用指南

[← 产品介绍](README.md)　·　[简体中文](GUIDE.zh.md)　·　[English](GUIDE.en.md)　·　[日本語](GUIDE.ja.md)

**Windows x64　/　v0.14.0**　从第一句字幕到导出时间轴，按任务查找操作步骤。

1. [第一句字幕](#quick)
2. [选模型与 GPU](#models)
3. [音源与断句](#input)
4. [调整悬浮字幕](#captions)
5. [配置在线服务](#online)
6. [回看与导出](#export)
7. [数据与隐私](#privacy)
8. [常见问题](#help)
9. [从源码构建](#build)

<a id="quick"></a>

## 01　第一句字幕

### 从完整便携包开始

在可写目录完整解压，打开 YiFuIF.exe。保留同级 engine、runtime、models。源码包不含可执行程序，需要先按文末步骤构建。

### 选择音源和方向

在「实时翻译」选电脑声音，选「日语 → 简体中文」。保留内置 Tiny。先点「下载直译模型」，等校验完成。仅转写可跳过翻译模型。

### 显示浮窗

播放一段有权使用的对话，点「开始翻译」和「显示悬浮窗」。看到第一句后就可以最小化到托盘。按 Ctrl + K 可搜索设置。

<a id="models"></a>

## 02　选模型与 GPU

### 先选识别，再选翻译

「识别与 GPU」把声音转成文字，「翻译服务」决定译文。默认 Faster-Whisper Tiny 用 CPU 即可。先用「应用推荐」，需要更高精度再给 Base 或 Small 测速。

### 离线语言对

日中、日英支持双向直译，另有英译中。每个方向有独立词典。日中可选 OPUS-MT、M2M100 或 NLLB。NLLB 仅限非商业研究。首次下载需要网络。

### NVIDIA 加速

在「环境与依赖检查」点「完整复检」。按提示更新驱动或安装程序内的 cuBLAS，下载约 564 MB，建议预留 1.5 GB。没有兼容显卡时选择 CPU。

### 可选识别扩展

原生 Whisper、SimulStreaming、HF ASR 共用 CPU 扩展，约 233 MB，模型另计。选择型号，点「安装扩展并试载」。从早期试用版升级后需重新安装扩展。HF 仅支持公开且兼容的 safetensors 权重。

<a id="input"></a>

## 03　音源与断句

### 电脑、麦克风或本地文件

「音频与断句」分别记住播放与输入设备。换耳机后先刷新设备。处理文件时在首页选本地文件，录音和系统通知可能包含他人信息，请先确认权限。

### 直播链接与格式

首页填入获准使用的链接，再到「直播格式与采集间隔」查询格式。默认 ba/wa*，也可选 yt-dlp 格式代码。HLS 间隔 0 表示不限制刷新频率。

### 减少等待或避免截断

短对话先用自然断句。等待过长可试快速短句，句子常被拆开可试完整长句。自定义模式先只改连续静音，并保持最短 ≤ 目标 ≤ 最长。采集间隔越短，CPU 唤醒越频繁。

<a id="captions"></a>

## 04　调整悬浮字幕

### 位置、颜色和行数

在「字幕样式」预览 1–5 组字幕，分别设置原文和译文的字体、颜色及对齐。长句自动换行，可调背景透明度。拖到屏幕或窗口边缘即可吸附。

### 点不到字幕怎么办

右键托盘猫图标，取消「字幕点击穿透」即可继续拖动和回看。滚轮向上回看，右键返回最新。仅显示译文时，原始双语记录仍保留。

### 毫秒数代表什么

从这句最后一帧音频进入程序算到生成字幕，包含排队和推理。播放器缓冲与屏幕刷新不计入。预览中的数字是示例。

![调整悬浮字幕](docs/assets/style.png)

<a id="online"></a>

## 05　配置在线服务

### 选择提供方

「识别与 GPU」配置语音转写，「翻译服务」配置文本。选择官方接口或填写兼容服务的 HTTPS 基础地址，本机回环也支持 HTTP。点「获取模型列表」或输入模型 ID。

### 密钥与用量

英文逗号分隔多把密钥可轮换使用。只有官方 OpenAI 转写可选择继承翻译密钥。更改兼容地址后需重填密钥。高级 JSON 不要填写密钥，重试可能增加费用。

### 统一代理

「网络与登录」统一设置直播、模型下载、API 和推送的代理，可跟随系统、直连或填写带端口的 HTTP、HTTPS、SOCKS 地址。保持证书校验开启。跳过验证可能泄露密钥和内容。

<a id="export"></a>

## 06　回看与导出

### 保存一条可编辑的时间轴

每次会话自动保存 SRT 和 Markdown。时间从开始采集算起，直播中途开始时与视频时间轴可能有偏移。在「保存与备份」选记录目录与备份目录。

### 剪辑、网页或纯文本

「记录 → 导出字幕与文本」可选原文、译文或双语。剪辑用 SRT，网页用 VTT，纯正文用 TXT。「实时输出」可在采集时同步写 TXT，同名文件另存。

### 发送给接收方

在「保存与备份 → 推送到聊天工具」选择 CQHTTP、Discord 或 Telegram。默认关闭。启动前核对接收方和分享权限。请以本地记录为准，退出时未发完的消息可能丢失。

![回看与导出](docs/assets/logs.png)

<a id="privacy"></a>

## 07　数据与隐私

### 哪些内容会离开电脑

本地识别和离线翻译可以在模型备齐后断网使用。在线转写会发送音频，在线翻译会发送文字、提示词和选定上下文。网页上的预览使用固定例句，不访问麦克风。

### 网站会话

可在已登录的浏览器播放并选择电脑声音。也可主动导入本人有权使用的 Netscape 文件，仅保留匹配的 HTTPS 站点会话。导入会覆盖上次会话，保留期可设 1–365 天。

### 反馈前先脱敏

Windows 当前账户加密保护配置与会话。字幕、备份和日志是明文。调试窗口可能显示上下文，关闭调试会清除临时请求。反馈问题请只用虚构示例，勿发送 Data 或完整日志。

<a id="help"></a>

## 08　常见问题

### 没有字幕

先切到仅转写，用本地音频测试。若能出字，再检查音源、设备及翻译方向。若仍无输出，打开底栏日志，按错误级别筛选并运行环境复检。

### 无法启动或升级

先从托盘完全退出，备份 Data。重新完整解压到可写目录，检查 WebView2 和程序内运行库。若选择了扩展识别，升级后请再次点安装并试载。

### 翻译接口报错

检查基础地址、模型 ID 和密钥。先恢复高级参数默认值。若服务不支持模型列表，直接填写模型 ID。

<a id="build"></a>

## 09　从源码构建

### 准备 Windows x64 环境

安装 Rust MSVC 工具链、Visual Studio C++ 生成工具、Windows SDK、WebView2 Runtime 和 uv。在源码根目录打开 PowerShell，首次构建需要联网。

```powershell
uv venv --python 3.12 .runtime
uv pip install --python .runtime/Scripts/python.exe -r engine/requirements.txt
cargo build --release --locked
.runtime/Scripts/python.exe tools/package.py
.\dist\LumaCaption\YiFuIF.exe
```

[WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)　·　[uv](https://docs.astral.sh/uv/)　·　[Rust](https://www.rust-lang.org/tools/install)

运行完整的 Python 回归测试前，先为相应测试准备离线翻译模型。页面测试需要本地 Edge 和 playwright-core。

```powershell
cargo test --release --locked
dist/LumaCaption/runtime/python.exe -E -s -B -X utf8 tools/test_engine.py
node tools/docs.cjs
```

[查看上游参数对照表（中文）](UPSTREAM.md)

[测试报告](QA.md)　·　[安全反馈](SECURITY.md)　·　[使用协议](TERMS.md)　·　[来源与鸣谢](NOTICE.md)
