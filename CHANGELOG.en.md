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

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.4.0**

- Four high-contrast themes & zero-flash startup: added Sky Blue, Mist Forest, Sunset Orange, and Midnight Dark themes synced with the native Windows titlebar and ClearType right-click menus; sharpened all UI icons and theme swatches, eliminated cold-start white flashes, and added a smooth staged loading progress animation.
- Smoothed sliders & inline-searchable dropdowns: upgraded numeric settings (caption groups, threads, beam size, history, timeout, temperature, Top P, Top K) to responsive themed gradient sliders with jitter-free dragging; dropdowns now support inline fuzzy filtering with custom-endpoint fallback and fix overlapping arrows, white overlay patches, and label/double-click lockups.
- Redesigned caption style, single-button 3-mode display & reliable overlay motion: organized Caption Style into crisp Text and Overlay cards; added Source-only display merged into a single cycling button (Bilingual → Source only → Translation only); refined fade/wipe timings, added a Preview replay button, and fixed floating overlay animations only playing once.
- Streamlined settings & guided workflows: consolidated model download/selection into Speech and Translation pages (folded by default); merged Audio & Segmentation and YouTube & Sign-in with real-screenshot Cookie export guides and smart update button states; simplified Performance & Speed Test, added multi-language ASR parameter presets, enforced a minimum window size, locked Gemini to the official endpoint, and fixed home setup routing.
- Faster live pipeline & Radix-Trie glossary: upgraded the glossary engine to a Radix-Trie for millisecond matching across tens of thousands of entries; streams recognized source text to the floating overlay immediately while filling in translated and glossary-adjusted text seamlessly.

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
