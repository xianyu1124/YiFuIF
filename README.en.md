<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.en.md"><img src="docs/assets/readme/lang-en-active.svg" width="91" alt="English"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="354"><br><strong>Live bilingual captions</strong></h1>

<p align="center">Read the original speech and its translation together in a floating window. Download the models you need once, then use them offline.</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/latest"><img src="docs/assets/readme/download-en.svg" width="140" alt="Download"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
  <a href="GUIDE.en.md#build"><img src="docs/assets/readme/build-en.svg" width="140" alt="Build"></a>
  <a href="GUIDE.en.md#help"><img src="docs/assets/readme/help-en.svg" width="140" alt="Help"></a>
</p>

<p align="center"><a href="GUIDE.en.md#captions"><img src="docs/assets/cover-en.png" alt="Japanese and English captions. Open caption settings." width="886"></a></p>

<p align="center"><strong>Windows x64</strong>　 ·　 v0.1.0</p>

**On main · Unreleased**　The source now supports 1–10 caption pairs, independent bold controls, custom fonts, longer samples and an overlay menu. The download still points to the published v0.1.0 build.

## <img src="docs/assets/readme/start.svg" width="32" align="absmiddle" alt=""> **Start in three steps**

1. **Open the app.** Extract the entire portable ZIP to a writable folder and run **YiFuIF.exe**. To compile it yourself, select **Build** above.
2. **Choose the audio and languages.** Select computer audio and Japanese → English. Use the bundled Tiny speech recognition model and download the Japanese-to-English translation model when prompted.
3. **Show the overlay.** Start translation and open the caption window. Scroll up to review earlier captions. Right-click and choose Return to live.

## <img src="docs/assets/readme/nav.svg" width="32" align="absmiddle" alt=""> **Explore the guide**

<p align="center">
  <a href="GUIDE.en.md#models"><img src="docs/assets/readme/models-en.svg" width="244" alt="Models &amp; GPU · Offline models and CUDA"></a>
  <a href="GUIDE.en.md#input"><img src="docs/assets/readme/input-en.svg" width="244" alt="Audio input · Devices, streams and VAD"></a>
  <a href="GUIDE.en.md#captions"><img src="docs/assets/readme/captions-en.svg" width="244" alt="Caption style · Fonts, color and position"></a>
  <a href="GUIDE.en.md#online"><img src="docs/assets/readme/online-en.svg" width="244" alt="Online services · APIs, keys and proxies"></a>
  <a href="GUIDE.en.md#export"><img src="docs/assets/readme/export-en.svg" width="244" alt="History &amp; export · Timed files and chat"></a>
  <a href="GUIDE.en.md#privacy"><img src="docs/assets/readme/privacy-en.svg" width="244" alt="Data &amp; privacy · Sessions, storage and logs"></a>
</p>

Offline translation works in both directions between Japanese and Chinese and between Japanese and English. You can also translate English into Chinese. Each direction has its own glossary. For Japanese and Chinese, choose OPUS-MT, M2M100 or NLLB. NLLB is restricted to noncommercial research.

## <img src="docs/assets/readme/spark.svg" width="32" align="absmiddle" alt=""> **First stable release · v0.1.0**

- Display bilingual captions, translate offline, maintain glossaries for each direction and review earlier captions.
- Save a timed translation-only SRT automatically or export either language or both. Optional delivery to Discord, Telegram and CQHTTP is available.
- Switch between Simplified Chinese, English and Japanese. Check for updates and download them from GitHub.

<p align="center">
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/changes-en.svg" width="140" alt="Changelog"></a>
</p>


## <img src="docs/assets/readme/screen.svg" width="32" align="absmiddle" alt=""> **Captions and history**

| Caption style | History & export |
| :---: | :---: |
| [![Caption style](docs/assets/style-en.png)](GUIDE.en.md#captions) | [![History & export](docs/assets/logs-en.png)](GUIDE.en.md#export) |

Processing time appears in a separate column on the left. Translation-only mode hides the original in the overlay while keeping both lines and their timestamps in history. Check the destination and sharing permissions before using cloud services or chat delivery.

Open the [interactive overview](docs/index.html) or [searchable guide](docs/guide.html) locally after downloading the source. On GitHub, use the **User guide** button above.

## <img src="docs/assets/readme/credits.svg" width="32" align="absmiddle" alt=""> **Licenses and credits**

Based on [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964)

Rust / WebView2 / Python

[Apache-2.0](LICENSES.md#apache)　·　[MIT](LICENSES.md#mit)

<p align="center">
  <a href="TERMS.md#en"><img src="docs/assets/readme/agreement.svg" width="22" align="absmiddle" alt=""> <strong>Terms</strong></a>
  <a href="SECURITY.md#en"><img src="docs/assets/readme/secure.svg" width="22" align="absmiddle" alt=""> <strong>Security</strong></a>
  <a href="NOTICE.md#en"><img src="docs/assets/readme/credits.svg" width="22" align="absmiddle" alt=""> <strong>Credits</strong></a>
</p>
