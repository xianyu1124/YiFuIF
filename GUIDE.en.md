<p align="center">
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/lang-en-active.svg" width="91" alt="English"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>User guide</strong></h1>

<p align="center">
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/changes-en.svg" width="140" alt="Changelog"></a>
  <a href="#build"><img src="docs/assets/readme/build-en.svg" width="140" alt="Build"></a>
  <a href="#help"><img src="docs/assets/readme/help-en.svg" width="140" alt="Help"></a>
</p>

<p align="center">
  <a href="#models"><img src="docs/assets/readme/models-en.svg" width="244" alt="Models and GPU"></a>
  <a href="#input"><img src="docs/assets/readme/input-en.svg" width="244" alt="Audio and segmentation"></a>
  <a href="#captions"><img src="docs/assets/readme/captions-en.svg" width="244" alt="Style the overlay"></a>
  <a href="#online"><img src="docs/assets/readme/online-en.svg" width="244" alt="Online services"></a>
  <a href="#export"><img src="docs/assets/readme/export-en.svg" width="244" alt="History and export"></a>
  <a href="#privacy"><img src="docs/assets/readme/privacy-en.svg" width="244" alt="Data and privacy"></a>
</p>

<p align="center"><strong>Windows x64　·　v0.5.1</strong></p>

<a id="quick"></a>

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> **Your first caption**

### Start with the portable folder

Extract everything to a writable folder and run YiFuIF.exe. Keep engine, runtime and models beside it. The source archive needs to be built first.

### Choose an input and language pair

On the main screen choose computer audio and Japanese → English. Keep the bundled Tiny recognizer. Download the direct translation model and let it finish verification. For transcription alone, set translation to Off.

### Show the overlay

Play speech you have permission to use, start translation and show the overlay. Once you see a caption, minimize to the tray. Press Ctrl + K in the app to find a setting.

### First launch

A new installation walks you through hardware detection, a scenario and audio source, and a final review. Upgrades keep existing settings. Reopen the wizard under Settings → General.

<a id="models"></a>

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **Models and GPU**

### Recognition and translation are separate

Select Download models on the home screen, or go to Settings and open Speech recognition or Translation. The log button beside the progress bar shows download and verification details. Choose the active speech model under Speech recognition. Run hardware checks and benchmarks under Performance & GPU. In Settings → Storage & export → Local models and components, enable Use local files first. YiFuIF checks common caches and up to eight selected folders without changing them. Choose a Hugging Face cache, an individual model folder, another YiFuIF model directory or a folder with extension packages. Select Rescan to refresh. Items marked Local are verified before use. Removing a path leaves the files in place. If verification fails, choose another folder or turn off local reuse and download the model.

### Offline directions

Japanese ↔ Chinese, Japanese ↔ English and English → Chinese work offline once installed. Each direction has a separate glossary (up to 8 MiB, batch paste supported) that replaces translated output without altering recognized source text, including post-translation replacement in both online and offline modes. For Japanese ↔ Chinese choose OPUS-MT, M2M100 or NLLB (NLLB is for noncommercial research only). Model download lists show 3 items by default; click the "?" icon beside the heading to view full model ratings and guidance.

### Local model discovery

Model management shows separate counts for speech and translation models. For a custom Ollama store, add the directory containing manifests and blobs to the local search paths. An Ollama server must be running and have access to those models to use them.

### Vulkan acceleration (optional download)

Open Settings → Performance & GPU to check the detected device. Choose Install Vulkan to download and verify the runtime (about 39 MB) and run a Tiny inference check. Then select Vulkan. On hybrid systems, Vulkan prefers Radeon while Auto prefers available NVIDIA CUDA.

The first use of a standard Faster-Whisper model creates a GGML copy under GPU. Small requires about 465 MiB of extra space. Custom model folders and unsupported devices fall back to CPU. Removing the component and cache preserves the original models. Offline text translation uses the existing translation model.

### AMD acceleration (optional download)

Go to Settings → Performance & GPU to check your GPU, driver version and runtime. On eligible Windows 11 x64 systems, choose Install AMD runtime. Allow 1 GB of free space for a download of about 184 MB. YiFuIF installs the required ROCm 7.2 and CTranslate2 4.9.4 files in its own GPU folder and reuses your Faster-Whisper models. Use AMD’s website for system driver updates. A Tiny inference check must pass before the app activates the new runtime.

The component accelerates local speech recognition only. Auto mode prefers an available NVIDIA GPU and defaults to CPU for Tiny models. If you select AMD and the GPU, driver or component is incompatible, recognition falls back to CPU INT8. This component does not support Radeon 610M. Check the benchmark or log for the actual backend.

### NVIDIA acceleration

CPU mode needs no NVIDIA files. Full includes cuBLAS. For GPU acceleration in Lite, use a compatible driver and cuBLAS 12.8.4.1. In Settings → Performance & GPU, YiFuIF checks its own folders, CUDA 12.8 locations, the default Downloads folder and enabled local search folders. Choose Import offline when a match appears, or select the extracted folder, its bin folder or the official ZIP. You can also download and install in the app or get the ZIP directly from NVIDIA. Only files matching the pinned hashes are copied to the app’s GPU folder. Your originals are kept. Allow 830 MB for import or 1.5 GB for online installation.

### Optional speech engines

Whisper, SimulStreaming and HF ASR share a CPU extension of about 233 MB, plus model weights. Choose a model and install the extension. Reinstall after upgrading from a preview build. HF requires compatible public safetensors weights.

### Live captions and model selection

- Local Faster-Whisper revises drafts for system audio, microphones and live streams. Only final captions enter history, exports and chat. When processing falls behind, final results take priority. Slow draft decoding pauses previews for the session. Translation-only mode hides originals. Remote recognition sends each segment once.
- The milliseconds on the left align with the first line. Timing starts when the last audio frame of the segment arrives. The number shows recognition time first and includes translation once it appears. Stream buffering, time before segmentation and screen rendering are excluded. Scroll to review and right-click to return to live captions.
- Choose Custom to open model settings. Menus support fuzzy search. Enter a deployed model ID for compatible endpoints. Devices, languages and fixed controls require supported values. Ratings are recommendations. Memory and optional VRAM budgets are estimates. Windows substitutes missing glyphs.
- Separate up to 32 translation keys per service with commas. Requests rotate across keys. Authentication failures and rate limits trigger failover within the same deadline. Services have separate key pools.

<a id="input"></a>

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> **Audio and segmentation**

### Desktop, microphone or file

Audio settings remember playback and microphone devices separately. Refresh the list after switching headsets. Choose Local file for recordings. Check permissions and mute unrelated notifications when capturing system audio.

### Stream formats

Enter an authorized stream URL on Home, then list formats under Audio. Keep ba/wa* or choose a yt-dlp format code. An HLS interval of 0 disables refresh throttling.

The portable build includes yt-dlp, FFmpeg, Deno and EJS. No extra setup is needed. Open Settings → YouTube & login to check for and install yt-dlp updates separately. Updates are stored in StreamTools. Stop translation to restore the bundled version or repair missing tools. Live streams retry after 1, 2, 4, 8 and 16 seconds. The counter resets after 30 seconds of audio. Some content may be lost during an outage. Check sign-in and regional restrictions separately.

### Balance delay and cut-offs

Start with natural pauses. Try shorter phrases for less waiting or longer sentences for fewer cuts. In Custom, adjust silence first and keep minimum ≤ target ≤ maximum. Shorter capture intervals wake the CPU more often.

### One app or two speakers

Select PC audio and refresh the app list. Capturing one app requires Windows build 20348 or later. If capture fails, all PC audio may be used. Mute unrelated apps first. Dual-channel also captures the microphone. For reverse translation, select a specific source language and, when offline, install the reverse model.

<a id="captions"></a>

## <img src="docs/assets/readme/screen.svg" width="30" align="absmiddle" alt=""> **Style the overlay**

### Position, color and lines

Select Next sample in Subtitles to check how longer lines wrap. Set the font, bold weight, size, color and alignment separately for each language. Choose an installed Windows font or use the folder button to load a local TTF or OTF file up to 32 MiB. The font stays private to the app. Keep the file in place. Select 1–10 pairs. The number that fits depends on the screen, font size and line breaks.

### When clicks go through

Release near a screen or window edge to snap. Hold Shift while releasing to bypass snapping. Hover in the upper right to reveal the pin. After 10 seconds without new output the overlay dims to 60% opacity, and after 30 seconds it hides automatically until new captions arrive. Scroll up to review history, or open the unified right-click menu for Return to live, Always on top, Click-through or Hide subtitles. Turn click-through off from the tray menu or Subtitles. In Subtitles, switch between Bilingual, Source only and Translation only. All three modes keep bilingual history.

### What the milliseconds mean

The number on the left measures time from receipt of the last audio frame to caption generation. It includes queuing and inference but excludes player buffering and display refresh. Hide it in caption settings. Preview numbers are examples.

### Connect OBS

Enable the service under Settings → Push & OBS and paste the copied URL into an OBS browser source. The default is `http://127.0.0.1:18765/overlay`. Append `?mode=translated&lines=2&align=left` for two left-aligned translations. Other programs on the same PC can read the captions while this local service is running. Turn it off when finished.

For a second PC, expand **LAN sharing**, select this PC’s private IPv4 address and start sharing. Use **Copy LAN link** and paste the entire link into an OBS browser source on the same subnet. Anyone on that subnet with the link can read recent and live captions. The link contains an access key and HTTP traffic is unencrypted. Only share on a trusted network. Stopping sharing leaves the local source running. Start sharing again after restarting the app or changing the port. The link remains valid if the address, port and key are unchanged. Replace it in OBS after a reset.

<a id="online"></a>

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **Online services**

### Choose the provider

Configure transcription under Speech recognition and text under Translation. Use built-in or custom base URL presets with automatic path normalization, or enter an HTTPS base URL (HTTP allowed on loopback). Fetch the model list or enter an ID. Unsupported HTTP 400 parameters downgrade automatically, and Google AI Studio key, region, and instruction errors are reported accurately.

### Gemini transcription and concurrency

Select Gemini Transcribe under Speech Recognition. The selected endpoint receives audio clips and vocabulary terms, without the previous transcript. By default, transcription and translation each allow two concurrent requests. Captions appear in speech order. The respective timeouts are 15 and 20 seconds. Set a timeout to 0 to disable it. If the service rate-limits requests, reduce concurrency to 1. OpenAI and compatible transcription services process one clip at a time when previous-sentence context is enabled.

### Keys and usage

Separate keys with commas to rotate them. Official OpenAI and Gemini transcription can reuse the translation key for the same provider. Configure a separate key for a custom transcription endpoint and re-enter it after changing the address. Keep secrets out of extra JSON. Retries can incur charges.

### One proxy setting

Use Proxy at the top to switch modes. Settings → Proxy applies to streams, downloads, APIs, chat delivery and updates. Use system settings, a direct connection, or an HTTP, HTTPS or SOCKS address with a port. Keep TLS checks enabled. Manage sessions under YouTube & login.

### Ollama and local transcription

Start Ollama and install a model. In Translation, select Ollama, detect local models and choose one. The default `http://127.0.0.1:11434/v1` endpoint needs no key. Adjust the context size as needed. The SenseVoice and Whisper.cpp presets in Speech recognition require separate, compatible transcription servers.

<a id="export"></a>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> **History and export**

### Keep an editable timeline

Each session saves SRT and Markdown. Timing starts at capture, so joining a live stream late can introduce an offset. In Storage & export, set the history and backup folders or choose Export captions and text to open History. Auto-backup is enabled by default and stores backups outside the app folder. On drives other than C, YiFuIF prefers a sibling folder named YiFuIF-Backups when possible. Check the selected path in settings.

### Editing, web or plain text

Open History and choose source, translation or both. Export SRT for editing, VTT for the web or TXT for plain text. Live TXT can also be written during capture without overwriting files.

### Optional delivery

Under Chat delivery, enable CQHTTP, Discord or Telegram only if you intend to share captions. Verify recipients and consent before starting. Keep the local copy because queued messages may be lost on exit.

![History and export](docs/assets/logs.png)

### Create a translation-only SRT

Choose a local audio or video file, set the source and target languages and enable translation. In Settings → Storage & export, turn on Auto-save translated SRT and optionally enter result.srt. Set the recording folder before you start. Each translated cue is saved with its time range regardless of the overlay or TXT settings. Missing translations are skipped. Bilingual history stays intact. In Translation, enable Retry temporary failures and choose 1–5 retries. The default is one. Delays increase with each attempt and count toward the per-caption timeout. Correct invalid credentials or parameters before trying again.

### Configure chat delivery

Use a webhook URL for Discord, a bot token and chat ID for Telegram, or an endpoint and optional token for CQHTTP. Delivery is off by default and uses the app’s proxy settings. Confirm permission to share before sending.

### Summarize a session

In History, select a session and open AI summary. Choose a style and check the provider before generating, copying or saving Markdown. Stream, VTuber, anime and gameplay summaries sample up to 36,000 characters across the timeline. Local Ollama uses a further selection of about 1,250 characters. Optionally add a topic or title, or allow matching glossary entries to be sent to the summary model. Meetings and study notes use the first 36,000 characters. Online mode sends captions to the selected provider. Offline and transcription-only modes use Ollama on this PC only. Verify timestamps and details. For Japanese gameplay summarized in Chinese, local Ollama summaries are checked against the source for some outcomes, numbers and terms. When the app finds unsupported claims, it shows timestamped source cues for review. Check the transcript for recognition errors.

<a id="privacy"></a>

## <img src="docs/assets/readme/secure.svg" width="30" align="absmiddle" alt=""> **Data and privacy**

### What leaves this PC

With weights installed, local recognition and translation can run offline. Cloud transcription sends audio. Cloud translation sends text, prompts and selected context. The website preview uses sample sentences and never accesses the microphone.

### Website sessions

Play authorized content in your signed-in browser. Under the stream URL or in Settings → YouTube & login, select Already playing? Start with PC audio. This captures all audio on the selected playback device, including notifications. YiFuIF does not read browser cookies. For direct link access, you can still import your own Netscape file for a matching HTTPS site. One site session is kept at a time for 1–365 days.

### Before sharing diagnostics

Windows user encryption protects settings and sessions. Captions, backups and logs are readable. Disable debugging to clear prompt previews. Use synthetic examples in reports and never share Data or raw logs.

<a id="help"></a>

## <img src="docs/assets/readme/agreement.svg" width="30" align="absmiddle" alt=""> **Troubleshooting**

### No captions

Start with transcription only and a local file. If that works, check the input device and translation direction. Otherwise filter the log for errors and rerun the environment check.

### Startup or upgrade fails

Exit through the tray and back up Data. Extract the full package to a writable folder. Check WebView2 and the bundled runtime. If using an optional recognizer, reinstall and test it after the update.

### Service errors

Verify the base URL, model ID and key. Restore default advanced parameters. If the service does not offer a model list, type the ID manually.

<a id="build"></a>

## <img src="docs/assets/readme/screen.svg" width="30" align="absmiddle" alt=""> **Build from source**

### Prepare Windows x64

Install the Rust MSVC toolchain, Visual Studio C++ Build Tools, Windows SDK, WebView2 Runtime and uv. Open PowerShell in the repository root. The first build requires internet access. Packaging downloads and verifies pinned cuBLAS, Deno and EJS files under runtime/bundled. Run tools/package.py --zip to create the full portable ZIP. Run tools/package.py --lite --zip to build Lite without downloading cuBLAS.

```powershell
uv venv --python 3.12 .runtime
uv pip install --python .runtime/Scripts/python.exe -r engine/requirements.txt
cargo build --release --locked
.runtime/Scripts/python.exe tools/package.py
.\dist\YiFuIF\YiFuIF.exe
```

[WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)　·　[uv](https://docs.astral.sh/uv/)　·　[Rust](https://www.rust-lang.org/tools/install)

[Upstream option map (Chinese)](UPSTREAM.md)

<a id="updates"></a>

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **Software updates**

### First installation

Choose Full or Lite for a new installation. Both include YouTube tools. Full bundles NVIDIA libraries. Lite lets you import or download them later. The other two archives are for older updaters only. For a new installation, extract the Windows x64 portable ZIP to a writable location and run YiFuIF.exe in the YiFuIF folder. Older archives may use a different folder name. You can keep it. To upgrade manually from v0.1.0, quit from the system tray and back up the entire app folder. Extract the ZIP to a temporary location, then merge the contents of the folder containing YiFuIF.exe into your existing app folder. Keep Data, GPU and your downloaded models. Start YiFuIF.exe.

### Check and download

The app checks GitHub at startup and every six hours while running. No sign-in is required. You can turn off automatic checks. Only newer stable releases with a Windows x64 package trigger a notification.

### Keep the previous version

Starting with v0.2.0, open Settings → Software updates to check for new releases or enable automatic idle updates. Before every update, YiFuIF automatically creates a PreUpdate snapshot (records and settings) in the external backup folder, verifies the signed release metadata, file size and SHA-256, and preserves your settings, models, glossaries and transcripts. It recovers automatically if an update fails. Set how many days to keep the previous version for manual rollback.

<p align="center">
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/changes-en.svg" width="140" alt="Changelog"></a>
</p>

[Terms](TERMS.md#en)　·　[Security](SECURITY.md#en)　·　[Credits](NOTICE.md#en)
