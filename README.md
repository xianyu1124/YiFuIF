<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en-active.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="YiFuIF · 译浮if" width="354"><br><strong>The Open-Source, Fully-Local Real-Time Bilingual Caption App for Windows</strong></h1>

<p align="center">Add bilingual captions to live streams, meetings and videos on Windows. Capture a single app, recognize and translate speech locally, or send captions to OBS.</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.1/YiFuIF-0.5.1-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-en.svg" width="140" alt="Download"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
  <a href="GUIDE.en.md#build"><img src="docs/assets/readme/build-en.svg" width="140" alt="Build"></a>
  <a href="GUIDE.en.md#help"><img src="docs/assets/readme/help-en.svg" width="140" alt="Help"></a>
</p>

## YiFuIF 1.0.0 preview

Save a speech model and a translation model together. Switch from a live stream to a meeting by choosing a single preset.

> **Version 1.0.0 is still in testing. The layout and workflows may change significantly before release. Only source code is available. No app update is rolling out.**
>
> [View 1.0.0 source](https://github.com/xianyu1124/YiFuIF/tree/release/v1.0.0) · [Stable release v0.5.1](https://github.com/xianyu1124/YiFuIF/releases/tag/v0.5.1)

<p align="center"><a href="docs/assets/promo-cover.png"><img src="docs/assets/promo-cover.png" alt="YiFuIF 1.0.0 preview with a bilingual overlay on the left and a model preset on the right" width="920"></a></p>

## Why YiFuIF? Comparison at a Glance

| Capability | **YiFuIF (译浮if)** | Paid Cloud Caption Apps | Windows Live Captions |
| --- | --- | --- | --- |
| **Price & Quota** | **100% Free & Open Source** (Apache-2.0), unlimited hours | \$10–\$30/mo subscriptions or per-minute billing | Free (Windows 11 only) |
| **Offline & Privacy** | **Fully local** ASR + Offline MT / **Ollama Local LLM**; audio stays on your PC | Audio uploaded to cloud servers; account required | Local ASR; limited offline translation |
| **Bilingual Overlay** | **Native GDI layered window** — bilingual / source-only / translation-only, click-through, auto-dim & hide | Often single-language or basic web overlay | Single-language bar; limited styling |
| **Per-App Audio Capture** | **Yes** (Windows 10 Build 20348+ / Win11 `PROCESS_LOOPBACK` — isolate Chrome, PotPlayer, Zoom, Discord) | Rare; mixes notification pings into captions | System-wide only |
| **OBS Transparent Source** | **Built-in loopback HTTP + SSE** (`127.0.0.1:18765/overlay`) with custom CSS hooks | Paid tier or external plugin required | Not supported |
| **Dual-Channel Conversation** | **Yes** — System/App + Mic simultaneously with `[Remote]` / `[Me]` tags & reverse translation | Enterprise / meeting-bot only | Not supported |
| **Glossary & AI Summary** | **Radix-Trie custom glossary** (post-translation replacement) + **1-click timestamped AI meeting notes** | Basic glossary or paid add-on | Not supported |
| **Desktop Footprint** | **Native Rust + WebView2** (~35–60 MB host RAM, native titlebar, ClearType menus) | Heavy Electron runtime (~250–500 MB RAM) | System component |

## Why Native Rust + WebView2 (Not Electron)?

Most desktop AI tools ship a full Chromium + Node.js Electron bundle that idles at hundreds of megabytes of RAM and flickers during overlay updates. **YiFuIF** pairs a tiny **Rust Win32 native host** (`YiFuIF.exe`) with system WebView2:

- **Zero-flicker GDI layered overlay**: Smooth fade/wipe transitions, edge snapping, click-through mode, and automatic silence dim (10s) / hide (30s) with instant wake-up.
- **Native Windows feel**: DWM theme-synced titlebars, crisp ClearType popup menus, DPI-aware icons, DPAPI account-encrypted secrets, and isolated worker Job Objects.
- **30-second first-run setup**: Built-in hardware onboarding detects your CPU/GPU/VRAM and configures the optimal local ASR + translation setup in 3 clicks.

## Editions & Download · v0.5.1 (Windows x64)

| Edition | Download | Bundled Runtime | Recommended For |
| --- | --- | --- | --- |
| **Full Portable** | [YiFuIF-0.5.1-full-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.1/YiFuIF-0.5.1-full-portable-windows-x64.zip) | YouTube tools + NVIDIA CUDA runtime (cuBLAS 12) | Ready out of the box for NVIDIA GPU users |
| **Lite Portable** | [YiFuIF-0.5.1-lite-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.1/YiFuIF-0.5.1-lite-portable-windows-x64.zip) | YouTube tools (no NVIDIA runtime; auto-detects or imports local CUDA) | Smaller footprint for CPU users or existing CUDA setups |

> CPU and NVIDIA CUDA 12 are supported for speech recognition. Both editions offer AMD ROCm and Vulkan as optional downloads. For a Radeon 610M, try Vulkan and compare it with the CPU in Settings → Performance & GPU. The ROCm component does not support this GPU. To update in place, use Settings → Software updates.

## Typical Hardware Latency & VRAM Reference

*Illustrative reference figures for an 8-second speech segment on CTranslate2 / Faster-Whisper (`beam=1`, natural pacing). Run the built-in 3-round **Speed test** under **Settings → Performance & GPU** to measure your exact PC.*

| Hardware Profile | Recommended ASR Model | Precision / Backend | Typical Segment Latency | Approx. VRAM / RAM | Best Use Case |
| --- | --- | --- | --- | --- | --- |
| **NVIDIA RTX 4060 (8 GB)** | **Large v3 Turbo** | CUDA FP16 | ~180–320 ms | ~2.6 GB VRAM | Ultra-accurate multilingual streams, VTubers, fast dialogue |
| **NVIDIA RTX 3060 (8–12 GB)** | **Small** / **Large v3 Turbo** | CUDA FP16 / INT8 | ~160–420 ms | ~1.2–2.2 GB VRAM | Balanced live streams, gaming voice chat, meetings |
| **NVIDIA GTX 1660 / RTX 2060 (6 GB)** | **Small** (or Turbo INT8) | CUDA INT8/FP16 | ~220–480 ms | ~1.0–1.8 GB VRAM | Everyday bilingual captions with low GPU overhead |
| **8-Core Desktop / Laptop CPU** | **Tiny** / **Base** / **Small** | CPU INT8 | ~260–850 ms | ~0.5–1.6 GB RAM | Zero-GPU laptops, office meetings, AMD/Intel-GPU PCs |

## Key Features

| Area | Highlights |
| --- | --- |
| **Per-App & Multi-Source Audio** | Capture **a single Windows app** (`PROCESS_LOOPBACK` — Chrome, Edge, PotPlayer, Zoom, Discord, games) without system notification noise, plus full System Audio, Microphone, Local Media Files, and YouTube Live URLs with auto-reconnect. |
| **Dual-Channel Conversation Mode** | Capture remote audio (system or single app) + your microphone simultaneously with `[Remote]` / `[Me]` speaker pills and optional automatic reverse translation (`from ↔ to`) for live bilingual calls and gaming voice chat. |
| **OBS Transparent Browser Source** | Built-in local loopback server (`http://127.0.0.1:18765/overlay`) streaming sub-millisecond live captions via SSE into OBS Studio with transparent background, customizable query options, and clean CSS class hooks. |
| **Local LLM (Ollama) + Offline MT** | Dedicated **Ollama Local LLM** translation mode (zero API key, sliding context window of previous sentences, automatic `<think>` stripping for Qwen3/R1), plus 5 offline direct CTranslate2 directions (OPUS-MT / M2M100 / NLLB), Gemini, OpenAI, Custom APIs, and Radix-Trie glossary post-replacement. |
| **History, AI Summary & Export** | Scroll back live history, auto-save timed SRT / Markdown, export SRT / VTT / TXT, generate **1-click timestamped AI Meeting Notes / Stream Highlights** in Markdown, push to Discord / Telegram / CQHTTP, and keep automatic external backups. |

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> Start in 30 Seconds

1. **Extract & Launch**: Extract the portable ZIP to a writable folder and run **YiFuIF.exe**.
2. **Finish the 30-Second Onboarding Wizard**: Confirm your detected hardware recommendation (NVIDIA CUDA or CPU), choose your primary scenario (Japanese stream, English meeting, Dual-Channel call, etc.), and pick System or Per-App audio.
3. **Start & Show Overlay (or Paste into OBS)**: Click **Start translation** for live floating bilingual captions — or enable **OBS Browser Source** in Settings and paste `http://127.0.0.1:18765/overlay` into OBS.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> What’s New in v0.5.1

- **Live startup and catch-up**　Live audio connects while speech models load. Startup now shows each stage, and audio-only HLS streams can catch up after network stalls.
- **Japanese captions**　Live previews retry after high load. Speech segmentation and decoding changes reduce repeated Japanese syllables and looping offline Chinese translations.
- **Stream highlights**　New livestream, VTuber, anime and game summaries support topics, terminology and timestamps. For Japanese gameplay summarized in Chinese with local Ollama, the app shows source cues when it detects unsupported claims.
- **Optional GPU acceleration**　Optional AMD ROCm and Vulkan speech recognition components include device checks, a test run and CPU fallback. Both editions download them on demand.
- **Local models**　Model management counts speech and translation models separately and can find Ollama models in custom folders.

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

> When browsing the source locally, open the [interactive overview](docs/index.html?lang=en) or [searchable guide](docs/guide.html?lang=en).

## Roadmap (Focused Strictly on Real-Time Translation)

- **Non-NVIDIA GPU Acceleration**: Native `whisper.cpp` (Vulkan) / `sherpa-onnx` (DirectML / OpenVINO) backend so AMD Radeon and Intel iGPU laptops run fast local ASR offline.
- **Bundled Native SenseVoice ONNX Runtime**: Zero-server built-in SenseVoiceSmall for ultra-low-latency CJK streaming ASR.
- **macOS (Apple Silicon)**: Metal-accelerated native build while keeping the Windows Rust + WebView2 edition lean.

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
