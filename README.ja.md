<p align="center">
  <a href="README.md"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="README.zh.md"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/lang-ja-active.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" width="278" alt="译浮if · YiFuIF"><br>リアルタイム二言語字幕</h1>

<p align="center"><strong><a href="https://github.com/xianyu1124/YiFuIF/releases/tag/v1.0.0">译浮if 1.0 正式版</a> · Windows x64</strong></p>

<p align="center">配信や会議、ローカル動画の音声を文字に起こし、原文の下に訳文を追加します。<br>デスクトップに字幕を重ねたり、OBS のブラウザソースとして使ったりできます。</p>

<p align="center">
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-full-portable-windows-x64.zip"><strong>↓&nbsp;Full&nbsp;版を入手</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/xianyu1124/YiFuIF/releases/download/v1.0.0/YiFuIF-1.0.0-lite-portable-windows-x64.zip"><strong>↓&nbsp;Lite&nbsp;版を入手</strong></a>
</p>

<p align="center">Full 版（831 MiB）は NVIDIA ランタイムを同梱。CPU で使う場合や対応ランタイムを導入済みの場合は Lite 版（289 MiB）を選べます。</p>

<p align="center">
  <a href="GUIDE.ja.md">使い方</a> · <a href="GUIDE.ja.md#updates">更新とバックアップ</a> · <a href="CHANGELOG.ja.md">更新履歴</a>
</p>

<p align="center"><a href="docs/assets/v1-ja.png"><img src="docs/assets/v1-ja.png" width="920" alt="ブラウザーのタブ音声、認識と翻訳のプリセット、3 組の二言語字幕"></a><br><sub>译浮if 1.0 の翻訳画面と会話の表示例</sub></p>

## 配信を見ながら使う

- **見ているタブの音声だけを翻訳。** PC 音声からブラウザーのタブを選び、音声を含めて共有します。アプリを一つ指定したり、マイクを加えて双方向の会話に使ったりすることもできます。
- **認識と翻訳をまとめて切り替え。** 配信や会議に合わせて二つのモデルをセットで保存できます。必要なモデルをダウンロードすれば、オフラインでも使えます。
- **名前や用語の表記を統一。** 用語辞書に人名や呼び名を登録できます。指示に対応するモデルでは、VTuber 配信やアニメ字幕向けの Skill を選ぶほか、自作の Skill もドラッグして取り込めます。
- **歌枠では歌詞を表示。** 歌詞の一部から曲を検索し、時刻付き歌詞が見つかると歌に合わせて表示位置を補正します。対訳の有無は取得先によります。
- **聞き逃した一言を再生。** 原音再生を有効にすると、字幕履歴から一文ずつ聞き直して修正・再翻訳できます。修正ルールの保存、要約の作成、SRT・VTT・TXT への書き出しにも対応しています。

<p align="center">
  <a href="docs/assets/style-ja.png"><img src="docs/assets/style-ja.png" width="48%" alt="ダークテーマで字幕の大きさ、色、位置を調整"></a>
  <a href="docs/assets/logs-ja.png"><img src="docs/assets/logs-ja.png" width="48%" alt="字幕履歴から一文ずつ聞き直して修正"></a>
</p>
<p align="center"><a href="GUIDE.ja.md#captions">字幕スタイル</a> · <a href="GUIDE.ja.md#export">原音再生と修正</a></p>

## 初めて使うとき

1. Full 版または Lite 版をダウンロードし、書き込み可能なフォルダーにすべて展開して `YiFuIF.exe` を起動します。
2. 音源と言語を選びます。まずは内蔵の Tiny で音声を認識し、ローカルの翻訳モデルか設定済みのクラウドサービスを選びます。
3. 翻訳を開始して字幕ウィンドウを表示します。字幕設定で複数組のプレビュー、フォント、色、動きを調整できます。日本語の原文にはふりがなやローマ字を付けられます。

**プライバシー**　クラウドサービスには処理に必要な音声やテキストが送信されます。オンラインの歌詞検索では短い文を、音声による楽曲検索では音声の一部を送信します。録音の前に許可を得てください。[データの取り扱い](GUIDE.ja.md#privacy)

## ガイドとライセンス

[使い方](GUIDE.ja.md) · [よくある質問](GUIDE.ja.md#help) · [ビルド手順](GUIDE.ja.md#build) · [第三者の著作権表示](NOTICE.md#ja) · [利用規約](TERMS.md#ja) · [セキュリティ](SECURITY.md#ja)

译浮if の新規コードは [Apache-2.0](LICENSES.md#apache) で公開しています。[stream-translator-gpt](https://github.com/ionic-bond/stream-translator-gpt) と [stream-translator](https://github.com/fortypercnt/stream-translator) の開発者に感謝します。再利用したコードには元の [MIT ライセンス](LICENSES.md#mit) が適用されます。
