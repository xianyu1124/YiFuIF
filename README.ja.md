<p align="center"><img src="docs/assets/cat.svg" width="74" height="74" alt="译浮if"></p>

<h1 align="center">译浮if</h1>

[简体中文](README.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)

**Windows x64　·　v0.13.0　·　Rust / WebView2 / Python**

原文と訳文を一つの字幕ウィンドウに表示。日中・中日・日英・英日・英中の各モデルを必要な分だけ取得し、オフラインで翻訳できます。聞き逃したらスクロールで戻れます。

![译浮if](docs/assets/cover-ja.png)

### 聞く、振り返る、書き出す

- 日中・中日の翻訳に OPUS-MT、M2M100 418M（496 MB）、NLLB 600M（634 MB、非商用の研究限定）を選べます。多言語モデルは一度の取得で両方向に対応し、設定は方向別に保存します。自然モードでは長い発話の後の待ち時間を短縮しました。
- ホーム画面から日中・中日・日英・英日の直接翻訳を切り替えられます。用語集と有効設定は方向別に保存されます。「設定 → 一般」で表示言語を選択し、Ctrl + K で設定を検索できます。
- PC の音声、マイク、ローカルファイル、対応する配信から選択。同梱モデルは音声認識用の Tiny のみです。「設定 → 翻訳サービス」で言語ペア別にモデルを取得・検証・削除できます。オンラインでは OpenAI、Gemini、互換サービスも選べます。
- 「設定 → 認識と GPU」で認識モデル、「翻訳サービス」で翻訳方法を選択できます。追加の Whisper モデルの取得と検証、対応するローカルフォルダの選択、API のモデル一覧取得に対応。プリセットは最大 12 件で、キーは別に管理します。
- 起動時に選択中の機能に必要なファイルを確認します。推論用ライブラリの修復、ドライバー配布ページの表示、CPU への切り替えができます。
- 「設定 → 認識と GPU」で依存ファイルを確認し、cuBLAS をアプリ内にインストールできます。CUDA 12 対応の NVIDIA ドライバーと約 1.5 GB の空き容量が必要です。INT8 と専用 GPU メモリのピーク測定にも対応しています。
- 音声デバイスの選択、PC 構成に応じたモデル提案、NVIDIA GPU の利用、速度測定、モデルの容量管理に対応。用語集や訳文のみの表示も設定できます。ビルド時に Windows の音声合成で測定用サンプルを作成します。
- 画面やウィンドウの端にドラッグすると吸着します。1〜5 組の字幕を表示でき、原文と訳文の書体、色、配置を個別に調整できます。長文は幅に合わせて折り返します。
- 冒頭のミリ秒は、その区間の最後の音声フレームがアプリに届いてから字幕が生成されるまでの時間です。非表示にでき、出力ファイルには入りません。上の数値は表示例です。 待ち時間と推論処理を含み、再生バッファと画面更新の時間は含みません。
- 字幕設定でクリック透過を有効にできます。解除はトレイからも可能です。履歴では原文、訳文、両方を選び、SRT、VTT、TXT 形式で保存できます。
- スクロールで戻り、右クリックで最新の字幕へ。原文と訳文を検索でき、時間情報付きの SRT と Markdown が自動で保存されます。保存先とバックアップ先も選べます。 時間は入力を開始した時点を基準とします。ログは種類別に絞り込めます。トレイに最小化しても字幕は残ります。表示言語は簡体字中国語、英語、日本語から選べます。

![字幕設定](docs/assets/style.png)

### Windows でのビルド

Rust MSVC、Visual Studio C++ ビルドツール、Windows SDK、[WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)、[uv](https://docs.astral.sh/uv/) を用意します。初回はパッケージとモデルのダウンロードが必要です。リポジトリのルートで PowerShell を開きます。
```powershell
uv venv --python 3.12 .runtime
uv pip install --python .runtime/Scripts/python.exe -r engine/requirements.txt
cargo build --release --locked
.runtime/Scripts/python.exe tools/package.py
.\dist\LumaCaption\YiFuIF.exe
```

実行ファイルと同じ階層に engine、models、runtime を置きます。PC の音声と「日本語 → 簡体字中国語」を選び、ホーム画面から翻訳モデルをダウンロードします。利用許可のある日本語の音声を再生し、翻訳を開始します。処理時間の表示は字幕の設定で切り替えられます。

### テスト
Python の全テストには実際の翻訳モデルを使います。事前に翻訳設定から全 5 方向のモデルを既定の場所にダウンロードしてください。普段は使う方向だけで十分です。

```powershell
cargo test --release --locked
dist/LumaCaption/runtime/python.exe -E -s -B -X utf8 tools/test_engine.py -v
```

[利用条件とプライバシー](TERMS.md) · [セキュリティ](SECURITY.md) · [上流版との比較・中国語](UPSTREAM.md) · [検証記録・中国語](QA.md)

### ライセンス・謝辞

[ionic-bond/stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt/tree/4729ff87a3742c657fb122cb11e67ae8f4c0b964) と [fortypercnt/stream-translator](https://github.com/fortypercnt/stream-translator) の成果を一部利用しています。新規コードは [Apache-2.0](LICENSE)、上流の該当箇所は [MIT](engine/stream_translator_gpt/LICENSE) です。モデルやコーデックには個別の利用条件があります。[NOTICE](NOTICE) と [謝辞](NOTICE.md) もご覧ください。
