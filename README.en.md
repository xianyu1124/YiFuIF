<p align="center"><img src="docs/assets/cat.svg" width="60" height="60" alt="译浮if"></p>

<h1 align="center">译浮if · Floating captions for Windows</h1>

[简体中文](README.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)

**v0.14.0　·　Windows x64　·　Rust / WebView2 / Python**

Read speech and translation together over videos, streams and calls on Windows. Download a language pair once and use it offline.

**[User guide](GUIDE.en.md)**　·　[Build from source](GUIDE.en.md#build)　·　[Troubleshooting](GUIDE.en.md#help)　·　[QA report](QA.md)

[![译浮if · Floating captions for Windows](docs/assets/cover-en.png)](GUIDE.en.md)

## Get started

This repository contains source. Follow the Windows build guide to create the app. If you already have a portable package, extract the entire folder.

1. **Open the app**　Extract the portable folder and launch YiFuIF.exe. If using source, follow the build guide first.
2. **Pick a direction**　Select the audio source and language pair. Keep Tiny and download the suggested translation model.
3. **Show captions**　Start translation and show the overlay. Adjust color and text size in Caption style.

## What’s new

Fine-tune speech segmentation and stream formats. Add Whisper, SimulStreaming or HF ASR on demand. Rotate API keys, inspect usage and optionally write live TXT or deliver captions to chat.

| Jump to a topic | How to use it |
| --- | --- |
| [Models and GPU](GUIDE.en.md#models) | Japanese ↔ Chinese, Japanese ↔ English and English → Chinese work offline once installed. Each direction has a glossary. For Japanese ↔ Chinese choose OPUS-MT, M2M100 or NLLB. NLLB is for noncommercial research only. |
| [Audio and segmentation](GUIDE.en.md#input) | Audio settings remember playback and microphone devices separately. Refresh the list after switching headsets. Choose Local file for recordings. Check permissions and mute unrelated notifications when capturing system audio. |
| [Style the overlay](GUIDE.en.md#captions) | Preview one to five caption pairs. Set fonts, colors and alignment separately, then adjust background opacity. Long text wraps. Drag near a screen or window edge to snap. |
| [Online services](GUIDE.en.md#online) | Configure transcription under Speech & GPU and text under Translation. Use the official service or an HTTPS base URL. Loopback services may use HTTP. Fetch the model list or enter its ID. |
| [History and export](GUIDE.en.md#export) | Open History and choose source, translation or both. Export SRT for editing, VTT for the web or TXT for plain text. Live TXT can also be written during capture without overwriting files. |
| [Data and privacy](GUIDE.en.md#privacy) | With weights installed, local recognition and translation can run offline. Cloud transcription sends audio. Cloud translation sends text, prompts and selected context. The website preview uses sample sentences and never accesses the microphone. |

## Screenshots and documentation

| Style the overlay | History and export |
| --- | --- |
| ![Style the overlay](docs/assets/style.png) | ![History and export](docs/assets/logs.png) |

After downloading the source, open the [interactive overview](docs/index.html) or [searchable guide](docs/guide.html) locally. On GitHub, read the [text guide](GUIDE.en.md).

## Credits

Based on [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964)　·　[Apache-2.0](LICENSE)　·　[MIT](engine/stream_translator_gpt/LICENSE)

[QA report](QA.md)　·　[Security](SECURITY.md)　·　[Terms](TERMS.md)　·　[Credits](NOTICE.md)
