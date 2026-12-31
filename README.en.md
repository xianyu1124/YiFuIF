<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en-active.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="YiFuIF · 译浮if" width="354"><br><strong>Live bilingual captions for Windows</strong></h1>

<p align="center">Follow a stream, meeting or local video with the original first and the translation just behind it. Listen to a single browser tab and show captions on your desktop or in OBS.</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-en.svg" width="140" alt="Download"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
  <a href="GUIDE.en.md#build"><img src="docs/assets/readme/build-en.svg" width="140" alt="Build"></a>
  <a href="GUIDE.en.md#help"><img src="docs/assets/readme/help-en.svg" width="140" alt="Help"></a>
</p>

**[YiFuIF 1.0 · Windows x64](https://github.com/xianyu1124/YiFuIF/releases/tag/v1.0.0)**　·　[What’s new in 1.0](CHANGELOG.en.md)

<p align="center"><a href="docs/assets/v1-en.png"><img src="docs/assets/v1-en.png" alt="YiFuIF 1.0 workspace with a live bilingual caption preview" width="920"></a></p>

## Editions & Download · v1.0.0 (Windows x64)

| Edition | Download | Bundled Runtime | Recommended For |
| --- | --- | --- | --- |
| **Full Portable** | [YiFuIF-1.0.0-full-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip) | YouTube tools + NVIDIA CUDA runtime (cuBLAS 12) | Ready out of the box for NVIDIA GPU users |
| **Lite Portable** | [YiFuIF-1.0.0-lite-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-x64.zip) | YouTube tools (no NVIDIA runtime; auto-detects or imports local CUDA) | Smaller footprint for CPU users or existing CUDA setups |

> CPU and NVIDIA CUDA 12 are supported for speech recognition. Both editions offer AMD ROCm and Vulkan as optional downloads. For a Radeon 610M, try Vulkan and compare it with the CPU in Settings → Performance & GPU. The ROCm component does not support this GPU. To update in place, use Settings → Software updates.

> Back up your data first. On 0.5.1, Beta 2 or Beta 3, go to Settings → Software updates. The updater keeps your settings and downloaded models. Beta 1 requires a manual download.

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> Get started

1. Extract everything to a writable folder and run YiFuIF.exe. Keep engine, runtime and models beside it. The source archive needs to be built first.
2. Select computer audio and a language pair. Start with the bundled Tiny recognizer. Choose a local translation model or configured service, then download missing models when prompted. For source text alone, choose transcription only.
3. Play speech you have permission to use, start translation and show the overlay. Once you see a caption, minimize to the tray. Press Ctrl + K in the app to find a setting.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> Highlights of 1.0

- To capture a single browser tab, choose it under computer audio. Share the tab with audio enabled and keep the sharing page open.
- Switch speech and translation models together with a preset. Preview multiple caption pairs, tune motion and set when idle captions dim or disappear.
- Enable audio replay to review, correct and retranslate individual lines. Use the glossary to fix kana or romaji in context. Get permission before recording.
- Choose a built-in Skill for VTuber streams, anime subtitles or stream notes. Drag in your own instructions for compatible models.
- Find a song from sung phrases and follow timed lyrics with automatic alignment and a default 0.5 s lead. Online lookup sends short phrases. Translation coverage varies by source.

## Choose an audio source

| Source | Use case | How to start |
| --- | --- | --- |
| One browser tab | Live streams or classes | Share the target tab with audio |
| One application | Media player or call | Select a process under computer audio |
| Computer audio and microphone | Two-way conversations | Enable dual input and check both levels |
| Local file | Recordings or listening practice | Select an audio or video file |

Recognition and translation can run locally. Check what is sent before using online services. Online lyric search sends short text excerpts. Audio identification sends short audio clips. Neither requires saving a recording. Local recordings go to the caption folder. Check for private content before sharing.

Adjust caption pairs, motion, font size and colors in Caption style. By default the overlay dims to 50% after 30 seconds without output and hides after 60 seconds. A new line restores it. Both timers are optional. The overlay stays visible during lyric lookup and synchronization.

## Typical Hardware Latency & VRAM Reference

*Illustrative reference figures for an 8-second speech segment on CTranslate2 / Faster-Whisper (`beam=1`, natural pacing). Run the built-in 3-round **Speed test** under **Settings → Performance & GPU** to measure your exact PC.*

| Hardware Profile | Recommended ASR Model | Precision / Backend | Typical Segment Latency | Approx. VRAM / RAM | Best Use Case |
| --- | --- | --- | --- | --- | --- |
| **NVIDIA RTX 4060 (8 GB)** | **Large v3 Turbo** | CUDA FP16 | ~180–320 ms | ~2.6 GB VRAM | Ultra-accurate multilingual streams, VTubers, fast dialogue |
| **NVIDIA RTX 3060 (8–12 GB)** | **Small** / **Large v3 Turbo** | CUDA FP16 / INT8 | ~160–420 ms | ~1.2–2.2 GB VRAM | Balanced live streams, gaming voice chat, meetings |
| **NVIDIA GTX 1660 / RTX 2060 (6 GB)** | **Small** (or Turbo INT8) | CUDA INT8/FP16 | ~220–480 ms | ~1.0–1.8 GB VRAM | Everyday bilingual captions with low GPU overhead |
| **8-Core Desktop / Laptop CPU** | **Tiny** / **Base** / **Small** | CPU INT8 | ~260–850 ms | ~0.5–1.6 GB RAM | Zero-GPU laptops, office meetings, AMD/Intel-GPU PCs |

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> Guides & Preview

<p align="center">
  <a href="GUIDE.en.md#models"><img src="docs/assets/readme/models-en.svg" width="244" alt="Models &amp; GPU · Offline models and CUDA"></a>
  <a href="GUIDE.en.md#input"><img src="docs/assets/readme/input-en.svg" width="244" alt="Audio input · Devices, streams and VAD"></a>
  <a href="GUIDE.en.md#captions"><img src="docs/assets/readme/captions-en.svg" width="244" alt="Caption style · Fonts, color and position"></a>
  <a href="GUIDE.en.md#online"><img src="docs/assets/readme/online-en.svg" width="244" alt="Online services · APIs, keys and proxies"></a>
  <a href="GUIDE.en.md#export"><img src="docs/assets/readme/export-en.svg" width="244" alt="History &amp; export · Timed files and chat"></a>
  <a href="GUIDE.en.md#privacy"><img src="docs/assets/readme/privacy-en.svg" width="244" alt="Data &amp; privacy · Sessions, storage and logs"></a>
</p>

| Caption Style | History & Export |
| :---: | :---: |
| [![Caption style](docs/assets/style-en.png)](GUIDE.en.md#captions) | [![History & export](docs/assets/logs-en.png)](GUIDE.en.md#export) |

> When browsing the source locally, open the [interactive overview](docs/index.html?lang=en) or [searchable guide](docs/guide.html?lang=en).

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> Licenses & Acknowledgments

New code in YiFuIF is licensed under **[Apache-2.0](LICENSES.md#apache)**; reused upstream components retain their original **[MIT](LICENSES.md#mit)** license. Third-party models, runtimes, and libraries remain subject to their respective licenses.

| Category | Core Projects | Role |
| --- | --- | --- |
| **Upstream Base** | [stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/826217934b98ebccebd187dd62bf5958a6501c7a) · [stream-translator](https://github.com/fortypercnt/stream-translator) | Stream parsing, VAD segmentation, and translation context architecture (MIT) |
| **Speech & Translation** | [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper) · [CTranslate2](https://github.com/OpenNMT/CTranslate2) · [Silero VAD](https://github.com/snakers4/silero-vad) · [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT) · [Argos Translate](https://github.com/argosopentech/argospm-index) · [M2M100](https://huggingface.co/facebook/m2m100_418M) · [NLLB](https://huggingface.co/facebook/nllb-200-distilled-600M) · [Ollama](https://ollama.com/) | Local ASR, voice activity detection, offline translation weights, and local LLM translation |
| **Desktop & Media** | [Wry](https://github.com/tauri-apps/wry) · WebView2 · [windows-sys](https://github.com/microsoft/windows-rs) · [yt-dlp](https://github.com/yt-dlp/yt-dlp) · [Deno](https://github.com/denoland/deno) · [FFmpeg](https://ffmpeg.org/) · NVIDIA cuBLAS | Rust / WebView2 / Python desktop host, WASAPI per-app loopback, media decoding, and GPU acceleration |

<p align="center">
  <a href="NOTICE.md#en"><img src="docs/assets/readme/credits.svg" width="20" align="absmiddle" alt=""> <strong>Full Credits & Third-Party Notices</strong></a>　·　
  <a href="LICENSES.md"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>Licenses</strong></a>　·　
  <a href="TERMS.md#en"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>Terms</strong></a>　·　
  <a href="SECURITY.md#en"><img src="docs/assets/readme/secure.svg" width="20" align="absmiddle" alt=""> <strong>Security</strong></a>
</p>
