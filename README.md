<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en-active.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" width="278" alt="译浮if · YiFuIF"><br>Live bilingual captions</h1>

<p align="center"><strong><a href="https://github.com/xianyu1124/YiFuIF/releases/tag/v1.0.0">YiFuIF 1.0</a> · Windows x64</strong></p>

<p align="center">Follow a stream, meeting or local video. Read the original first, then see the translation just below it.<br>Keep the overlay on your desktop or add it to OBS as a browser source.</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip"><strong>↓&nbsp;Download&nbsp;Full</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-x64.zip"><strong>↓&nbsp;Download&nbsp;Lite</strong></a>
</p>

<p align="center">Full (831 MiB) includes the NVIDIA runtime. Choose Lite (289 MiB) for CPU use or if you already have a compatible runtime.</p>

<p align="center">
  <a href="GUIDE.en.md">User guide</a> · <a href="GUIDE.en.md#updates">Updates</a> · <a href="CHANGELOG.en.md">Release&nbsp;notes</a>
</p>

<p align="center"><a href="docs/assets/v1-en.png"><img src="docs/assets/v1-en.png" width="920" alt="A single browser tab, a speech and translation preset, and three bilingual caption pairs"></a><br><sub>YiFuIF 1.0 workspace with sample dialogue</sub></p>

## Following a live stream

- **Listen to one tab.** Select a browser tab under System audio and include its audio when sharing. You can also capture one app or add a microphone for two-way conversations.
- **Switch both models together.** Save speech recognition and translation as a preset for each stream or meeting. Download the models you need to work offline.
- **Keep names and terms consistent.** Add names and phrases to the glossary. For models that accept instructions, choose a built-in Skill for VTuber streams or anime subtitles, or drag in your own.
- **Follow the lyrics.** Look up a song from a sung phrase. When timed lyrics are available, YiFuIF adjusts the timing as the singer performs. Translations depend on the lyric source.
- **Replay a line you missed.** Enable audio replay to listen again, edit a line and retranslate it. Save a correction rule for future captions, generate notes or export SRT, VTT and TXT files.

<p align="center">
  <a href="docs/assets/style-en.png"><img src="docs/assets/style-en.png" width="48%" alt="Dark theme with reading size, colors and overlay position controls"></a>
  <a href="docs/assets/logs-en.png"><img src="docs/assets/logs-en.png" width="48%" alt="Replay and edit individual lines in caption history"></a>
</p>
<p align="center"><a href="GUIDE.en.md#captions">Caption styles</a> · <a href="GUIDE.en.md#export">Replay and corrections</a></p>

## First run

1. Download Full or Lite. Extract the entire ZIP into a writable folder and open `YiFuIF.exe`.
2. Pick an audio source and language pair. Start with the bundled Tiny recognizer and select a local translation model or a configured cloud service.
3. Start translation and show the overlay. In Subtitles, preview multiple caption pairs and adjust fonts, colors and motion. Japanese source text can include kana or romaji.

**Privacy** Cloud services receive the audio or text they process. Online lyric search sends short phrases. Online audio identification sends audio clips. Get permission before recording. [How your data is handled](GUIDE.en.md#privacy)

## Guides and licenses

[User guide](GUIDE.en.md) · [FAQ](GUIDE.en.md#help) · [Build from source](GUIDE.en.md#build) · [Third-party notices](NOTICE.md#en) · [Terms](TERMS.md#en) · [Security](SECURITY.md#en)

New YiFuIF code is licensed under [Apache-2.0](LICENSES.md#apache). Thanks to the contributors of [stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt) and [stream-translator](https://github.com/fortypercnt/stream-translator). Reused code retains its [MIT license](LICENSES.md#mit).
