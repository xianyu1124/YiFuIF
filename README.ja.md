<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja-active.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if · YiFuIF" width="354"><br><strong>オープンソース・完全ローカルの Windows 向けリアルタイム対訳字幕アプリ</strong></h1>

<p align="center">Windows でライブ配信や会議、動画に二言語字幕を重ねて表示。アプリごとの音声取得、ローカルでの音声認識と翻訳、OBS への字幕出力に対応しています。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.1/YiFuIF-0.5.1-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-ja.svg" width="140" alt="ダウンロード"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="GUIDE.ja.md#build"><img src="docs/assets/readme/build-ja.svg" width="140" alt="ビルド"></a>
  <a href="GUIDE.ja.md#help"><img src="docs/assets/readme/help-ja.svg" width="140" alt="よくある質問"></a>
</p>

## 译浮if 1.0.0 大型アップデート予告

配信や会議、語学学習に合わせて音声認識と翻訳のモデルをセットで保存。プランを選ぶだけで両方を切り替えられます。

> **1.0.0 正式版に向けてテストと調整を進めています。画面構成や操作方法が大きく変わる可能性があります。今回はソースコードのみの公開で、アプリの更新は配信しません。**
>
> [1.0.0 のソースコード](https://github.com/xianyu1124/YiFuIF/tree/release/v1.0.0) · [現行の安定版 v0.5.1](https://github.com/xianyu1124/YiFuIF/releases/tag/v0.5.1)

<p align="center"><a href="docs/assets/promo-cover.png"><img src="docs/assets/promo-cover.png" alt="译浮if 1.0.0 のプレビュー画面。左に二言語字幕、右に音声認識と翻訳のプランを表示" width="920"></a></p>

## 比較一覧：なぜ YiFuIF を選ぶのか？

| 項目 | **YiFuIF (译浮if)** | 有料クラウド同時通訳ツール | Windows ライブ キャプション |
| --- | --- | --- | --- |
| **価格と上限** | **完全無料・オープンソース**（Apache-2.0）、時間無制限 | 月額課金または分単位の従量課金 | 無料（Win11 のみ） |
| **オフライン＆プライバシー** | **完全ローカル実行**（Faster-Whisper + オフライン直訳 / **Ollama ローカル LLM**） | 音声を外部サーバーへ送信・アカウント必須 | ローカル認識・オフライン翻訳は限定的 |
| **二言語オーバーレイ** | **ネイティブ GDI レイヤード窓**、二言語/原文のみ/訳文のみ切替、クリック透過、無音時自動フェード＆非表示 | 単言語または簡易 Web オーバーレイが多い | 単言語バー・デザイン自由度が低い |
| **アプリ別音声キャプチャ** | **対応**（Win10 Build 20348+ / Win11 `PROCESS_LOOPBACK` — Chrome / PotPlayer / Zoom / Discord を分離取得） | 通知音や他アプリ音が混入しやすい | PC 全体の音声のみ |
| **OBS 透過ブラウザーソース** | **ローカル HTTP + SSE 内蔵**（`127.0.0.1:18765/overlay`）、カスタム CSS 対応 | 有料プランや外部ツールが必要 | 非対応 |
| **2 チャンネル同時通訳** | **対応** — PC/アプリ音声 + マイクを同時取得、`[相手]` / `[自分]` バッジ＆逆方向翻訳 | 法人向け会議ボットのみ | 非対応 |
| **用語集＆AI 要約** | **Radix-Trie 高速用語置換** + **タイムスタンプ付き AI 要約・議事録生成** | 簡易辞書または有料オプション | 非対応 |
| **設計とメモリ消費** | **ネイティブ Rust + WebView2**（ホスト ~35–60 MB、ネイティブタイトルバー＆ClearType メニュー） | Electron ベース（常時 250–500 MB+） | OS 組み込み機能 |

## 非 Electron（Rust + WebView2）にこだわる理由

多くの AI デスクトップアプリは Electron を採用し、起動直後から数百 MB のメモリを消費します。**YiFuIF** は軽快な **Rust Win32 ネイティブホスト** とシステム WebView2 を組み合わせています：

- **ちらつきのないネイティブ字幕ウィンドウ**：滑らかなモーション、画面端スナップ、クリック透過、10 秒無音フェード / 30 秒自動非表示に対応。
- **Windows に馴染む質感**：DWM テーマ連動タイトルバー、高 DPI アイコン、ClearType 右クリックメニュー、DPAPI アカウント暗号化。
- **30 秒の初回セットアップ**：初回起動時に CPU / GPU / VRAM を自動判定し、最適なローカル認識・翻訳構成を 3 ステップで設定できます。

## エディションとダウンロード · v0.5.1（Windows x64）

| エディション | ダウンロード | 同梱コンポーネント | おすすめの対象 |
| --- | --- | --- | --- |
| **Full 版** | [YiFuIF-0.5.1-full-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.1/YiFuIF-0.5.1-full-portable-windows-x64.zip) | YouTube ツール + NVIDIA CUDA ランタイム（cuBLAS 12） | すぐに使いたい NVIDIA GPU ユーザー |
| **Lite 版** | [YiFuIF-0.5.1-lite-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.5.1/YiFuIF-0.5.1-lite-portable-windows-x64.zip) | YouTube ツール（NVIDIA ランタイムなし・ローカル CUDA 検出／取込対応） | 軽量構成を好む CPU／既存 CUDA ユーザー |

> ローカル音声認識は CPU と NVIDIA CUDA 12 に対応します。どちらの版でも AMD ROCm と Vulkan を必要に応じて追加できます。Radeon 610M は本アプリの ROCm コンポーネントに対応していません。Vulkan を試す場合は設定画面で CPU と速度を比較してください。更新は「設定 → ソフトウェア更新」から行えます。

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

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> v0.5.1 の主な更新

- **配信開始と遅延の軽減**　ライブ音声への接続と音声認識モデルの読み込みを並行して行い、起動時の進み具合を段階ごとに表示します。音声のみの HLS 配信では、通信の停滞後に読み込みを速めて遅れを抑えます。
- **日本語字幕**　高負荷で一時停止した原文プレビューを自動で再試行します。発話の区切り方を見直し、日本語の短い音やオフライン翻訳の中国語が繰り返される現象を軽減しました。
- **配信の要約**　ライブ配信、VTuber、アニメ、ゲーム実況の要約に対応しました。テーマや用語を指定でき、タイムスタンプも付きます。ローカルの Ollama で日本語のゲーム実況を中国語に要約する際、根拠が不十分な記述を検出すると確認用の原文を表示します。
- **GPU による高速化**　AMD ROCm と Vulkan の音声認識コンポーネントを必要に応じて追加できます。機器を検出して試運転し、非対応の場合は CPU に切り替えます。どちらの配布版にも同梱されません。
- **ローカルモデル**　モデル管理で音声認識用と翻訳用のモデル数を別々に表示します。保存先を変更した Ollama のモデルも検索できます。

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

> ソース取得後はローカルで [製品紹介](docs/index.html?lang=ja) や [検索できるガイド](docs/guide.html?lang=ja) を開けます。

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> ライセンスと謝辞

本作の新規コードには **[Apache-2.0](LICENSES.md#apache)** を適用し、上流から移植したコードには元の **[MIT](LICENSES.md#mit)** ライセンスを保持しています。

| 分類 | 主なプロジェクト | 用途 |
| --- | --- | --- |
| **上流プロジェクト** | [stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/826217934b98ebccebd187dd62bf5958a6501c7a) · [stream-translator](https://github.com/fortypercnt/stream-translator) | 配信取得・VAD 区切り・文脈翻訳の基盤（MIT） |
| **認識・翻訳モデル** | [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper) · [CTranslate2](https://github.com/OpenNMT/CTranslate2) · [Silero VAD](https://github.com/snakers4/silero-vad) · [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT) · [Argos Translate](https://github.com/argosopentech/argospm-index) · [M2M100](https://huggingface.co/facebook/m2m100_418M) · [NLLB](https://huggingface.co/facebook/nllb-200-distilled-600M) · [Ollama](https://ollama.com/) | ローカル音声認識・VAD・オフライン翻訳・ローカル LLM 翻訳 |
| **デスクトップ・メディア** | [Wry](https://github.com/tauri-apps/wry) · WebView2 · [windows-sys](https://github.com/microsoft/windows-rs) · [yt-dlp](https://github.com/yt-dlp/yt-dlp) · [Deno](https://github.com/denoland/deno) · [FFmpeg](https://ffmpeg.org/) · NVIDIA cuBLAS | Rust / WebView2 / Python ホスト、WASAPI アプリ別キャプチャ、メディア処理、GPU 高速化 |

<p align="center">
  <a href="NOTICE.md#ja"><img src="docs/assets/readme/credits.svg" width="20" align="absmiddle" alt=""> <strong>謝辞とサードパーティ一覧</strong></a>　·　
  <a href="LICENSES.md"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>ライセンス</strong></a>　·　
  <a href="TERMS.md#ja"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>利用規約</strong></a>　·　
  <a href="SECURITY.md#ja"><img src="docs/assets/readme/secure.svg" width="20" align="absmiddle" alt=""> <strong>セキュリティ</strong></a>
</p>
