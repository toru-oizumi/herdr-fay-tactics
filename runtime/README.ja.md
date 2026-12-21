# 正規Fay Tactics runtime

[English](README.md) | [日本語](README.ja.md)

`src/mods` のTypeScriptを編集し、`mods` にHerdr用ESMを生成します。標準レイアウトは `fay-tactics`。移動・全文表示・新衣装を統合しました。グループ/fieldは汎用名で、個人設定をソースへ含めません。レンダリング用画像は同梱し、原画と任意のタイトル画像はprivate/ローカルに保持します。

```sh
npm ci --ignore-scripts
npm run check
npm run build
```

導入/移行はルートの `scripts/install-runtime.mjs` を使用。両版を退避し、個人propsとタイトル画像を保持し、明示的な安全確認付き完了操作までは使用中roamを候補に残します。初回導入・範囲・復元・hooks・制限は[英語](../README.md)と[日本語](../README.ja.md)のルート手順を参照。合成テストを実表示やフォーカス復帰の確認とは扱いません。
