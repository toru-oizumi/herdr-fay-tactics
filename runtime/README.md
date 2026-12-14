# Fay Tactics runtime

Herdr 用の戦術ボードです。TypeScript の編集元は `src/mods/` にあり、`npm run build` で Herdr が読み込む ESM JavaScript を `mods/` に生成します。Node.js のバージョンは `.node-version` を参照してください。

```sh
npm ci --ignore-scripts
npm run check
npm run build
```

`npm run typecheck` が型を検査し、`npm run lint` と `npm run format:check` が Biome のチェックを実行します。整形を書き込む場合は `npm run format` を使います。合成ホストのテストではグループ切替、Space 作成、マップのページングとドラッグ、衣装切替を検証します。

インストール時は、ビルド後の `mods/fay-tactics-atelier` と `mods/fay-title-card` を Herdr の `mods/` に配置します。新しい構成には `layouts/fay-tactics.json` のサンプルを使えます。既存のレイアウトでは、各グループに任意で `field` と `hero` を指定できます。値は `private`、`harbor`、`sanctuary` です。主人公の Space 名と一致させるため、`names` の先頭にその名前を指定します。既存のグループ名や接頭語はそのまま利用できます。

ファイとの会話を使う場合は、`examples/fay-tactics-providers.example.json` を元に Herdr の設定ディレクトリへ `fay-tactics-providers.json` を作成し、グループの表示名とローカル CLI プロファイルを合わせます。旧会話のプロファイル識別子が異なる場合には、そのグループの設定に `legacyRoute` を指定できます。

画像は `mods/*/assets/` に収録しています。
