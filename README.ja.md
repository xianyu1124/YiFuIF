<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja-active.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="354"><br><strong>リアルタイム対訳字幕</strong></h1>

<p align="center">配信や講義を見ながら、原文と訳文を上下に並べて読めます。必要なモデルをダウンロードすれば、オフラインでも使えます。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.3.3/YiFuIF-0.3.3-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-ja.svg" width="140" alt="ダウンロード"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="GUIDE.ja.md#build"><img src="docs/assets/readme/build-ja.svg" width="140" alt="ビルド"></a>
  <a href="GUIDE.ja.md#help"><img src="docs/assets/readme/help-ja.svg" width="140" alt="よくある質問"></a>
</p>

<p align="center"><a href="GUIDE.ja.md#captions"><img src="docs/assets/cover-ja.png" alt="英語と日本語の字幕サンプル。字幕スタイルを開く" width="886"></a></p>

<p align="center"><strong>Windows x64</strong>　 ·　 v0.3.3</p>

<p align="center"><a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.3.3/YiFuIF-0.3.3-full-portable-windows-x64.zip"><strong>Full 版 · NVIDIA ランタイム同梱</strong></a>　 ·　 <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v0.3.3/YiFuIF-0.3.3-lite-portable-windows-x64.zip"><strong>Lite 版 · NVIDIA ランタイムなし</strong></a></p>

<p align="center">両エディションとも YouTube 用ツールを同梱し、CPU と NVIDIA GPU に対応します。AMD GPU による高速化には現在対応していません。</p>

**v0.1.0 をお使いの方へ**　[今回は手動で更新してください](GUIDE.ja.md#updates)。次回からは「設定 → ソフトウェア更新」で更新できます。

## <img src="docs/assets/readme/start.svg" width="32" align="absmiddle" alt=""> **3 ステップで始める**

1. **アプリを起動する**　ポータブル版の ZIP を書き込み可能なフォルダーに展開し、**YiFuIF.exe** を起動します。ソースからビルドする場合は上の「ビルド」をご覧ください。
2. **音声と言語を選ぶ**　PC で再生中の音声を入力に選び、翻訳方向を「英語 → 日本語」にします。音声認識には付属の Tiny を使い、案内に従って英日翻訳モデルをダウンロードします。
3. **字幕を表示する**　翻訳を開始し、字幕ウィンドウを開きます。上にスクロールして履歴を確認し、右クリックから「最新の字幕に戻る」を選択します。

## <img src="docs/assets/readme/nav.svg" width="32" align="absmiddle" alt=""> **機能から探す**

<p align="center">
  <a href="GUIDE.ja.md#models"><img src="docs/assets/readme/models-ja.svg" width="244" alt="モデルと GPU · オフラインと高速化"></a>
  <a href="GUIDE.ja.md#input"><img src="docs/assets/readme/input-ja.svg" width="244" alt="音源と区切り · 機器・配信・VAD"></a>
  <a href="GUIDE.ja.md#captions"><img src="docs/assets/readme/captions-ja.svg" width="244" alt="字幕スタイル · 書体・色・位置"></a>
  <a href="GUIDE.ja.md#online"><img src="docs/assets/readme/online-ja.svg" width="244" alt="オンライン設定 · API・キー・プロキシ"></a>
  <a href="GUIDE.ja.md#export"><img src="docs/assets/readme/export-ja.svg" width="244" alt="履歴と出力 · 時間軸と外部送信"></a>
  <a href="GUIDE.ja.md#privacy"><img src="docs/assets/readme/privacy-ja.svg" width="244" alt="データと保護 · セッション・保存・ログ"></a>
</p>

日本語と中国語、日本語と英語は、どちらの方向にもオフラインで直接翻訳できます。英語から中国語への翻訳にも対応しています。用語集は翻訳方向ごとに保存されます。日中翻訳では OPUS-MT、M2M100、NLLB を選べます。NLLB は非商用の研究目的に限り利用できます。

## <img src="docs/assets/readme/spark.svg" width="32" align="absmiddle" alt=""> **主な変更点 · v0.3.3**

- ベース URL 管理とパラメーター自動互換：よく使うサービスのプリセット・独自 URL 管理と末尾パス自動整形を追加。非対応パラメーターの HTTP 400 を自動フォールバックし、Google AI Studio のキー無効・地域制限・システム指示非対応を的確に判別します。
- 字幕ウィンドウと右クリックメニューを刷新：10 秒無出力で全体の不透明度を 60% に下げ、30 秒で自動非表示・新規出力で再表示します。トレイと字幕の右クリックメニューを主画面統一の 2 倍スーパーサンプリング描画へ刷新し、残像を解消しました。
- サイトログインと配信設定の最適化：ログイン済みブラウザーから Cookie を自動取得して暗号化保存し、通知音を拾わず配信 URL から直接字幕化できます。yt-dlp と YouTube コンポーネントのカードも統合し、見やすく整理しました。
- モデル管理・外部バックアップ・更新画面を改善：モデル一覧は既定で 3 件に折りたたみ、評価と説明を高視認性の「?」ポップオーバーへ集約。アプリ外ディレクトリへの自動バックアップと更新前の自動スナップショットを既定で有効化し、更新・ロールバック画面をコンパクト化しました。
- エラー通知と用語集の強化：赤字エラー通知に手動クローズと 10 秒自動消去を追加。オンライン・オフラインの両方で原文を変えずに訳文の後置置換に対応し、自己包含の重複展開を防止します。

<p align="center">
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/changes-ja.svg" width="140" alt="更新履歴"></a>
</p>


## <img src="docs/assets/readme/screen.svg" width="32" align="absmiddle" alt=""> **字幕と履歴**

| 字幕スタイル | 履歴と出力 |
| :---: | :---: |
| [![字幕スタイル](docs/assets/style-ja.png)](GUIDE.ja.md#captions) | [![履歴と出力](docs/assets/logs-ja.png)](GUIDE.ja.md#export) |

左端の数値は字幕の処理時間です。訳文のみを表示しても、履歴には原文、訳文、時刻が残ります。クラウドサービスやチャット転送を使う前に、送信先と共有の可否を確認してください。

ソースの取得後、[製品紹介](docs/index.html) と [検索できるガイド](docs/guide.html) をローカルで開けます。GitHub 上では「使い方」からご覧ください。

## <img src="docs/assets/readme/credits.svg" width="32" align="absmiddle" alt=""> **ライセンスと謝辞**

ベースプロジェクト [ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964)

Rust / WebView2 / Python

[Apache-2.0](LICENSES.md#apache)　·　[MIT](LICENSES.md#mit)

<p align="center">
  <a href="TERMS.md#ja"><img src="docs/assets/readme/agreement.svg" width="22" align="absmiddle" alt=""> <strong>利用規約</strong></a>
  <a href="SECURITY.md#ja"><img src="docs/assets/readme/secure.svg" width="22" align="absmiddle" alt=""> <strong>セキュリティ</strong></a>
  <a href="NOTICE.md#ja"><img src="docs/assets/readme/credits.svg" width="22" align="absmiddle" alt=""> <strong>謝辞</strong></a>
</p>
