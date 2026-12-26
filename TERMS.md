<p align="center">
  <a href="#zh"><img src="docs/assets/readme/lang-zh.svg" width="91" alt="简体中文"></a>
  <a href="#en"><img src="docs/assets/readme/lang-en.svg" width="91" alt="English"></a>
  <a href="#ja"><img src="docs/assets/readme/lang-ja.svg" width="91" alt="日本語"></a>
</p>

<h1 align="center"><img src="docs/assets/readme/brand.svg" alt="译浮if" width="255"><br><strong>使用条款与隐私</strong></h1>

<p align="center"><strong>Terms　·　利用規約</strong></p>

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
</p>

[Apache License 2.0](LICENSE) · [Upstream MIT](engine/stream_translator_gpt/LICENSE) · [NOTICE](NOTICE) · [Credits](NOTICE.md) · [Security](SECURITY.md)


<a id="zh"></a>

## <img src="docs/assets/readme/agreement.svg" width="30" align="absmiddle" alt=""> **简体中文**

随附的 cuBLAS 库仅供译浮if调用，受 [NVIDIA CUDA 许可协议](https://docs.nvidia.com/cuda/archive/12.8.1/eula/index.html) 约束。原始许可见 runtime/bundled/cuBLAS-12.8.4.1/LICENSE。

适用版本为译浮if 0.3.1。以下说明适用于桌面程序及其文档。软件的使用、复制、修改及再分发依照各部分的许可。第三方模型、媒体、接口服务和平台内容的权利归其各自权利人。

1. 权限。请仅处理你有权使用的内容。录音、转写、翻译或分享前，按适用法律和平台约定取得必要授权和同意。系统声音可能包含通知及其他应用的音频。
2. 数据。默认本地英译中由本机处理。接口转写会发送音频片段及所选的术语和上文，接口翻译会发送文字、指令、命中词条和所选上下文。获取模型列表会使用对应服务的地址和密钥。网络音源、模型下载和第三方服务需要联网，可能产生费用。请先核对服务方的数据政策。主动启用消息推送时，字幕会经指定接口发给接收方。请取得相关授权。关闭 TLS 校验可能导致内容和密钥泄露。
3. 保存与分享。配置与导入会话使用 Windows 当前账户加密。字幕、备份和诊断日志为可读文件。请保护保存位置，反馈前移除账号、密钥、私有链接、字幕和可识别信息。
4. 准确性。自动结果可能含误译、漏字和时间偏差，重要内容请人工核对。软件按适用许可提供。本页说明使用场景与风险，不减少软件许可授予的权利或法律不可排除的权利。
5. 授权范围。请只导入自己的有效会话。不得借此绕过访问控制或在未经许可时分享他人内容。清除本地会话不会撤销服务方会话或删除你导入前的原始文件。
6. 留存。程序默认优先在同级 Data 目录保存文件。不可写时可能回退到本机用户目录。导入会话可设 1–365 天，过期检查在程序运行或下次启动时执行。备份和已导出的字幕需单独管理。项目页面的交互示例使用预设内容，不采集麦克风。网站托管方可能按其政策处理访问记录。
7. 责任与分发。在适用法律允许范围内按许可中的保证与责任条款提供软件。发布修改版或包含运行库、编解码器、模型的包之前，请分别核对许可、归属、修改说明及所需的源代码提供方式。第三方服务的可用性和费用由服务方决定。

<p align="center">
  <a href="README.zh.md"><img src="docs/assets/readme/home-zh.svg" width="140" alt="项目首页"></a>
  <a href="GUIDE.zh.md"><img src="docs/assets/readme/guide-zh.svg" width="140" alt="使用指南"></a>
  <a href="CHANGELOG.md"><img src="docs/assets/readme/changes-zh.svg" width="140" alt="更新日志"></a>
</p>

<a id="en"></a>

## <img src="docs/assets/readme/agreement.svg" width="30" align="absmiddle" alt=""> **English**

The bundled cuBLAS libraries are for use by YiFuIF only and are subject to the [NVIDIA CUDA license agreement](https://docs.nvidia.com/cuda/archive/12.8.1/eula/index.html). See runtime/bundled/cuBLAS-12.8.4.1/LICENSE.

These notes cover 译浮if 0.3.1 and its documentation. The license of each component governs copying, modification and distribution. Third parties retain the rights to their models, services and media.

1. Permission. Only process content you are entitled to use. Obtain the permissions and consent required by law and platform terms before recording, transcribing, translating or sharing. System output can include notifications and other apps.
2. Data flow. The default offline English-to-Chinese mode processes audio on your PC. Transcription APIs receive audio, selected terms and optional context. Translation APIs receive text, instructions, matching glossary entries and selected context. Model lookup uses the selected endpoint and its key. Streams, downloads and remote providers use a network and may incur fees. Review each provider’s data policy. If you enable chat delivery, captions go to the selected recipients. Obtain permission before sharing. Disabling TLS verification can expose credentials and content.
3. Storage and sharing. Windows user encryption protects settings and imported sessions. Transcripts, backups and logs are readable files. Protect their folders. Remove account details, keys, private URLs, transcripts and personal information before reporting an issue.
4. Accuracy. Review important output for omissions, mistranslations and timing errors. The software is offered under its applicable licenses. This guidance does not restrict rights under those licenses or mandatory law.
5. Accounts. Import only your own authorized sessions. Do not bypass access controls or redistribute content without permission. Clearing local credentials does not revoke the provider session or remove your original file.
6. Retention. The application prefers a writable Data folder beside the executable and may fall back to the Windows user folder. Imported sessions can be retained for 1–365 days. Expiry is checked while running or on next launch. Manage exports and backups separately. The website preview uses sample text, without microphone access. The host may process access logs under its own policy.
7. Responsibility and redistribution. Applicable license disclaimers and limitations apply to the extent permitted by law. Before redistributing modified code or binaries, review attribution, modification notices and source distribution requirements for each bundled runtime, codec and model. Providers determine their own fees and availability.

<p align="center">
  <a href="README.en.md"><img src="docs/assets/readme/home-en.svg" width="140" alt="Overview"></a>
  <a href="GUIDE.en.md"><img src="docs/assets/readme/guide-en.svg" width="140" alt="User guide"></a>
  <a href="CHANGELOG.en.md"><img src="docs/assets/readme/changes-en.svg" width="140" alt="Changelog"></a>
</p>

<a id="ja"></a>

## <img src="docs/assets/readme/agreement.svg" width="30" align="absmiddle" alt=""> **日本語**

同梱の cuBLAS ライブラリは訳浮if からの利用に限られ、[NVIDIA CUDA ライセンス契約](https://docs.nvidia.com/cuda/archive/12.8.1/eula/index.html) が適用されます。原文は runtime/bundled/cuBLAS-12.8.4.1/LICENSE にあります。

译浮if 0.3.1 と関連文書に関する案内です。複製、改変、再配布は各部分のライセンスに従ってください。モデル、サービス、メディアに関する権利は各権利者に帰属します。

1. 許可。利用権限のあるコンテンツのみを扱い、録音、文字起こし、翻訳、共有の前に、法令やサービス規約で必要とされる許諾と同意を得てください。PC の音声には他のアプリの音や通知も含まれます。
2. データ。標準のオフライン英中翻訳は PC 内で処理されます。文字起こし API に音声と指定した用語・文脈が、翻訳 API にテキスト、指示、一致した用語・文脈が送信されます。モデル一覧の取得には選択した接続先とそのキーを使います。配信、モデルの取得、外部サービスには通信が必要で、料金が発生する場合があります。各社の規約を確認してください。 チャット送信を有効にすると字幕が指定の宛先に送信されます。共有前に必要な許可を得てください。TLS 検証の無効化には認証情報や内容が漏えいする危険があります。
3. 保存。設定と読み込んだセッションは Windows アカウントに紐づけて暗号化されます。字幕、バックアップ、ログは平文です。保存先を保護し、不具合の報告前に個人情報、鍵、非公開 URL、字幕などを削除してください。
4. 精度。誤訳や認識漏れ、時間のずれが生じることがあります。重要な内容は人が確認してください。適用されるライセンスおよび強行法規上の権利は、この説明により制限されません。
5. ご自身が利用を許可されたセッションだけを読み込んでください。アクセス制御を回避したり、許可なくコンテンツを再配布したりしないでください。ローカルで消去しても、サービス側のセッションと元ファイルは残ります。
6. 保存先は実行ファイルの隣の Data が優先され、書き込めないときはユーザーフォルダーが使われる場合があります。読み込んだセッションは 1〜365 日で期限を設定でき、実行中または次回起動時に確認します。出力ファイルとバックアップは個別に管理してください。紹介ページは例文のみを使用し、マイクにアクセスしません。ホスティング事業者が独自の方針に基づきアクセス記録を扱う場合があります。
7. 法令の範囲で適用ライセンスの免責・責任条項が適用されます。改変版やバイナリを再配布する際は、ランタイム、コーデック、モデルごとに、表示、変更の明示、ソース提供などの要件を確認してください。外部サービスの料金や提供状況は各事業者が決定します。

<p align="center">
  <a href="README.ja.md"><img src="docs/assets/readme/home-ja.svg" width="140" alt="トップ"></a>
  <a href="GUIDE.ja.md"><img src="docs/assets/readme/guide-ja.svg" width="140" alt="使い方"></a>
  <a href="CHANGELOG.ja.md"><img src="docs/assets/readme/changes-ja.svg" width="140" alt="更新履歴"></a>
</p>
