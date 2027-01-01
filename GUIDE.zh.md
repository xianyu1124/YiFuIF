<p align="center">
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/lang-zh-active.svg" width="91" alt="简体中文"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>使用指南</strong></h1>

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="CHANGELOG.md"><img src="docs/assets/readme/changes-zh.svg" width="140" alt="更新日志"></a>
  <a href="#build"><img src="docs/assets/readme/build-zh.svg" width="140" alt="源码构建"></a>
  <a href="#help"><img src="docs/assets/readme/help-zh.svg" width="140" alt="常见问题"></a>
</p>

<p align="center">
  <a href="#models"><img src="docs/assets/readme/models-zh.svg" width="244" alt="选模型与 GPU"></a>
  <a href="#input"><img src="docs/assets/readme/input-zh.svg" width="244" alt="音源与断句"></a>
  <a href="#captions"><img src="docs/assets/readme/captions-zh.svg" width="244" alt="调整悬浮字幕"></a>
  <a href="#online"><img src="docs/assets/readme/online-zh.svg" width="244" alt="配置在线服务"></a>
  <a href="#export"><img src="docs/assets/readme/export-zh.svg" width="244" alt="回看与导出"></a>
  <a href="#privacy"><img src="docs/assets/readme/privacy-zh.svg" width="244" alt="数据与隐私"></a>
</p>

<p align="center"><strong>Windows　·　v1.0.0</strong></p>

<a id="compatibility"></a>

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **选择 Windows 版本**

| 系统与版本 | 使用条件 |
| --- | --- |
| **x64 · 正式版** | Intel 或 AMD 64 位电脑选这一版。Full 内置 NVIDIA 运行库。只用 CPU 或已有兼容运行库时选 Lite。两版均支持自动更新。 |
| **ARM64 Lite · 兼容性测试** | 适用于 Windows 11 ARM64，内置原生识别和本地翻译组件。尚未在 ARM64 实机验证启动、收音和听译。 |
| **x86 Lite · 兼容性测试** | 适用于 32 位 Windows。本地识别使用 whisper.cpp，需 AVX2，仅支持 Tiny 或 Base 系列。翻译需使用 API 或 Ollama，不支持 CTranslate2 离线翻译包。也可仅转写。已在 AMD64 上运行 32 位进程，尚未在 32 位系统验证。 |

**两个测试版的共同限制**　仅使用 CPU，需要 WebView2，不支持 x64 扩展和自动更新。请手动下载并完整解压到新目录，保留原版、Data 和模型目录。未内置 Deno，部分直播直链可能无法解析，可改用浏览器单标签页收音。

<a id="quick"></a>

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> **第一句字幕**

### 从完整便携包开始

在可写目录完整解压，打开 YiFuIF.exe。保留同级 engine、runtime、models。源码包不含可执行程序，需要先按文末步骤构建。

### 选择音源和方向

选择「电脑声音」和语言方向，先用 Tiny 识别。选择本地翻译模型或已配置的服务，x86 版请选择 API 或 Ollama。缺少模型时按提示下载，仅需原文时选择仅转写。

### 显示浮窗

播放一段有权使用的对话，点「开始翻译」和「显示悬浮窗」。看到第一句后就可以最小化到托盘。按 Ctrl + K 可搜索设置。

### 首次启动向导

新安装会引导你检查硬件、选择场景和音源、确认配置。升级时会保留已有设置。在「设置 → 界面与窗口」可以重新打开向导。

<a id="models"></a>

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **选模型与 GPU**

### 先选识别，再选翻译

在「识别与翻译方案」中选择识别模型和翻译服务。修改后可保存到当前方案或另存为新方案。选中「完整场景」还会保存音源与词典等设置。已有模型未显示时，到「设置 → 模型管理 → 本地模型与组件」添加原有目录并重新查找。

### 离线语言对

本地直译支持日中、日英双向和英译中。支持的模型随语言方向变化，首次下载需要联网。NLLB 仅限非商业研究。术语词典按语言方向保存。

### 本地模型查找

模型管理会分别显示已就绪的识别和翻译模型数量。若 Ollama 模型放在自定义目录，请把包含 manifests 和 blobs 的目录加入本地搜索路径。磁盘上存在的模型仍需通过正在运行的 Ollama 服务调用。

### Vulkan 加速（按需安装）

在「设置 → 性能与加速」检查实际设备。点击「安装 Vulkan 组件」后，程序会下载并校验约 39 MB 的运行库，用 Tiny 验证推理。安装成功后选择 Vulkan。双显卡电脑上，Vulkan 优先选择 AMD 显卡，自动模式优先使用可用的 NVIDIA CUDA。

首次使用标准 Faster-Whisper 模型时，程序会把原权重转换为 GGML，保存在程序的 GPU 目录。转换 Small 会另占约 465 MiB。自定义模型文件夹或不兼容设备会回退 CPU。移除组件和缓存不会删除原模型。离线文字翻译继续使用原译文模型。

### AMD 显卡加速（按需安装）

在「设置 → 性能与加速」检查显卡、驱动版本和组件状态。Windows 11 x64 上的部分 Radeon 显卡可选择「一键安装 AMD 组件」。约下载 184 MB，安装前请预留 1 GB。程序只在自身 GPU 目录中安装 ROCm 7.2 和 CTranslate2 4.9.4 的运行文件，复用已有的 Faster-Whisper 模型。系统驱动请通过 AMD 官网安装或更新。通过内置 Tiny 试跑后才会启用新组件。

此组件仅加速本地语音识别。自动模式优先使用可用的 NVIDIA 显卡，Tiny 系列默认使用 CPU。选择 AMD 后，若驱动、显卡或组件不兼容，识别会自动切换到 CPU INT8。Radeon 610M 不在此组件的支持范围内。可在测速结果和日志中查看实际使用的后端。

### NVIDIA 加速

CPU 无需安装 NVIDIA 组件。Full 已内置 cuBLAS，Lite 使用 NVIDIA 加速时需兼容的显卡驱动和 cuBLAS 12.8.4.1。打开「设置 → 性能与加速」。程序会检查自身目录、CUDA 12.8 安装位置、默认下载目录和已启用的本地搜索目录。发现候选组件后点「离线导入」，也可选解压目录、bin 文件夹或官方 ZIP。若未找到，请点「下载并安装」或「从 NVIDIA 下载 ZIP」后导入。仅接受与固定版本哈希匹配的完整文件。导入会复制到程序的 GPU 目录，需约 830 MB，原文件不变。联网安装请预留 1.5 GB。

### 可选识别扩展

原生 Whisper、SimulStreaming、HF ASR 共用 CPU 扩展，约 233 MB，模型另计。选择型号，点「安装扩展并试载」。从早期试用版升级后需重新安装扩展。HF 仅支持公开且兼容的 safetensors 权重。

### 实时字幕与模型选择

- 本地 Faster-Whisper 处理系统声音、麦克风和直播时可先显示草稿。原文会随语音修正，记录、导出和推送只使用定稿。积压时优先完整句，预览推理过慢时本次会话暂停草稿。选择「仅显示译文」会隐藏原文。外部识别服务按句返回，不重复提交音频。
- 左侧毫秒数与首行对齐，从本段末帧进入程序算起。原文出现时显示识别耗时，译文出现后包含翻译耗时。数字不包含直播缓冲、说话到断句的时间或界面绘制。滚轮回看，右键返回最新字幕。
- 点「自定义」可选其他识别模型。搜索菜单支持模糊匹配，自定义接口可直接输入部署的模型 ID。设备、语言和固定功能仍需有效选项。模型列表中的星级是使用建议，内存与可选显存是规划估算。字体缺少对应字形时，Windows 会使用替代字体。
- 翻译密钥用半角逗号分隔，每项服务最多 32 个。请求依次轮换，鉴权失败或限流时在本句超时内尝试下一把。不同服务不共用轮换队列。

<a id="input"></a>

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> **音源与断句**

### 电脑、麦克风或本地文件

「音频与断句」分别记住播放与输入设备。换耳机后先刷新设备。处理文件时在首页选本地文件，录音和系统通知可能包含他人信息，请先确认权限。

### 只收浏览器中的一个标签页

在「电脑声音」选择浏览器单标签页，开始翻译后选择目标标签页，勾选共享音频并保留共享页。浏览器不支持共享标签页音频时可切换为指定应用。

### 音乐与歌词

在「设置 → 语音识别 → 音乐与歌词」开启识曲，展开详情选择识曲方式。支持使用本地 LRC。匹配到时间轴后根据演唱进度校准，下一句默认提前 0.5 秒显示。双语歌词取决于来源与演唱版本。

### 直播链接与格式

首页填入获准使用的链接，再到「直播格式与采集间隔」查询格式。默认 ba/wa*，也可选 yt-dlp 格式代码。HLS 间隔 0 表示不限制刷新频率。

便携包内置 yt-dlp、FFmpeg、Deno 和 EJS，首次使用无需另装组件。在「设置 → YouTube 与登录」可单独检查和更新 yt-dlp。独立更新保存在 StreamTools 文件夹中。停止翻译后可恢复内置版，组件损坏时可点「一键修复」。直播断线后按 1、2、4、8、16 秒重试，连续恢复 30 秒后重置次数。断流期间的内容可能缺失。登录和地区限制需要另行检查。

### 减少等待或避免截断

短对话先用自然断句。等待过长可试快速短句，句子常被拆开可试完整长句。自定义模式先只改连续静音，并保持最短 ≤ 目标 ≤ 最长。采集间隔越短，CPU 唤醒越频繁。

### 单应用捕获与双路对话

选「电脑声音」并刷新应用列表。单应用捕获需要 Windows Build 20348 或更高版本。捕获不可用时可能回退到全部电脑声音，开始前请关闭无关音源。「双路对话」同时采集麦克风。开启「我方反向翻译」需明确指定原文语言，离线翻译还需要对应的反向模型。

<a id="captions"></a>

## <img src="docs/assets/readme/screen.svg" width="30" align="absmiddle" alt=""> **调整悬浮字幕**

### 位置、颜色和行数

在「字幕样式」点「切换示例」预览长句和换行。原文和译文可分别设置字体、粗体、字号、颜色与对齐方式。可选 Windows 已安装的字体，或点文件夹按钮载入本地 TTF / OTF 文件（最多 32 MiB）。字体仅供本程序使用，请保留原文件。可选 1–10 组字幕，实际可见组数取决于屏幕高度、字号和换行。

### 假名、罗马音与读音纠错

在「字幕样式」为日语原文启用假名或罗马音，调整字号与颜色。读音有误时到「术语词典」按搭配修正。例如只改「人気のない」中的读音，避免影响「人気の店」。

### 点不到字幕怎么办

拖到屏幕或窗口边缘松手即可吸附，按住 Shift 松手可暂时跳过。移到右上角会显示图钉。在「字幕样式」调整组数、动效、字号和颜色。默认无新字幕 30 秒后淡至 50%，60 秒后隐藏，下一句出现时自动恢复。可修改或关闭计时。歌回反查和歌词同步期间保持显示。向上滚动回看历史，右键菜单采用与主界面统一的圆角风格，可选择「返回最新字幕」「保持置顶」「点击穿透」或「隐藏字幕窗」。穿透开启后，在托盘菜单或「字幕样式」中关闭。在「字幕样式」切换「双语显示」「仅显示原文」和「仅显示译文」。单语显示仍保留双语记录。

### 毫秒数代表什么

左侧数值是从一句话的最后一帧音频进入程序，到该句字幕生成所用的时间，包含排队和推理，不含播放器缓冲和屏幕刷新。可在「字幕样式」中关闭。示例数值不代表实测性能。

### 连接 OBS

在「设置 → 推送与 OBS」启动字幕服务，复制地址到 OBS 的浏览器源。默认地址为 `http://127.0.0.1:18765/overlay`。可加 `?mode=translated&lines=2&align=left` 仅显示两组左对齐译文。默认仅本机可用，本机其他程序也能读取字幕，用完请关闭。

双机直播时，展开「局域网共享」，选择本机的私有 IPv4 地址并开启共享。点击「复制局域网链接」，把完整链接粘贴到同一子网内另一台电脑的 OBS 浏览器源。链接含访问密钥，任何持有链接的同网段设备都能查看近期和实时字幕。HTTP 传输未加密，请仅在可信网络使用。关闭共享后，本机字幕源仍可用。重启程序或更换端口后需重新开启共享。地址、端口和密钥未变时，可沿用原链接。重置链接后请同步更新 OBS。

<a id="online"></a>

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **配置在线服务**

### 选择提供方

「语音识别」配置语音转写，「翻译服务」配置文本。支持一键填入常用服务商基础地址或自定义保存常用地址，并自动整理结尾路径。选择官方接口或填写兼容服务的 HTTPS 基础地址，本机回环也支持 HTTP。点「获取模型列表」或输入模型 ID。遇到模型不支持部分高级参数（HTTP 400）时会自动降级重试，并准确区分 Google AI Studio 的密钥无效、地区限制与指令差异。

### 选择译员和纪要 Skill

在「设置 → Skill 与预设」选择内置直播译员、二次元字幕译员或直播纪要，也可以拖入自己的 Skill。只有支持指令的模型会使用这些规则。使用云端模型时，选中的规则随请求发送。

### Gemini 转写与并发设置

在「语音识别」选择 Gemini Transcribe。音频片段和识别术语会发送到所选接口，不发送上一句。在线识别与翻译默认各允许 2 个并发请求，字幕仍按发言顺序显示。超时分别默认为 15 秒和 20 秒，设为 0 可取消时限。遇到限流可先降到 1。OpenAI 或兼容转写开启「参考上一句」时会自动逐句请求。

### 密钥与用量

多把密钥用英文逗号分隔，可轮换使用。官方 OpenAI 和 Gemini 转写均可选择沿用同一服务的翻译密钥。使用自定义转写地址时请单独配置密钥，切换地址后需重新填写。请勿将密钥填入高级 JSON。重试可能产生额外费用。

### 统一代理

顶部「代理」可快速切换模式。「设置 → 网络代理」统一配置直播、下载、接口、聊天推送和更新，可跟随系统、直连或使用带端口的 HTTP、HTTPS、SOCKS 地址。保持 TLS 校验开启。网站会话在「YouTube 与登录」管理。

### Ollama 和本地转写服务

先运行 Ollama 并安装模型。在「翻译服务」选择 Ollama，检测并选择模型。默认地址为 `http://127.0.0.1:11434/v1` ，无需密钥。可调整上下文句数。「语音识别」中的 SenseVoice 和 Whisper.cpp 预设需要另行启动兼容的转写服务。

<a id="export"></a>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> **回看与导出**

### 保存一条可编辑的时间轴

每次会话自动保存 SRT 和 Markdown。时间从开始采集算起，中途加入直播时与视频时间轴可能有偏移。打开「存储与导出」可选记录与备份目录，默认开启自动备份，备份保存在程序目录之外。程序放在非 C 盘的子目录中时优先使用同级的 YiFuIF-Backups 文件夹，具体路径以设置页为准，也可点「导出字幕与文本」进入记录页。

### 回听和纠错

在「设置 → 音频与断句」开启原音回放。最近 5 分钟保存在内存中，新任务开始或退出时清空。用全系统或麦克风收音时，先停止听译再回放。需要留档时请获准后在任务前单独打开录音。本地文件直接回听原文件。可在字幕记录里修正单句并选择是否保存纠错规则。

### 剪辑、网页或纯文本

「记录 → 导出字幕与文本」可选原文、译文或双语。剪辑用 SRT，网页用 VTT，纯正文用 TXT。「实时输出」可在采集时同步写 TXT，同名文件另存。

### 发送给接收方

在「聊天推送」选择 CQHTTP、Discord 或 Telegram。默认关闭。启动前核对接收方和分享权限。请以本地记录为准，退出时未发完的消息可能丢失。

![回看与导出](docs/assets/logs.png)

### 自动生成纯译文 SRT

先在「实时翻译 → 本地文件」选择音频或视频，设置原文语言、目标语言和翻译服务。打开「设置 → 存储与导出 → 自动保存译文 SRT」，可填写 result.srt。在开始翻译前选好记录目录。每句译文生成后写入文件，时间轴始终保留，不受浮窗或 TXT 选项影响。缺少译文的句子会跳过，双语历史仍然保留。可在「翻译服务」中开启「临时失败时重试」，设置 1–5 次，默认 1 次。重试逐次延长等待时间，受单句超时限制。密钥或参数错误请直接修正。

### 配置聊天推送

Discord 填写 Webhook 地址。Telegram 填写机器人令牌与会话 ID。CQHTTP 填写发送地址和可选令牌。所有推送默认关闭，共用程序代理。请先确认发送权限。

### 生成摘要

在「记录」选择本次或历史记录，展开 AI 摘要，选择风格并核对服务，再生成、复制或保存 Markdown。直播亮点、VTuber 直播、动画同看和游戏实况会按时间段抽取字幕，最多取 36,000 个字符。本机 Ollama 再选取约 1,250 个字符。可填写主题或作品名，也可勾选将本次片段命中的词条发给摘要模型。会议纪要和课程笔记只处理前 36,000 个字符。在线模式会向所选服务发送字幕，离线翻译和仅转写模式只使用本机 Ollama。请核对时间戳与内容。用本机 Ollama 将日语游戏实况总结成中文时，程序会核对部分结果、数字和术语。发现依据不足的内容时，会显示带时间的原文方便回看。仍需人工核对识别结果。

<a id="privacy"></a>

## <img src="docs/assets/readme/secure.svg" width="30" align="absmiddle" alt=""> **数据与隐私**

### 哪些内容会离开电脑

本地识别和离线翻译可以在模型备齐后断网使用。在线转写会发送音频，在线翻译会发送文字、提示词和选定上下文。网页上的预览使用固定例句，不访问麦克风。

### 识曲和录音

联网唱词反查会发送短句，在线音频识曲会发送音频片段。两项都不需要开启录音存档。录音文件保存在字幕目录。导出或分享前请检查其中是否有私人信息。

### 网站会话

在已登录的浏览器里播放有权观看的内容。在「直播链接」或「设置 → YouTube 与登录」点「网页已在播放，听译电脑声音」。这会采集所选播放设备的全部音频，包括通知。程序不读取浏览器的 Cookie。直接解析需要登录的链接时，仍可手动导入自己的 Netscape 文件，仅保留匹配的 HTTPS 站点会话。导入会覆盖上次会话，保留期可设 1–365 天。

### 反馈前先脱敏

Windows 当前账户加密保护配置与会话。字幕、备份和日志是明文。调试窗口可能显示上下文，关闭调试会清除临时请求。反馈问题请只用虚构示例，勿发送 Data 或完整日志。

<a id="help"></a>

## <img src="docs/assets/readme/agreement.svg" width="30" align="absmiddle" alt=""> **常见问题**

### 没有字幕

先切到仅转写，用本地音频测试。若能出字，再检查音源、设备及翻译方向。若仍无输出，打开底栏日志，按错误级别筛选并运行环境复检。

### 无法启动或升级

先从托盘完全退出，备份 Data。重新完整解压到可写目录，检查 WebView2 和程序内运行库。若选择了扩展识别，升级后请再次点安装并试载。

### 翻译接口报错

检查基础地址、模型 ID 和密钥。先恢复高级参数默认值。若服务不支持模型列表，直接填写模型 ID。

<a id="build"></a>

## <img src="docs/assets/readme/screen.svg" width="30" align="absmiddle" alt=""> **从源码构建**

### 准备 Windows x64 环境

安装 Rust MSVC 工具链、Visual Studio C++ 生成工具、Windows SDK、WebView2 Runtime 和 uv。在源码根目录打开 PowerShell，首次构建需要联网。打包时自动获取并校验固定版本的 cuBLAS、Deno 和 EJS，放入 runtime/bundled。使用 tools/package.py --zip 生成包含这些组件的完整便携包。使用 tools/package.py --lite --zip 生成 Lite 版，跳过 cuBLAS 下载。

```powershell
uv venv --python 3.12 .runtime
uv pip install --python .runtime/Scripts/python.exe -r engine/requirements.txt
cargo build --release --locked
.runtime/Scripts/python.exe tools/package.py
.\dist\YiFuIF\YiFuIF.exe
```

[WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)　·　[uv](https://docs.astral.sh/uv/)　·　[Rust](https://www.rust-lang.org/tools/install)

[查看上游参数对照表（中文）](UPSTREAM.md)

<a id="updates"></a>

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **软件更新与备份 · x64**

### 首次安装

在 x64 电脑上首次安装可选 Full 完整版或 Lite 轻量版。两者均含 YouTube 组件。标有 “updater only” 的两个 ZIP 仅供旧版自动更新。请完整解压到可写目录，打开 YiFuIF 文件夹中的 YiFuIF.exe。旧版解压后的文件夹名称可能不同，无需改名。从 v0.1.0 手动升级时，先从托盘退出并备份原目录。将新版解压到临时目录，把与 YiFuIF.exe 同级的文件和文件夹连同程序一起合并到原目录，保留 Data、GPU 和已下载的模型，再启动 YiFuIF.exe。

### 检查和下载

默认检查正式版。选择公测通道后也会收到更新的公测版。0.5.1、Beta 2 和 Beta 3 可在「设置 → 软件更新」升级。安装前先备份，结束听译并等待下载、导出任务完成。Beta 1 的内部版本号与正式版相同，检查更新会显示已是最新版。请从托盘退出，备份原目录，将同一版本类型的正式包解压到新目录，再复制原有 Data 文件夹并在模型管理中添加原有模型目录。

### 保留旧版

从 v0.2.0 起，在「设置 → 软件更新」中检查新版，可按需开启自动检查与空闲自动更新。每次安装更新前都会先在外部备份目录生成 `PreUpdate` 数据快照（含记录与配置），再验证发布信息的签名、文件大小和 SHA-256，保留设置、模型、词典与翻译记录。更新失败时自动恢复。可设置旧版保留天数，在备份有效期内手动回滚。

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="CHANGELOG.md"><img src="docs/assets/readme/changes-zh.svg" width="140" alt="更新日志"></a>
</p>

[使用协议](TERMS.md)　·　[安全反馈](SECURITY.md)　·　[项目鸣谢](NOTICE.md)
