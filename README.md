<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-zh-active.svg" width="91" alt="简体中文"></a>
  <a href="README.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="354"><br><strong>实时双语悬浮字幕</strong></h1>

<p align="center">看直播或听课时，原文和译文上下对照。下载所需模型后，可离线识别和翻译。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.3.1/YiFuIF-0.3.1-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-zh.svg" width="140" alt="下载软件"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="GUIDE.zh.md#build"><img src="docs/assets/readme/build-zh.svg" width="140" alt="源码构建"></a>
  <a href="GUIDE.zh.md#help"><img src="docs/assets/readme/help-zh.svg" width="140" alt="常见问题"></a>
</p>

<p align="center"><a href="GUIDE.zh.md#captions"><img src="docs/assets/cover-zh.png" alt="日语原文与中文字幕预览，点击查看字幕样式" width="886"></a></p>

<p align="center"><strong>Windows x64</strong>　 ·　 v0.3.1</p>

<p align="center"><a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.3.1/YiFuIF-0.3.1-full-portable-windows-x64.zip"><strong>Full 完整版 · 含 NVIDIA 运行库</strong></a>　 ·　 <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.3.1/YiFuIF-0.3.1-lite-portable-windows-x64.zip"><strong>Lite 轻量版 · 不含 NVIDIA 运行库</strong></a></p>

<p align="center">两版均内置 YouTube 组件，支持 CPU 和 NVIDIA 显卡，暂不支持 AMD 显卡加速。</p>

**从 v0.1.0 升级**　请先[手动安装本版](GUIDE.zh.md#updates)。以后可在「设置 → 软件更新」中一键更新。

## <img src="docs/assets/readme/start.svg" width="32" align="absmiddle" alt=""> **三步开始听译**

1. **启动程序**　将便携包完整解压到可写目录，双击 **YiFuIF.exe**。从源码安装请看「源码构建」。
2. **选择音源和语言**　在「实时翻译」中选择「电脑声音」和「日语 → 简体中文」。使用内置的 Tiny 识别模型，按提示下载日中翻译模型。
3. **打开悬浮窗**　点击「开始翻译」，再点「显示悬浮窗」。上滚回看历史，右键选择「返回最新字幕」。

## <img src="docs/assets/readme/nav.svg" width="32" align="absmiddle" alt=""> **按功能查找**

<p align="center">
  <a href="GUIDE.zh.md#models"><img src="docs/assets/readme/models-zh.svg" width="244" alt="模型与 GPU · 离线模型与加速"></a>
  <a href="GUIDE.zh.md#input"><img src="docs/assets/readme/input-zh.svg" width="244" alt="音源与断句 · 设备、直播与 VAD"></a>
  <a href="GUIDE.zh.md#captions"><img src="docs/assets/readme/captions-zh.svg" width="244" alt="悬浮字幕 · 字体、配色与位置"></a>
  <a href="GUIDE.zh.md#online"><img src="docs/assets/readme/online-zh.svg" width="244" alt="在线服务 · 接口、密钥与代理"></a>
  <a href="GUIDE.zh.md#export"><img src="docs/assets/readme/export-zh.svg" width="244" alt="回看与导出 · 时间轴和聊天推送"></a>
  <a href="GUIDE.zh.md#privacy"><img src="docs/assets/readme/privacy-zh.svg" width="244" alt="数据与隐私 · 会话、存储与日志"></a>
</p>

日语和中文、日语和英语均支持双向离线直译，英语还可离线直译为中文。各方向的术语词典独立保存。日中互译可选 OPUS-MT、M2M100 或 NLLB。NLLB 仅限非商业研究使用。

## <img src="docs/assets/readme/spark.svg" width="32" align="absmiddle" alt=""> **本次更新 · v0.3.1**

- 本地模型优先。自动查找常用缓存，可添加只读搜索目录。匹配的识别模型、翻译模型和扩展安装包通过校验后复用，缺失时按需下载。
- 已登录网页可直接听译电脑声音，无需导出 Cookie。保留手动导入，程序不会读取浏览器登录凭据。
- 完整便携包内置 yt-dlp、FFmpeg、Deno、EJS 和 cuBLAS 12，保留独立更新与修复。支持 CPU 和 NVIDIA GPU，暂不支持 AMD 显卡加速。
- 修复获取在线模型后出现两个选择框的问题。保留已选模型与自定义 ID，去除重复项，忽略旧密钥或地址的过期结果。
- 悬浮窗左侧延迟与首行字幕对齐，移除「总计」字样。
- 新增 Lite 轻量版，保留 YouTube 组件，移除内置 NVIDIA 运行库。优先检测本地 cuBLAS，支持离线导入文件夹或官方 ZIP，也可按需下载。

<p align="center">
  <a href="CHANGELOG.md"><img src="docs/assets/readme/changes-zh.svg" width="140" alt="更新日志"></a>
</p>


## <img src="docs/assets/readme/screen.svg" width="32" align="absmiddle" alt=""> **字幕样式与记录**

| 悬浮字幕 | 回看与导出 |
| :---: | :---: |
| [![悬浮字幕](docs/assets/style.png)](GUIDE.zh.md#captions) | [![回看与导出](docs/assets/logs.png)](GUIDE.zh.md#export) |

左侧的毫秒数表示处理延迟，不影响原文和译文的对齐。选择「仅显示译文」后，记录中仍保留原文、译文和时间轴。使用在线服务或聊天推送前，请确认接收方和分享权限。

下载源码后，在本机打开 [交互介绍页](docs/index.html) 或 [可搜索指南](docs/guide.html)。在线阅读请点页首的「使用指南」。

## <img src="docs/assets/readme/credits.svg" width="32" align="absmiddle" alt=""> **许可与鸣谢**

基于 [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964)

Rust / WebView2 / Python

[Apache-2.0](LICENSES.md#apache)　·　[MIT](LICENSES.md#mit)

<p align="center">
  <a href="TERMS.md"><img src="docs/assets/readme/agreement.svg" width="22" align="absmiddle" alt=""> <strong>使用协议</strong></a>
  <a href="SECURITY.md"><img src="docs/assets/readme/secure.svg" width="22" align="absmiddle" alt=""> <strong>安全反馈</strong></a>
  <a href="NOTICE.md"><img src="docs/assets/readme/credits.svg" width="22" align="absmiddle" alt=""> <strong>项目鸣谢</strong></a>
</p>
