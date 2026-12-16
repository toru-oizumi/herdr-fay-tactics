# Canonical Fay Tactics runtime

[English](README.md) | [日本語](README.ja.md)

Edit `src/mods` TypeScript and build generated ESM into `mods`. The standard layout is `fay-tactics`; movement, full-text speech and new outfit variants are integrated. Generic group names/fields keep personal configuration out of source. Render-sized assets are bundled; source artwork and optional title art stay private/local.

```sh
npm ci --ignore-scripts
npm run check
npm run build
```

Install/migrate with the root `scripts/install-runtime.mjs`. It backs up both versions, preserves private props and title assets, and leaves active roam selectable until the explicit guarded finish. See the [root English guide](../README.md) and [Japanese guide](../README.ja.md) for setup, scope, rollback, hooks and limitations. Synthetic tests are not live-display or focus-return evidence.
