<p align="center">
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/lang-ja-active.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>使い方ガイド</strong></h1>

<p align="center">
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/changes-ja.svg" width="140" alt="更新履歴"></a>
  <a href="#build"><img src="docs/assets/readme/build-ja.svg" width="140" alt="ビルド"></a>
  <a href="#help"><img src="docs/assets/readme/help-ja.svg" width="140" alt="よくある質問"></a>
</p>

<p align="center">
  <a href="#models"><img src="docs/assets/readme/models-ja.svg" width="244" alt="モデルと GPU"></a>
  <a href="#input"><img src="docs/assets/readme/input-ja.svg" width="244" alt="音源と区切り"></a>
  <a href="#captions"><img src="docs/assets/readme/captions-ja.svg" width="244" alt="字幕の見た目"></a>
  <a href="#online"><img src="docs/assets/readme/online-ja.svg" width="244" alt="オンラインサービス"></a>
  <a href="#export"><img src="docs/assets/readme/export-ja.svg" width="244" alt="履歴と書き出し"></a>
  <a href="#privacy"><img src="docs/assets/readme/privacy-ja.svg" width="244" alt="データとプライバシー"></a>
</p>

<p align="center"><strong>Windows x64　·　v0.1.0</strong></p>

<a id="quick"></a>

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> **最初の字幕を表示する**

### ポータブル版から起動

書き込み可能な場所へすべて展開し、YiFuIF.exe を起動します。engine、runtime、models を同じ階層に残してください。ソース版は末尾の手順でビルドします。

### 音源と言語を選択

メイン画面で PC の音声と「英語 → 日本語」を選び、内蔵の Tiny のまま直訳モデルをダウンロードします。文字起こしのみの場合は翻訳をオフにします。

### 字幕を表示

利用許可のある会話を再生し、翻訳を開始して字幕ウィンドウを表示します。字幕が出たらトレイに最小化できます。設定の検索は Ctrl + K です。

<a id="models"></a>

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **モデルと GPU**

### 認識と翻訳を個別に設定

「認識と GPU」で音声から文字へ、「翻訳サービス」で文字から訳文へ変換します。標準の Faster-Whisper Tiny は CPU で動きます。推奨設定を適用し、必要に応じて Base や Small を計測します。

### オフラインの言語ペア

日中・日英の双方向と英中に対応します。初回ダウンロード後はオフラインで利用でき、方向ごとに辞書を持てます。日中は OPUS-MT、M2M100、NLLB から選択できます。NLLB は非商用研究に限ります。

### NVIDIA で高速化

環境チェックを実行し、必要ならドライバーを更新するか、アプリ内に cuBLAS を導入します。約 564 MB のダウンロードに 1.5 GB の空きを推奨します。対応 GPU がなければ CPU を選びます。

### オプションの認識エンジン

Whisper、SimulStreaming、HF ASR は約 233 MB の CPU 拡張を共有します。モデルは別途取得します。モデルを選んで拡張を導入し、試用版からの更新時は再導入してください。HF は互換性のある公開 safetensors 重みのみ対応です。

<a id="input"></a>

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> **音源と区切り**

### PC・マイク・ファイル

再生機器とマイクは個別に記憶します。ヘッドセットを替えたら一覧を更新してください。録音の処理にはローカルファイルを選び、PC 音声を取り込む際は許可を確認し不要な通知を切ってください。

### 配信リンクと形式

許可された URL をホームに入力し、音声設定で配信形式を取得します。既定値は ba/wa* です。yt-dlp の形式コードも使えます。HLS 間隔を 0 にすると更新制限を解除します。

### 遅延と文の切れ目

まず自然な区切りを試します。待ち時間を減らすには短文、文が切れる場合は長文を選びます。カスタムでは連続無音から調整し、最短 ≤ 目標 ≤ 最長を保ちます。録音間隔を短くすると CPU 負荷が増えます。

<a id="captions"></a>

## <img src="docs/assets/readme/screen.svg" width="30" align="absmiddle" alt=""> **字幕の見た目**

### 位置・色・行数

1〜5 組の字幕をプレビューし、原文と訳文の書体、色、配置を別々に調整します。長文は折り返します。背景の不透明度を選び、画面やウィンドウの端にドラッグして吸着させます。

### クリックできないとき

トレイの猫を右クリックしてクリック透過を解除すると、再び移動や履歴の確認ができます。上にスクロールして履歴へ、右クリックで最新へ戻ります。訳文のみの表示でも二言語の記録は残ります。

### ミリ秒表示の意味

左端の数値は、各発話の最後の音声フレームを受け取ってから字幕を生成するまでの時間です。処理待ちと推論の時間を含み、プレーヤーのバッファリングや画面の更新時間は含みません。字幕の設定で非表示にできます。プレビューの値は一例です。

<a id="online"></a>

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **オンラインサービス**

### サービスを選択

「認識と GPU」で文字起こし、「翻訳サービス」でテキスト翻訳を設定します。公式サービスか HTTPS のベース URL を指定し、一覧からモデルを選ぶか ID を入力します。ローカルループバックは HTTP も使えます。

### キーと使用量

キーは半角カンマで区切ると順番に使われます。公式 OpenAI の文字起こしのみ翻訳キーを引き継げます。URL 変更後はキーを再入力します。追加 JSON に秘密情報を入れないでください。再試行で料金が発生する場合があります。

### 共通プロキシ

配信・ダウンロード・API・送信には共通のネットワーク設定が使われます。システム、直接接続、ポート付きの HTTP・HTTPS・SOCKS から選択します。キーと内容を保護するため TLS 検証は有効のままにしてください。

<a id="export"></a>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> **履歴と書き出し**

### 編集用のタイムライン

セッションごとに SRT と Markdown を自動保存します。時刻は取り込み開始が基準です。配信途中からの場合は元動画とずれることがあります。保存とバックアップのフォルダーは設定で変更できます。

### 編集・Web・テキスト

「履歴」の書き出しで原文、訳文、両方から選べます。編集には SRT、Web には VTT、テキストには TXT を使います。リアルタイム TXT は既存のファイルを上書きしません。

### 外部送信

保存設定から CQHTTP、Discord、Telegram を選べます。既定はオフです。宛先と共有の許可を確認してください。終了時に未送信分が残る場合があるため、ローカルの履歴を保管します。

![履歴と書き出し](docs/assets/logs.png)

### 訳文だけの SRT を自動保存する

ローカルの音声または動画ファイルを選び、原文と訳文の言語を指定して翻訳を有効にします。「設定 → 保存・バックアップ」で「訳文のみの SRT を自動保存」をオンにします。必要に応じて result.srt などのファイル名を指定し、保存先を選んでから翻訳を開始します。画面表示や TXT の設定にかかわらず、訳文を時刻付きで逐次保存します。訳文がない区間は省き、対訳履歴はそのまま残します。オンライン翻訳では「翻訳サービス」の「一時エラー時に 1 回再試行」を利用できます。

### チャット転送の設定

Discord には Webhook URL、Telegram にはボットのトークンとチャット ID、CQHTTP には送信先 URL と必要に応じてトークンを入力します。転送は初期状態ではオフで、アプリのプロキシ設定を使用します。送信前に共有の許可を確認してください。

<a id="privacy"></a>

## <img src="docs/assets/readme/secure.svg" width="30" align="absmiddle" alt=""> **データとプライバシー**

### 外部へ送る内容

モデルの取得後はローカル認識と翻訳をオフラインで使えます。クラウド認識は音声を、翻訳は文章・指示・選択した文脈を送信します。紹介ページの例文にマイクは使いません。

### サイトのセッション

ログイン中のブラウザーで再生し、PC の音声を選べます。許可のある本人の Netscape ファイルを読み込む場合は、一致する HTTPS サイトのセッションのみ保持します。前のセッションを置き換え、保存期間は 1〜365 日です。

### 報告する前に

設定とセッションは Windows ユーザー単位で暗号化します。字幕、バックアップ、ログは平文です。デバッグを切ると一時的なリクエスト表示が消えます。報告には架空の例を使い、Data や完全なログを共有しないでください。

<a id="help"></a>

## <img src="docs/assets/readme/agreement.svg" width="30" align="absmiddle" alt=""> **困ったとき**

### 字幕が出ない

まずローカル音声ファイルで文字起こしのみを試します。表示される場合は入力機器と翻訳方向を確認します。表示されない場合はログでエラーを絞り込み、環境を再確認します。

### 起動や更新に失敗する

トレイから完全に終了して Data をバックアップします。書き込み可能な場所へ再展開し、WebView2 とランタイムを確認します。オプション認識を利用中は更新後に拡張を再導入して試してください。

### 翻訳 API のエラー

ベース URL、モデル ID、キーを確認します。詳細設定を既定値に戻し、一覧を取得できない場合はモデル ID を直接入力します。

<a id="build"></a>

## <img src="docs/assets/readme/screen.svg" width="30" align="absmiddle" alt=""> **ソースからビルド**

### Windows x64 の準備

Rust MSVC ツールチェーン、Visual Studio C++ ビルドツール、Windows SDK、WebView2 Runtime、uv をインストールします。ソースのルートで PowerShell を開きます。初回ビルドにはネット接続が必要です。

```powershell
uv venv --python 3.12 .runtime
uv pip install --python .runtime/Scripts/python.exe -r engine/requirements.txt
cargo build --release --locked
.runtime/Scripts/python.exe tools/package.py
.\dist\LumaCaption\YiFuIF.exe
```

[WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)　·　[uv](https://docs.astral.sh/uv/)　·　[Rust](https://www.rust-lang.org/tools/install)

Python テスト全体には対象のオフライン翻訳モデルが必要です。ページの確認には Edge と playwright-core を利用します。

```powershell
cargo test --release --locked
dist/LumaCaption/runtime/python.exe -E -s -B -X utf8 tools/test_engine.py
node tools/docs.cjs
```

[上流オプション対応表（中国語）](UPSTREAM.md)

<a id="updates"></a>

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **ソフトウェアの更新**

### 初回インストール

GitHub Releases から Windows x64 版の ZIP をダウンロードし、書き込み可能な場所に展開して YiFuIF.exe を起動します。試用版をご利用の場合は終了し、初回正式版を手動で導入してください。「設定 → 更新履歴」でバージョンを確認できます。

### 更新の確認とダウンロード

起動時と起動中は 6 時間ごとに GitHub を確認します。ログインは不要です。自動確認はオフにできます。Windows x64 版の ZIP が付いた新しい正式版があるときに通知します。

### 旧版を残す

通知から「更新版をダウンロード」を選びます。サイズと SHA-256 の照合後、保存先を開きます。アプリを終了し、別のフォルダーに展開してください。Data をバックアップしてから、必要な設定とモデルを移行します。旧版のフォルダーを残しておくと、問題が発生したときに元に戻せます。

<p align="center">
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/changes-ja.svg" width="140" alt="更新履歴"></a>
</p>

[利用規約](TERMS.md#ja)　·　[セキュリティ](SECURITY.md#ja)　·　[謝辞](NOTICE.md#ja)
