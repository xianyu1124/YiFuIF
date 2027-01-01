<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja-active.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><a href="https://github.com/xianyu1124/YiFuIF/releases/tag/v1.0.0"><img src="docs/assets/readme/masthead.svg" width="574" alt="译浮if 1.0 正式版 · GitHub Releases"></a><br>二言語ライブ字幕</h1>

<p align="center">配信、会議、動画の音声をリアルタイムで文字に起こし、原文の下に訳文を表示します。<br>デスクトップに字幕を重ねたり、OBS のブラウザソースとして使ったりできます。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip"><img src="docs/assets/readme/download-ja.svg" width="48%" alt="Full 版を入手 · Windows x64 · 831 MiB"></a>
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-x64.zip"><img src="docs/assets/readme/lite-ja.svg" width="48%" alt="Lite 版を入手 · Windows x64 · 289 MiB"></a><br>
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-arm64.zip"><img src="docs/assets/readme/arm64-ja.svg" width="48%" alt="ダウンロード ARM64 Lite · 互換性テスト · Windows 11 · CPU · 219 MiB"></a>
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-x86.zip"><img src="docs/assets/readme/x86-ja.svg" width="48%" alt="ダウンロード x86 Lite · 互換性テスト · Windows 32 ビット · CPU · 160 MiB"></a><br>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="23.5%" alt="使い方"></a>
  <a href="GUIDE.ja.md#updates"><img src="docs/assets/readme/updates-ja.svg" width="23.5%" alt="更新方法"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/changes-ja.svg" width="23.5%" alt="更新履歴"></a>
  <a href="GUIDE.ja.md#help"><img src="docs/assets/readme/help-ja.svg" width="23.5%" alt="よくある質問"></a>
</p>

<p align="center">Intel / AMD の 64 ビット PC は <strong>x64</strong> 版をお選びください。Full は NVIDIA ランタイム同梱、CPU なら Lite がおすすめです。<br><sub>ARM64 / x86 テスト版は CPU 専用で、更新は手動です。 <a href="GUIDE.ja.md#compatibility">動作環境と機能制限</a></sub></p>

<p align="center"><a href="docs/assets/v1-ja.png"><img src="docs/assets/v1-ja.png" width="920" alt="ブラウザーのタブ音声、認識と翻訳のプリセット、3 組の二言語字幕"></a><br><sub>译浮if 1.0 の翻訳画面と会話の表示例</sub></p>

## <img src="docs/assets/readme/spark.svg" width="30" align="absmiddle" alt=""> 配信を見ながら使う

- **見ているタブの音声だけを翻訳。** PC 音声からブラウザーのタブを選び、音声を含めて共有します。アプリを一つ指定したり、マイクを加えて双方向の会話に使ったりすることもできます。
- **認識と翻訳をまとめて切り替え。** 配信や会議に合わせて二つのモデルをセットで保存できます。x64 版はモデルをダウンロードするとオフラインでも使えます。
- **名前や用語の表記を統一。** 用語辞書に人名や呼び名を登録できます。指示に対応するモデルでは、VTuber 配信やアニメ字幕向けの Skill を選ぶほか、自作の Skill もドラッグして取り込めます。
- **歌枠では歌詞を表示。** 歌詞の一部から曲を検索し、時刻付き歌詞が見つかると歌に合わせて表示位置を補正します。対訳の有無は取得先によります。
- **聞き逃した一言を再生。** 原音再生を有効にすると、字幕履歴から一文ずつ聞き直して修正・再翻訳できます。修正ルールの保存、要約の作成、SRT・VTT・TXT への書き出しにも対応しています。

<p align="center">
  <a href="docs/assets/style-ja.png"><img src="docs/assets/style-ja.png" width="48%" alt="ダークテーマで字幕の大きさ、色、位置を調整"></a>
  <a href="docs/assets/logs-ja.png"><img src="docs/assets/logs-ja.png" width="48%" alt="字幕履歴から一文ずつ聞き直して修正"></a>
</p>

## <img src="docs/assets/readme/start.svg" width="30" align="absmiddle" alt=""> 初めて使うとき

1. 環境に合った ZIP をダウンロードし、書き込み可能な新しいフォルダーにすべて展開して `YiFuIF.exe` を起動します。
2. 音源と言語を選び、まずは Tiny で認識します。x86 版の翻訳には API または Ollama を選びます。文字起こしのみでも使えます。
3. 翻訳を開始して字幕ウィンドウを表示します。字幕設定で複数組のプレビュー、フォント、色、動きを調整できます。日本語の原文にはふりがなやローマ字を付けられます。

**プライバシー**　クラウドサービスには処理に必要な音声やテキストが送信されます。オンラインの歌詞検索では短い文を、音声による楽曲検索では音声の一部を送信します。録音の前に許可を得てください。[データの取り扱い](GUIDE.ja.md#privacy)

## <img src="docs/assets/readme/nav.svg" width="30" align="absmiddle" alt=""> 機能ガイド

<p align="center">
  <a href="GUIDE.ja.md#models"><img src="docs/assets/readme/models-ja.svg" width="244" alt="モデルと GPU · 認識と翻訳のプラン"></a>
  <a href="GUIDE.ja.md#input"><img src="docs/assets/readme/input-ja.svg" width="244" alt="音声入力 · タブとアプリの指定"></a>
  <a href="GUIDE.ja.md#captions"><img src="docs/assets/readme/captions-ja.svg" width="244" alt="字幕スタイル · ふりがな・字幕位置・OBS"></a>
  <a href="GUIDE.ja.md#online"><img src="docs/assets/readme/online-ja.svg" width="244" alt="翻訳サービス · クラウドと翻訳 Skill"></a>
  <a href="GUIDE.ja.md#export"><img src="docs/assets/readme/export-ja.svg" width="244" alt="字幕履歴 · 原音再生・修正・出力"></a>
  <a href="GUIDE.ja.md#privacy"><img src="docs/assets/readme/privacy-ja.svg" width="244" alt="データと保護 · 保存・バックアップ・ログ"></a>
</p>

<p align="center">
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="146" alt="使い方"></a>
  <a href="GUIDE.ja.md#build"><img src="docs/assets/readme/build-ja.svg" width="146" alt="ビルド"></a>
</p>

## <img src="docs/assets/readme/credits.svg" width="30" align="absmiddle" alt=""> ライセンスと謝辞

译浮if の新規コードは [Apache-2.0](LICENSES.md#apache) で公開しています。[stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt) と [stream-translator](https://github.com/fortypercnt/stream-translator) の開発者に感謝します。再利用したコードには元の [MIT ライセンス](LICENSES.md#mit) が適用されます。

<p align="center">
  <a href="NOTICE.md#ja"><img src="docs/assets/readme/credits.svg" width="20" align="absmiddle" alt=""> <strong>第三者の著作権表示</strong></a>　·　
  <a href="LICENSES.md"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>ライセンス</strong></a>　·　
  <a href="TERMS.md#ja"><img src="docs/assets/readme/agreement.svg" width="20" align="absmiddle" alt=""> <strong>利用規約</strong></a>　·　
  <a href="SECURITY.md#ja"><img src="docs/assets/readme/secure.svg" width="20" align="absmiddle" alt=""> <strong>セキュリティ</strong></a>
</p>
