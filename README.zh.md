<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh-active.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" width="278" alt="译浮if · YiFuIF"><br>实时双语字幕</h1>

<p align="center"><strong><a href="https://github.com/xianyu1124/YiFuIF/releases/tag/v1.0.0">译浮if 1.0 正式版</a> · Windows x64</strong></p>

<p align="center">看直播、开会或播放本地视频时，原文先显示，译文随后补在同一组字幕里。<br>字幕可以悬浮在桌面上，也可以通过浏览器源送到 OBS。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip"><strong>↓&nbsp;下载&nbsp;Full</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-x64.zip"><strong>↓&nbsp;下载&nbsp;Lite</strong></a>
</p>

<p align="center">Full（831 MiB）内置 NVIDIA 运行库。使用 CPU 或已有兼容运行库时，选 Lite（289 MiB）即可。</p>

<p align="center">
  <a href="GUIDE.zh.md">使用指南</a> · <a href="GUIDE.zh.md#updates">升级与备份</a> · <a href="CHANGELOG.md">更新日志</a>
</p>

<p align="center"><a href="docs/assets/promo-cover.png"><img src="docs/assets/promo-cover.png" width="920" alt="单标签页收音、识别与翻译方案和三组双语字幕"></a><br><sub>1.0 实时翻译界面 · 示例对话</sub></p>

## 用译浮看一场直播

- **只听这一个标签页。** 选择「电脑声音 → 浏览器单标签页」，共享时勾选音频。也可以只收某个应用的声音，或用麦克风进行双路对话。
- **一套方案切换两个模型。** 把语音识别和翻译服务一起保存。直播用一套，会议用另一套。下载好所需模型后，可以在本机离线听译。
- **让译文用对名字和说法。** 用术语词典统一人名、昵称和专有名词。支持自定义指令的模型还能引用内置的直播译员、二次元字幕译员 Skill，或拖入自己的 Skill。
- **看歌回时跟上歌词。** 用唱词反查歌曲，匹配到带时间轴的歌词后，随演唱进度自动校准。能否显示双语取决于歌词来源。
- **听漏一句，点播放就能回听。** 开启原音回放后，在字幕记录中逐句核对、编辑和重译，按需保存纠错规则。结束后可以生成纪要，或导出 SRT、VTT、TXT。

<p align="center">
  <a href="docs/assets/style.png"><img src="docs/assets/style.png" width="48%" alt="深色主题下调整假名、字号、配色和悬浮窗位置"></a>
  <a href="docs/assets/logs.png"><img src="docs/assets/logs.png" width="48%" alt="在字幕记录里逐句回听和纠错"></a>
</p>
<p align="center"><a href="GUIDE.zh.md#captions">调整字幕样式</a> · <a href="GUIDE.zh.md#export">回听与纠错</a></p>

## 第一次使用

1. 下载 Full 或 Lite，完整解压到可写目录，打开 `YiFuIF.exe`。
2. 选音源和语言方向。先用内置 Tiny 识别，再选本地翻译模型或已配置的云端服务。
3. 点「开始翻译」和「显示悬浮窗」。在「字幕样式」里预览多组字幕、调整字体、配色和动效。原文为日文时可加假名或罗马音。

**隐私提示**　云端服务会收到处理所需的音频或文字。联网唱词反查会发送短句，在线音频识曲会发送音频片段。录音前请先取得许可。[了解数据处理方式](GUIDE.zh.md#privacy)

## 指南与开源许可

[使用指南](GUIDE.zh.md) · [常见问题](GUIDE.zh.md#help) · [源码构建](GUIDE.zh.md#build) · [第三方声明](NOTICE.md#zh) · [使用条款](TERMS.md#zh) · [安全反馈](SECURITY.md#zh)

译浮if 的新增代码采用 [Apache-2.0](LICENSES.md#apache) 许可。感谢 [stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt) 和 [stream-translator](https://github.com/fortypercnt/stream-translator) 的贡献者。复用代码保留原 [MIT](LICENSES.md#mit) 许可。
