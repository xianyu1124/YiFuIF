<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.en.md"><img src="docs/assets/readme/lang-en-active.svg" width="91" alt="English"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="354"><br><strong>Bilingual captions</strong></h1>

<p align="center">Follow live speech alongside its translation. Install a language pair once and use it offline.</p>

<p align="center">
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
  <a href="GUIDE.en.md#build"><img src="docs/assets/readme/build-en.svg" width="140" alt="Build"></a>
  <a href="GUIDE.en.md#help"><img src="docs/assets/readme/help-en.svg" width="140" alt="Help"></a>
  <a href="QA.md"><img src="docs/assets/readme/qa-en.svg" width="140" alt="QA report"></a>
</p>

<p align="center"><a href="GUIDE.en.md#captions"><img src="docs/assets/cover-en.png" alt="Japanese and English captions. Open caption settings." width="886"></a></p>

<p align="center"><strong>Windows x64</strong>　 ·　 v0.14.0</p>

## <img src="docs/assets/readme/start.svg" width="32" align="absmiddle" alt=""> **Start in three steps**

1. **Launch the app**　Extract the portable folder and run **YiFuIF.exe**. If you have the source, use **Build** above.
2. **Choose audio and languages**　Select computer audio and Japanese → English. Keep Tiny and download the suggested translation model.
3. **Show captions**　Start translation and show the overlay. Scroll up to review a line and right-click to return to live captions.

## <img src="docs/assets/readme/nav.svg" width="32" align="absmiddle" alt=""> **Explore the guide**

<p align="center">
  <a href="GUIDE.en.md#models"><img src="docs/assets/readme/models-en.svg" width="244" alt="Models &amp; GPU · Offline models and CUDA"></a>
  <a href="GUIDE.en.md#input"><img src="docs/assets/readme/input-en.svg" width="244" alt="Audio input · Devices, streams and VAD"></a>
  <a href="GUIDE.en.md#captions"><img src="docs/assets/readme/captions-en.svg" width="244" alt="Caption style · Fonts, color and position"></a>
  <a href="GUIDE.en.md#online"><img src="docs/assets/readme/online-en.svg" width="244" alt="Online services · APIs, keys and proxies"></a>
  <a href="GUIDE.en.md#export"><img src="docs/assets/readme/export-en.svg" width="244" alt="History &amp; export · Timed files and chat"></a>
  <a href="GUIDE.en.md#privacy"><img src="docs/assets/readme/privacy-en.svg" width="244" alt="Data &amp; privacy · Sessions, storage and logs"></a>
</p>

Translate Japanese ↔ Chinese, Japanese ↔ English and English → Chinese offline. Each direction has its own glossary. For Japanese ↔ Chinese, choose OPUS-MT, M2M100 or NLLB. NLLB is for noncommercial research only.

## <img src="docs/assets/readme/spark.svg" width="32" align="absmiddle" alt=""> **What’s new · v0.14.0**

- **Audio**　Adjust pause length and voice detection, or list audio formats available for a stream.
- **Recognition**　Add Whisper, SimulStreaming or HF ASR on demand. Rotate API keys and view token usage.
- **Export**　Write live TXT or export SRT and VTT with timestamps. Chat delivery is off by default.

## <img src="docs/assets/readme/screen.svg" width="32" align="absmiddle" alt=""> **Captions and history**

| Caption style | History & export |
| :---: | :---: |
| [![Caption style](docs/assets/style.png)](GUIDE.en.md#captions) | [![History & export](docs/assets/logs.png)](GUIDE.en.md#export) |

Preview fonts, color and alignment in Caption style. Translation-only mode preserves timed bilingual history. Check permissions and where your data goes before enabling cloud services or chat delivery.

Open the [interactive overview](docs/index.html) or [searchable guide](docs/guide.html) locally after downloading the source. On GitHub, use the **User guide** button above.

## <img src="docs/assets/readme/credits.svg" width="32" align="absmiddle" alt=""> **Licenses and credits**

Based on [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964)

Rust / WebView2 / Python

[Apache-2.0](LICENSE)　·　[MIT](engine/stream_translator_gpt/LICENSE)

<p align="center">
  <a href="TERMS.md"><img src="docs/assets/readme/agreement.svg" width="22" align="absmiddle" alt=""> <strong>Terms</strong></a>
  <a href="SECURITY.md"><img src="docs/assets/readme/secure.svg" width="22" align="absmiddle" alt=""> <strong>Security</strong></a>
  <a href="NOTICE.md"><img src="docs/assets/readme/credits.svg" width="22" align="absmiddle" alt=""> <strong>Credits</strong></a>
</p>
