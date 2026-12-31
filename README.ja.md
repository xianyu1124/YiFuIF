<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja-active.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if · YiFuIF" width="354"><br><strong>Windows 向けリアルタイム二言語字幕</strong></h1>

<p align="center">配信、会議、ローカル動画の原文を先に表示し、後から訳文を追加します。ブラウザーのタブを一つだけ選び、デスクトップや OBS に字幕を表示できます。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-ja.svg" width="140" alt="ダウンロード"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="GUIDE.ja.md#build"><img src="docs/assets/readme/build-ja.svg" width="140" alt="ビルド"></a>
  <a href="GUIDE.ja.md#help"><img src="docs/assets/readme/help-ja.svg" width="140" alt="よくある質問"></a>
</p>

**[译浮if 1.0 正式版 · Windows x64](https://github.com/xianyu1124/YiFuIF/releases/tag/v1.0.0)**　·　[1.0 の新機能](CHANGELOG.ja.md)

<p align="center"><a href="docs/assets/v1-ja.png"><img src="docs/assets/v1-ja.png" alt="译浮if 1.0 のリアルタイム翻訳画面と二言語字幕のプレビュー" width="920"></a></p>

## エディションとダウンロード · v1.0.0（Windows x64）

| エディション | ダウンロード | 同梱コンポーネント | おすすめの対象 |
| --- | --- | --- | --- |
| **Full 版** | [YiFuIF-1.0.0-full-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip) | YouTube ツール + NVIDIA CUDA ランタイム（cuBLAS 12） | すぐに使いたい NVIDIA GPU ユーザー |
| **Lite 版** | [YiFuIF-1.0.0-lite-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-x64.zip) | YouTube ツール（NVIDIA ランタイムなし・ローカル CUDA 検出／取込対応） | 軽量構成を好む CPU／既存 CUDA ユーザー |

> ローカル音声認識は CPU と NVIDIA CUDA 12 に対応します。どちらの版でも AMD ROCm と Vulkan を必要に応じて追加できます。Radeon 610M は本アプリの ROCm コンポーネントに対応していません。Vulkan を試す場合は設定画面で CPU と速度を比較してください。更新は「設定 → ソフトウェア更新」から行えます。

> 更新前にバックアップを取ってください。0.5.1、Beta 2、Beta 3 は「設定 → ソフトウェア更新」から設定やモデルを引き継げます。Beta 1 は手動でダウンロードしてください。

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> 使い始める

1. 書き込み可能な場所へすべて展開し、YiFuIF.exe を起動します。engine、runtime、models を同じ階層に残してください。ソース版は末尾の手順でビルドします。
2. PC 音声と言語の組み合わせを選び、まずは内蔵の Tiny を使います。ローカルの翻訳モデルまたは設定済みのサービスを選び、必要なモデルをダウンロードします。原文のみの場合は文字起こしを選択します。
3. 利用許可のある会話を再生し、翻訳を開始して字幕ウィンドウを表示します。字幕が出たらトレイに最小化できます。設定の検索は Ctrl + K です。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> 1.0 正式版の主な更新

- PC 音声からブラウザーのタブを一つ選べます。共有時にタブの音声を有効にし、共有ページは開いたままにしてください。
- 認識と翻訳のモデルをセットで切り替えられます。複数組の字幕やアニメーションを確認し、無音時の減光と非表示までの時間を設定できます。
- 原音再生を有効にすると、字幕履歴から一文ずつ聞き直して修正、再翻訳できます。辞書で文脈に応じてふりがなやローマ字も修正できます。録音前に許可を得てください。
- VTuber 配信、アニメ字幕、配信の要約向けの Skill を搭載しました。指示に対応するモデルでは自作の Skill もドラッグして使えます。
- 歌詞の一部から曲を検索し、時刻付き歌詞に合わせて表示を自動補正します。初期設定では 0.5 秒早く表示します。オンライン検索では短いフレーズを送信します。対訳の有無は取得先によります。

## 音源の選び方

| 音源 | 用途 | 操作 |
| --- | --- | --- |
| ブラウザーのタブ | 配信、講義 | 対象のタブを音声付きで共有 |
| アプリ単位 | プレーヤー、会議 | PC 音声で対象プロセスを選択 |
| PC 音声とマイク | 双方向の会話 | 両方の入力レベルを確認 |
| ローカルファイル | 録画、聞き取り練習 | 音声または動画ファイルを選択 |

音声認識と翻訳はローカルでも動作します。オンラインサービス利用時は送信内容をご確認ください。 オンライン歌詞検索では短い文字列、音声による楽曲認識では短い音声を送信します。いずれも録音の保存は不要です。録音は字幕フォルダーに保存されます。共有前に個人情報をご確認ください。

字幕スタイルで表示組数、動き、文字サイズ、色を調整できます。初期設定では出力がないと 30 秒で不透明度が 50% になり、60 秒で非表示になります。次の字幕で再表示されます。各タイマーは変更・無効化できます。歌詞の検索・同期中は表示を維持します。

## ハードウェア別 処理時間・VRAM 目安

*CTranslate2 / Faster-Whisper（`beam=1`・自然区切り・約 8 秒発話）の参考値です。アプリ内の **「設定 → 性能と高速化 → 速度を計測」** で実機計測できます。*

| ハードウェア構成 | 推奨認識モデル | 精度 / バックエンド | 処理時間の目安 | 消費 VRAM / RAM 目安 | おすすめ用途 |
| --- | --- | --- | --- | --- | --- |
| **NVIDIA RTX 4060 (8 GB)** | **Large v3 Turbo** | CUDA FP16 | ~180–320 ms | ~2.6 GB VRAM | 高精度な多言語配信・VTuber・早口対談 |
| **NVIDIA RTX 3060 (8–12 GB)** | **Small** / **Large v3 Turbo** | CUDA FP16 / INT8 | ~160–420 ms | ~1.2–2.2 GB VRAM | 配信視聴・オンライン会議・ボイスチャット |
| **NVIDIA GTX 1660 / RTX 2060 (6 GB)** | **Small**（または Turbo INT8） | CUDA INT8/FP16 | ~220–480 ms | ~1.0–1.8 GB VRAM | 低 VRAM での日常的な二言語字幕 |
| **8 コア CPU（GPU なし）** | **Tiny** / **Base** / **Small** | CPU INT8 | ~260–850 ms | ~0.5–1.6 GB RAM | ノート PC・ビジネス会議・AMD/Intel GPU 環境 |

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
