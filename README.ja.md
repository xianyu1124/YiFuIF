<p align="center"><img src="docs/assets/cat.svg" width="60" height="60" alt="译浮if"></p>

<h1 align="center">译浮if · Windows の二言語字幕</h1>

[简体中文](README.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)

**v0.14.0　·　Windows x64　·　Rust / WebView2 / Python**

動画や配信、通話の音声を、原文と訳文の二段字幕で表示。必要なモデルを取得すれば、オフラインでも使えます。

**[使い方](GUIDE.ja.md)**　·　[ソースからビルド](GUIDE.ja.md#build)　·　[困ったとき](GUIDE.ja.md#help)　·　[テスト結果](QA.md)

[![译浮if · Windows の二言語字幕](docs/assets/cover-ja.png)](GUIDE.ja.md)

## 使い始める

このリポジトリはソース版です。Windows x64 のビルド手順からアプリを作成できます。ポータブル版をお持ちの場合はすべて展開してください。

1. **アプリを開く**　すべて展開して YiFuIF.exe を起動します。ソース版は先にビルドしてください。
2. **言語を選ぶ**　音源と言語を選択します。内蔵の Tiny のまま、案内に沿って直訳モデルを取得します。
3. **字幕を表示**　翻訳を開始し、字幕ウィンドウを表示します。色と文字サイズは字幕スタイルで変更できます。

## 今回の更新

音声の区切りと配信形式を調整できます。Whisper、SimulStreaming、HF ASR は必要に応じて導入します。API キーの切り替え、使用量の確認、リアルタイム TXT と外部送信にも対応します。

| 目的から探す | 使い方 |
| --- | --- |
| [モデルと GPU](GUIDE.ja.md#models) | 日中・日英の双方向と英中に対応します。初回ダウンロード後はオフラインで利用でき、方向ごとに辞書を持てます。日中は OPUS-MT、M2M100、NLLB から選択できます。NLLB は非商用研究に限ります。 |
| [音源と区切り](GUIDE.ja.md#input) | 再生機器とマイクは個別に記憶します。ヘッドセットを替えたら一覧を更新してください。録音の処理にはローカルファイルを選び、PC 音声を取り込む際は許可を確認し不要な通知を切ってください。 |
| [字幕の見た目](GUIDE.ja.md#captions) | 1〜5 組の字幕をプレビューし、原文と訳文の書体、色、配置を別々に調整します。長文は折り返します。背景の不透明度を選び、画面やウィンドウの端にドラッグして吸着させます。 |
| [オンラインサービス](GUIDE.ja.md#online) | 「認識と GPU」で文字起こし、「翻訳サービス」でテキスト翻訳を設定します。公式サービスか HTTPS のベース URL を指定し、一覧からモデルを選ぶか ID を入力します。ローカルループバックは HTTP も使えます。 |
| [履歴と書き出し](GUIDE.ja.md#export) | 「履歴」の書き出しで原文、訳文、両方から選べます。編集には SRT、Web には VTT、テキストには TXT を使います。リアルタイム TXT は既存のファイルを上書きしません。 |
| [データとプライバシー](GUIDE.ja.md#privacy) | モデルの取得後はローカル認識と翻訳をオフラインで使えます。クラウド認識は音声を、翻訳は文章・指示・選択した文脈を送信します。紹介ページの例文にマイクは使いません。 |

## 画面とドキュメント

| 字幕の見た目 | 履歴と書き出し |
| --- | --- |
| ![字幕の見た目](docs/assets/style.png) | ![履歴と書き出し](docs/assets/logs.png) |

リポジトリを取得後、[製品紹介](docs/index.html) と [検索できるガイド](docs/guide.html) をローカルで開けます。GitHub 上では [テキスト版](GUIDE.ja.md) をご覧ください。

## 出典と謝辞

ベースプロジェクト [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964)　·　[Apache-2.0](LICENSE)　·　[MIT](engine/stream_translator_gpt/LICENSE)

[テスト結果](QA.md)　·　[セキュリティ](SECURITY.md)　·　[利用規約](TERMS.md)　·　[出典と謝辞](NOTICE.md)
