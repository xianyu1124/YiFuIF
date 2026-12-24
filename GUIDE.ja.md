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

<p align="center"><strong>Windows x64　·　v0.4.0</strong></p>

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

ホームの「モデルのダウンロード」または「設定」の「音声認識」「翻訳サービス」から認識・翻訳モデルを取得します。進捗バー横のログボタンでダウンロードと検証の状況を確認できます。使用するモデルは「音声認識」で選択し、機器の確認と速度測定は「性能と高速化」で行います。「設定 → 保存と書き出し → ローカルモデルとコンポーネント」で「ローカルファイルを優先」をオンにします。一般的なキャッシュと指定した最大 8 件のフォルダーを読み取り専用で検索します。Hugging Face のキャッシュ、個別モデル、別の YiFuIF のモデル、拡張パッケージのフォルダーを指定し、「再検索」を押してください。ローカルモデルは使用前に検証されます。検索先から外してもファイルは残ります。検証に失敗した場合は検索先を変更するか、優先設定をオフにしてダウンロードしてください。

### オフラインの言語ペア

日中・日英の双方向と英中に対応します。初回ダウンロード後はオフラインで利用でき、方向ごとに辞書（各上限 8 MiB、一括貼り付け対応）を保存できます。用語集は認識原文を変更せず訳文のみを置換し、オンライン・オフラインの両方で訳文の後置置換に対応します。日中は OPUS-MT、M2M100、NLLB（非商用研究のみ）から選択できます。モデル一覧は既定で 3 件に折りたたまれ、見出し横の「?」から評価と推奨を確認できます。

### NVIDIA で高速化

CPU と NVIDIA GPU に対応します。AMD GPU による高速化は未対応です。CPU では NVIDIA のファイルは不要です。Full 版は cuBLAS を同梱しています。Lite 版で GPU を使うには、対応ドライバーと cuBLAS 12.8.4.1 が必要です。「設定 → 性能と高速化」でアプリ内、CUDA 12.8 のインストール先、標準のダウンロードフォルダー、有効なローカル検索先を確認します。候補が見つかったら「オフラインで取り込む」を選択します。展開先、bin フォルダー、公式 ZIP を手動で選択することもできます。アプリ内でダウンロードしてインストールするか、NVIDIA から ZIP を取得して取り込めます。ハッシュが一致したファイルだけをアプリの GPU フォルダーにコピーし、元のファイルは保持します。取り込みには約 830 MB、オンラインでのインストールには 1.5 GB の空き容量が必要です。

### オプションの認識エンジン

Whisper、SimulStreaming、HF ASR は約 233 MB の CPU 拡張を共有します。モデルは別途取得します。モデルを選んで拡張を導入し、試用版からの更新時は再導入してください。HF は互換性のある公開 safetensors 重みのみ対応です。

### リアルタイム字幕とモデルの選択

- ローカルの Faster-Whisper は PC 音声、マイク、ライブ配信で仮の原文を順次修正します。履歴、書き出し、チャットには確定した字幕だけを使います。処理が遅れると確定結果を優先し、仮認識に時間がかかる場合はセッション中の仮表示を停止します。訳文のみの表示では原文を隠します。外部の認識サービスには音声区間ごとに送信します。
- 左側のミリ秒表示は字幕の先頭行に揃います。区間の最終音声フレームを受信してから、原文表示時は認識まで、訳文表示後は翻訳までの時間を示します。配信のバッファ、区切りまでの発話時間、画面描画は含みません。ホイールで過去の字幕を確認し、右クリックで最新の字幕に戻れます。
- 「カスタム」で認識モデルを選びます。メニューはあいまい検索に対応し、互換 API では任意のモデル ID を入力できます。デバイスや言語などは対応する項目から選んでください。星はおすすめ度、メモリと VRAM は目安です。フォントにない文字は Windows が代替フォントで表示します。
- 翻訳キーはサービスごとに最大 32 個、半角カンマで区切ります。キーを順番に使い、認証エラーや利用制限時はタイムアウトまでに次のキーを試します。

<a id="input"></a>

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> **音源と区切り**

### PC・マイク・ファイル

再生機器とマイクは個別に記憶します。ヘッドセットを替えたら一覧を更新してください。録音の処理にはローカルファイルを選び、PC 音声を取り込む際は許可を確認し不要な通知を切ってください。

### 配信リンクと形式

許可された URL をホームに入力し、音声設定で配信形式を取得します。既定値は ba/wa* です。yt-dlp の形式コードも使えます。HLS 間隔を 0 にすると更新制限を解除します。

ポータブル版には yt-dlp、FFmpeg、Deno、EJS が含まれており、追加のインストールは不要です。「設定 → YouTube とログイン」で yt-dlp を個別に更新できます。更新ファイルは StreamTools に保存されます。翻訳を停止すると、内蔵版への復元やツールの修復ができます。切断時は1、2、4、8、16秒後に再接続を試み、音声が30秒続くと回数をリセットします。切断中の内容は欠落する場合があります。ログインや地域制限は別途確認してください。

### 遅延と文の切れ目

まず自然な区切りを試します。待ち時間を減らすには短文、文が切れる場合は長文を選びます。カスタムでは連続無音から調整し、最短 ≤ 目標 ≤ 最長を保ちます。録音間隔を短くすると CPU 負荷が増えます。

<a id="captions"></a>

## <img src="docs/assets/readme/screen.svg" width="30" align="absmiddle" alt=""> **字幕の見た目**

### 位置・色・行数

「字幕」で「次の例文」を押すと、長文の折り返しを確認できます。原文と訳文ごとに書体、太字、サイズ、色、配置を設定できます。Windows のフォントを選ぶか、フォルダーボタンから 32 MiB 以下の TTF / OTF を読み込みます。アプリ内のみで使用するため、元ファイルは移動しないでください。表示は 1〜10 組から選べます。画面の高さや文字サイズ、折り返しによって表示できる組数が変わります。

### クリックできないとき

画面やウィンドウの端でドラッグを終えると吸着します。Shift キーを押したまま離すと吸着を一時的に無効にできます。右上にポインターを合わせるとピンが現れます。無出力が 10 秒続くと全体の不透明度が 60% に下がり、30 秒で自動非表示になり、新規出力で自動復帰します。ホイールで履歴を確認し、主画面統一の右クリックメニューから「最新の字幕に戻る」「最前面に固定」「クリック透過」「字幕を隠す」を選べます。透過はトレイメニューまたは「字幕」で解除できます。「字幕」で「二言語表示」「原文のみ」「訳文のみ」を切り替えても、対訳の履歴は残ります。

### ミリ秒表示の意味

左端の数値は、各発話の最後の音声フレームを受け取ってから字幕を生成するまでの時間です。処理待ちと推論の時間を含み、プレーヤーのバッファリングや画面の更新時間は含みません。字幕の設定で非表示にできます。プレビューの値は一例です。

<a id="online"></a>

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> **オンラインサービス**

### サービスを選択

「音声認識」で文字起こし、「翻訳サービス」でテキスト翻訳を設定します。定番サービスのプリセットや独自ベース URL の管理・末尾パス自動整形に対応します。公式サービスか HTTPS のベース URL を指定し（ローカルループバックは HTTP 可）、一覧からモデルを選ぶか ID を入力します。非対応パラメーターによる HTTP 400 は自動で標準設定にフォールバックし、Google AI Studio のキー無効・地域制限も正確に通知します。

### キーと使用量

キーは半角カンマで区切ると順番に使われます。公式 OpenAI の文字起こしのみ翻訳キーを引き継げます。URL 変更後はキーを再入力します。追加 JSON に秘密情報を入れないでください。再試行で料金が発生する場合があります。

### 共通プロキシ

上部の「プロキシ」で接続方法を切り替えます。「設定 → プロキシ」は配信、ダウンロード、API、チャット送信、更新に共通です。システム設定、直接接続、ポート付きの HTTP・HTTPS・SOCKS から選択します。TLS 検証は有効のままにしてください。セッションは「YouTube とログイン」で管理します。

<a id="export"></a>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> **履歴と書き出し**

### 編集用のタイムライン

セッションごとに SRT と Markdown を自動保存します。時刻は取り込み開始が基準です。配信途中からの場合は元動画とずれることがあります。「保存と書き出し」で保存先を設定し、「字幕・テキストの書き出し」から履歴を開けます。自動バックアップは既定で有効で、アプリのフォルダー外に保存されます。C ドライブ以外では、可能な場合は同じ階層の YiFuIF-Backups を優先します。実際の保存先は設定で確認できます。

### 編集・Web・テキスト

「履歴」の書き出しで原文、訳文、両方から選べます。編集には SRT、Web には VTT、テキストには TXT を使います。リアルタイム TXT は既存のファイルを上書きしません。

### 外部送信

「チャット送信」から CQHTTP、Discord、Telegram を選べます。既定はオフです。宛先と共有の許可を確認してください。終了時に未送信分が残る場合があるため、ローカルの履歴を保管します。

![履歴と書き出し](docs/assets/logs.png)

### 訳文だけの SRT を自動保存する

ローカルの音声または動画ファイルを選び、原文と訳文の言語を指定して翻訳を有効にします。「設定 → 保存と書き出し」で「訳文のみの SRT を自動保存」をオンにします。必要に応じて result.srt などのファイル名を指定し、保存先を選んでから翻訳を開始します。画面表示や TXT の設定にかかわらず、訳文を時刻付きで逐次保存します。訳文がない区間は省き、対訳履歴はそのまま残します。オンライン翻訳では「翻訳サービス」の「一時エラー時に 1 回再試行」を利用できます。

### チャット転送の設定

Discord には Webhook URL、Telegram にはボットのトークンとチャット ID、CQHTTP には送信先 URL と必要に応じてトークンを入力します。転送は初期状態ではオフで、アプリのプロキシ設定を使用します。送信前に共有の許可を確認してください。

<a id="privacy"></a>

## <img src="docs/assets/readme/secure.svg" width="30" align="absmiddle" alt=""> **データとプライバシー**

### 外部へ送る内容

モデルの取得後はローカル認識と翻訳をオフラインで使えます。クラウド認識は音声を、翻訳は文章・指示・選択した文脈を送信します。紹介ページの例文にマイクは使いません。

### サイトのセッション

ログイン済みのブラウザーで視聴権限のあるコンテンツを再生し、配信 URL の下またはYouTube とログインの設定で「再生中の PC 音声で開始」を選びます。通知音を含め、選択した出力デバイスのすべての音声が対象です。ブラウザーの Cookie は読み取りません。URL を直接処理する場合は本人の Netscape ファイルを手動で読み込めます。対象の HTTPS サイト 1 件のセッションを 1～365 日間保持します。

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

Rust MSVC ツールチェーン、Visual Studio C++ ビルドツール、Windows SDK、WebView2 Runtime、uv をインストールします。ソースのルートで PowerShell を開きます。初回ビルドにはネット接続が必要です。パッケージ作成時に指定バージョンの cuBLAS、Deno、EJS を取得・検証し、runtime/bundled に保存します。tools/package.py --zip でこれらを含むポータブル版を作成できます。tools/package.py --lite --zip で cuBLAS を取得せずに Lite 版を作成できます。

```powershell
uv venv --python 3.12 .runtime
uv pip install --python .runtime/Scripts/python.exe -r engine/requirements.txt
cargo build --release --locked
.runtime/Scripts/python.exe tools/package.py
.\dist\YiFuIF\YiFuIF.exe
```

[WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)　·　[uv](https://docs.astral.sh/uv/)　·　[Rust](https://www.rust-lang.org/tools/install)

Python テスト全体には対象のオフライン翻訳モデルが必要です。ページの確認には Edge と playwright-core を利用します。

```powershell
cargo test --release --locked
dist/YiFuIF/runtime/python.exe -E -s -B -X utf8 tools/test_engine.py
node tools/docs.cjs
```

[上流オプション対応表（中国語）](UPSTREAM.md)

<a id="updates"></a>

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **ソフトウェアの更新**

### 初回インストール

新規インストールでは Full 版または Lite 版を選択してください。両方に YouTube 用ツールが含まれます。NVIDIA ランタイムは Full 版に同梱され、Lite 版では後から導入できます。他の 2 つは旧版の自動更新専用です。初めて使う場合は、Windows x64 ポータブル版（Portable）の ZIP を書き込み可能な場所に展開し、YiFuIF フォルダーの YiFuIF.exe を起動します。旧版ではフォルダー名が異なる場合がありますが、変更は不要です。v0.1.0 から手動で更新する際は、通知領域からアプリを終了し、元のフォルダー全体をバックアップしてください。ZIP を一時フォルダーに展開し、YiFuIF.exe が入っているフォルダーの中身を元のアプリフォルダーに統合します。Data、GPU、ダウンロード済みのモデルは残し、YiFuIF.exe を起動してください。

### 更新の確認とダウンロード

起動時と起動中は 6 時間ごとに GitHub を確認します。ログインは不要です。自動確認はオフにできます。Windows x64 版の ZIP が付いた新しい正式版があるときに通知します。

### 旧版を残す

v0.2.0 以降は「設定 → ソフトウェア更新」で新しいバージョンを確認でき、待機中の自動更新も設定できます。すべての更新前に外部バックアップフォルダーへ `PreUpdate` スナップショット（履歴と設定）を自動作成してから、リリース情報の署名、ファイルサイズ、SHA-256 を検証し、設定・モデル・用語集・翻訳履歴を保持します。更新に失敗した場合は自動で復旧します。旧版の保存日数を設定すると、保存期間中は手動で元に戻せます。

<p align="center">
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/changes-ja.svg" width="140" alt="更新履歴"></a>
</p>

[利用規約](TERMS.md#ja)　·　[セキュリティ](SECURITY.md#ja)　·　[謝辞](NOTICE.md#ja)
