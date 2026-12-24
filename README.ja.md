<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja-active.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="354"><br><strong>Windows 向けリアルタイム対訳字幕</strong></h1>

<p align="center">配信・会議・動画視聴向けの軽量デスクトップ字幕アプリ。オフライン音声認識＆翻訳、4 種類のテーマ、履歴検索、タイムコード付き字幕書き出しに対応します。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.4.0/YiFuIF-0.4.0-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-ja.svg" width="140" alt="ダウンロード"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="GUIDE.ja.md#build"><img src="docs/assets/readme/build-ja.svg" width="140" alt="ビルド"></a>
  <a href="GUIDE.ja.md#help"><img src="docs/assets/readme/help-ja.svg" width="140" alt="よくある質問"></a>
</p>

<p align="center"><a href="GUIDE.ja.md#captions"><img src="docs/assets/cover-ja.png" alt="英語と日本語の字幕サンプル。字幕スタイルを開く" width="886"></a></p>

## エディションとダウンロード · v0.4.0（Windows x64）

| エディション | ダウンロード | 同梱コンポーネント | おすすめの対象 |
| --- | --- | --- | --- |
| **Full 版** | [YiFuIF-0.4.0-full-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.4.0/YiFuIF-0.4.0-full-portable-windows-x64.zip) | YouTube ツール + NVIDIA CUDA ランタイム（cuBLAS 12） | すぐに使いたい NVIDIA GPU ユーザー |
| **Lite 版** | [YiFuIF-0.4.0-lite-portable-windows-x64.zip](https://github.com/xianyu1124/YiFuIF/releases/download/v0.4.0/YiFuIF-0.4.0-lite-portable-windows-x64.zip) | YouTube ツール（NVIDIA ランタイムなし・ローカル CUDA 検出／取込対応） | 軽量構成を好む CPU／既存 CUDA ユーザー |

> CPU と NVIDIA GPU に対応しています（AMD GPU 高速化には現在未対応）。v0.2.0 以降は「設定 → ソフトウェア更新」から自動バックアップ付きで更新できます。v0.1.0 からの更新は[手動インストール](GUIDE.ja.md#updates)をご利用ください。

## 主な機能

| カテゴリ | 内容 |
| --- | --- |
| **マルチ音源＆低遅延認識** | PC 音声・マイク・ローカルファイル・YouTube 配信に対応。Faster-Whisper ローカル認識やオンライン／カスタム API を選べ、言語別の認識パラメーター保存にも対応。 |
| **オフライン直訳＆高速用語集** | 日中・日英の双方向＆英→中のオフライン直訳（OPUS-MT / M2M100 / 非商用 NLLB）に加え Gemini・OpenAI・カスタム API に対応。Radix-Trie 用語集が訳文をミリ秒単位で自動置換。 |
| **字幕窓カスタマイズ＆ 4 テーマ** | スカイブルー／フォレスト／サンセット／ダークの 4 テーマを搭載。二言語・原文のみ・訳文のみの単一ボタン循環切替、滑らかなモーション、無音時自動フェード＆非表示、クリック透過、ClearType 右クリックメニューに対応。 |
| **履歴・書き出し・通知** | ホイールでの履歴遡り、SRT / Markdown 自動保存、SRT / VTT / TXT 書き出し、Discord / Telegram / CQHTTP 転送、アプリ外ディレクトリへの自動バックアップを搭載。 |

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> 3 ステップで始める

1. **展開して起動**：ポータブル ZIP を書き込み可能なフォルダーへ展開し、**YiFuIF.exe** を起動します。
2. **音源と言語を選択**：「リアルタイム翻訳」で「PC の音声」と翻訳方向（例：英語 → 日本語）を選び、案内に従ってモデル取得または API 設定を行います。
3. **字幕ウィンドウを表示**：「翻訳開始」から「字幕を表示」をオンに。上スクロールで履歴を確認し、右クリックから最前面固定・クリック透過・最新へ戻る操作が可能です。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> v0.4.0 の主な更新

- **4 種類の高コントラストテーマ＆起動白画面の解消**：4 テーマと Windows タイトルバー／ClearType 右クリックメニューを連動。全アイコンを高精細化し、起動時の白画面を解消して進捗バー付き起動アニメーションを実装。
- **スライダー＆枠内あいまい検索ドロップダウン**：数値設定を滑らかなグラデーションスライダーへ刷新。ドロップダウンは枠内直接入力検索＆カスタム接続先フォールバックに対応し、二重矢印・白枠重なり・クリック固まりを解消。
- **字幕スタイル再設計・単一ボタン 3 モード切替・モーション修正**：字幕スタイルを 2 カード構成へ整理し、「二言語表示 → 原文のみ → 訳文のみ」を 1 ボタンで循環切替。モーション速度調整とプレビュー再生ボタン追加に加え、字幕窓で初回しか動かない不具合を修正。
- **設定画面統合＆高速化**：モデル管理・音声と区切り・YouTube とログイン（実機スクリーンショット付き Cookie 手順）・速度テストを整理。Radix-Trie 用語集と原文優先のリアルタイム字幕出力で応答速度を大幅に向上。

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

> ソース取得後はローカルで [製品紹介](docs/index.html) や [検索できるガイド](docs/guide.html) を開けます。

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> ライセンスと謝辞

本作の新規コードには **[Apache-2.0](LICENSES.md#apache)** を適用し、上流から移植したコードには元の **[MIT](LICENSES.md#mit)** ライセンスを保持しています。各モデル・ランタイム・ライブラリには個別の利用条件が適用されます。

| 分類 | 主なプロジェクト | 用途 |
| --- | --- | --- |
| **上流プロジェクト** | [stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964) · [stream-translator](https://github.com/fortypercnt/stream-translator) | 配信取得・VAD 区切り・文脈翻訳の基盤（MIT） |
| **認識・翻訳モデル** | [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper) · [CTranslate2](https://github.com/OpenNMT/CTranslate2) · [Silero VAD](https://github.com/snakers4/silero-vad) · [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT) · [Argos Translate](https://github.com/argosopentech/argospm-index) · [M2M100](https://huggingface.co/facebook/m2m100_418M) · [NLLB](https://huggingface.co/facebook/nllb-200-distilled-600M) | ローカル音声認識・音声区間検出・オフライン翻訳モデル |
| **デスクトップ・メディア** | [Wry](https://github.com/tauri-apps/wry) · WebView2 · [windows-sys](https://github.com/microsoft/windows-rs) · [yt-dlp](https://github.com/yt-dlp/yt-dlp) · [Deno](https://github.com/denoland/deno) · [FFmpeg](https://ffmpeg.org/) · NVIDIA cuBLAS | Rust / WebView2 / Python ホスト、メディア処理、GPU 高速化 |

<p align="center">
  <a href="NOTICE.md#ja"><img src="docs/assets/readme/credits.svg" width="20" align="absmiddle" alt=""> <strong>謝辞とサードパーティ一覧</strong></a>　·　
  <a href="LICENSES.md"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>ライセンス</strong></a>　·　
  <a href="TERMS.md#ja"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>利用規約</strong></a>　·　
  <a href="SECURITY.md#ja"><img src="docs/assets/readme/secure.svg" width="20" align="absmiddle" alt=""> <strong>セキュリティ</strong></a>
</p>
