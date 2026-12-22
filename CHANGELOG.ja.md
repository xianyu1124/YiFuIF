<p align="center">
  <a href="CHANGELOG.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/lang-ja-active.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>更新履歴</strong></h1>

<p align="center">
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="GUIDE.ja.md#help"><img src="docs/assets/readme/help-ja.svg" width="140" alt="よくある質問"></a>
</p>

正式版の更新履歴は v0.1.0 から始まります。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.3.1**

- 既存モデルを優先します。一般的なキャッシュに加え、読み取り専用の検索先を指定できます。認識・翻訳モデルと拡張パッケージを検証して再利用し、不足分は必要に応じて取得します。
- ログイン済みブラウザーの再生音声から直接字幕を生成できます。Cookie の書き出しは不要です。手動インポートは引き続き利用でき、ブラウザーの認証情報は読み取りません。
- Full Portable に yt-dlp、FFmpeg、Deno、EJS、cuBLAS 12 を同梱しました。yt-dlp の個別更新と修復に対応します。CPU と NVIDIA GPU が利用可能です。AMD GPU での高速化には現在対応していません。
- オンラインモデルの取得後に選択欄が重複する問題を修正しました。選択済みのモデルや手入力の ID を保持し、重複候補や変更前のキー・接続先の結果を除外します。
- 遅延値を字幕の先頭行に揃え、「合計」の表示を削除しました。
- YouTube 用ツールを残し、NVIDIA ランタイムを同梱しない Lite 版を追加しました。ローカルの cuBLAS を優先して検索し、フォルダーや公式 ZIP からの取り込み、必要に応じたダウンロードに対応します。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.3.0**

- 原文を先に表示し、訳文を後から追加します。ローカルの Faster-Whisper では発話中に原文を順次修正します。表示件数の上限で字幕がスクロールし、認識時間と合計時間を区別できます。
- 文字の輪郭、字幕メニュー、狭い画面でのナビゲーションを改善しました。最小化してもページを保持し、閉じる際に最小化と終了を選べます。
- 認識モードに「カスタム」を追加しました。選択肢を検索でき、モデルごとに用途、おすすめ度、必要なリソースの目安を確認できます。翻訳用のキーを順番に使い、無効時や利用制限時は次のキーに切り替えます。
- ダウンロード先の変更時にモデルも移動します。手動で導入する場合は Portable 版を展開し、YiFuIF フォルダーを開いてください。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.2.2**

- 長時間の YouTube 配信で、プレイリストが大きすぎると接続できない問題を修正しました。
- 通信の切断やプロキシの一時的なエラーが発生したときは、音声の URL が有効なら再利用し、再接続にかかる時間を短縮します。
- 配信への接続と並行して GPU を準備し、最初の字幕が表示されるまでの待ち時間を短縮します。音声が途切れた場合も直前の発話を字幕にし、再接続後の字幕の時間ずれを防ぎます。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.2.1**

- 「ライブ・YouTube」で yt-dlp の更新を個別に確認し、ワンクリックで更新できます。内蔵版にも戻せます。
- Deno と EJS は必要なときだけアプリのフォルダーにダウンロードできます。進捗表示、自動検証、削除に対応しました。
- ライブ配信の切断時にモデルを保持したまま最大5回再接続します。配信の欠落、音声処理の遅れ、アクセス制限もお知らせします。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.2.0**

- 字幕を最大 10 組まで表示できます。ドラッグ中も字幕が更新され、画面の端や他のウィンドウの近くで離すと吸着します。ホイールで履歴を確認し、右クリックで最新の字幕に戻ったり、クリック透過を有効にしたりできます。
- 原文と訳文でフォント、太字、色、配置を個別に設定できます。手元の TTF や OTF を読み込み、長い例文で折り返しを確認できます。
- プロキシ、チャットへの送信、ソフトウェア更新をサイドバーから開けます。モデル管理画面でダウンロードと進捗確認ができ、ログも展開できます。用語集の 120 件の上限を廃止しました。
- ローカルファイルを日本語と中国語の間でオフライン翻訳する際、初回は音声を読み込む前に GPU を準備し、冒頭の字幕の遅れを抑えます。
- v0.1.0 からは手動で更新してください。アプリを終了し、元のフォルダーをバックアップしてから、展開したファイルを元のフォルダーに統合します。v0.2.0 以降は発行者の署名とファイルのハッシュ値を検証し、ユーザーデータを保持したままワンクリックで更新できます。失敗時の自動復旧と手動でのロールバックにも対応しました。

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> **v0.1.0**

- 初回正式リリースです。ローカルの音声・動画ファイル、PC の再生音声、マイク、配信 URL に対応しています。
- 対訳字幕の表示、オフライン翻訳、翻訳方向ごとの用語集、履歴の確認ができます。
- 訳文のみの SRT を時刻付きで自動保存できます。原文・訳文・対訳の書き出しや、Discord、Telegram、CQHTTP への転送にも対応しています。
- 簡体字中国語、英語、日本語の表示を切り替えられます。GitHub で更新を確認し、ダウンロードできます。

<p align="center">
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
</p>
