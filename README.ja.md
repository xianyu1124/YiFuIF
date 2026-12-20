<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja-active.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="354"><br><strong>二言語の同時字幕</strong></h1>

<p align="center">動画や配信の原文と訳文を上下に表示。モデルを取得するとオフラインでも使えます。</p>

<p align="center">
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="GUIDE.ja.md#build"><img src="docs/assets/readme/build-ja.svg" width="140" alt="ビルド"></a>
  <a href="GUIDE.ja.md#help"><img src="docs/assets/readme/help-ja.svg" width="140" alt="よくある質問"></a>
  <a href="QA.md"><img src="docs/assets/readme/qa-ja.svg" width="140" alt="テスト結果"></a>
</p>

<p align="center"><a href="GUIDE.ja.md#captions"><img src="docs/assets/cover-ja.png" alt="英語と日本語の字幕サンプル。字幕スタイルを開く" width="886"></a></p>

<p align="center"><strong>Windows x64</strong>　 ·　 v0.14.0</p>

## <img src="docs/assets/readme/start.svg" width="32" align="absmiddle" alt=""> **3 ステップで始める**

1. **アプリを起動**　ポータブル版をすべて展開し、**YiFuIF.exe** を起動します。ソースから作成する場合は上の「ビルド」を開きます。
2. **音源と言語を選択**　PC の音声と「英語 → 日本語」を選びます。内蔵の Tiny のまま直訳モデルを取得します。
3. **字幕を表示**　翻訳を開始して字幕ウィンドウを表示します。上にスクロールすると履歴へ、右クリックで最新へ戻ります。

## <img src="docs/assets/readme/nav.svg" width="32" align="absmiddle" alt=""> **機能から探す**

<p align="center">
  <a href="GUIDE.ja.md#models"><img src="docs/assets/readme/models-ja.svg" width="244" alt="モデルと GPU · オフラインと高速化"></a>
  <a href="GUIDE.ja.md#input"><img src="docs/assets/readme/input-ja.svg" width="244" alt="音源と区切り · 機器・配信・VAD"></a>
  <a href="GUIDE.ja.md#captions"><img src="docs/assets/readme/captions-ja.svg" width="244" alt="字幕スタイル · 書体・色・位置"></a>
  <a href="GUIDE.ja.md#online"><img src="docs/assets/readme/online-ja.svg" width="244" alt="オンライン設定 · API・キー・プロキシ"></a>
  <a href="GUIDE.ja.md#export"><img src="docs/assets/readme/export-ja.svg" width="244" alt="履歴と出力 · 時間軸と外部送信"></a>
  <a href="GUIDE.ja.md#privacy"><img src="docs/assets/readme/privacy-ja.svg" width="244" alt="データと保護 · セッション・保存・ログ"></a>
</p>

日中と日英の双方向、英語から中国語へのオフライン翻訳に対応します。用語集は方向ごとに保存します。日中では OPUS-MT、M2M100、NLLB を選択でき、NLLB は非商用研究に限ります。

## <img src="docs/assets/readme/spark.svg" width="32" align="absmiddle" alt=""> **今回の更新 · v0.14.0**

- **音声入力**　無音の長さと音声検出のしきい値を調整し、配信で利用できる音声形式を確認できます。
- **認識と翻訳**　Whisper、SimulStreaming、HF ASR を追加できます。API キーの切り替えや使用量の確認にも対応します。
- **出力と共有**　リアルタイムの TXT 保存と時刻付き SRT・VTT 出力に対応します。外部送信は既定でオフです。

## <img src="docs/assets/readme/screen.svg" width="32" align="absmiddle" alt=""> **字幕と履歴**

| 字幕スタイル | 履歴と出力 |
| :---: | :---: |
| [![字幕スタイル](docs/assets/style.png)](GUIDE.ja.md#captions) | [![履歴と出力](docs/assets/logs.png)](GUIDE.ja.md#export) |

字幕の書体、配色、配置をプレビューできます。訳文のみを表示しても、履歴には原文と時刻が残ります。クラウドや外部送信の利用前に送信先と許可をご確認ください。

ソースの取得後、[製品紹介](docs/index.html) と [検索できるガイド](docs/guide.html) をローカルで開けます。GitHub 上では「使い方」からご覧ください。

## <img src="docs/assets/readme/credits.svg" width="32" align="absmiddle" alt=""> **ライセンスと謝辞**

ベースプロジェクト [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964)

Rust / WebView2 / Python

[Apache-2.0](LICENSE)　·　[MIT](engine/stream_translator_gpt/LICENSE)

<p align="center">
  <a href="TERMS.md"><img src="docs/assets/readme/agreement.svg" width="22" align="absmiddle" alt=""> <strong>利用規約</strong></a>
  <a href="SECURITY.md"><img src="docs/assets/readme/secure.svg" width="22" align="absmiddle" alt=""> <strong>セキュリティ</strong></a>
  <a href="NOTICE.md"><img src="docs/assets/readme/credits.svg" width="22" align="absmiddle" alt=""> <strong>謝辞</strong></a>
</p>
