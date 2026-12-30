<p align="center">
  <a href="CHANGELOG.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/lang-en-active.svg" width="91" alt="English"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>Changelog</strong></h1>

<p align="center">
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
  <a href="GUIDE.en.md#help"><img src="docs/assets/readme/help-en.svg" width="140" alt="Help"></a>
</p>

The first stable release is v0.1.0.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v1.0.0**

- 1.0.0 Beta 3 is a public test. Workflows, settings and layout may change significantly.
- Use the question marks beside settings for short, mode-specific help. Popovers fit narrow windows and stay open after scrolling to a control.
- Music and lyrics moved to Settings → Speech recognition. Japanese to English uses existing translations or matching .en.lrc files first. English lines appear once.
- Select a browser tab under computer audio. Share its audio and keep the sharing page open. Scenes can store the input, glossary, models, Skill and segmentation settings together.
- Match covers by sung phrases and follow bilingual lyrics with automatic timing adjustments. The default lead is 0.5 seconds. Online lookup sends short text excerpts. Covers and mixed languages may take several lines to confirm.
- English detection gets a second check when uncertain. Late speech results are less likely to interrupt synced lyrics. Live Gemini captions can preview streamed text. Open Logs for recognition, queue and request times.
- Show offline Japanese furigana or romaji. Replay audio, save corrections, retranslate or refine one caption at a time. Recording is optional. Offline refinement requires local Ollama.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.5.1**

- Live audio connects while speech models load. Startup now shows each stage, and audio-only HLS streams can catch up after network stalls.
- Live previews retry after high load. Speech segmentation and decoding changes reduce repeated Japanese syllables and looping offline Chinese translations.
- New livestream, VTuber, anime and game summaries support topics, terminology and timestamps. For Japanese gameplay summarized in Chinese with local Ollama, the app shows source cues when it detects unsupported claims.
- Optional AMD ROCm and Vulkan speech recognition components include device checks, a test run and CPU fallback. Both editions download them on demand.
- Model management counts speech and translation models separately and can find Ollama models in custom folders.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.5.0**

- Added a 30-second first-run hardware onboarding wizard that detects CPU, RAM, and GPU (including clear AMD/Intel notices) and applies an optimal local preset in 3 steps.
- Added Gemini Transcribe with a separate API key and custom vocabulary. Online transcription and translation now have independent concurrency limits and timeouts. Captions stay in speech order. Updated voice activity detection to Silero VAD 6.3.
- Online translation now supports 1–5 retries for temporary errors. Systems with only AMD or Intel graphics use CPU INT8 without loading the CUDA runtime. Updated the custom font reader.
- Added a built-in loopback OBS Transparent Browser Source (HTTP + SSE) with real-time styling sync, query overrides, and custom CSS hooks.
- Added per-application audio capture (Windows 10 Build 20348+ / Win11 PROCESS_LOOPBACK) to isolate a single app without system notification noise, with automatic fallback.
- Added a first-class Ollama Local LLM translation mode (no API key, automatic local model discovery, thinking-tag cleanup, sliding context window) plus SenseVoice / Whisper.cpp local ASR presets.
- Added Dual-Channel Conversation Mode (simultaneous system/app + mic with speaker badges and optional reverse translation) and 1-click timestamped AI Meeting Notes in History.
- Fixed post-update startup verification stalls, redesigned the native close confirmation dialog, and polished neutral desktop surfaces across all four themes.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.4.0**

- Choose Sky Blue, Morning Forest, Sunset Orange or Midnight Dark. The title bar and context menus follow the theme. A progress indicator shows what is loading at startup.
- Use sliders for caption groups, CPU threads and translation settings. Type in a dropdown to filter options. Fields that accept custom values keep entries outside the list.
- Switch between bilingual, source-only and translation-only captions without losing bilingual history. Fade and wipe effects now replay correctly, with a preview button to try them.
- Download models under Speech recognition or Translation. Save recognition presets and find audio, YouTube sign-in and performance settings in their respective sections. Gemini uses Google’s endpoint and asks before switching from a previously configured relay.
- Improved matching for large glossaries and scheduling for offline translation. Recognition can continue while translations run. Source captions appear first and translations follow in order.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.3.3**

- Base URL presets & automatic parameter fallback: added built-in and custom base URL management with automatic path normalization; automatically downgrades unsupported HTTP 400 parameters and distinguishes Google AI Studio key, region, and system-instruction errors.
- Upgraded floating overlay & context menus: dims to 60% opacity after 10 seconds of silence and auto-hides after 30 seconds until new captions arrive; replaced both tray and overlay right-click menus with a unified 2x supersampled menu free of OS fade ghosting.
- Live streaming and YouTube tools now share one panel. Play a signed-in page and caption system audio, or manually import your own session file.
- Model library, external backups & compact updates: collapses model download lists to 3 items by default with crisp "?" popovers for ratings and help; enables auto-backup outside the app directory, runs automatic PreUpdate snapshots before every update, and compacts the Software updates & rollback view.
- Dismissible alerts & post-translation glossary: red error alerts support manual close and 10-second auto-dismiss; glossary entries now also replace translated output in offline mode without modifying recognized source text or duplicating self-containing targets.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.3.1**

- Use existing models first. Search common caches and add read-only folders. Matching speech models, translation models and extension packages are verified before reuse. Download missing files on demand.
- Start captioning audio already playing in a signed-in browser. No cookie export is needed. Manual imports remain available. YiFuIF does not read browser credentials.
- Full Portable includes yt-dlp, FFmpeg, Deno, EJS and cuBLAS 12. Independent yt-dlp updates and repairs remain available. CPU and NVIDIA GPUs are supported. AMD GPU acceleration is not yet supported.
- Fetching online models now uses a single searchable field. It preserves the selection and custom IDs, removes duplicates and ignores results from previous keys or endpoints.
- The latency value now aligns with the first caption line. Removed the Total label.
- New Lite edition with YouTube tools and no bundled NVIDIA runtime. It checks for local cuBLAS files first. Import a folder or the official ZIP offline, or download on demand.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.3.0**

- Live captions show the original first, then the translation. Local Faster-Whisper revises drafts as you speak. Captions scroll at the row limit, with separate recognition and total processing times.
- Smoother text edges, a redesigned subtitle menu and compact navigation. Minimizing keeps your page open. Closing the window offers a choice between minimizing and quitting.
- Custom recognition mode, searchable menus and model guidance with ratings and estimated resource needs. Translation keys rotate automatically and fail over when rejected or rate-limited.
- Changing the download folder moves installed models. For manual installation, extract the Portable archive and open the YiFuIF folder.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.2.2**

- Fixed a connection issue with long-running YouTube streams that have large playlists.
- After a network interruption or a temporary proxy error, the app reuses the audio URL when it is still valid to speed up reconnection.
- GPU warmup now overlaps with stream setup to reduce the wait for the first caption. When audio stops, the app finishes processing the last speech segment and keeps caption timestamps aligned across reconnections.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.2.1**

- Use Live & YouTube to check for yt-dlp updates, install one with a click or restore the bundled version.
- Deno and EJS are optional downloads stored in the app folder. Track progress, verify downloads and remove the tools when no longer needed.
- Live streams reconnect up to five times without reloading models. New messages flag missing segments, audio backlogs and access restrictions.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.2.0**

- Show 1–10 caption pairs. Captions keep updating as you drag the overlay. Release near an edge to snap, scroll to review, or right-click to return to live captions or enable click-through.
- Choose fonts, bold text, colors and alignment separately for each language. Load local TTF or OTF fonts and preview line wrapping with longer examples.
- Find proxy settings, chat delivery and software updates in the sidebar. Download models from the model manager, track progress and expand the log. Glossaries no longer have a 120-entry limit.
- For offline Japanese–Chinese translation of local files in either direction, the app warms up the GPU before reading audio on first use to reduce delays in the opening lines.
- Upgrading from v0.1.0 requires a manual install. Quit the app, back up its folder and merge the extracted files into it. Starting with v0.2.0, one-click updates verify the publisher’s signature and file digest, preserve user data and support automatic recovery and manual rollback.

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.1.0**

- First stable release. Use local audio or video, system audio, a microphone, or a stream URL.
- Display bilingual captions, translate offline, maintain glossaries for each direction and review earlier captions.
- Save a timed translation-only SRT automatically or export either language or both. Optional delivery to Discord, Telegram and CQHTTP is available.
- Switch between Simplified Chinese, English and Japanese. Check for updates and download them from GitHub.

<p align="center">
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
</p>
