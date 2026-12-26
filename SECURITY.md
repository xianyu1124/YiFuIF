<p align="center">
  <a href="#zh"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="#en"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="#ja"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>安全反馈</strong></h1>

<p align="center"><strong>Security　·　セキュリティ</strong></p>

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
</p>


<a id="zh"></a>

## <img src="docs/assets/readme/secure.svg" width="30" align="absmiddle" alt=""> **简体中文**

自动检查更新会连接 GitHub，可在「设置 → 软件更新」中关闭。更新请求不含账号令牌、字幕或用户配置。从 v0.2.0 起，程序校验发布信息签名以及文件大小和 SHA-256。v0.1.0 仅核对大小和 SHA-256。仅加载可信来源的本地字体文件。

直播组件仅在手动检查或安装时访问 PyPI。通过 HTTPS 获取软件包，核对 PyPI 提供的 SHA-256 后试载。组件更新独立于应用签名更新。请保护程序目录的写入权限。

**试用版升级提示**　早期试用包中选装的识别扩展使用旧版 Transformers。更新程序后请重新安装扩展。新版仅加载新清单对应的扩展目录，可复用已有模型权重。请保持证书校验开启。

请在最新版本上用测试内容复现问题。仓库启用私密漏洞报告后，请在 Security 中选择 Report a vulnerability。若未启用，请先在 Issues 请求私下联系维护者，不要在公开讨论中描述可利用细节。仅提供版本、影响范围、脱敏复现步骤。不要上传 Data、会话文件、访问密钥、完整日志、私有链接、音频、字幕或个人信息。

如果误发凭据，请尽快在对应服务撤销并更换。删除一条消息或一个文件可能仍会留下历史副本。普通问题请使用虚构示例。参阅 [使用条款](TERMS.md)。

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="CHANGELOG.md"><img src="docs/assets/readme/changes-zh.svg" width="140" alt="更新日志"></a>
</p>

<a id="en"></a>

## <img src="docs/assets/readme/secure.svg" width="30" align="absmiddle" alt=""> **English**

Automatic checks contact GitHub and can be disabled under Settings → Software updates. Requests exclude account tokens, captions and local settings. Starting with v0.2.0, the app checks the release metadata signature, file size and SHA-256. Version 0.1.0 checks size and SHA-256 only. Load local fonts only from sources you trust.

Manual tool checks and installs contact PyPI. The app verifies packages against SHA-256 digests from PyPI over HTTPS before loading them. This is separate from signed app updates. Restrict write access to the app folder.

**Upgrading from a preview build**　Reinstall optional speech engines after updating. Preview builds included an older Transformers dependency. This build loads only the extension directory matching its new manifest and can reuse cached model weights. Keep TLS verification enabled.

Reproduce with synthetic inputs on the latest version. If enabled, use Security → Report a vulnerability. Otherwise request a private contact in Issues without posting exploit details. Send the version, impact and a minimal redacted reproduction privately. Never attach Data, credentials, session files, raw logs, private URLs, recordings, transcripts or personal information. Revoke and replace exposed credentials with the provider. Removing a file or comment may leave prior copies.

<p align="center">
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/changes-en.svg" width="140" alt="Changelog"></a>
</p>

<a id="ja"></a>

## <img src="docs/assets/readme/secure.svg" width="30" align="absmiddle" alt=""> **日本語**

自動更新チェックは GitHub に接続し、「設定 → ソフトウェア更新」でオフにできます。認証トークン、字幕、設定は送信しません。v0.2.0 以降はリリース情報の署名、ファイルサイズ、SHA-256 を検証します。v0.1.0 はサイズと SHA-256 のみを照合します。信頼できる提供元のフォントだけを読み込んでください。

ツールの確認や導入を手動で行う際に PyPI に接続します。HTTPS で取得したパッケージを PyPI の SHA-256 と照合してから試験的に読み込みます。アプリ本体の署名付き更新とは別の仕組みです。保存先の書き込み権限を適切に設定してください。

**試用版からの更新**　試用版の認識拡張は旧版の Transformers を使用していました。更新後に拡張を再導入してください。新しい依存ファイル一覧に対応するディレクトリのみを読み込み、取得済みの重みを再利用できます。TLS 検証は有効にしてください。

最新バージョンとテスト用データで確認してください。利用可能な場合は Security → Report a vulnerability を使用してください。無効の場合は詳細を公開せずに Issues で非公開の連絡方法を確認します。バージョン、影響と匿名化した再現手順のみを共有してください。Data、認証情報、セッション、未加工ログ、非公開 URL、録音、字幕、個人情報は添付しないでください。漏えいした認証情報は提供元で失効・再発行してください。

<p align="center">
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/changes-ja.svg" width="140" alt="更新履歴"></a>
</p>
