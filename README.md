<p align="center"><img src="docs/assets/cat.svg" width="74" height="74" alt="译浮if"></p>

<h1 align="center">译浮if</h1>

[简体中文](README.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)

**Windows x64　·　v0.13.0　·　Rust / WebView2 / Python**

译浮if把原文和译文放在同一扇悬浮窗里。日中、日英双向及英译中可在下载对应模型后离线完成，错过一句，滚动鼠标就能找回来。

![译浮if](docs/assets/cover-zh.png)

### 听英语讲解，保留可编辑的双语字幕

- **日中模型。** 原有 OPUS-MT 按方向安装，也可选 M2M100 418M（496 MB）或 NLLB 600M（634 MB，仅限非商业研究）。两款候选各自双向共用一份下载，按方向记住选择。自然断句优化了长句后的等待。
- **快速切换。** 首页一键切换日中、日英双向直译。每个方向独立保存词典和开关。设置分为七类，按 Ctrl + K 可直接查找。界面语言可在「常用设置」切换。
- **离线起步。** 选择电脑声音、麦克风、本地音视频或支持的直播链接。内置 Tiny 识别模型。到「设置 → 翻译服务」按方向下载、校验或删除翻译模型。日译中约 84 MB，中译日约 423 MB，两个方向都不经过英文。可选 OpenAI 转写、OpenAI、Gemini 或兼容接口翻译，使用在线服务前请了解数据去向和费用。
- **选择模型。** 在「设置 → 识别与 GPU」选择识别模型，在「翻译服务」选择翻译模型。可下载并校验其他 Whisper 模型、加载本地目录、获取接口候选列表，以及保存 12 套方案。详见[操作指南](GUIDE.zh.md)。
- **启动检查。** 首页会提醒所选功能缺少的组件。可单独修复基础推理库、打开驱动下载页，或选择 CPU。
- **独立 GPU 运行库。** 在「设置 → 识别与 GPU」检测依赖，点击「一键安装」将 cuBLAS 放到程序目录。需要支持 CUDA 12 的 NVIDIA 驱动及约 1.5 GB 可用空间。支持 INT8 和专用显存峰值采样。
- **按电脑配置切换。** 检测本机硬件，按需使用 NVIDIA GPU，实测三轮语音识别，管理可选模型空间。可指定播放和录音设备、配置术语、仅显示译文。打包时使用 Windows 本地语音生成测速样本。
- **拖到合适的位置。** 置顶、边缘吸附、调整透明度。分别设置原文和译文的字号、字体、颜色、对齐与显示动效。支持 1–5 组，每组可换行。
- **看懂延迟。** 原文前的 `[281 ms]` 是示例。从音频片段最后一帧进入程序到生成该句字幕计时，包含排队和推理，未计入前端播放缓冲及屏幕刷新。可在「字幕样式」关闭。
- **穿透与导出。** 在字幕样式中开启点击穿透，右键托盘图标可随时恢复。在记录中可将原文、译文或双语导出为 SRT、VTT 或 TXT。
- **保存时间轴。** 滚轮回看，右键回到最新。可搜索本次与历史会话。SRT 和 Markdown 保存相对时间，正文不带处理延迟。直播中途开始时，零点是本次采集开始。
- **管理记录。** 按级别搜索诊断日志，自选输出及备份文件夹。最小化到系统托盘后字幕继续显示。

| 字幕样式 | 记录和诊断 |
| --- | --- |
| ![字幕样式](docs/assets/style.png) | ![记录与日志](docs/assets/logs.png) |

### 从源码运行

准备 Windows x64、Rust MSVC 工具链、Visual Studio C++ 生成工具、Windows SDK、[WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) 和 [uv](https://docs.astral.sh/uv/)。在仓库根目录打开 PowerShell。依赖和模型首次下载需要网络及磁盘空间。建议选可写的非系统盘目录。
```powershell
uv venv --python 3.12 .runtime
uv pip install --python .runtime/Scripts/python.exe -r engine/requirements.txt
cargo build --release --locked
.runtime/Scripts/python.exe tools/package.py
.\dist\LumaCaption\YiFuIF.exe
```

首次运行可以选择「电脑声音」「日语 → 简体中文」「轻量」。点首页的「下载直译模型」，完成后播放有权使用的日语音频并点击「开始翻译」。请保留可执行文件同级的 engine、models 和 runtime。桌面界面与 `docs/index.html` 介绍页都支持中、英、日三语切换。

### 测试与反馈

完整的 Python 回归测试会调用真实模型。请先在「设置 → 翻译服务」把五个方向下载到默认目录。日常使用只需下载选定方向。

```powershell
cargo test --release --locked
dist/LumaCaption/runtime/python.exe -E -s -B -X utf8 tools/test_engine.py -v
```

[操作手册](GUIDE.zh.md) · [上游功能差异](UPSTREAM.md) · [测试记录](QA.md) · [使用条款与隐私](TERMS.md) · [安全反馈](SECURITY.md)

### 许可与鸣谢

基于 [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964) 的部分模块，感谢 [fortypercnt/stream-translator](https://github.com/fortypercnt/stream-translator)。新增代码采用 [Apache-2.0](LICENSE)，上游代码保留 [MIT](engine/stream_translator_gpt/LICENSE)。模型、解码器和依赖遵循各自的许可。详见 [NOTICE](NOTICE) 与 [完整鸣谢](NOTICE.md)。
