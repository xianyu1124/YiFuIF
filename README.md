<p align="center"><img src="docs/assets/cat.svg" width="60" height="60" alt="译浮if"></p>

<h1 align="center">译浮if · Windows 双语悬浮字幕</h1>

[简体中文](README.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)

**v0.14.0　·　Windows x64　·　Rust / WebView2 / Python**

把直播、会议和视频里的对话，变成始终浮在窗口上方的双语字幕。按需下载语言模型，断网也能听译。

**[使用指南](GUIDE.zh.md)**　·　[从源码构建](GUIDE.zh.md#build)　·　[常见问题](GUIDE.zh.md#help)　·　[测试报告](QA.md)

[![译浮if · Windows 双语悬浮字幕](docs/assets/cover-zh.png)](GUIDE.zh.md)

## 快速开始

此仓库提供源码。在 Windows x64 上按构建说明生成程序。已有便携包时，完整解压即可使用。

1. **打开程序**　完整解压便携包，启动 YiFuIF.exe。使用源码时，请先按指南构建。
2. **选择语言**　选择音源、原文和译文。保留内置 Tiny，按提示下载对应的直译模型。
3. **显示字幕**　点「开始翻译」，打开悬浮窗。想调整字号或颜色，进入「字幕样式」。

## 本次更新

自定义语音断句和直播格式，选装原生 Whisper、SimulStreaming 或 HF ASR。在线接口支持密钥轮换和用量调试。实时 TXT 和聊天推送可分别开启。

| 快速导航 | 操作建议 |
| --- | --- |
| [选模型与 GPU](GUIDE.zh.md#models) | 日中、日英支持双向直译，另有英译中。每个方向有独立词典。日中可选 OPUS-MT、M2M100 或 NLLB。NLLB 仅限非商业研究。首次下载需要网络。 |
| [音源与断句](GUIDE.zh.md#input) | 「音频与断句」分别记住播放与输入设备。换耳机后先刷新设备。处理文件时在首页选本地文件，录音和系统通知可能包含他人信息，请先确认权限。 |
| [调整悬浮字幕](GUIDE.zh.md#captions) | 在「字幕样式」预览 1–5 组字幕，分别设置原文和译文的字体、颜色及对齐。长句自动换行，可调背景透明度。拖到屏幕或窗口边缘即可吸附。 |
| [配置在线服务](GUIDE.zh.md#online) | 「识别与 GPU」配置语音转写，「翻译服务」配置文本。选择官方接口或填写兼容服务的 HTTPS 基础地址，本机回环也支持 HTTP。点「获取模型列表」或输入模型 ID。 |
| [回看与导出](GUIDE.zh.md#export) | 「记录 → 导出字幕与文本」可选原文、译文或双语。剪辑用 SRT，网页用 VTT，纯正文用 TXT。「实时输出」可在采集时同步写 TXT，同名文件另存。 |
| [数据与隐私](GUIDE.zh.md#privacy) | 本地识别和离线翻译可以在模型备齐后断网使用。在线转写会发送音频，在线翻译会发送文字、提示词和选定上下文。网页上的预览使用固定例句，不访问麦克风。 |

## 截图与文档

| 调整悬浮字幕 | 回看与导出 |
| --- | --- |
| ![调整悬浮字幕](docs/assets/style.png) | ![回看与导出](docs/assets/logs.png) |

将仓库下载到本机后，打开 [交互介绍页](docs/index.html) 或 [可搜索指南](docs/guide.html)。在 GitHub 内直接阅读 [文字版指南](GUIDE.zh.md)。

## 来源与鸣谢

基于 [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964)　·　[Apache-2.0](LICENSE)　·　[MIT](engine/stream_translator_gpt/LICENSE)

[测试报告](QA.md)　·　[安全反馈](SECURITY.md)　·　[使用协议](TERMS.md)　·　[来源与鸣谢](NOTICE.md)
