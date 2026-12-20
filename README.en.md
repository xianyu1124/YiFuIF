<p align="center"><img src="docs/assets/cat.svg" width="74" height="74" alt="译浮if"></p>

<h1 align="center">译浮if</h1>

[简体中文](README.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)

**Windows x64　·　v0.13.0　·　Rust / WebView2 / Python**

Keep the original and its translation together in a floating window. Download one language pair at a time for direct offline Japanese ↔ Chinese, Japanese ↔ English and English → Chinese translation.

![译浮if](docs/assets/cover-en.png)

### Watch, review and export

- For Japanese ↔ Chinese, choose OPUS-MT, M2M100 418M (496 MB) or NLLB 600M (634 MB, noncommercial research only). Each multilingual model uses one download for both directions. Selection is saved separately per direction. Natural segmentation releases longer speech sooner.
- Switch directly between Japanese and Chinese or Japanese and English. Install, verify or delete individual language pairs under Settings → Translation. Each direction keeps its own glossary and switch. Change the interface language in Settings → General, or press Ctrl + K to find a setting.
- Select system audio, the microphone, a local media file or a supported stream. Only the Tiny recognizer is included. Download a translation model once before using it offline. Optional online providers include OpenAI, Gemini and compatible endpoints.
- Open Settings → Speech & GPU for recognition, or Settings → Translation to choose a translator. Download and check optional Whisper models, load compatible local folders, query an endpoint for model IDs or save up to 12 presets. Credentials stay separate from presets.
- Startup checks flag missing components for the selected input. Repair the local inference runtime, open the driver download page or use CPU mode.
- Open Settings → Speech & GPU to check dependencies and install cuBLAS inside the app folder. Allow about 1.5 GB of free space and use a CUDA 12 compatible NVIDIA driver. GPU options include INT8 and peak dedicated memory readings.
- Choose an audio device, apply a hardware recommendation, use optional NVIDIA acceleration, benchmark local recognition or manage model space. Configure glossary terms and hide the original in the overlay. Packaging uses an installed Windows voice to create a short benchmark sample.
- Drag to a window or screen edge to snap. Show one to five pairs and set the font, color and alignment of each language separately. Longer sentences wrap as you narrow the window.
- The optional time in milliseconds measures processing from the last incoming audio frame to the generated caption. It stays out of exported files. The preview value is illustrative. The measurement includes queueing and inference, excludes playback buffering and screen refresh, and can be hidden under 字幕样式.
- Enable click-through in caption settings and restore interaction from the tray. Export source, translation or both as SRT, VTT or TXT from history.
- Scroll back, then right-click to go live. Search either language. Each session produces a timed SRT and Markdown transcript. Choose where to save and back up both. Timestamps are relative to the start of this input. Filter the log by severity and minimize to the system tray while captions stay visible. Switch between Simplified Chinese, English and Japanese in Settings.

![Caption style controls](docs/assets/style.png)

### Build on Windows

Install Rust MSVC, Visual Studio C++ Build Tools, Windows SDK, [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) and [uv](https://docs.astral.sh/uv/). The first build downloads packages and model files. Use PowerShell in the repository root.
```powershell
uv venv --python 3.12 .runtime
uv pip install --python .runtime/Scripts/python.exe -r engine/requirements.txt
cargo build --release --locked
.runtime/Scripts/python.exe tools/package.py
.\dist\LumaCaption\YiFuIF.exe
```

Keep engine, models and runtime next to the executable. Select computer audio and Japanese to Chinese, then download the model on the home screen. Play authorized Japanese speech and start translation. You can toggle latency in caption settings and browse saved SRT files under history.

### Checks
The full Python regression suite uses all five translation models. Download them to the default location in translation settings before running it. For daily use, install only the directions you need.

```powershell
cargo test --release --locked
dist/LumaCaption/runtime/python.exe -E -s -B -X utf8 tools/test_engine.py -v
```

[Usage and privacy](TERMS.md) · [Security](SECURITY.md) · [Upstream comparison, Chinese](UPSTREAM.md) · [QA, Chinese](QA.md)

### Credits

Based in part on [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964) and [fortypercnt/stream-translator](https://github.com/fortypercnt/stream-translator). New code uses [Apache-2.0](LICENSE). Upstream portions retain their [MIT license](engine/stream_translator_gpt/LICENSE). Models, codecs and other components have separate terms. See [NOTICE](NOTICE) and [acknowledgements](NOTICE.md).
