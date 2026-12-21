<p align="center">
  <a href="CHANGELOG.md"><img src="docs/assets/readme/lang-zh-active.svg" width="91" alt="简体中文"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>更新日志</strong></h1>

<p align="center">
  <a href="README.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="GUIDE.zh.md#help"><img src="docs/assets/readme/help-zh.svg" width="140" alt="常见问题"></a>
</p>

从 v0.1.0 起记录正式版本。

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
  <a href="README.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
</p>
