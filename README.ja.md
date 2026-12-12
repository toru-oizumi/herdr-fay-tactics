# Fay Tactics Atelier

[English](README.md) | [日本語](README.ja.md)

> 見た目を作り直すレビュー用ブランチです。新しい地形、大きな表情の読める顔、紺と金の会話枠を使い、左側のプレビューと native 実装は同じ描画要素・パレット・座標から生成します。状態判定とフォーカスのルールは維持しています。この版の Mac ウィンドウへの導入・目視確認は行っておらず、native の性能確認も残っています。

Herdr 用のオリジナルな16ビット風タクティカルサイドバーです。格子状の高原、番号付きの駒、ピクセル絵の軍師、会話枠、ページ付き名簿を表示します。右側はアクティブタブの**実ターミナル**です。

![合成デザイン図](preview.svg)

## 用途と対象外

個人用のローカルスペースの状態表示と移動を助けます。ターミナルエミュレータ、エージェント起動機能、ゲーム、無人操作機能、権限管理機能ではありません。mod は `spaces()`、`agents()`、`machines()`、layout props を読み、唯一のコマンドとして `agent.focus` を呼びます。端末への入力送信、プロセス起動、ファイル読み取り、通信はしません。インストーラと開発スクリプトは別の道具で、以下の範囲でファイルを操作します。

既定の対象は名前を明示したローカルの**スペース** `Fay Tactics` との完全一致です。同名のタブだけでは対象になりません。新規レイアウト内の mod props の `scopeName` を変えると別の個人用スペースを選べます。明示的な空文字は未設定です。リモート・自動命名のスペースは除外し、複数の同名対象は曖昧な状態として扱います。対象外の作業場所には Herdr 本来のナビゲーションから移動できますが、この名簿には出しません。グローバルの次エージェント順序も変更しません。

| 確認できた状態 | 表示 |
| --- | --- |
| 設定した対象が空文字 | 対象未設定 |
| 名前付きローカル対象との完全一致なし | 対象なし |
| 対象はあるが状態報告するエージェントなし | エージェント未検出 |
| 接続準備中・利用不可、対象重複、不完全・未知の報告 | 状態不明 |
| 検出した報告が有効で blocked なし | 確認できた入力待ち 0件 |
| 有効な blocked 報告あり | 入力待ち N件 |

報告がないことから入力待ちゼロとは判断しません。一部が不明でも既知の駒は表示し、件数は不明のままにします。地図と名簿は1ページ8体で、入力待ちを先に、次にアドレス順で並べます。駒と名簿のどちらをクリックしても、その時点の対象スペース・タブ・既知の状態を再確認して、その端末だけのフォーカスを要求します。古い表示や退出した駒から別の作業場所には移動しません。進行中・入力待ち・完了・待機を文字・記号・色で区別し、未知の状態は `?` です。高さが足りなければ左全体をスクロールできます。絵は画像ローダーの差を避けるため native の矩形で描きます。

## 前提バージョン

- Mac の Herdr app **0.1.21** で確認しました。互換版には `machines()`、`agent.focus`、同梱の `sheet-side`・`sheet-tabs`・`sheet-pane` など使用 API が必要です。更新後は再確認してください。
- 開発には Git、Node **24.23.0**（`.node-version`）、npm、既存 lockfile が必要です。Herdr に配る runtime npm 依存はありません。
- 全静的検査には actionlint **1.7.12** と gitleaks **8.30.1** を使います。repo の `mise.toml` または同じ公式バイナリで用意します。TypeScript **7.0.2** と Biome **2.6.10** は npm の開発依存として固定しています。
- ツール・依存の取得と脆弱性情報の照会には通信が必要です。準備後の合成テストとオフライン検証には、通信・認証・モデル呼び出し・有料 API は不要です。

## 初回セットアップとすぐ動く例

```sh
git clone https://github.com/toru-oizumi/herdr-fay-tactics.git
cd herdr-fay-tactics
npm ci --ignore-scripts
mise install
npm run check:edit
npm run validate -- --audit --probes
```

Herdr のウィンドウがなくても、合成 fixture をすぐ実行できます。

```sh
npm test
node scripts/preview.mjs
```

fixture は [test/fixture.json](test/fixture.json) です。`preview.svg` は実装と同じ共有 scene のオリジナル絵と合成テキストから生成した図で、**セッション画面の撮影ではありません**。再生成した内容がコミット済みプレビューと一致することを編集時検証で確認します。

## 分離した導入とアンインストール

repo ルートで実行します。

```sh
herdr-app check mods/fay-tactics-atelier
node scripts/install.mjs
herdr-app do layout.switch '{"name":"fay-tactics-atelier"}'
herdr-app status
```

インストーラは `HERDR_APP_HOME` があればそこを、なければ Herdr 既定の設定場所を使います。新規の `fay-tactics-atelier` レイアウトと6個の mod ソースだけをコピーします。どちらかの名前が既存なら停止し、設定・キー・生成済みホスト型はコピーせず、セッションも起動・再起動しません。別の app home は `node scripts/install.mjs --home <app-home>` で指定し、Herdr CLI も同じ app home を使うよう設定してください。左は640論理ピクセル固定、残りは Herdr 本来のアクティブタブとターミナルのテーマを使います。

名前が重複したら止め、新規レイアウト・mod と参照箇所の名前を変えてから導入します。`main`、既存 Fay Tactics、他人の設定を上書きしないでください。新規レイアウトの `scopeName` prop で既存の個人スペースを指定できます。mod 自身はスペースを作りません。構造と動作は [RECIPE.md](RECIPE.md) を参照してください。

削除する際は、まず Herdr のレイアウト選択から**直前に使っていたレイアウト**へ戻り、実行します。

```sh
node scripts/install.mjs --remove
```

必要なら導入時と同じ `--home <app-home>` を付けます。削除前にレイアウトと6個のソースをこの checkout と比較します。変更済み、symlink、不明な追加ファイルがあれば停止するので、バックアップして手動で削除してください。未変更の新規 Atelier ファイルと既知の mod 生成メタデータだけを削除し、他のレイアウト・設定・キー・セッションは保持します。

## hooks の範囲と失敗時の修正

```sh
npm run hooks:install
```

`core.hooksPath` を**この repo だけ**に設定します。pre-commit は全オフライン検証を実行し、検証した作業ツリーと stage 内のソースを揃えるため、未 stage の追跡済み変更がある場合は拒否します。その変更を stage または stash し、報告された問題を修正して commit をやり直します。repo の hook 設定を外す場合は `git config --local --unset core.hooksPath` を使えますが、CI の検査は残ります。

repo 内の `.codex/hooks.json` は、対応する編集・shell ツールの後に PostToolUse で `npm run check:edit` を実行します。Codex **0.175.0** で hooks 対応を確認しました。通常の `/hooks` または Settings > Hooks での確認・信頼が必要で、自動承認はしません。確認前はコマンドを手動実行してください。編集後 hook は完了した変更を検知するもので、変更を取り消せません。グローバル設定・hook や既存 harness の hook は変えません。

失敗したらファイル・行・理由を読み、コードを直して指定コマンドを再実行します。型エラー、assertion 失敗、ツール不足、私的ファイルの混入は手動修正します。`npm run format` は機械的な整形だけです。hook は動作の自動修正や失敗の無視をしません。隔離した負のプローブで、編集 hook の失敗、実際の pre-commit 拒否、修正後の commit 成功を再現します。

## ローカルと CI の検証

| 入口 | 検査 |
| --- | --- |
| `npm run check:edit` | 公開ファイル境界、production JS の strict checkJs、lint・整形、合成テスト、プレビュー一致 |
| `npm run validate` | 編集時検査と actionlint、gitleaks のファイル・履歴検査（秘密値は伏字） |
| `npm run validate -- --audit --probes` | 全検査、現在の registry 脆弱性情報、隔離した負のゲートプローブ |
| `node scripts/native-check.mjs` | 別枠の Mac native 初期描画検査。GPU レイアウトやクリックのテストではありません |

GitHub Actions は PR と main への push で同じ全検証入口を実行します。依存は `npm ci --ignore-scripts`、外部 Actions は検証した完全な commit SHA、Linux 用静的ツールの archive は SHA256 で固定します。権限は読み取りだけで、checkout の認証情報を残さず、PR コードに secrets を渡しません。デプロイや本番 workflow はありません。runner イメージと registry の脆弱性情報は変化します。branch protection は所有者の設定で、勝手には有効化しません。

[検証記録](docs/VERIFICATION.md) はローカル、GitHub CI、実機の結果を区別しています。合成テスト成功だけでは実際のポインタ・キーボードフォーカスを証明しません。[ゲートの根拠](docs/GATES.md) と [AGENTS.md](AGENTS.md) に各検査と変更可能範囲・完了条件を記載しています。

## トラブルシュート

- **駒が出ない：** 同名タブではなく、名前付きローカルのスペースとの完全一致を確認します。通常の shell や OSC 7501 を報告しない agent は未検出であり、待機の確認ではありません。件数の解釈前に接続を確認します。
- **状態不明：** 接続準備、名前重複、不完全・未知の報告を調べます。不明をゼロに変えて問題を隠さないでください。
- **クリックしても移動しない：** 表示後に駒が消えたか移動した可能性があります。対象スペースとタブを再確認し、`herdr-app status` でホストのエラーを調べます。Mac の実クリックは mock と別に確認します。
- **ツールがない・版が違う：** 上記の版を用意し、`npm ci --ignore-scripts` 後に失敗した入口を再実行します。検査は省略しません。
- **導入・削除を拒否：** 名前重複または個人の変更を検出しています。既存ファイルを保持し、新しい名前を使うか変更をバックアップしてから手動削除します。
- **ウィンドウが低い：** 左側をスクロールします。幅は640論理ピクセル必要です。

## 公開可能な素材

新規の一般化したコード、オリジナルのピクセル絵、合成サンプルだけを入れます。非公開素材の原本・履歴、第三者のゲーム素材、会社ロゴ、個人パス、認証情報、実セッションのスクショは含めません。図にも個人・業務セッションの内容はありません。[MIT ライセンス](LICENSE) で提供し、Herdr Gallery への提出は含みません。
