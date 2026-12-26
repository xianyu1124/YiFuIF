
<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>上游参数对照表</strong></h1>

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="CHANGELOG.md"><img src="docs/assets/readme/changes-zh.svg" width="140" alt="更新日志"></a>
</p>

本次逐项对照的上游提交为 [8262179](https://github.com/ionic-bond/stream-translator-gpt/blob/826217934b98ebccebd187dd62bf5958a6501c7a/stream_translator_gpt/main.py)。按 Config 的 70 个用户输入项统计，含 URL 位置参数，不计内部派生字段 parsed_extra_body，不对别名和布尔反向开关重复计数。另将 [WebUI 的 58 个 INPUT_KEYS](https://github.com/ionic-bond/stream-translator-gpt/blob/826217934b98ebccebd187dd62bf5958a6501c7a/webui/webui.py) 映射至相应功能。表中最后一列为上游名称，非桌面版的配置文件格式。

**共 70 项，61 项已接入、3 项共用、6 项部分支持。** 输入、处理、输出三种代理沿用同一全局配置。部分支持的具体限制见表格。表中统计屏幕控件和实际调用路径，不代表测试过所有服务端和模型组合。

「直播与 YouTube」单独管理 yt-dlp、Deno 和 EJS。断线重连、缺片与音频积压提示属于桌面端功能，不计入下表的命令行参数数量。

| 状态 | 判断标准 |
| --- | --- |
| 已接入 | 桌面界面可选择核心功能，并传到引擎。默认值可能与上游不同 |
| 部分 | 有限选项、组合预设、不同输出方式或仅支持一种使用路径 |
| 共用 | 由全局网络代理统一控制，不另设专用输入框 |

检查从 UI 事件、设置校验、工作进程配置到 engine/run.py 实际调用，另核对 [音源](https://github.com/ionic-bond/stream-translator-gpt/blob/826217934b98ebccebd187dd62bf5958a6501c7a/stream_translator_gpt/audio_getter.py)、[转写](https://github.com/ionic-bond/stream-translator-gpt/blob/826217934b98ebccebd187dd62bf5958a6501c7a/stream_translator_gpt/audio_transcriber.py)、[翻译](https://github.com/ionic-bond/stream-translator-gpt/blob/826217934b98ebccebd187dd62bf5958a6501c7a/stream_translator_gpt/llm_translator.py) 和 [输出](https://github.com/ionic-bond/stream-translator-gpt/blob/826217934b98ebccebd187dd62bf5958a6501c7a/stream_translator_gpt/result_exporter.py)。属于源码对照，未逐一实测外部付费服务和第三方推送。

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **音源和设备**

| 上游参数 | 状态 | 桌面版行为 | 上游 WebUI 输入 |
| --- | --- | --- | --- |
| `URL` | 已接入 | 直播 HTTP(S) 链接、本地文件和电脑设备分别有入口 | `input_type`、`input_url`、`input_file` |
| `--verify-ssl` | 部分 | 默认验证并且不会对 IP 自动关闭。在网络代理里可临时跳过模型 API 和固定哈希的 Hugging Face 模型校验，重启恢复。扩展运行库和任意 HF 仓库保持 TLS 校验 | — |
| `--proxy` | 已接入 | 网络代理。系统、直连、手动 HTTP、HTTPS、SOCKS4/4a、SOCKS5/5h，手动代理不接受凭据。推送和下载共用 | `overall_proxy` |
| `--format` | 已接入 | 音频输入 → 直播格式与采集间隔。输入 yt-dlp 格式表达式，默认 ba/wa* | `input_format` |
| `--list-format` | 已接入 | 音频输入 → 查询直播格式。返回含音频的候选格式及编码，可直接选用，最多 300 项，隐藏真实媒体地址 | — |
| `--cookies` | 部分 | 网站登录 → 导入本人 Netscape 文件。YouTube 或指定 HTTPS 直播主机，单站点加密存储，使用期限 1–365 天。不会向不匹配的网站提供会话 | `input_cookies` |
| `--input-proxy` | 共用 | 直播解析、HLS 清单与媒体流使用统一网络代理 | `input_proxy` |
| `--manifest-proxy-interval` | 已接入 | 音频输入 → HLS 刷新间隔。0–60 秒，默认 2 秒，0 关闭限频 | — |
| `--device-index` | 已接入 | 分别选择 WASAPI 播放回录与麦克风设备，按特征解析当前设备编号 | — |
| `--device-recording-interval` | 已接入 | 音频输入 → 设备采集间隔。0.032–1 秒，默认 0.16 秒 | `device_rec_interval` |
| `--list-devices` | 已接入 | 音频设备面板列出 WASAPI 回录与输入设备并支持刷新 | — |
| `--mic` | 已接入 | 电脑声音或麦克风可切换 | `audio_source` |

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **分段和语音活动检测**

| 上游参数 | 状态 | 桌面版行为 | 上游 WebUI 输入 |
| --- | --- | --- | --- |
| `--min-audio-length` | 已接入 | 自定义断句 → 最短时长，默认 0.5 秒 | `min_audio_len` |
| `--max-audio-length` | 已接入 | 自定义断句 → 最长时长，默认 30 秒，最多 60 秒 | `max_audio_len` |
| `--target-audio-length` | 已接入 | 自定义断句 → 目标时长，默认 5 秒，必须在最短与最长之间 | `target_audio_len` |
| `--continuous-no-speech-threshold` | 已接入 | 自定义断句 → 连续静音，默认 1 秒 | `silence_threshold` |
| `--dynamic-no-speech-threshold` | 已接入 | 自定义断句 → 动态静音阈值，默认开，可关闭 | `dynamic_no_speech_threshold` |
| `--prefix-retention-length` | 已接入 | 自定义断句 → 保留前缀，默认 0.5 秒，0 完全不保留 | `prefix_retention_len` |
| `--vad-threshold` | 已接入 | 自定义断句 → 语音阈值，范围 0–1，默认 0.35 | `vad_threshold` |
| `--dynamic-vad-threshold` | 已接入 | 自定义断句 → 动态 VAD 阈值，默认开。优先使用 Silero VAD 6.3，未随附新版模型的旧运行库回退到 v6 | `dynamic_vad_threshold` |

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **语音转写**

| 上游参数 | 状态 | 桌面版行为 | 上游 WebUI 输入 |
| --- | --- | --- | --- |
| `--model` | 已接入 | 按所选引擎选择模型。Faster-Whisper 支持 11 个目录项和本机模型。原生 Whisper、SimulStreaming 支持 12 种型号，HF 支持手动填写仓库 ID | `model_size` |
| `--language` | 已接入 | 自动检测及 Whisper 的 100 种源语言代码，识别支持范围受具体模型影响。粤语为 yue，目标栏沿用原有繁体中文选项 | `language` |
| `--use-faster-whisper` | 已接入 | 本地识别即 Faster-Whisper。另有原生 Whisper 和 SimulStreaming 下的可选 Faster-Whisper 编码器 | `whisper_backend` |
| `--use-simul-streaming` | 已接入 | 语音识别 → SimulStreaming。可选 CPU 扩展，分段内逐块解码，整段完成后显示。不会在说话过程中预发不稳定文本 | — |
| `--use-openai-transcription-api` | 已接入 | 设置中可切换本地识别与 OpenAI 转写 | — |
| `--openai-transcription-api-key` | 已接入 | 独立密钥支持英文逗号轮换，可选择留空时继承 OpenAI 翻译密钥。兼容转写地址不继承 | `openai_transcription_api_key` |
| `--openai-transcription-base-url` | 已接入 | 选择兼容接口后单独填写转写基础地址，自动追加 /audio/transcriptions。HTTPS 或本机回环 HTTP | `openai_transcription_base_url` |
| `--openai-transcription-model` | 已接入 | 可选预设、手动输入或主动获取接口候选列表。默认 whisper-1 | `openai_transcription_model` |
| `--use-gemini-transcription-api` | 已接入 | 语音识别 → Gemini Transcribe。音频片段发送到所选接口，不携带上一句 | — |
| `--gemini-transcription-api-key` | 已接入 | 独立密钥支持轮换。密钥和转写地址都留空时，可选择沿用官方 Gemini 翻译密钥 | `gemini_transcription_api_key` |
| `--gemini-transcription-base-url` | 已接入 | 留空使用 Google 官方地址。单独填写地址时须单独填写密钥，切换地址清除旧密钥 | `gemini_transcription_base_url` |
| `--gemini-transcription-model` | 已接入 | 默认 gemini-transcribe-1。可选 gemini-3.5-transcribe、获取列表或手动输入 | `gemini_transcription_model` |
| `--use-hf-asr` | 部分 | 语音识别 → HF ASR。Transformers CPU 管线，仅公开且具备 safetensors 的兼容模型。不运行仓库的自定义代码 | `hf_model_name` |
| `--transcription-filters` | 已接入 | 识别参数与术语 → 排序输入框或过滤开关。支持 emoji_filter、symbol_filter、repetition_filter、chinese_filter、english_filter、japanese_filter，重复检查分块 512 字 | `filter_emoji`、`filter_repetition` |
| `--language-based-filter` | 已接入 | 默认开启。支持 cmn、yue 以及带地区后缀的中、日、英语代码 | `filter_language_based` |
| `--transcription-keywords` | 已接入 | 识别术语用于初始提示或 API prompt，gpt-transcribe 传 keywords，Gemini Transcribe 传自定义词表。HF 由模型管线决定，桌面端不向其传入提示 | `transcription_keywords` |
| `--transcription-context` | 已接入 | 可携带上句有效原文末尾最多 240 字。SimulStreaming 维护内部上下文，Gemini Transcribe 和 HF 不使用上文 | `transcription_context` |
| `--transcription-timeout` | 已接入 | 接口转写每句 0–300 秒，默认 15 秒，0 不限时。超时跳过该句并写入日志 | `transcription_timeout` |
| `--transcription-max-parallel` | 已接入 | 接口转写 1–10 路，默认 2 路。OpenAI 或兼容接口启用上句上下文时串行处理 | `transcription_max_parallel` |

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **翻译和网络**

| 上游参数 | 状态 | 桌面版行为 | 上游 WebUI 输入 |
| --- | --- | --- | --- |
| `--translation-prompt` | 已接入 | 按目标语言生成指令，可补充翻译要求和背景信息 | `translation_prompt`、`translation_provider` |
| `--openai-api-key` | 已接入 | OpenAI 和兼容服务独立加密保存，逗号分隔轮换，最多 32 个 | `openai_key` |
| `--openai-base-url` | 已接入 | 翻译服务 → 兼容接口，HTTPS 或本机回环 HTTP。切换地址时清除旧密钥 | `openai_base_url` |
| `--gpt-model` | 已接入 | 可选预设或手工输入，默认 gpt-4o-mini | `gpt_model` |
| `--google-api-key` | 已接入 | Gemini 独立加密保存，可用英文逗号分隔多把密钥轮换 | `google_key` |
| `--google-base-url` | 已接入 | Gemini 基础地址，留空使用官方 v1beta。切换地址清除旧密钥 | `google_base_url` |
| `--gemini-model` | 已接入 | 支持输入模型名，默认 gemini-2.5-flash-lite | `gemini_model` |
| `--translation-history-size` | 已接入 | 在线翻译上下文 0–100 句，默认 2，0 关闭 | `history_size` |
| `--translation-timeout` | 已接入 | 按句计算超时，0–300 秒，0 不限时。重试使用剩余时间，逾期结果不显示。网络读操作可能延迟返回 | `translation_timeout` |
| `--translation-max-parallel` | 已接入 | OpenAI、Gemini 和兼容接口 1–10 路。桌面默认 2 路，按原顺序输出。Ollama 与本地离线模型保持串行 | `translation_max_parallel` |
| `--use-json-result` | 已接入 | 可选 JSON 输出，读取 translation 字段，需模型支持 | `use_json_result` |
| `--retry-if-translation-fails` | 部分 | 临时网络错误、408、429 和部分 5xx 在剩余时间内逐次延长等待时间，最多重试 1–5 次，默认 1 次。鉴权和参数错误不重试。即使不限时也保留次数上限 | `retry_if_translation_fails` |
| `--temperature` | 已接入 | 预设或输入 0–2，留空使用服务默认值 | — |
| `--top-p` | 已接入 | 预设或输入 0.0001–1，留空使用服务默认值 | — |
| `--top-k` | 已接入 | Gemini 预设或输入 1–1000，留空使用服务默认值 | — |
| `--prompt-cache-key` | 已接入 | OpenAI 与兼容服务 → 提示缓存键。非空时传 prompt_cache_key | — |
| `--reasoning-effort` | 已接入 | 推理强度，支持 none、minimal、low、medium、high、xhigh、max，默认不传 | — |
| `--verbosity` | 已接入 | 回复详略，可选 low、medium、high，默认不传 | — |
| `--service-tier` | 已接入 | 服务优先级，可选 auto、default、flex、priority，默认不传 | — |
| `--extra-body` | 部分 | 允许追加 JSON 对象，禁止覆盖模型、消息、认证、流式处理及工具调用等保留字段。最多 8192 字节 | — |
| `--debug-mode` | 已接入 | 调试请求与用量。界面内存记录最近 32 条提示，重启关闭。用量仅记录已知数字字段，不记录授权头或密钥 | — |
| `--processing-proxy` | 共用 | 转写、翻译、模型列表、下载共用网络代理。本机 API 直连 | `processing_proxy` |

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **输出**

| 上游参数 | 状态 | 桌面版行为 | 上游 WebUI 输入 |
| --- | --- | --- | --- |
| `--output-timestamps` | 已接入 | 导出与备份 → 附加时间戳，作用于实时 TXT 和推送。原始 SRT 与 Markdown 继续保留时间轴 | `show_timestamps` |
| `--show-transcribe-result` | 已接入 | 字幕样式 → 仅显示译文。作用于悬浮窗、实时 TXT 和推送，历史仍保留双语 | `hide_transcription` |
| `--output-file-path` | 部分 | 导出与备份 → 记录目录 + TXT 文件名或译文 SRT 文件名。SRT 始终保留时间轴，重名自动另存，不允许覆盖原文件或输入目录穿越路径 | `output_file` |
| `--cqhttp-url` | 已接入 | 推送到聊天工具 → CQHTTP 发送地址。支持 HTTPS 或本机回环 HTTP，可附 group_id、user_id、message_type，自动转义消息 | `cqhttp_url` |
| `--cqhttp-token` | 已接入 | 选填，使用 Bearer 头。更改接收地址时清除旧令牌 | `cqhttp_token` |
| `--discord-webhook-url` | 已接入 | Discord 官方 Webhook 地址，加密保存，禁用自动提及 | `discord_hook` |
| `--telegram-token` | 已接入 | Telegram 机器人令牌，加密保存 | `telegram_token` |
| `--telegram-chat-id` | 已接入 | Telegram 数字会话 ID 或 @频道名，加密保存 | `telegram_chat_id` |
| `--output-proxy` | 共用 | CQHTTP、Discord、Telegram 共用网络代理，本机回环地址直连 | `output_proxy` |

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **WebUI 及命令行的其他差异**

- 最后一个 WebUI 输入 `extra_cli_args` 用于追加命令行参数，桌面版没有通用命令行透传。
- 桌面版可保存、加载及删除最多 12 套模型方案。每套包含语言、识别与翻译模型、参数和节奏。音源、密钥、缓存目录与外观独立管理。界面支持简体中文、英文和日文。没有对外共享的 Gradio 页面或 `--share`、`--ui-language` 启动项。
- 上游 `--list-formats` 与 `--list-format` 同义。旧参数 `--hide-transcribe-result` 和 `--transcription-initial-prompt` 分别对应隐藏转写和转写关键词。桌面程序不解析上游 CLI。
- 桌面端支持按方向切换日中离线翻译模型，调整了短语停顿判断和渐显时间。另提供日中、日英双向直译及本地英译中、窗口吸附、渐显、回看、托盘、加密会话、SRT 与 Markdown 同步保存和备份。这些能力独立于上表。
- 扩展引擎从固定下载清单按需安装，依赖约 233 MB，模型另计。消息推送默认关闭，启动前单独确认，停止时若直接终止引擎，尚在队列中的消息可能不会送达。

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **复核方式**

工作区内运行 `python -X utf8 tools/check_upstream.py upstream`。脚本静态解析 Config 与 WebUI 列表，检查本表是否漏项、重项或版本漂移。切换上游版本后仍须人工检查字段语义与执行路径。

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
</p>
