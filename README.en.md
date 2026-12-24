<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.en.md"><img src="docs/assets/readme/lang-en-active.svg" width="91" alt="English"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="354"><br><strong>Live Bilingual Captions for Windows</strong></h1>

<p align="center">A lightweight desktop floating-caption app for livestreams, meetings, and videos—featuring offline speech recognition and translation, multi-theme styling, searchable history, and timed subtitle export.</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.4.0/YiFuIF-0.4.0-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-en.svg" width="140" alt="Download"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
  <a href="GUIDE.en.md#build"><img src="docs/assets/readme/build-en.svg" width="140" alt="Build"></a>
  <a href="GUIDE.en.md#help"><img src="docs/assets/readme/help-en.svg" width="140" alt="Help"></a>
</p>

<p align="center"><a href="GUIDE.en.md#captions"><img src="docs/assets/cover-en.png" alt="Japanese and English captions. Open caption settings." width="886"></a></p>

## Editions & Download · v0.4.0 (Windows x64)

| Edition | Download | Bundled Runtime | Recommended For |
| --- | --- | --- | --- |
| **Full Portable** | [YiFuIF-0.4.0-full-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.4.0/YiFuIF-0.4.0-full-portable-windows-x64.zip) | YouTube tools + NVIDIA CUDA runtime (cuBLAS 12) | Ready out of the box for NVIDIA GPU users |
| **Lite Portable** | [YiFuIF-0.4.0-lite-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.4.0/YiFuIF-0.4.0-lite-portable-windows-x64.zip) | YouTube tools (no NVIDIA runtime; auto-detects or imports local CUDA) | Smaller footprint for CPU users or existing CUDA setups |

> Supports CPU and NVIDIA GPU acceleration (AMD GPU acceleration is not yet supported). From v0.2.0 onward, update in place via **Settings → Software updates** with automatic backups. Upgrading from v0.1.0? [Install manually](GUIDE.en.md#updates).

## Key Features

| Area | Highlights |
| --- | --- |
| **Multi-Source Recognition** | Captures system audio, microphone, local media files, and YouTube live URLs; runs local Faster-Whisper or online/custom speech APIs with per-language parameter presets. |
| **Offline Translation & Fast Glossary** | Bidirectional offline JA↔ZH, JA↔EN, and EN→ZH (OPUS-MT / M2M100 / noncommercial NLLB), plus Gemini, OpenAI, and custom APIs; Radix-Trie glossary engine replaces translated terms in milliseconds. |
| **Customizable Overlay & Themes** | Four high-contrast themes (Sky Blue, Mist Forest, Sunset Orange, Midnight Dark); single-button 3-mode cycling (Bilingual / Source only / Translation only), smooth fade/wipe motion, auto-dim & auto-hide on silence, click-through, and ClearType native context menus. |
| **History, Export & Delivery** | Scroll back live history, auto-save timed SRT / Markdown, export SRT / VTT / TXT, push to Discord / Telegram / CQHTTP, and keep automatic external backups. |

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> Start in Three Steps

1. **Extract & Launch**: Extract the portable ZIP to a writable folder and run **YiFuIF.exe**.
2. **Pick Source & Languages**: Choose System audio and your language pair (e.g. Japanese → English), then download the offline model or enter an API key.
3. **Show the Overlay**: Click **Start translation** and toggle **Show overlay**. Scroll to review history or right-click to pin, enable click-through, or return to live captions.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> What’s New in v0.4.0

- **Four Themes & Zero-Flash Startup**: Added Sky Blue, Mist Forest, Sunset Orange, and Midnight Dark synced with the Windows titlebar and ClearType right-click menus; sharpened all icons and color swatches, fixed cold-start white flashes, and added a smooth staged startup progress screen.
- **Smooth Sliders & Inline-Searchable Dropdowns**: Upgraded numeric controls to responsive gradient sliders with lag-free dragging; dropdowns now filter inline with custom-endpoint fallback and fix overlapping arrows, white overlay patches, and click lockups.
- **Redesigned Caption Style & Reliable Motion**: Rebuilt Caption Style into clean Text and Overlay cards; added Source-only mode merged into a single cycling button (Bilingual → Source only → Translation only); refined fade/wipe timings, added a Preview replay button, and fixed floating overlay motion only playing once.
- **Streamlined Settings & Faster Pipeline**: Consolidated model downloads, Audio & Segmentation, YouTube & Sign-in (with screenshot Cookie export guide), and Speed Test; added multi-language ASR presets, minimum window size protection, Radix-Trie glossary acceleration, and source-first live overlay streaming.

<p align="center">
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/changes-en.svg" width="140" alt="Changelog"></a>
</p>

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

> When browsing the source locally, open the [interactive overview](docs/index.html) or [searchable guide](docs/guide.html).

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> Licenses & Acknowledgments

New code in YiFuIF is licensed under **[Apache-2.0](LICENSES.md#apache)**; reused upstream components retain their original **[MIT](LICENSES.md#mit)** license. Third-party models, runtimes, and libraries remain subject to their respective licenses.

| Category | Core Projects | Role |
| --- | --- | --- |
| **Upstream Base** | [stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964) · [stream-translator](https://github.com/fortypercnt/stream-translator) | Stream parsing, VAD segmentation, and translation context architecture (MIT) |
| **Speech & Translation** | [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper) · [CTranslate2](https://github.com/OpenNMT/CTranslate2) · [Silero VAD](https://github.com/snakers4/silero-vad) · [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT) · [Argos Translate](https://github.com/argosopentech/argospm-index) · [M2M100](https://huggingface.co/facebook/m2m100_418M) · [NLLB](https://huggingface.co/facebook/nllb-200-distilled-600M) | Local ASR, voice activity detection, and offline translation weights |
| **Desktop & Media** | [Wry](https://github.com/tauri-apps/wry) · WebView2 · [windows-sys](https://github.com/microsoft/windows-rs) · [yt-dlp](https://github.com/yt-dlp/yt-dlp) · [Deno](https://github.com/denoland/deno) · [FFmpeg](https://ffmpeg.org/) · NVIDIA cuBLAS | Rust / WebView2 / Python desktop host, media decoding, and GPU acceleration |

<p align="center">
  <a href="NOTICE.md#en"><img src="docs/assets/readme/credits.svg" width="20" align="absmiddle" alt=""> <strong>Full Credits & Third-Party Notices</strong></a>　·　
  <a href="LICENSES.md"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>Licenses</strong></a>　·　
  <a href="TERMS.md#en"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>Terms</strong></a>　·　
  <a href="SECURITY.md#en"><img src="docs/assets/readme/secure.svg" width="20" align="absmiddle" alt=""> <strong>Security</strong></a>
</p>
