<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en-active.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><a href="https://github.com/xianyu1124/YiFuIF/releases/tag/v1.0.0"><img src="docs/assets/readme/masthead.svg" width="574" alt="YiFuIF 1.0 for Windows · GitHub Releases"></a><br>Live bilingual captions</h1>

<p align="center">Follow a stream, meeting or local video. Read the original first, then see the translation just below it.<br>Keep the overlay on your desktop or add it to OBS as a browser source.</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-en.svg" width="48%" alt="Download Full · Windows x64 · 831 MiB"></a>
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-x64.zip"><img src="docs/assets/readme/lite-en.svg" width="48%" alt="Download Lite · Windows x64 · 289 MiB"></a><br>
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-arm64.zip"><img src="docs/assets/readme/arm64-en.svg" width="48%" alt="Download ARM64 Lite · Preview · Windows 11 · CPU · 219 MiB"></a>
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-x86.zip"><img src="docs/assets/readme/x86-en.svg" width="48%" alt="Download x86 Lite · Preview · 32-bit Windows · CPU · 160 MiB"></a><br>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="23.5%" alt="User guide"></a>
  <a href="GUIDE.en.md#updates"><img src="docs/assets/readme/updates-en.svg" width="23.5%" alt="Updates"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/changes-en.svg" width="23.5%" alt="Changelog"></a>
  <a href="GUIDE.en.md#help"><img src="docs/assets/readme/help-en.svg" width="23.5%" alt="Help"></a>
</p>

<p align="center">Choose <strong>x64</strong> for 64-bit Intel or AMD PCs. Full includes the NVIDIA runtime. Pick Lite for CPU use.<br><sub>ARM64 and x86 previews run on CPU and require manual updates. <a href="GUIDE.en.md#compatibility">Requirements and limitations</a></sub></p>

<p align="center"><a href="docs/assets/v1-en.png"><img src="docs/assets/v1-en.png" width="920" alt="A single browser tab, a speech and translation preset, and three bilingual caption pairs"></a><br><sub>YiFuIF 1.0 workspace with sample dialogue</sub></p>

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> Following a live stream

- **Listen to one tab.** Select a browser tab under System audio and include its audio when sharing. You can also capture one app or add a microphone for two-way conversations.
- **Switch both models together.** Save speech recognition and translation as a preset for each stream or meeting. On x64, download the models you need to work offline.
- **Keep names and terms consistent.** Add names and phrases to the glossary. For models that accept instructions, choose a built-in Skill for VTuber streams or anime subtitles, or drag in your own.
- **Follow the lyrics.** Look up a song from a sung phrase. When timed lyrics are available, YiFuIF adjusts the timing as the singer performs. Translations depend on the lyric source.
- **Replay a line you missed.** Enable audio replay to listen again, edit a line and retranslate it. Save a correction rule for future captions, generate notes or export SRT, VTT and TXT files.

<p align="center">
  <a href="docs/assets/style-en.png"><img src="docs/assets/style-en.png" width="48%" alt="Dark theme with reading size, colors and overlay position controls"></a>
  <a href="docs/assets/logs-en.png"><img src="docs/assets/logs-en.png" width="48%" alt="Replay and edit individual lines in caption history"></a>
</p>

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> First run

1. Download the ZIP for your system. Extract it to a new writable folder and open `YiFuIF.exe`.
2. Pick an audio source and language pair. Start with Tiny and choose a translation service. On x86, use an API or Ollama, or choose transcription only.
3. Start translation and show the overlay. In Subtitles, preview multiple caption pairs and adjust fonts, colors and motion. Japanese source text can include kana or romaji.

**Privacy** Cloud services receive the audio or text they process. Online lyric search sends short phrases. Online audio identification sends audio clips. Get permission before recording. [How your data is handled](GUIDE.en.md#privacy)

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> Feature guides

<p align="center">
  <a href="GUIDE.en.md#models"><img src="docs/assets/readme/models-en.svg" width="244" alt="Models &amp; GPU · Presets and local models"></a>
  <a href="GUIDE.en.md#input"><img src="docs/assets/readme/input-en.svg" width="244" alt="Audio input · Browser tabs and apps"></a>
  <a href="GUIDE.en.md#captions"><img src="docs/assets/readme/captions-en.svg" width="244" alt="Caption styles · Readings, overlay and OBS"></a>
  <a href="GUIDE.en.md#online"><img src="docs/assets/readme/online-en.svg" width="244" alt="Translation · Cloud services and Skills"></a>
  <a href="GUIDE.en.md#export"><img src="docs/assets/readme/export-en.svg" width="244" alt="Caption history · Replay, correct and export"></a>
  <a href="GUIDE.en.md#privacy"><img src="docs/assets/readme/privacy-en.svg" width="244" alt="Data &amp; privacy · Storage, backups and logs"></a>
</p>

<p align="center">
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="146" alt="User guide"></a>
  <a href="GUIDE.en.md#build"><img src="docs/assets/readme/build-en.svg" width="146" alt="Build"></a>
</p>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> Licenses and credits

New YiFuIF code is licensed under [Apache-2.0](LICENSES.md#apache). Thanks to the contributors of [stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt) and [stream-translator](https://github.com/fortypercnt/stream-translator). Reused code retains its [MIT license](LICENSES.md#mit).

<p align="center">
  <a href="NOTICE.md#en"><img src="docs/assets/readme/credits.svg" width="20" align="absmiddle" alt=""> <strong>Third-party notices</strong></a>　·　
  <a href="LICENSES.md"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>Licenses</strong></a>　·　
  <a href="TERMS.md#en"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>Terms</strong></a>　·　
  <a href="SECURITY.md#en"><img src="docs/assets/readme/secure.svg" width="20" align="absmiddle" alt=""> <strong>Security</strong></a>
</p>
