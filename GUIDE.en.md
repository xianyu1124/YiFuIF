# 译浮if · User guide

[← Overview](README.en.md)　·　[简体中文](GUIDE.zh.md)　·　[English](GUIDE.en.md)　·　[日本語](GUIDE.ja.md)

**Windows x64　/　v0.14.0**　From the first caption to a timed export. Find steps by task or setting.

1. [Your first caption](#quick)
2. [Models and GPU](#models)
3. [Audio and segmentation](#input)
4. [Style the overlay](#captions)
5. [Online services](#online)
6. [History and export](#export)
7. [Data and privacy](#privacy)
8. [Troubleshooting](#help)
9. [Build from source](#build)

<a id="quick"></a>

## 01　Your first caption

### Start with the portable folder

Extract everything to a writable folder and run YiFuIF.exe. Keep engine, runtime and models beside it. The source archive needs to be built first.

### Choose an input and language pair

On the main screen choose computer audio and Japanese → English. Keep the bundled Tiny recognizer. Download the direct translation model and let it finish verification. For transcription alone, set translation to Off.

### Show the overlay

Play speech you have permission to use, start translation and show the overlay. Once you see a caption, minimize to the tray. Press Ctrl + K in the app to find a setting.

<a id="models"></a>

## 02　Models and GPU

### Recognition and translation are separate

Speech & GPU controls how audio becomes text. Translation controls the second line. Faster-Whisper Tiny runs on CPU. Start with the hardware recommendation and benchmark Base or Small if you need more detail.

### Offline directions

Japanese ↔ Chinese, Japanese ↔ English and English → Chinese work offline once installed. Each direction has a glossary. For Japanese ↔ Chinese choose OPUS-MT, M2M100 or NLLB. NLLB is for noncommercial research only.

### NVIDIA acceleration

Run a full environment check. Follow the driver link or install the app-local cuBLAS runtime when prompted. The download is about 564 MB. Allow 1.5 GB free, or select CPU on other hardware.

### Optional speech engines

Whisper, SimulStreaming and HF ASR share a CPU extension of about 233 MB, plus model weights. Choose a model and install the extension. Reinstall after upgrading from a preview build. HF requires compatible public safetensors weights.

<a id="input"></a>

## 03　Audio and segmentation

### Desktop, microphone or file

Audio settings remember playback and microphone devices separately. Refresh the list after switching headsets. Choose Local file for recordings. Check permissions and mute unrelated notifications when capturing system audio.

### Stream formats

Enter an authorized stream URL on Home, then list formats under Audio. Keep ba/wa* or choose a yt-dlp format code. An HLS interval of 0 disables refresh throttling.

### Balance delay and cut-offs

Start with natural pauses. Try shorter phrases for less waiting or longer sentences for fewer cuts. In Custom, adjust silence first and keep minimum ≤ target ≤ maximum. Shorter capture intervals wake the CPU more often.

<a id="captions"></a>

## 04　Style the overlay

### Position, color and lines

Preview one to five caption pairs. Set fonts, colors and alignment separately, then adjust background opacity. Long text wraps. Drag near a screen or window edge to snap.

### When clicks go through

Right-click the tray cat and disable click-through to drag or review captions. Scroll up for history and right-click to return to live captions. Translation-only display keeps the bilingual record.

### What the milliseconds mean

The counter runs from the final audio frame entering the app to the caption being generated. It includes queuing and inference, excluding player buffering and screen refresh. Preview values are examples.

![Style the overlay](docs/assets/style.png)

<a id="online"></a>

## 05　Online services

### Choose the provider

Configure transcription under Speech & GPU and text under Translation. Use the official service or an HTTPS base URL. Loopback services may use HTTP. Fetch the model list or enter its ID.

### Keys and usage

Separate keys with commas to rotate requests. Only official OpenAI transcription can opt into the translation key. Re-enter the key after changing the endpoint. Keep secrets out of extra JSON. Retries can incur charges.

### One proxy setting

Network settings apply to streams, downloads, API calls and messages. Use system settings, a direct connection or an HTTP, HTTPS or SOCKS proxy with a port. Keep TLS verification enabled to protect keys and content.

<a id="export"></a>

## 06　History and export

### Keep an editable timeline

Sessions automatically save SRT and Markdown. Timing starts at capture, so joining a live stream late can introduce an offset. Set the history and backup folders under Storage.

### Editing, web or plain text

Open History and choose source, translation or both. Export SRT for editing, VTT for the web or TXT for plain text. Live TXT can also be written during capture without overwriting files.

### Optional delivery

Under Storage, enable CQHTTP, Discord or Telegram only if you intend to share captions. Verify recipients and consent before starting. Keep the local copy because queued messages may be lost on exit.

![History and export](docs/assets/logs.png)

<a id="privacy"></a>

## 07　Data and privacy

### What leaves this PC

With weights installed, local recognition and translation can run offline. Cloud transcription sends audio. Cloud translation sends text, prompts and selected context. The website preview uses sample sentences and never accesses the microphone.

### Website sessions

Play media in your signed-in browser and select computer audio. Alternatively import your own authorized Netscape file for a matching HTTPS site. One site session is kept at a time, for 1–365 days.

### Before sharing diagnostics

Windows user encryption protects settings and sessions. Captions, backups and logs are readable. Disable debugging to clear prompt previews. Use synthetic examples in reports and never share Data or raw logs.

<a id="help"></a>

## 08　Troubleshooting

### No captions

Start with transcription only and a local file. If that works, check the input device and translation direction. Otherwise filter the log for errors and rerun the environment check.

### Startup or upgrade fails

Exit through the tray and back up Data. Extract the full package to a writable folder. Check WebView2 and the bundled runtime. If using an optional recognizer, reinstall and test it after the update.

### Service errors

Verify the base URL, model ID and key. Restore default advanced parameters. If the service does not offer a model list, type the ID manually.

<a id="build"></a>

## 09　Build from source

### Prepare Windows x64

Install the Rust MSVC toolchain, Visual Studio C++ Build Tools, Windows SDK, WebView2 Runtime and uv. Open PowerShell in the repository root. The first build requires internet access.

```powershell
uv venv --python 3.12 .runtime
uv pip install --python .runtime/Scripts/python.exe -r engine/requirements.txt
cargo build --release --locked
.runtime/Scripts/python.exe tools/package.py
.\dist\LumaCaption\YiFuIF.exe
```

[WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)　·　[uv](https://docs.astral.sh/uv/)　·　[Rust](https://www.rust-lang.org/tools/install)

The full Python suite requires the offline translation models used in its fixtures. Page checks require Edge and playwright-core.

```powershell
cargo test --release --locked
dist/LumaCaption/runtime/python.exe -E -s -B -X utf8 tools/test_engine.py
node tools/docs.cjs
```

[Upstream option map (Chinese)](UPSTREAM.md)

[QA report](QA.md)　·　[Security](SECURITY.md)　·　[Terms](TERMS.md)　·　[Credits](NOTICE.md)
