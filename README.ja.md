<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja-active.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if · YiFuIF" width="354"><br><strong>オープンソース・完全ローカルの Windows 向けリアルタイム対訳字幕アプリ</strong></h1>

<p align="center">クラウド課金なし、サブスクなし、重い Electron なし。ネイティブ <strong>Rust + WebView2</strong> で配信・会議・ゲーム・動画に超低遅延の二言語字幕を表示 — アプリ別音声キャプチャ、OBS 透過ブラウザーソース、Ollama ローカル LLM 翻訳、2 チャンネル同時通訳、ワンクリック AI 議事録を搭載。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.0/YiFuIF-0.5.0-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-ja.svg" width="140" alt="ダウンロード"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="GUIDE.ja.md#build"><img src="docs/assets/readme/build-ja.svg" width="140" alt="ビルド"></a>
  <a href="GUIDE.ja.md#help"><img src="docs/assets/readme/help-ja.svg" width="140" alt="よくある質問"></a>
</p>

<p align="center"><a href="docs/index.html?lang=ja"><img src="docs/assets/promo-cover.png" alt="译浮if リアルタイム二言語字幕プレビュー" width="920"></a></p>

## 比較一覧：なぜ YiFuIF を選ぶのか？

| 項目 | **YiFuIF (译浮if)** | 有料クラウド同時通訳ツール | Windows ライブ キャプション |
| --- | --- | --- | --- |
| **価格と上限** | **完全無料・オープンソース**（Apache-2.0）、時間無制限 | 月額課金または分単位の従量課金 | 無料（Win11 のみ） |
| **オフライン＆プライバシー** | **完全ローカル実行**（Faster-Whisper + オフライン直訳 / **Ollama ローカル LLM**） | 音声を外部サーバーへ送信・アカウント必須 | ローカル認識・オフライン翻訳は限定的 |
| **二言語オーバーレイ** | **ネイティブ GDI レイヤード窓**、二言語/原文のみ/訳文のみ切替、クリック透過、無音時自動フェード＆非表示 | 単言語または簡易 Web オーバーレイが多い | 単言語バー・デザイン自由度が低い |
| **アプリ別音声キャプチャ** | **対応**（Win10 2004+ / Win11 `PROCESS_LOOPBACK` — Chrome / PotPlayer / Zoom / Discord を分離取得） | 通知音や他アプリ音が混入しやすい | PC 全体の音声のみ |
| **OBS 透過ブラウザーソース** | **ローカル HTTP + SSE 内蔵**（`127.0.0.1:18765/overlay`）、カスタム CSS 対応 | 有料プランや外部ツールが必要 | 非対応 |
| **2 チャンネル同時通訳** | **対応** — PC/アプリ音声 + マイクを同時取得、`[相手]` / `[自分]` バッジ＆逆方向翻訳 | 法人向け会議ボットのみ | 非対応 |
| **用語集＆AI 要約** | **Radix-Trie 高速用語置換** + **タイムスタンプ付き AI 要約・議事録生成** | 簡易辞書または有料オプション | 非対応 |
| **設計とメモリ消費** | **ネイティブ Rust + WebView2**（ホスト ~35–60 MB、ネイティブタイトルバー＆ClearType メニュー） | Electron ベース（常時 250–500 MB+） | OS 組み込み機能 |

## 非 Electron（Rust + WebView2）にこだわる理由

多くの AI デスクトップアプリは Electron を採用し、起動直後から数百 MB のメモリを消費します。**YiFuIF** は軽快な **Rust Win32 ネイティブホスト** とシステム WebView2 を組み合わせています：

- **ちらつきのないネイティブ字幕ウィンドウ**：滑らかなモーション、画面端スナップ、クリック透過、10 秒無音フェード / 30 秒自動非表示に対応。
- **Windows に馴染む質感**：DWM テーマ連動タイトルバー、高 DPI アイコン、ClearType 右クリックメニュー、DPAPI アカウント暗号化。
- **30 秒の初回セットアップ**：初回起動時に CPU / GPU / VRAM を自動判定し、最適なローカル認識・翻訳構成を 3 ステップで設定できます。

## エディションとダウンロード · v0.5.0（Windows x64）

| エディション | ダウンロード | 同梱コンポーネント | おすすめの対象 |
| --- | --- | --- | --- |
| **Full 版** | [YiFuIF-0.5.0-full-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.0/YiFuIF-0.5.0-full-portable-windows-x64.zip) | YouTube ツール + NVIDIA CUDA ランタイム（cuBLAS 12） | すぐに使いたい NVIDIA GPU ユーザー |
| **Lite 版** | [YiFuIF-0.5.0-lite-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.0/YiFuIF-0.5.0-lite-portable-windows-x64.zip) | YouTube ツール（NVIDIA ランタイムなし・ローカル CUDA 検出／取込対応） | 軽量構成を好む CPU／既存 CUDA ユーザー |

> CPU と NVIDIA CUDA 12 GPU 高速化に対応しています。AMD Radeon / Intel GPU は自動検出の上で最適化された CPU INT8 で動作します（Vulkan / DirectML 計画はロードマップ参照）。

## ハードウェア別 処理時間・VRAM 目安

*CTranslate2 / Faster-Whisper（`beam=1`・自然区切り・約 8 秒発話）の参考値です。アプリ内の **「設定 → 性能と高速化 → 速度を計測」** で実機計測できます。*

| ハードウェア構成 | 推奨認識モデル | 精度 / バックエンド | 処理時間の目安 | 消費 VRAM / RAM 目安 | おすすめ用途 |
| --- | --- | --- | --- | --- | --- |
| **NVIDIA RTX 4060 (8 GB)** | **Large v3 Turbo** | CUDA FP16 | ~180–320 ms | ~2.6 GB VRAM | 高精度な多言語配信・VTuber・早口対談 |
| **NVIDIA RTX 3060 (8–12 GB)** | **Small** / **Large v3 Turbo** | CUDA FP16 / INT8 | ~160–420 ms | ~1.2–2.2 GB VRAM | 配信視聴・オンライン会議・ボイスチャット |
| **NVIDIA GTX 1660 / RTX 2060 (6 GB)** | **Small**（または Turbo INT8） | CUDA INT8/FP16 | ~220–480 ms | ~1.0–1.8 GB VRAM | 低 VRAM での日常的な二言語字幕 |
| **8 コア CPU（GPU なし）** | **Tiny** / **Base** / **Small** | CPU INT8 | ~260–850 ms | ~0.5–1.6 GB RAM | ノート PC・ビジネス会議・AMD/Intel GPU 環境 |

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> 30 秒で始める

1. **展開して起動**：ポータブル ZIP を書き込み可能なフォルダーへ展開し、**YiFuIF.exe** を起動します。
2. **初回ガイドで環境を自動設定**：検出されたハードウェアのおすすめ構成と用途（配信・会議・2 チャンネル通話など）を選ぶだけで完了します。
3. **字幕を表示（または OBS に貼り付け）**：「翻訳開始」で即座に二言語字幕を表示。OBS 配信では設定から「OBS 透過ブラウザーソース」を有効にし、`http://127.0.0.1:18765/overlay` を貼り付けます。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> v0.5.0 の主な更新

- **30 秒の初回ハードウェアガイド**：CPU・メモリ・GPU を自動検出し、最適なモデルと用途別プリセットを 3 ステップで適用（「設定 → 一般」からいつでも再表示可能）。
- **OBS 透過ブラウザーソース**：ローカル HTTP + SSE サーバー（`127.0.0.1:<ポート>/overlay`）を内蔵。透過背景・カスタム CSS 対応で OBS Studio にそのまま組み込めます。
- **アプリ別音声キャプチャ（Win10 2004+ / Win11）**：ネイティブ WASAPI `PROCESS_LOOPBACK` で指定アプリのみの音声を取得し、通知音の混入を防止（非対応環境は自動で PC 全体音声へフォールバック）。
- **Ollama ローカル LLM 翻訳＆文脈ウィンドウ**：API キー不要の専用 Ollama 翻訳モード、インストール済みモデルの自動取得、`<think>` タグ除去、直近文脈スライダーを追加。カスタム認識には SenseVoice / Whisper.cpp プリセットも追加。
- **2 チャンネル会話同時通訳**：PC/アプリ音声とマイクを同時取得し、`[相手]` / `[自分]` バッジと逆方向翻訳に対応。
- **ワンクリック AI 要約・議事録生成**：履歴タブから現在または過去のセッションをタイムスタンプ付き Markdown 要約に変換し、コピーまたは保存できます。
- **v0.4.1 の安定化とデザイン改善を同梱**：更新後の起動検証ハング修正、終了ダイアログ刷新、4 テーマ全体のネイティブ質感向上。

<p align="center">
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/changes-ja.svg" width="140" alt="更新履歴"></a>
</p>

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> ガイドと画面プレビュー

<p align="center">
  <a href="GUIDE.ja.md#models"><img src="docs/assets/readme/models-ja.svg" width="244" alt="モデルと GPU · オフラインと高速化"></a>
  <a href="GUIDE.ja.md#input"><img src="docs/assets/readme/input-ja.svg" width="244" alt="音源と区切り · 機器・配信・VAD"></a>
  <a href="GUIDE.ja.md#captions"><img src="docs/assets/readme/captions-ja.svg" width="244" alt="字幕スタイル · 書体・色・位置"></a>
  <a href="GUIDE.ja.md#online"><img src="docs/assets/readme/online-ja.svg" width="244" alt="オンライン設定 · API・キー・プロキシ"></a>
  <a href="GUIDE.ja.md#export"><img src="docs/assets/readme/export-ja.svg" width="244" alt="履歴と出力 · 時間軸と外部送信"></a>
  <a href="GUIDE.ja.md#privacy"><img src="docs/assets/readme/privacy-ja.svg" width="244" alt="データと保護 · セッション・保存・ログ"></a>
</p>

| 字幕スタイル | 履歴と書き出し |
| :---: | :---: |
| [![字幕スタイル](docs/assets/style-ja.png)](GUIDE.ja.md#captions) | [![履歴と出力](docs/assets/logs-ja.png)](GUIDE.ja.md#export) |

> ソース取得後はローカルで [製品紹介](docs/index.html?lang=ja) や [検索できるガイド](docs/guide.html?lang=ja) を開けます。詳細は [v0.5.0 アップグレード記録](docs/v0.5.0-upgrade-record.md) をご覧ください。

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> ライセンスと謝辞

本作の新規コードには **[Apache-2.0](LICENSES.md#apache)** を適用し、上流から移植したコードには元の **[MIT](LICENSES.md#mit)** ライセンスを保持しています。

| 分類 | 主なプロジェクト | 用途 |
| --- | --- | --- |
| **上流プロジェクト** | [stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964) · [stream-translator](https://github.com/fortypercnt/stream-translator) | 配信取得・VAD 区切り・文脈翻訳の基盤（MIT） |
| **認識・翻訳モデル** | [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper) · [CTranslate2](https://github.com/OpenNMT/CTranslate2) · [Silero VAD](https://github.com/snakers4/silero-vad) · [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT) · [Argos Translate](https://github.com/argosopentech/argospm-index) · [M2M100](https://huggingface.co/facebook/m2m100_418M) · [NLLB](https://huggingface.co/facebook/nllb-200-distilled-600M) · [Ollama](https://ollama.com/) | ローカル音声認識・VAD・オフライン翻訳・ローカル LLM 翻訳 |
| **デスクトップ・メディア** | [Wry](https://github.com/tauri-apps/wry) · WebView2 · [windows-sys](https://github.com/microsoft/windows-rs) · [yt-dlp](https://github.com/yt-dlp/yt-dlp) · [Deno](https://github.com/denoland/deno) · [FFmpeg](https://ffmpeg.org/) · NVIDIA cuBLAS | Rust / WebView2 / Python ホスト、WASAPI アプリ別キャプチャ、メディア処理、GPU 高速化 |

<p align="center">
  <a href="NOTICE.md#ja"><img src="docs/assets/readme/credits.svg" width="20" align="absmiddle" alt=""> <strong>謝辞とサードパーティ一覧</strong></a>　·　
  <a href="LICENSES.md"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>ライセンス</strong></a>　·　
  <a href="TERMS.md#ja"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>利用規約</strong></a>　·　
  <a href="SECURITY.md#ja"><img src="docs/assets/readme/secure.svg" width="20" align="absmiddle" alt=""> <strong>セキュリティ</strong></a>
</p>
