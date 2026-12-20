# 译浮if 0.13.0 与 stream-translator-gpt 参数核对

核对时上游 HEAD 与本地检出均为 [4729ff8](https://github.com/ionic-bond/stream-translator-gpt/blob/4729ff87a3742c657fb122cb11e67ae8f4c0b964/stream_translator_gpt/main.py)。按 Config 的 63 个用户输入项统计，含 URL 位置参数，不计内部派生字段 parsed_extra_body，不对别名和布尔反向开关重复计数。另将 [WebUI 的 52 个 INPUT_KEYS](https://github.com/ionic-bond/stream-translator-gpt/blob/4729ff87a3742c657fb122cb11e67ae8f4c0b964/webui/webui.py) 映射至相应功能。表中最后一列为上游名称，非桌面版的配置文件格式。

**结论为 18 项已接入、22 项部分支持、8 项固定、15 项缺失。** 桌面程序可以完成常用转写与翻译，但不能替代全部上游选项。此处评估用户能否选择参数和实际请求链路。没有把“磁盘上包含源码”计为接通，也没有把桌面版独有功能折抵缺项。

| 状态 | 判断标准 |
| --- | --- |
| 已接入 | 桌面界面可选择核心功能，并传到引擎。默认值可能与上游不同 |
| 部分 | 有限选项、组合预设、不同输出方式或仅支持一种使用路径 |
| 固定 | 功能已在执行，数值或开关不可独立调整 |
| 缺失 | 没有对应功能，或引擎没有实际传递该参数 |

检查从 UI 事件、设置校验、工作进程配置到 engine/run.py 实际调用，另核对 [音源](https://github.com/ionic-bond/stream-translator-gpt/blob/4729ff87a3742c657fb122cb11e67ae8f4c0b964/stream_translator_gpt/audio_getter.py)、[转写](https://github.com/ionic-bond/stream-translator-gpt/blob/4729ff87a3742c657fb122cb11e67ae8f4c0b964/stream_translator_gpt/audio_transcriber.py)、[翻译](https://github.com/ionic-bond/stream-translator-gpt/blob/4729ff87a3742c657fb122cb11e67ae8f4c0b964/stream_translator_gpt/llm_translator.py) 和 [输出](https://github.com/ionic-bond/stream-translator-gpt/blob/4729ff87a3742c657fb122cb11e67ae8f4c0b964/stream_translator_gpt/result_exporter.py)。属于源码对照，未逐一实测外部付费服务和第三方推送。

## 音源和设备

| 上游参数 | 状态 | 桌面版行为 | 上游 WebUI 输入 |
| --- | --- | --- | --- |
| `URL` | 已接入 | 直播 HTTP(S) 链接、本地文件和电脑设备分别有入口 | `input_type`、`input_url`、`input_file` |
| `--verify-ssl` | 部分 | 在线转写和翻译保持证书校验，没有关闭校验或对裸 IP 自动放行的选项 | — |
| `--proxy` | 部分 | 系统、直连、手动 HTTP(S)。未支持 SOCKS 或按链路分别指定 | `overall_proxy` |
| `--format` | 固定 | 流格式固定 ba/wa*，没有输入格式代码的控件 | `input_format` |
| `--list-format` | 缺失 | 没有查询可用流格式列表的操作 | — |
| `--cookies` | 部分 | 仅对主动导入的本人 YouTube 会话启用，限制域名、HTTPS 与保存期限 | `input_cookies` |
| `--input-proxy` | 部分 | 音源随全局设置，无法独立指定 | `input_proxy` |
| `--manifest-proxy-interval` | 固定 | 使用 HLS 清单代理默认间隔 2 秒 | — |
| `--device-index` | 已接入 | 分别选择 WASAPI 播放回录与麦克风设备，按特征解析当前设备编号 | — |
| `--device-recording-interval` | 固定 | 桌面端采集间隔 0.16 秒 | `device_rec_interval` |
| `--list-devices` | 已接入 | 音频设备面板列出 WASAPI 回录与输入设备并支持刷新 | — |
| `--mic` | 已接入 | 电脑声音或麦克风可切换 | `audio_source` |

## 分段和语音活动检测

| 上游参数 | 状态 | 桌面版行为 | 上游 WebUI 输入 |
| --- | --- | --- | --- |
| `--min-audio-length` | 固定 | 最短分段 0.48 秒 | `min_audio_len` |
| `--max-audio-length` | 部分 | 快速、自然、完整三档分别为 3、5、8 秒 | `max_audio_len` |
| `--target-audio-length` | 部分 | 三档分别为 1.25、2.6、4 秒 | `target_audio_len` |
| `--continuous-no-speech-threshold` | 部分 | 三档分别为 0.21、0.33、0.45 秒 | `silence_threshold` |
| `--dynamic-no-speech-threshold` | 固定 | 动态静音阈值始终开启 | `dynamic_no_speech_threshold` |
| `--prefix-retention-length` | 固定 | 保留前缀 0.16 秒 | `prefix_retention_len` |
| `--vad-threshold` | 固定 | 语音活动阈值 0.45 | `vad_threshold` |
| `--dynamic-vad-threshold` | 固定 | 动态 VAD 始终开启 | `dynamic_vad_threshold` |

## 语音转写

| 上游参数 | 状态 | 桌面版行为 | 上游 WebUI 输入 |
| --- | --- | --- | --- |
| `--model` | 已接入 | 11 个固定版本的 Faster-Whisper 选项及本地 CTranslate2 文件夹，支持下载、校验和试载 | `model_size` |
| `--language` | 部分 | 自动检测和常用语种，界面默认英语。没有上游完整语言集合 | `language` |
| `--use-faster-whisper` | 部分 | 本地采用 Faster-Whisper，提供 CPU INT8、NVIDIA CUDA FP16、可选 INT8/FP16 和自动选择。没有原生 Whisper 后端和编码器组合开关 | `whisper_backend` |
| `--use-simul-streaming` | 缺失 | 未接入 SimulStreaming。界面渐显只处理已经返回的整句 | — |
| `--use-openai-transcription-api` | 已接入 | 设置中可切换本地识别与 OpenAI 转写 | — |
| `--openai-transcription-api-key` | 部分 | 独立单密钥，不继承翻译密钥或执行多密钥轮换 | `openai_transcription_api_key` |
| `--openai-transcription-base-url` | 部分 | 独立转写地址及密钥。支持 HTTPS 和回环 HTTP，追加 /audio/transcriptions | `openai_transcription_base_url` |
| `--openai-transcription-model` | 已接入 | 可选预设、手动输入或主动获取接口候选列表。默认 whisper-1 | `openai_transcription_model` |
| `--use-hf-asr` | 缺失 | 未接入 Transformers ASR。使用模型下载站点不等同于该后端 | `hf_model_name` |
| `--transcription-filters` | 部分 | 可独立启用 emoji_filter 和 repetition_filter。重复过滤限 512 字内的识别片段，无任意插件 | `filter_emoji`、`filter_repetition` |
| `--language-based-filter` | 已接入 | 按语言过滤可关闭，默认开启 | `filter_language_based` |
| `--transcription-keywords` | 已接入 | 可填写术语，传给本地 initial_prompt 或接口 prompt | `transcription_keywords` |
| `--transcription-context` | 已接入 | 可选将上一句有效原文末尾最多 240 字传给转写模型 | `transcription_context` |

## 翻译和网络

| 上游参数 | 状态 | 桌面版行为 | 上游 WebUI 输入 |
| --- | --- | --- | --- |
| `--translation-prompt` | 已接入 | 按目标语言生成指令，可补充翻译要求和背景信息 | `translation_prompt`、`translation_provider` |
| `--openai-api-key` | 部分 | 支持保存单个密钥，无逗号分隔的多密钥轮换 | `openai_key` |
| `--openai-base-url` | 部分 | 自定义翻译支持 HTTPS 和本机 HTTP 的 OpenAI 兼容接口，限制地址格式 | `openai_base_url` |
| `--gpt-model` | 已接入 | 可选预设或手工输入，默认 gpt-4o-mini | `gpt_model` |
| `--google-api-key` | 部分 | Gemini 单密钥，无多密钥轮换 | `google_key` |
| `--google-base-url` | 缺失 | Gemini 请求使用官方端点 | `google_base_url` |
| `--gemini-model` | 已接入 | 支持输入模型名，默认 gemini-2.5-flash-lite | `gemini_model` |
| `--translation-history-size` | 已接入 | 可设 0–10 句识别原文作为上下文，默认 2 句，独立于字幕回看 | `history_size` |
| `--translation-timeout` | 部分 | 可选单次网络请求超时 5–120 秒，默认 20 秒。没有按句总耗时丢弃 | `translation_timeout` |
| `--use-json-result` | 已接入 | 可选 JSON 输出，读取 translation 字段，需模型支持 | `use_json_result` |
| `--retry-if-translation-fails` | 部分 | 可对临时网络错误及部分 HTTP 错误重试一次，不重试无效密钥或模型参数 | `retry_if_translation_fails` |
| `--temperature` | 已接入 | 可选温度预设，默认不传 | — |
| `--top-p` | 已接入 | 可选 Top P，默认不传 | — |
| `--top-k` | 已接入 | 可选 Gemini Top K，默认不传 | — |
| `--prompt-cache-key` | 缺失 | 未传缓存键 | — |
| `--reasoning-effort` | 缺失 | 未传推理强度 | — |
| `--verbosity` | 缺失 | 未传回复详略 | — |
| `--service-tier` | 缺失 | 未传服务优先级 | — |
| `--extra-body` | 缺失 | 不接受任意 JSON 请求体扩展 | — |
| `--debug-mode` | 部分 | 提供本地诊断、错误、时间轴事件，无 LLM 原始请求及用量明细 | — |
| `--processing-proxy` | 部分 | 模型下载及在线处理沿用全局网络选项，不能单独指定 | `processing_proxy` |

## 输出

| 上游参数 | 状态 | 桌面版行为 | 上游 WebUI 输入 |
| --- | --- | --- | --- |
| `--output-timestamps` | 部分 | 历史、Markdown 和 SRT 始终含相对时间，没有禁用开关 | `show_timestamps` |
| `--show-transcribe-result` | 部分 | 可切换双语、仅转写或仅显示译文。仅显示译文时，SRT、Markdown 和历史仍保留双语 | `hide_transcription` |
| `--output-file-path` | 部分 | 可设置保存目录，按会话生成 MD 和 SRT，不支持任意单个输出文件名 | `output_file` |
| `--cqhttp-url` | 缺失 | 未接入 CQHTTP 发送 | `cqhttp_url` |
| `--cqhttp-token` | 缺失 | 未引入 CQHTTP 会话令牌 | `cqhttp_token` |
| `--discord-webhook-url` | 缺失 | 未接入 Discord 推送 | `discord_hook` |
| `--telegram-token` | 缺失 | 未引入 Telegram 机器人令牌 | `telegram_token` |
| `--telegram-chat-id` | 缺失 | 未指定 Telegram 会话 | `telegram_chat_id` |
| `--output-proxy` | 缺失 | 未接入消息推送专用代理 | `output_proxy` |

## WebUI 及命令行的其他差异

- 最后一个 WebUI 输入 `extra_cli_args` 用于追加命令行参数，桌面版没有通用命令行透传。
- 桌面版可保存、加载及删除最多 12 套模型方案。每套包含语言、识别与翻译模型、参数和节奏。音源、密钥、缓存目录与外观独立管理。目前界面为简体中文。没有对外共享的 Gradio 页面或 `--share`、`--ui-language` 启动项。
- 上游 `--list-formats` 与 `--list-format` 同义。旧参数 `--hide-transcribe-result` 和 `--transcription-initial-prompt` 分别对应隐藏转写和转写关键词。桌面程序不解析上游 CLI。
- 桌面端支持按方向切换日中离线翻译模型，调整了短语停顿判断和渐显时间。另提供日中、日英双向直译及本地英译中、窗口吸附、渐显、回看、托盘、加密会话、SRT 与 Markdown 同步保存和备份。这些能力独立于上表。
- 尚可补充原生 Whisper、Transformers ASR、SimulStreaming 等。新增后端涉及安装体积和推理负载，消息推送需另行考虑数据外发。

## 复核方式

工作区内运行 `python -X utf8 tools/check_upstream.py upstream`。脚本静态解析 Config 与 WebUI 列表，检查本表是否漏项、重项或版本漂移。切换上游版本后仍须人工检查字段语义与执行路径。
