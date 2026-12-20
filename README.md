<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-zh-active.svg" width="91" alt="简体中文"></a>
  <a href="README.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="354"><br><strong>实时双语悬浮字幕</strong></h1>

<p align="center">看日语直播、听英语课程，原文和译文上下对照。下载对应模型后，断网也能用。</p>

<p align="center">
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="GUIDE.zh.md#build"><img src="docs/assets/readme/build-zh.svg" width="140" alt="源码构建"></a>
  <a href="GUIDE.zh.md#help"><img src="docs/assets/readme/help-zh.svg" width="140" alt="常见问题"></a>
  <a href="QA.md"><img src="docs/assets/readme/qa-zh.svg" width="140" alt="测试报告"></a>
</p>

<p align="center"><a href="GUIDE.zh.md#captions"><img src="docs/assets/cover-zh.png" alt="日语原文与中文字幕预览，点击查看字幕样式" width="886"></a></p>

<p align="center"><strong>Windows x64</strong>　 ·　 v0.14.0</p>

## <img src="docs/assets/readme/start.svg" width="32" align="absmiddle" alt=""> **三步开始听译**

1. **打开程序**　完整解压便携包，启动 **YiFuIF.exe**。仓库提供源码，需要自行构建时，点上方的「源码构建」。
2. **选择音源和语言**　选「电脑声音」和「日语 → 简体中文」。保留内置 Tiny，按提示下载直译模型。
3. **显示双语字幕**　点「开始翻译」，打开悬浮窗。滚轮向上回看，右键回到最新一句。

## <img src="docs/assets/readme/nav.svg" width="32" align="absmiddle" alt=""> **按功能查找**

<p align="center">
  <a href="GUIDE.zh.md#models"><img src="docs/assets/readme/models-zh.svg" width="244" alt="模型与 GPU · 离线模型与加速"></a>
  <a href="GUIDE.zh.md#input"><img src="docs/assets/readme/input-zh.svg" width="244" alt="音源与断句 · 设备、直播与 VAD"></a>
  <a href="GUIDE.zh.md#captions"><img src="docs/assets/readme/captions-zh.svg" width="244" alt="悬浮字幕 · 字体、配色与位置"></a>
  <a href="GUIDE.zh.md#online"><img src="docs/assets/readme/online-zh.svg" width="244" alt="在线服务 · 接口、密钥与代理"></a>
  <a href="GUIDE.zh.md#export"><img src="docs/assets/readme/export-zh.svg" width="244" alt="回看与导出 · 时间轴和聊天推送"></a>
  <a href="GUIDE.zh.md#privacy"><img src="docs/assets/readme/privacy-zh.svg" width="244" alt="数据与隐私 · 会话、存储与日志"></a>
</p>

日中、日英支持双向离线直译，也支持英译中。每个方向独立保存词典。日中模型可选 OPUS-MT、M2M100 和 NLLB，其中 NLLB 仅限非商业研究。

## <img src="docs/assets/readme/spark.svg" width="32" align="absmiddle" alt=""> **本次更新 · v0.14.0**

- **音频与断句**　自定义停顿和语音检测阈值，查询直播可用的音频格式。
- **识别与翻译**　按需安装 Whisper、SimulStreaming 或 HF ASR。在线服务支持密钥轮换和用量查看。
- **输出与分享**　实时写入 TXT，或导出带时间轴的 SRT、VTT。聊天推送默认关闭。

## <img src="docs/assets/readme/screen.svg" width="32" align="absmiddle" alt=""> **字幕样式与记录**

| 悬浮字幕 | 回看与导出 |
| :---: | :---: |
| [![悬浮字幕](docs/assets/style.png)](GUIDE.zh.md#captions) | [![回看与导出](docs/assets/logs.png)](GUIDE.zh.md#export) |

在「字幕样式」预览字体、颜色和位置。选择「仅显示译文」后，记录仍保留双语和时间轴。使用云端服务或推送前，请核对数据去向与分享权限。

下载源码后，在本机打开 [交互介绍页](docs/index.html) 或 [可搜索指南](docs/guide.html)。在线阅读请点页首的「使用指南」。

## <img src="docs/assets/readme/credits.svg" width="32" align="absmiddle" alt=""> **许可与鸣谢**

基于 [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964)

Rust / WebView2 / Python

[Apache-2.0](LICENSE)　·　[MIT](engine/stream_translator_gpt/LICENSE)

<p align="center">
  <a href="TERMS.md"><img src="docs/assets/readme/agreement.svg" width="22" align="absmiddle" alt=""> <strong>使用协议</strong></a>
  <a href="SECURITY.md"><img src="docs/assets/readme/secure.svg" width="22" align="absmiddle" alt=""> <strong>安全反馈</strong></a>
  <a href="NOTICE.md"><img src="docs/assets/readme/credits.svg" width="22" align="absmiddle" alt=""> <strong>项目鸣谢</strong></a>
</p>
