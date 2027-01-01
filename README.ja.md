# Fay Tactics

[English](README.md) | [日本語](README.ja.md)

実ターミナルの隣に置くHerdrの戦術コンパニオンです。正規レイアウトは **Fay-tactics**。小さな自律移動、ドラッグ配置、再検証する端末選択、優しい声かけ、現発言の折り返し/スクロール、内容を固定する全文reader、5衣装を統合しています。旧roam試作は通常版へ移行します。TypeScriptの正規ソースは `runtime/src/mods`、Herdr用ESM生成物はインストール前に `runtime/mods` へビルドします。旧ビジュアル実験は履歴・テスト用で、標準installerではありません。

ローカルの状態表示・移動支援で、ゲームや権限管理ではありません。対象未設定/対象なし/未検出/確認済みゼロ/部分報告・不明を区別します。駒クリックは現在のIDを再検証し、端末入力は送りません。会話は明示設定したローカルprovider CLIを使い、合成チェックは認証・ネットワーク・有料モデル呼出しなし。原寸アートはprivate fay-assetsに置き、公開repoはレンダリング用のオリジナル素材だけです。任意のタイトル原画はローカル専用で、同梱・上書きしません。

## 前提と初回セットアップ

Herdr App **0.1.21**、Node **24.23.0**、TypeScript **7.0.2**、Biome **2.6.10**、actionlint **1.7.12**、gitleaks **8.30.1**。任意のrepo内Codex hookは **0.175.0** で確認した方式で、通常の利用者承認が必要です。locked依存/ツールの導入とadvisory auditには通信が必要ですが、導入後のfixture実行はオフラインです。

```sh
git clone --branch feat/unified-fay-tactics https://github.com/toru-oizumi/herdr-fay-tactics.git
cd herdr-fay-tactics
npm ci --ignore-scripts
npm --prefix runtime ci --ignore-scripts
mise install
npm run check:edit
npm run validate -- --audit --probes
```

すぐ動く合成例:

```sh
npm --prefix runtime test
npm test
```

## 導入・移行・アンインストール

新規導入では通常版レイアウトとmodだけを作り、設定・キー・既存のローカルタイトル画像を保持します。汎用サンプルのグループはローカルで設定し、個人のグループ/provider設定をコミットしないでください。

```sh
npm --prefix runtime run build
node scripts/install-runtime.mjs
```

表示するときは **⌘⇧P → Layout: Fay-tactics** を選びます。

既存環境の `--update` は通常版/roamのレイアウト・modと設定/キーを走査対象外へ退避。roam設定があれば引き継ぎ、画面は切り替えません。出力されたバックアップを確認してから明示的な完了操作を行います。旧独自field/hero名はローカル対応付けが必要な場合があり、installer APIには個人設定を公開せず準備したlayoutを渡せます。

```sh
node scripts/install-runtime.mjs --update
node scripts/install-runtime.mjs --finish-migration
```

完了操作は利用者が呼ぶnative入口です。Fay/roamがアクティブな場合だけ通常版を選び、描画エラーがなくSpace/タブ/ペインが同じことを確認してから、旧roamレイアウト/modだけをバックアップへ移動します。失敗時は旧候補を残します。再起動・端末入力なし。Herdr管理外のエージェントがfocused session制約を迂回するために実行してはいけません。分離環境には `--home <app-home>` を指定でき、symlinkの導入先は拒否します。

アンインストールは先に本人が別レイアウトを選び、通常版レイアウトと管理対象のコンパニオン/reader modだけを走査対象外へ移動。既存タイトルmod/画像は保持します。復元は出力された退避先のレイアウト/modを使用し、その後の変更があるグローバル設定/キーを上書きしたりセッションを削除したりしないでください。再起動不要です。

## 共通人格設定（任意・private）

[fay-assets の人格正本](https://github.com/toru-oizumi/fay-assets/blob/main/catalog/fay-persona.md) を Muse / Dots / Herdr 共通のキャラクター設定とする。公開repoは汎用の標準人格・Herdr固有の運用制約だけを保持し、導入・ビルド・テストにprivate repoへのアクセスを要求しない。

正本を確認したうえで、`FAY_ASSETS_DIR` をアクセス権のあるローカルcheckoutに設定し、明示的に配置する。正本を更新したら同じコピーを実行する。既存のローカル人格を置換するので、更新前に差分を確認する。

```sh
# FAY_ASSETS_DIR points to your authorized local fay-assets checkout.
app_home="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
install -m 600 "$FAY_ASSETS_DIR/catalog/fay-persona.md" "$app_home/fay-character-persona.md"
```

手動・自動の会話ごとに、このローカルファイルだけを読み、Claude Code / Codex の両方の会話に適用する。先頭に `<!-- fay-persona:v1 -->`、続けて空でないMarkdown、全体12,000文字以内。バックグラウンド取得・認証追加・private CI依存はない。未配置・形式不正・読取不可の場合は標準人格に戻り、**接続診断** で適用中の人格を確認できる。配置は全グループの設定済み会話providerに人格本文を送信することへの明示的な選択であり、共通の人格・口調に限り、認証情報・グループ固有情報・端末ログ・個人や業務の秘密情報を含めない。ツール権限・スコープ・認証・状態の正確性・文字数制約は変えず、既存履歴を保持する。オフライン/状態表示の固定文言は汎用かつ事実ベースのまま。ローカルファイルを削除すれば標準人格に戻る。

## 動作と検証

同時1体が手動拠点から上下左右1マス以内の空き・未予約マスへ移動。応答要請/不明/完了は停止し、ドラッグが優先です。ウィンドウ/レイアウトの非表示では移動判断を止め、満員なら動きません。現発言は折り返し/スクロールし、**全文 ↗** では新しい発言が届いても開いた内容を固定。文字選択とEsc/閉じるに対応します。過去の省略済み履歴は復元できず、新しい返答は1600字まで保持。肖像クリックで衣装切替。新しい口調は今後の返答へ適用し、既存会話を保持します。

```sh
npm run check:edit
npm run validate -- --audit --probes
herdr-app check "$HOME/.config/herdr-app/mods/fay-tactics-atelier"
herdr-app check "$HOME/.config/herdr-app/mods/fay-speech-reader"
```

共通入口は旧版検証、通常版TSのbuild/lint/format/test、移行安全テスト、workflow/secret静的検査、任意のaudit/失敗probeを実行。CIはlocked install、read-only権限、SHA固定Actionsを使いPRに秘密を渡しません。合成・独立native読み込み/描画チェックを、実表示・物理スクロール/選択・フォーカス復帰の確認とは扱いません。[検証記録](docs/VERIFICATION.md)、[runtime手順](runtime/README.md)、[ゲート](docs/GATES.md)を参照。private素材カタログの既存不整合は別repoの事項です。

## 早い検知とトラブルシュート

```sh
npm run hooks:install
npm run check:edit
```

Git pre-commitはrepo内だけです。任意のCodex PostToolUse hookは `/hooks` またはSettings > Hooksで本人が承認し、それまでは編集後に共通コマンドを手動実行。グローバル設定は変えません。エラーを修正して提示コマンドを再実行し、自動修正は整形だけに限定。hook無効時もCI必須チェックは維持します。

安全な隣接マスがなければ停止は正常です。不明/未検出を待ちゼロと読まないでください。provider問題は既存の接続診断と `runtime/examples` を使い、認証を公開しないでください。移行が別レイアウトや描画/端末文脈の不一致で止まったら試作を残し、退避結果を確認します。native window状態は非関数のグローバルとは別に `herdr` からimportする必要があります。作業シェルの再起動で解決しないでください。
