# Fay Tactics 次期設計 — Codex Cloud 申し送り

## 最初に読むこと

ユーザーの最重要方針は、**世界観・共通デザイン・画面モックを先に進め、相談して方向性を決めること。実装は設計合意後**。この引き継ぎは設計フェーズであり、Herdrへのインストール、既存レイアウト・Space・セッション変更、デプロイ、mainへのマージを承認しない。

新しいセッションを「ファイさんが管理するセッション」として扱う依頼。Dotsの会話への直接の送受信機能はこのセッションでは確認できず、通信した事実もない。GitHubの文書とユーザーによる引き渡しを連携経路にする。

## 目的と合意済み方針

- 実ターミナルの隣で、ユニットたちが生き生き動く後期SFC／16bit風のオリジナル戦術マップを設計する。
- 既存の操作性と独立した対話役「軍師ファイ」を維持する。ファイを盤面の小さな駒へ置き換えない。
- 応答要請、グループ切替、集中表示、ドラッグ配置、名簿、クリック時の対象再検証、固定の全文reader、衣装切替を維持する。
- 演出から仕事の成功や進捗を推定しない。不明・未検出・対象なし・確認済みゼロを区別する。
- 非公開原画・個人設定・業務データ・認証情報・実端末ログを公開repoへ移入しない。
- 本引き継ぎ専用ブランチへの公開可能な文書のcommit/pushのみユーザーが明示承認済み。追加実装は未承認。

## Gitの状態

| 項目 | 状態 |
| --- | --- |
| 対象 | https://github.com/toru-oizumi/herdr-fay-tactics |
| 作業開始時ブランチ | `work` |
| 設計引き継ぎの基点SHA | `3696da1df846e675345d02c16486a265be6ec27b` |
| 基点コミット | `docs: propose next Fay Tactics UI and avatar design` |
| 専用ブランチ | `handoff/vnext-design` |
| 引き継ぎ開始時の未コミット変更 | なし |
| 今回追加するファイル | `docs/HANDOFF.md`, `docs/MOCK_COMPARISON.ja.md` |
| 今回更新するファイル | `docs/VERIFICATION.md`（引き継ぎ検証の追記のみ） |

本ファイルを含むコミット自身のSHAは自己参照になるため埋め込まない。引き継ぎ元の最終返信と `git rev-parse HEAD` / リモートブランチを照合する。元の設計書は基点から追跡済みであり、本ブランチにも含まれる。

## 参照資料と確認範囲

1. [次期設計書](NEXT_DESIGN.ja.md)：目的、現行機能、画面階層、モーション、責務分離、段階別の合意・検証。提案を採用済み仕様と誤認しない。
2. [今回の比較資料](MOCK_COMPARISON.ja.md)：3案の説明、動きの提案、画像の受け渡しと限界。
3. [README](../README.ja.md)、[runtime手順](../runtime/README.ja.md)、[ゲート](GATES.md)、[検証記録](VERIFICATION.md)、[公開アートの説明](ART.md)。検証記録中の過去のnative結果と、このセッションの未実施項目を区別する。
4. 現行コード：`runtime/src/mods/fay-tactics-atelier/{model,motion,roam,scene,main}.ts`、`runtime/layouts/fay-tactics.json`。WebのDOM/CSS/CanvasをそのままHerdrで利用できる前提にしない。
5. https://github.com/toru-oizumi/fay-assets （private、次セッションで読み取り権限を確認）。読み取り確認SHA：`34e00e6cd5ebbe5e37b136d30e0eb7a4040a733c`。`AGENTS.md`、`README.md`、`catalog/fay-design-v01.md`、`catalog/fay-proportion-spec-v01.md`、`catalog/fay-c-motion-v01.md`、`catalog/herdr-fay-tactics-v02.md`、`skills/fay-avatar-rig/SKILL.md` を参照した。画像原本や権利メタデータ全体の実見・照合は今回行っていない。公開repoへ資料や原画を転載しない。
6. ユーザーが提示した3サイト：
   - https://fay-avatar-lab.oisois1126.chatgpt.site
   - https://fay-command-map.oisois1126.chatgpt.site
   - https://agent-control-board.oisois1126.chatgpt.site

3サイトの内容は未確認。ブラウザー解析機能のエラー、画面表示の `ERR_TUNNEL_CONNECTION_FAILED`、HTTPクライアントのトンネル403を観測した。サイト停止やbot拒否とは断定していない。接続許可3ドメインを環境設定ドラフトに保存したが、保存は実行・反映・公開と別。引き継ぎ作業開始時の環境statusは通信ポリシー `unrestricted` / `enforced` を返したため、以前の制限が続いていると決めつけず再確認する。3サイトの再アクセス自体はまだ未実施。

## Avatar Lab / キャラクターに関する引き継ぎ

Web版Labの実動作を観察したわけではない。以下は設計書およびprivate repo文書から得た知見。

- 瞬き・視線・呼吸・重心は同周期ループを避け、有界な間隔とイベント優先順位で設計する。
- 可動部、前景、隠れた下地、anchor、親子関係、描画順を分離する。袖を動かす際に下の服まで歪めない。
- 顔・頭の保護領域、neutral完全復帰、閉眼中の視線不変、実際に動いたことの検出を組み合わせる。画素差分だけで美観合格にはしない。
- 欠損・エラー・motion OFF時は確認済み静止画へ戻す。非表示時は新規演出判断を停止。
- assets文書上の現行マスタはC v1.1、全身通常衣装v02（約3.8頭身）。本人左側の白／ティールのひし形2個など左右の識別要素を維持。方向差分を単純反転で作らない。
- 公開Herdrの既存軍師ポートレートとprivateの現行マスタは同一資産ではない。既存軍師を維持する今回の要件と、将来のマスタ整合をどう両立するかはユーザーと相談する。無断で差し替えない。

## 採用・未決事項

採用済みなのは「設計先行」「既存操作性と軍師ファイの維持」。A/B/Cの採用、統合案、キャラクター刷新、モーション数値、レンダリング方式は未決。前セッションの生成画像を承認済みUIと扱わない。

次に相談する論点：世界観の基本（陽光／夜／雨上がり）、ファイのサイズと現行絵の扱い、地形と情報量の配分、380/500/660pxでの優先順位、動きの強さとOFF、共通デザインを3サイトとどこまで揃えるか。まず静的比較で決める。

## Cloud開発環境

Linux x86_64。既存の隔離済みcheckoutを使用し、明示依頼なしにworktreeを作らない。Node `24.23.0`（`.node-version`）、TypeScript `7.0.2`、Biome `2.6.10`、`@types/node` `24.10.1`、actionlint `1.7.12`、gitleaks `8.30.1`。このセッションの指定Node付属npmは `11.21.3`。Herdr App想定は `0.1.21`、今回のLinux環境でnative受入はしていない。

インストール用scriptと開始手順はCloud設定ドラフトに保存済み。ただし新環境に反映・公開済みとは断定しない。残存プロセスや別repoの参照用checkoutの復元を前提にしない。常駐サービス、DB、provider認証、有料モデル呼び出しは合成開発に不要。

以下はリポジトリルートで実行する。既存snapshotにツールがあればダウンロードを省き、PATHとcacheを有効化する。

```sh
set -eu
cd /workspace/herdr-fay-tactics
test "$(uname -s)" = Linux
test "$(uname -m)" = x86_64
mkdir -p .local/node-download
(
  cd .local/node-download
  curl -fsSLO https://nodejs.org/dist/v24.23.0/SHASUMS256.txt
  curl -fsSLO https://nodejs.org/dist/v24.23.0/node-v24.23.0-linux-x64.tar.xz
  rg ' node-v24.23.0-linux-x64.tar.xz$' SHASUMS256.txt | sha256sum -c -
  tar -xf node-v24.23.0-linux-x64.tar.xz
)
export PATH="$PWD/.local/node-download/node-v24.23.0-linux-x64/bin:$PWD/.local/ci-tools:$PATH"
export npm_config_cache="$PWD/.local/npm-cache"
GITHUB_WORKSPACE="$PWD" GITHUB_PATH="$PWD/.local/ci-path" sh scripts/install-ci-tools.sh
npm ci --ignore-scripts
npm --prefix runtime ci --ignore-scripts
npm run check:edit
npm run validate -- --audit --probes
```

初回npm installは既定cache先に書き込めず失敗したが、上記のignored local cacheで成功した。TLS・パッケージ整合性・配布物checksum検証は維持した。ツールの版は `mise.toml` と一致する公式CI archiveを既存scriptで導入した。`mise` 自体を導入済みとはしていない。

編集後は `npm run check:edit`、commit前は `npm run validate`、公開前は `npm run validate -- --audit --probes`。個別確認は `npm test`、`npm --prefix runtime test`、`npm --prefix runtime run build`。`runtime/mods` の生成ESMはignored、手編集しない。optional hookの自動承認・グローバル設定変更はしない。

## 検証結果と限界

環境セットアップ後とユーザーの再確認依頼時、`npm run validate -- --audit --probes` は終了コード0で完了。公開境界、strict types、lint/format、canonical TS build、移行安全性、合成テスト、synthetic preview、runtime check、actionlint、gitleaksのファイル／Git履歴検査、依存監査、negative probesが通過した。実行件数を記録していないため推定件数は記さない。

Herdr実機への導入、GPU描画、物理スクロール／選択、キー入力／フォーカス復帰、連続モーション、狭幅での実機性能、3サイトの実動作は未検証。生成モックはnativeスクリーンショットではなく、見た目の候補。公開用の新しいキャラクター素材は追加していない。

## 最初の作業

1. 対象repoを `handoff/vnext-design` で開き、`git status --short` とHEADを最終返信のSHAと照合する。既存変更を保護。
2. `AGENTS.md`、本書、`NEXT_DESIGN.ja.md`、`MOCK_COMPARISON.ja.md` を読む。NodeとPATHを有効化し、必要ならlocked install。設計文書を編集したら既存ゲートを実行。
3. 元PNGが添付されているか確認。なければ比較文書から議論を継続できるが、元の絵を見たとは言わない。元セッションの生成画像はGitやCloud snapshotで自動共有されない。
4. 3サイトを再確認。失敗時は状態とネットワークを診断し、認証情報をチャットに要求しない。Dotsから直接読んだ／送ったと装わない。
5. private assetsの利用権限と資料を確認し、必要な画像は実見＋用途メタデータ照合。原画は公開repoへコピーしない。
6. 世界観と共通デザインをユーザーと相談。次のモックは同一合成データ、同一情報階層、380/500/660pxで比較し、地形だけの差とレイアウトの差を混同しない。設計合意まで実装しない。

## 次セッションに渡す依頼文

> `toru-oizumi/herdr-fay-tactics` の `handoff/vnext-design` を開き、`docs/HANDOFF.md`、`docs/NEXT_DESIGN.ja.md`、`docs/MOCK_COMPARISON.ja.md` を読んで続けてください。世界観・共通デザイン・画面モックを先に相談して決めます。既存の操作性と軍師ファイを維持してください。3サイトとprivateのfay-assetsは確認範囲を区別してください。実装、実機反映、mainへのマージ、デプロイはまだ行わないでください。添付した比較PNGは未採用の静的案です。
