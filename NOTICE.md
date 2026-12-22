<p align="center">
  <a href="#zh"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="#en"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="#ja"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>来源与鸣谢</strong></h1>

<p align="center"><strong>Credits　·　謝辞</strong></p>

<p align="center">
  <a href="README.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
</p>


<a id="zh"></a>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> **简体中文**

[Deno](https://github.com/denoland/deno) 2.9.9 (MIT) · [yt-dlp-ejs](https://github.com/yt-dlp/ejs) 0.9.0 (Unlicense) · [NVIDIA cuBLAS](https://developer.download.nvidia.com/compute/cuda/redist/redistrib_12.8.1.json) 12.8.4.1

本构建在 runtime/bundled 下附带以上组件及原始许可文件。仅使用本机的 NVIDIA 显卡驱动。原有程序目录中的模型、配置和组件更新不随包分发。

更新流程参考了 [ergosphere-it](https://github.com/moeru-ai/ergosphere-it) 的版本发布机制。译浮独立实现了 GitHub 版本检查和下载校验。

- [SimulStreaming](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964/stream_translator_gpt/simul_streaming) 和其中的 [Whisper](https://github.com/openai/whisper) 组件保留 [Charles University 许可](engine/stream_translator_gpt/simul_streaming/LICENCE.txt) 和 [OpenAI 许可](engine/stream_translator_gpt/simul_streaming/simul_whisper/whisper/LICENSE)。桌面端增加了分段音频适配、独立下载目录和按需加载。
- 选装包通过 [PyPI](https://pypi.org/) 获取 [PyTorch](https://github.com/pytorch/pytorch)、[Transformers](https://github.com/huggingface/transformers)、openai-whisper 和依赖。确切下载文件及哈希见 [扩展清单](engine/asr_wheels.json)。包的许可随安装文件保留。HF 自选仓库需单独核对模型卡和许可。

交互参考了 [Mimi](https://github.com/yuxino/Mimi) 的字幕点击穿透，以及 [VoiceStudio](https://github.com/debpalash/VoiceStudio) 的[多格式导出](https://voicestudio.sh/docs/transcription)。这两项由桌面端独立实现，未引入上述项目的代码或资源。

译浮if新增代码采用 [Apache-2.0](LICENSE)。[NOTICE](NOTICE) 列出改动和归属。上游已有部分保留 [MIT 原文](engine/stream_translator_gpt/LICENSE)，不因本项目选用 Apache-2.0 而失效。以下组件按各自条款使用。对本项目的引用不代表原作者对本项目的认可。

- [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964)，基于 [fortypercnt/stream-translator](https://github.com/fortypercnt/stream-translator)，MIT。原始许可证位于 `engine/stream_translator_gpt/LICENSE`。复用了音频采集、直播流解析、动态 VAD 分段、语言过滤、翻译上下文与提示组织模块。桌面版本修改了设备选择、重采样、FFmpeg 启动参数、异常处理和 VAD 推理，单独实现本地识别、离线翻译及 HTTP 传输。
- [Systran/faster-whisper-tiny](https://huggingface.co/Systran/faster-whisper-tiny/tree/d90ca5fe260221311c53c58e660288d3deb8d356) 是 OpenAI Whisper Tiny 的 CTranslate2 转换版本。模型和 Faster-Whisper 使用 MIT 许可。[Whisper 原始许可](https://github.com/openai/whisper/blob/main/LICENSE)。语音活动检测使用 Faster-Whisper 随附的 [Silero VAD](https://github.com/snakers4/silero-vad) v6 ONNX。
- 日语测试使用 [Faster-Whisper Small](https://huggingface.co/Systran/faster-whisper-small/tree/536b0662742c02347bc0e980a01041f333bce120)。可选识别模型来自 [Systran](https://huggingface.co/Systran) 和 [Dropbox Dash 的 Large v3 Turbo 转换版](https://huggingface.co/dropbox-dash/faster-whisper-large-v3-turbo)。文件版本与摘要记录在 engine/models.json。使用前请查看对应的模型说明和许可。
- [Argos Translate 模型索引](https://github.com/argosopentech/argospm-index) 的英译中 1.9 模型，原始 OPUS-MT 作者为 Jörg Tiedemann 和 Santhosh Thottingal，2020，OPUS-MT — Building open translation services for the World。原模型采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。保留原始翻译权重、分词器和模型说明，省去未用的 Stanza 分句组件。详见 `models/translate-en_zh-1_9/README.md`。
- 修复功能使用 [CTranslate2 4.9.4](https://pypi.org/project/ctranslate2/4.9.4/) 的 Windows x64 CPython 3.12 发行文件。程序在 runtime 目录放置随 NumPy 提供的原版 Microsoft msvcp140.dll。测速用短语音由打包时的 Windows 系统语音合成，使用固定英文文案。
- 控制面板使用 [Wry](https://github.com/tauri-apps/wry) 和系统 WebView2。Windows 接口使用 windows-sys。Rust 依赖版本见源码 Cargo.lock。开发时使用 [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) 的界面设计参考，程序运行无需该技能。
- Python 许可证在 `runtime/LICENSE.txt`。音频和推理依赖包括 PyAudioWPatch、soxr、yt-dlp、PyAV、imageio-ffmpeg、NumPy、ONNX Runtime、CTranslate2 和 SentencePiece。版本见 `engine/requirements.txt`，包说明与许可证在 `runtime/Lib/site-packages` 下相应 dist-info 目录。媒体解码包含 [FFmpeg](https://ffmpeg.org/) 组件，二进制随 [imageio-ffmpeg](https://github.com/imageio/imageio-ffmpeg) 及 [PyAV](https://github.com/PyAV-Org/PyAV) 分发。

- [Argos 官方包索引](https://github.com/argosopentech/argospm-index/blob/main/index.json) 中的 [英日 1.1](https://argos-net.com/v1/translate-en_ja-1_1.argosmodel) 和 [日英 1.1](https://argos-net.com/v1/translate-ja_en-1_1.argosmodel) 用于本地直接翻译。保留包内原始 README、元数据、模型和词表。数据来源包括 OPUS、Wiktionary 与 Wiktextract。语音已有分段，省略 Stanza 文件。请在分发二进制前检查各组件及其数据的适用条款。

- 日译中使用 [OPUS-MT 日译中 INT8 转换包](https://huggingface.co/guxiangzhuier/opus-mt-ja-zh-ct2-int8/tree/095091cc2a8642db847f8d20359a68ead0723cf6)，另见 [shun89 日译中模型](https://huggingface.co/shun89/opus-mt-ja-zh)。中译日使用 [ooeoeo 的 CTranslate2 转换包](https://huggingface.co/ooeoeo/opus-mt-tc-big-zh-ja-ct2-float16/tree/05a6c5286b39102a6ef0f76155f7728f4723e5b0)，原模型由 [Helsinki-NLP](https://huggingface.co/Helsinki-NLP/opus-mt-tc-big-zh-ja) 发布。模型由用户按方向下载。原模型、转换版本和分词文件分别适用其发布者的条款，未将翻译权重放进便携包或源码包。

- 新增按需下载的 [Meta M2M100 418M](https://huggingface.co/facebook/m2m100_418M) 和 [jncraton INT8 转换包](https://huggingface.co/jncraton/m2m100_418M-ct2-int8/tree/7c1b2620a4e58dacecbd8bf89cfd6da7eb9eb7b0)，模型页标注 MIT。日中两个方向共用一个模型。
- [Meta NLLB-200 distilled 600M](https://huggingface.co/facebook/nllb-200-distilled-600M) 和 [skywood INT8 转换包](https://huggingface.co/skywood/nllb-200-distilled-600M-ct2-int8/tree/e114450981f0bf7792f2d00fe81a4d3c1ce05695) 标注 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。该可选模型用于非商业研究，原作者未将其作为生产部署模型发布。应用的 Apache-2.0 不覆盖任何模型。请根据实际用途核对相关许可。

<p align="center">
  <a href="README.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="CHANGELOG.md"><img src="docs/assets/readme/changes-zh.svg" width="140" alt="更新日志"></a>
</p>

<a id="en"></a>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> **English**

[Deno](https://github.com/denoland/deno) 2.9.9 (MIT) · [yt-dlp-ejs](https://github.com/yt-dlp/ejs) 0.9.0 (Unlicense) · [NVIDIA cuBLAS](https://developer.download.nvidia.com/compute/cuda/redist/redistrib_12.8.1.json) 12.8.4.1

This build includes these components and their original licenses under runtime/bundled. The NVIDIA driver is supplied by the system. User profiles, downloaded models and separately installed updates are excluded.

The update flow was informed by [ergosphere-it](https://github.com/moeru-ai/ergosphere-it). YiFuIF implements its own GitHub release checks and download verification.

Optional M2M100 418M weights by Meta, converted to INT8 by jncraton, are listed under MIT. Meta’s NLLB-200 distilled 600M, converted by skywood, is a noncommercial research option under CC BY-NC 4.0. The model card excludes production deployment from its intended use. Both downloads are separate from the application. See the model cards, pinned versions and license links above.

译浮if is an independent Windows desktop adaptation of [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt) at 4729ff8, based on [fortypercnt/stream-translator](https://github.com/fortypercnt/stream-translator). The upstream MIT text is preserved. New code is Apache-2.0. We adapted audio input, stream handling, resampling, segmentation, filters and translation context. The Windows interface and offline model integration were added here.

Thanks to Wry, WebView2, Windows bindings, Python, Faster-Whisper, OpenAI Whisper, Silero VAD, CTranslate2, SentencePiece, ONNX Runtime, Argos Translate, OPUS-MT, yt-dlp, PyAV, FFmpeg and the projects above. The English-to-Chinese model derives from OPUS-MT by Jörg Tiedemann and Santhosh Thottingal (2020), under CC BY 4.0. The desktop package omits the unused Stanza component. Design guidance came from UI UX Pro Max. See Cargo.lock and engine/requirements.txt for exact dependencies.

<p align="center">
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/changes-en.svg" width="140" alt="Changelog"></a>
</p>

<a id="ja"></a>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> **日本語**

[Deno](https://github.com/denoland/deno) 2.9.9 (MIT) · [yt-dlp-ejs](https://github.com/yt-dlp/ejs) 0.9.0 (Unlicense) · [NVIDIA cuBLAS](https://developer.download.nvidia.com/compute/cuda/redist/redistrib_12.8.1.json) 12.8.4.1

本ビルドは上記コンポーネントと各ライセンスを runtime/bundled に同梱します。NVIDIA ドライバーはシステム側で用意してください。個人設定、取得済みの追加モデル、個別の更新ファイルは配布物に含まれません。

更新の仕組みは [ergosphere-it](https://github.com/moeru-ai/ergosphere-it) を参考にしました。GitHub での更新確認とダウンロードの検証は独自に実装しています。

Meta の M2M100 418M（jncraton による INT8 変換）は MIT 表記です。NLLB-200 distilled 600M（skywood による INT8 変換）は CC BY-NC 4.0 で、非商用の研究用です。開発元は本番運用を想定していません。両モデルとも任意で取得します。上記の配布元およびライセンスを参照してください。

本作は ionic-bond/stream-translator-gpt と fortypercnt/stream-translator を基にした独立の Windows デスクトップ版です。上流の MIT ライセンスを保持し、新規コードには Apache-2.0 を適用します。音声入力、ストリーム処理、リサンプリング、音声区間の検出、フィルターと翻訳の文脈処理を移植し、Windows 画面とオフライン処理を追加しました。

上記の各プロジェクトに感謝いたします。英中モデルは Jörg Tiedemann、Santhosh Thottingal 両氏の OPUS-MT（2020、CC BY 4.0）に由来し、パッケージから未使用の Stanza を除外しました。ライブラリ、モデル、ランタイム、コーデックは個別の利用条件に従います。

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) · [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT) · [FFmpeg licensing](https://ffmpeg.org/legal.html) · [Rust bindings](https://github.com/microsoft/windows-rs) · [CTranslate2](https://github.com/OpenNMT/CTranslate2) · [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper) · [yt-dlp](https://github.com/yt-dlp/yt-dlp) · [yt-dlp-ejs](https://github.com/yt-dlp/ejs) · [Deno](https://github.com/denoland/deno)

<p align="center">
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/changes-ja.svg" width="140" alt="更新履歴"></a>
</p>
