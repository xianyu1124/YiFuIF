# 安全反馈 · Security · セキュリティ

## 简体中文

**0.14.0 升级提示**　早期试用包中选装的识别扩展使用旧版 Transformers。更新程序后请重新安装扩展。新版仅加载新清单对应的扩展目录，可复用已有模型权重。请保持证书校验开启。

请在最新版本上用测试内容复现问题。仓库启用私密漏洞报告后，请在 Security 中选择 Report a vulnerability。若未启用，请先在 Issues 请求私下联系维护者，不要在公开讨论中描述可利用细节。仅提供版本、影响范围、脱敏复现步骤。不要上传 Data、会话文件、访问密钥、完整日志、私有链接、音频、字幕或个人信息。

如果误发凭据，请尽快在对应服务撤销并更换。删除一条消息或一个文件可能仍会留下历史副本。普通问题请使用虚构示例。参阅 [使用条款](TERMS.md)。

## English

**Upgrading a 0.14.0 preview**　Reinstall optional speech engines after updating. Preview builds included an older Transformers dependency. This build loads only the extension directory matching its new manifest and can reuse cached model weights. Keep TLS verification enabled.

Reproduce with synthetic inputs on the latest version. If enabled, use Security → Report a vulnerability. Otherwise request a private contact in Issues without posting exploit details. Send the version, impact and a minimal redacted reproduction privately. Never attach Data, credentials, session files, raw logs, private URLs, recordings, transcripts or personal information. Revoke and replace exposed credentials with the provider. Removing a file or comment may leave prior copies.

## 日本語

**0.14.0 試用版からの更新**　試用版の認識拡張は旧版の Transformers を使用していました。更新後に拡張を再導入してください。新しい依存ファイル一覧に対応するディレクトリのみを読み込み、取得済みの重みを再利用できます。TLS 検証は有効にしてください。

最新バージョンとテスト用データで確認してください。利用可能な場合は Security → Report a vulnerability を使用してください。無効の場合は詳細を公開せずに Issues で非公開の連絡方法を確認します。バージョン、影響と匿名化した再現手順のみを共有してください。Data、認証情報、セッション、未加工ログ、非公開 URL、録音、字幕、個人情報は添付しないでください。漏えいした認証情報は提供元で失効・再発行してください。
