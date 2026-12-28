<p align="center">
  <a href="#zh"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="#en"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="#ja"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>来源与鸣谢</strong></h1>

<p align="center"><strong>Credits　·　謝辞</strong></p>

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
</p>

---

<a id="zh"></a>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> 简体中文

### 1. 许可说明

- **本项目新增代码**采用 [Apache-2.0](LICENSE) 许可，改动与归属清单见 [NOTICE](NOTICE)。
- **上游复用代码**保留原有 [MIT 许可](engine/stream_translator_gpt/LICENSE)，不因本项目选用 Apache-2.0 而失效。
- **第三方模型、运行库与编解码器**各自遵循其原始发布条款（本应用的 Apache-2.0 不覆盖任何模型权重）。对上游项目的引用不代表原作者对本项目的背书或认可。

### 2. 上游基础项目

| 项目 | 固定版本 / 许可 | 说明 |
| --- | --- | --- |
| [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/826217934b98ebccebd187dd62bf5958a6501c7a) | Revision `82621793` · MIT | 基于 [fortypercnt/stream-translator](https://github.com/fortypercnt/stream-translator)（MIT）。复用音频采集、直播流解析、动态 VAD 分段、语言过滤及翻译上下文模块；桌面版独立改造了设备选择、重采样、FFmpeg 参数、本地识别、离线翻译及 HTTP 传输。原始许可位于 `engine/stream_translator_gpt/LICENSE`。 |
| [SimulStreaming](https://github.com/ionic-bond/stream-translator-gpt/tree/826217934b98ebccebd187dd62bf5958a6501c7a/stream_translator_gpt/simul_streaming) & [OpenAI Whisper](https://github.com/openai/whisper) | MIT（[Charles University](engine/stream_translator_gpt/simul_streaming/LICENCE.txt) / [OpenAI](engine/stream_translator_gpt/simul_streaming/simul_whisper/whisper/LICENSE)） | 保留原始许可文件；桌面端增加了分段音频适配、独立下载目录和按需加载。 |

### 3. 语音识别与离线翻译模型

| 类别 | 模型 / 来源 | 许可与条款 | 说明 |
| --- | --- | --- | --- |
| **内置语音识别** | [Systran/faster-whisper-tiny](https://huggingface.co/Systran/faster-whisper-tiny/tree/d90ca5fe260221311c53c58e660288d3deb8d356) · [Silero VAD 6.3](https://github.com/snakers4/silero-vad/tree/63d4a2a7bfce8cd9bb39ed8fa0afcb5236d73e01) ONNX (MIT, `runtime/bundled/Silero/LICENSE`) | MIT（[Whisper 原许可](https://github.com/openai/whisper/blob/main/LICENSE)） | OpenAI Whisper Tiny 的 CTranslate2 转换版，优先使用内置 Silero VAD 6.3，旧运行库可使用 Faster-Whisper 随附的版本。 |
| **可选语音识别** | [Systran Faster-Whisper](https://huggingface.co/Systran)（如 [Small](https://huggingface.co/Systran/faster-whisper-small/tree/536b0662742c02347bc0e980a01041f333bce120)）· [Dropbox Dash Large v3 Turbo](https://huggingface.co/dropbox-dash/faster-whisper-large-v3-turbo) | 见各自模型卡与 `engine/models.json` | 由用户按需下载，固定版本与 SHA-256 摘要记录在 `engine/models.json`。 |
| **英译中 / 英日 / 日英** | [Argos Translate 模型索引](https://github.com/argosopentech/argospm-index)（英中 1.9、[英日 1.1](https://argos-net.com/v1/translate-en_ja-1_1.argosmodel)、[日英 1.1](https://argos-net.com/v1/translate-ja_en-1_1.argosmodel)） | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)（OPUS-MT，Jörg Tiedemann & Santhosh Thottingal, 2020） | 保留原始权重、分词器与说明（`models/translate-en_zh-1_9/README.md`），省略未使用的 Stanza 分句组件。数据来源含 OPUS、Wiktionary 与 Wiktextract。 |
| **日中双向（OPUS-MT）** | 日译中：[guxiangzhuier INT8](https://huggingface.co/guxiangzhuier/opus-mt-ja-zh-ct2-int8/tree/095091cc2a8642db847f8d20359a68ead0723cf6)（另见 [shun89](https://huggingface.co/shun89/opus-mt-ja-zh)）<br>中译日：[ooeoeo FP16](https://huggingface.co/ooeoeo/opus-mt-tc-big-zh-ja-ct2-float16/tree/05a6c5286b39102a6ef0f76155f7728f4723e5b0)（原模型 [Helsinki-NLP](https://huggingface.co/Helsinki-NLP/opus-mt-tc-big-zh-ja)） | 按各发布者原始条款 | 按需由用户自行下载，不随源码包或便携包分发权重。 |
| **日中双向（M2M100）** | [Meta M2M100 418M](https://huggingface.co/facebook/m2m100_418M) · [jncraton INT8 转换包](https://huggingface.co/jncraton/m2m100_418M-ct2-int8/tree/7c1b2620a4e58dacecbd8bf89cfd6da7eb9eb7b0) | MIT | 日中双向共用模型，按需下载。 |
| **日中双向（NLLB）** | [Meta NLLB-200 distilled 600M](https://huggingface.co/facebook/nllb-200-distilled-600M) · [skywood INT8 转换包](https://huggingface.co/skywood/nllb-200-distilled-600M-ct2-int8/tree/e114450981f0bf7792f2d00fe81a4d3c1ce05695) | [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)（**仅限非商业研究**） | 原作者未将其作为生产部署模型发布；按需下载，请核对适用场景。 |

### 4. 桌面宿主、运行库与内置工具

| 类别 | 组件 | 说明 |
| --- | --- | --- |
| **Rust 宿主与 UI** | [Wry](https://github.com/tauri-apps/wry) · WebView2 · [windows-sys](https://github.com/microsoft/windows-rs) · [read-fonts](https://github.com/googlefonts/fontations) | 精确依赖版本见 `Cargo.lock`。 |
| **内置运行组件** | [Deno](https://github.com/denoland/deno) 2.9.9 (MIT) · [yt-dlp-ejs](https://github.com/yt-dlp/ejs) 0.9.0 (Unlicense) · [NVIDIA cuBLAS](https://developer.download.nvidia.com/compute/cuda/redist/redistrib_12.8.1.json) 12.8.4.1 · Microsoft `msvcp140.dll`（随 NumPy 分发） | 位于 `runtime/bundled` 并附原始许可文件；仅调用本机 NVIDIA 显卡驱动。个人配置、已下载模型与独立更新组件不随包分发。 |
| **Python 与音视频依赖** | Python（`runtime/LICENSE.txt`）· [CTranslate2 4.9.4](https://pypi.org/project/ctranslate2/4.9.4/) · ONNX Runtime · SentencePiece · PyAudioWPatch · soxr · [yt-dlp](https://github.com/yt-dlp/yt-dlp) · [PyAV](https://github.com/PyAV-Org/PyAV) · [imageio-ffmpeg](https://github.com/imageio/imageio-ffmpeg) · [FFmpeg](https://ffmpeg.org/) · NumPy | 版本锁定在 `engine/requirements.txt`，各包许可位于 `runtime/Lib/site-packages` 对应 `dist-info` 目录。测速样本由打包时 Windows 系统语音合成。 |
| **按需 PyPI 扩展** | [PyTorch](https://github.com/pytorch/pytorch) · [Transformers](https://github.com/huggingface/transformers) · openai-whisper | 从 [PyPI](https://pypi.org/) 按需安装，文件与哈希见 [engine/asr_wheels.json](engine/asr_wheels.json)；自选 HF 仓库请单独核对模型许可。 |

### 5. 设计与交互参考

以下项目仅作为交互或工程思路参考，相关功能均由本项目独立实现，**未引入任何代码或资源**：

- **[ergosphere-it](https://github.com/moeru-ai/ergosphere-it)**：参考版本发布与更新流程设计；GitHub 版本检查与下载校验由本项目独立实现。
- **[Mimi](https://github.com/yuxino/Mimi)**：参考悬浮字幕点击穿透交互体验。
- **[VoiceStudio](https://github.com/debpalash/VoiceStudio)**：参考[多格式字幕导出](https://voicestudio.sh/docs/transcription)交互方式。
- **[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)**：开发期界面视觉与色彩对比度设计参考，程序运行不依赖该技能。

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="CHANGELOG.md"><img src="docs/assets/readme/changes-zh.svg" width="140" alt="更新日志"></a>
</p>

---

<a id="en"></a>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> English

### 1. Licensing Overview

- **New code in YiFuIF** is licensed under [Apache-2.0](LICENSE) (see [NOTICE](NOTICE) for changes and attributions).
- **Adapted upstream code** retains its original [MIT license](engine/stream_translator_gpt/LICENSE).
- **Models, runtimes, codecs, and libraries** follow their own licenses; YiFuIF’s Apache-2.0 does not cover third-party model weights. Citations do not imply endorsement by upstream authors.

### 2. Upstream Foundations

| Project | Revision / License | Notes |
| --- | --- | --- |
| [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/826217934b98ebccebd187dd62bf5958a6501c7a) | Revision `82621793` · MIT | Based on [fortypercnt/stream-translator](https://github.com/fortypercnt/stream-translator) (MIT). Adapted audio capture, stream parsing, resampling, VAD segmentation, filters, and translation context; added Windows desktop host, local recognition, and offline translation. |
| [SimulStreaming](https://github.com/ionic-bond/stream-translator-gpt/tree/826217934b98ebccebd187dd62bf5958a6501c7a/stream_translator_gpt/simul_streaming) & [OpenAI Whisper](https://github.com/openai/whisper) | MIT ([Charles University](engine/stream_translator_gpt/simul_streaming/LICENCE.txt) / [OpenAI](engine/stream_translator_gpt/simul_streaming/simul_whisper/whisper/LICENSE)) | Preserves original license files; adds desktop chunk adaptation, isolated storage, and on-demand loading. |

### 3. Speech & Translation Models

| Category | Models & Sources | License | Notes |
| --- | --- | --- | --- |
| **Speech Recognition** | [Systran Faster-Whisper](https://huggingface.co/Systran) (bundled [Tiny](https://huggingface.co/Systran/faster-whisper-tiny/tree/d90ca5fe260221311c53c58e660288d3deb8d356), optional Small/Medium/Large), [Dropbox Dash Large v3 Turbo](https://huggingface.co/dropbox-dash/faster-whisper-large-v3-turbo), [Silero VAD 6.3](https://github.com/snakers4/silero-vad/tree/63d4a2a7bfce8cd9bb39ed8fa0afcb5236d73e01) ONNX (MIT, `runtime/bundled/Silero/LICENSE`) | MIT / per model card | Model revisions and hashes are pinned in `engine/models.json` and `tools/bundle.py`. |
| **EN→ZH / EN↔JA** | [Argos Translate Index](https://github.com/argosopentech/argospm-index) (EN→ZH 1.9, EN→JA 1.1, JA→EN 1.1; OPUS-MT by Jörg Tiedemann & Santhosh Thottingal, 2020) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Keeps original weights, tokenizers, and model cards; omits the unused Stanza sentence splitter. |
| **JA↔ZH (OPUS-MT)** | JA→ZH: [guxiangzhuier INT8](https://huggingface.co/guxiangzhuier/opus-mt-ja-zh-ct2-int8/tree/095091cc2a8642db847f8d20359a68ead0723cf6) · ZH→JA: [ooeoeo FP16](https://huggingface.co/ooeoeo/opus-mt-tc-big-zh-ja-ct2-float16/tree/05a6c5286b39102a6ef0f76155f7728f4723e5b0) ([Helsinki-NLP](https://huggingface.co/Helsinki-NLP/opus-mt-tc-big-zh-ja)) | Per publisher terms | Downloaded on demand by the user; weights are not bundled in the release archives. |
| **JA↔ZH (M2M100 / NLLB)** | [Meta M2M100 418M](https://huggingface.co/facebook/m2m100_418M) ([jncraton INT8](https://huggingface.co/jncraton/m2m100_418M-ct2-int8/tree/7c1b2620a4e58dacecbd8bf89cfd6da7eb9eb7b0)) · [Meta NLLB-200 distilled 600M](https://huggingface.co/facebook/nllb-200-distilled-600M) ([skywood INT8](https://huggingface.co/skywood/nllb-200-distilled-600M-ct2-int8/tree/e114450981f0bf7792f2d00fe81a4d3c1ce05695)) | M2M100: MIT<br>NLLB: [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) (**noncommercial research only**) | Optional downloads. NLLB is not intended for production deployment by its original authors. |

### 4. Desktop Runtime, Bundled Tools & References

- **Desktop & Runtime**: [Wry](https://github.com/tauri-apps/wry), WebView2, [windows-sys](https://github.com/microsoft/windows-rs), [read-fonts](https://github.com/googlefonts/fontations), Python, [CTranslate2 4.9.4](https://pypi.org/project/ctranslate2/4.9.4/), ONNX Runtime, SentencePiece, PyAudioWPatch, soxr, [yt-dlp](https://github.com/yt-dlp/yt-dlp), [PyAV](https://github.com/PyAV-Org/PyAV), [imageio-ffmpeg](https://github.com/imageio/imageio-ffmpeg), [FFmpeg](https://ffmpeg.org/), and NumPy (pinned in `Cargo.lock`, `engine/requirements.txt`, and `engine/asr_wheels.json`).
- **Bundled Components (`runtime/bundled`)**: [Deno](https://github.com/denoland/deno) 2.9.9 (MIT), [yt-dlp-ejs](https://github.com/yt-dlp/ejs) 0.9.0 (Unlicense), and [NVIDIA cuBLAS](https://developer.download.nvidia.com/compute/cuda/redist/redistrib_12.8.1.json) 12.8.4.1 (Full edition). The NVIDIA driver is supplied by the system; user data and separately downloaded models are never redistributed.
- **Design & UX References** *(independently implemented, no code imported)*: [ergosphere-it](https://github.com/moeru-ai/ergosphere-it) (update flow), [Mimi](https://github.com/yuxino/Mimi) (click-through overlay), [VoiceStudio](https://github.com/debpalash/VoiceStudio) (multi-format export), and [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (design guidance).

<p align="center">
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/changes-en.svg" width="140" alt="Changelog"></a>
</p>

---

<a id="ja"></a>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> 日本語

### 1. ライセンス概要

- **本作の新規コード**は [Apache-2.0](LICENSE) に基づき提供されます（変更点と帰属は [NOTICE](NOTICE) を参照）。
- **上流から移植したコード**には元の [MIT ライセンス](engine/stream_translator_gpt/LICENSE) を保持しています。
- **モデル・ランタイム・コーデック・各ライブラリ**はそれぞれの利用条件に従います。上流プロジェクトの記載は公式の推奨を意味しません。

### 2. 上流プロジェクト・モデル・ランタイム

| 分類 | 主なコンポーネント | ライセンス・備考 |
| --- | --- | --- |
| **上流基盤** | [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/826217934b98ebccebd187dd62bf5958a6501c7a)（`82621793`）· [fortypercnt/stream-translator](https://github.com/fortypercnt/stream-translator) · SimulStreaming / OpenAI Whisper | MIT。音声取得・ストリーム解析・VAD・翻訳文脈処理を移植し、Windows デスクトップ UI とオフラインモデル統合を追加。 |
| **音声認識モデル** | [Systran Faster-Whisper](https://huggingface.co/Systran)（同梱 Tiny / 任意モデル）· [Dropbox Dash Large v3 Turbo](https://huggingface.co/dropbox-dash/faster-whisper-large-v3-turbo) · [Silero VAD 6.3](https://github.com/snakers4/silero-vad/tree/63d4a2a7bfce8cd9bb39ed8fa0afcb5236d73e01) ONNX (MIT, `runtime/bundled/Silero/LICENSE`) | MIT／各モデルカード参照（バージョン・ハッシュは `engine/models.json` と `tools/bundle.py` に記載）。 |
| **オフライン翻訳モデル** | [Argos Translate](https://github.com/argosopentech/argospm-index)（OPUS-MT, Jörg Tiedemann & Santhosh Thottingal 2020, CC BY 4.0、未使用 Stanza 除外）· 日中 OPUS-MT 変換版（guxiangzhuier / ooeoeo / Helsinki-NLP）· [Meta M2M100 418M](https://huggingface.co/facebook/m2m100_418M)（jncraton INT8, MIT）· [Meta NLLB-200 distilled 600M](https://huggingface.co/facebook/nllb-200-distilled-600M)（skywood INT8, CC BY-NC 4.0・**非商用研究のみ**） | 任意取得モデル。各配布元の利用条件をご確認ください。 |
| **同梱ツール＆ランタイム** | [Deno](https://github.com/denoland/deno) 2.9.9 (MIT) · [yt-dlp-ejs](https://github.com/yt-dlp/ejs) 0.9.0 (Unlicense) · [NVIDIA cuBLAS](https://developer.download.nvidia.com/compute/cuda/redist/redistrib_12.8.1.json) 12.8.4.1 · [Wry](https://github.com/tauri-apps/wry) · WebView2 · [windows-sys](https://github.com/microsoft/windows-rs) · [CTranslate2](https://github.com/OpenNMT/CTranslate2) · [yt-dlp](https://github.com/yt-dlp/yt-dlp) · [FFmpeg](https://ffmpeg.org/legal.html) | `runtime/bundled` に各ライセンスを同梱。NVIDIA ドライバーはシステム側で用意してください。詳細な依存関係は `Cargo.lock`・`engine/requirements.txt`・`engine/asr_wheels.json` を参照。 |
| **設計・UX 参考** | [ergosphere-it](https://github.com/moeru-ai/ergosphere-it)（更新フロー）· [Mimi](https://github.com/yuxino/Mimi)（クリック透過）· [VoiceStudio](https://github.com/debpalash/VoiceStudio)（複数形式書き出し）· [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)（UI 設計） | いずれも設計参考のみで、コードや資産は導入せず独自に実装しています。 |

<p align="center">
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/changes-ja.svg" width="140" alt="更新履歴"></a>
</p>

### Speaker diarization (optional download)

[NVIDIA Nemotron 3 Diarization](https://huggingface.co/nvidia/Nemotron-3-Diarization) uses the [NealCaren INT8 ONNX export](https://huggingface.co/NealCaren/Nemotron-3-Diarization-ONNX/tree/46642c09b3bd014c5ceb19d20524fa2f1dc27dee). The pinned snapshot includes the OpenMDW 1.1 license. The streaming speaker cache in engine/speakers.py adapts the algorithm in [Hugging Face Transformers, Nemotron3DiarizationSpeakerCache](https://github.com/huggingface/transformers/blob/main/src/transformers/models/nemotron3_diarization/modeling_nemotron3_diarization.py) to NumPy and ONNX Runtime. The model runs locally and keeps its speaker memory for the current session only.

### Experimental overlapping speech recognition (optional download)

[NVIDIA Nemotron 3.5 ASR Streaming 0.6B](https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b) is distributed under [OpenMDW 1.1](https://openmdw.ai/license/1-1/). The optional CPU backend uses the [320 ms INT8 sherpa-onnx export by csukuangfj2](https://huggingface.co/csukuangfj2/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-320ms-int8-2026-06-11/tree/424ce58898995b713f84341f2e1492f9207a26aa). The local streaming implementation follows the [NVIDIA multitalker integration guide](https://huggingface.co/nvidia/Nemotron-3-Diarization/blob/main/ASR_INTEGRATION_GUIDE.md) and the [sherpa-onnx RNNT model interface](https://github.com/k2-fsa/sherpa-onnx/blob/372085d359e260744843084ba9f5849a62ff96cb/sherpa-onnx/csrc/online-transducer-nemo-model.cc). The application uses its own ONNX Runtime sessions, feature masking and per-speaker endpoint logic.

### Trelis speaker separation (optional experimental extension)

[Trelis Speaker Separation 1](https://huggingface.co/Trelis/speaker-separation-1/tree/857c838583d8d28228679830065accab93d4bcf6) and the original separator.py and audiovae.py modules from the [Trelis reference Space](https://huggingface.co/spaces/Trelis/speaker-separation-1/tree/46feb06cda4992f692f14d22f5a9c393c3ff7237) are Apache-2.0. The model builds on [W2V-BERT 2.0](https://huggingface.co/facebook/w2v-bert-2.0) (MIT) and [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) (Apache-2.0). YiFuIF supplies streaming Nemotron speaker probabilities, windowing, audio conversion and per-track Whisper decoding. The local extension uses PyTorch with CUDA libraries, Transformers, safetensors and Pydantic. See the extension's distribution metadata and licenses in Extensions/Trelis and the Apache license in LICENSE. No benchmark recordings or source transcripts are included.

The experimental voice reference path in engine/voice_reference.py adapts the Apache-2.0 Trelis inference loop from the pinned Space above. YiFuIF adds a rolling solo-speech buffer, a local implementation of prompt encoding and blending, and optional per-track checks using Silero and Whisper. The public Space uses null prompts in its example inference path.

### Target speaker extraction (optional experimental extension)

YiFuIF uses the ONNX enrollment and extraction models from [Scicom-intl voice-isolator-cpu](https://huggingface.co/Scicom-intl/voice-isolator-cpu/tree/e5799ee4a33539658cc349a6d1b063694e382e87) under Apache-2.0. The turn-based STFT, enrollment, ONNX and synthesis logic in engine/tse_models.py adapts the upstream voice_isolator/onnx_stream.py for explicit references and bounded, independent inputs. The upstream license is in Extensions/TSE/LICENSE.

Speaker similarity uses the unmodified [WeSpeaker VoxCeleb ResNet34-LM ONNX weights](https://huggingface.co/Wespeaker/wespeaker-voxceleb-resnet34-LM/tree/f0c48c298fd835726c27956a5d617bad7115627e) from the [WeSpeaker project](https://github.com/wenet-e2e/wespeaker) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See Extensions/TSE/WeSpeaker.md for attribution and model details. YiFuIF supplies the input features, local session profiles, validation and routing. Neither project endorses this adaptation.

### Vulkan speech recognition (optional download)

[Whisper.net.Runtime.Vulkan 1.9.6](https://www.nuget.org/packages/Whisper.net.Runtime.Vulkan/1.9.6) is downloaded separately on request from NuGet. It provides a Windows x64 build of [whisper.cpp and ggml](https://github.com/ggml-org/whisper.cpp/tree/96ec4d9823e9d0211944172da35f9f29134af990). See the [Whisper.net license](https://github.com/sandrohanea/whisper.net/blob/1.9.6/LICENSE) and [whisper.cpp license](https://github.com/ggml-org/whisper.cpp/blob/96ec4d9823e9d0211944172da35f9f29134af990/LICENSE). Model conversion runs locally and does not change the model license.
