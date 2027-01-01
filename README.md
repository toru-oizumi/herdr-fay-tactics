# Fay Tactics

[English](README.md) | [日本語](README.ja.md)

A native Herdr tactical companion beside your real terminal. The canonical layout is **Fay-tactics**: bounded unit roaming, drag placement and validated terminal selection, varied companion speech, inline wrapped/scrollable messages, a frozen full-text reader, and five outfits. The former roam trial is migrated into this layout. TypeScript source lives in `runtime/src/mods`; generated ESM in `runtime/mods` is rebuilt before installation. Legacy visual experiments remain for historical tests and are not the default installer.

It is a local status/navigation companion, not a game or permission manager. Status projection distinguishes unconfigured, absent, undetected, confirmed zero and partial/unknown reports. Unit clicks revalidate live identity and never send terminal input. Conversation uses an explicitly configured local provider CLI; synthetic checks need no credentials, network or paid model calls. Original-size artwork stays in private fay-assets; this repository includes rendering-sized original assets only. Optional title artwork is local-only, not bundled or overwritten.

## Requirements and setup

Herdr App **0.1.21**, Node **24.23.0**, TypeScript **7.0.2**, Biome **2.6.10**, actionlint **1.7.12**, gitleaks **8.30.1**. The optional repo-local Codex hook was assessed with Codex **0.175.0**; it still needs normal user trust/approval. Network is needed for locked dependency/tool provisioning and advisory audit; fixture execution is offline afterward.

```sh
git clone --branch feat/unified-fay-tactics https://github.com/toru-oizumi/herdr-fay-tactics.git
cd herdr-fay-tactics
npm ci --ignore-scripts
npm --prefix runtime ci --ignore-scripts
mise install
npm run check:edit
npm run validate -- --audit --probes
```

Immediately runnable synthetic examples:

```sh
npm --prefix runtime test
npm test
```

## Install, migrate and remove

Fresh installation creates only the canonical layout and its mods, preserving settings/keys and existing local title art. Customize the generic sample groups locally; never commit personal group/provider settings.

```sh
npm --prefix runtime run build
node scripts/install-runtime.mjs
```

Select **⌘⇧P → Layout: Fay-tactics** when you choose to display it.

For an existing Fay installation, `--update` backs up both normal and roam layouts/mods plus settings/keys outside scanned directories. It inherits the roam configuration when present and does not switch the window. Inspect its backup result before the explicit finish step. A private local group mapping may be needed when migrating older custom field/hero names; the installer API accepts a prepared layout without publishing it.

```sh
node scripts/install-runtime.mjs --update
node scripts/install-runtime.mjs --finish-migration
```

Finish is a user-invoked native entry point: it accepts only an active Fay/roam layout, selects canonical Fay, verifies no reported rendering errors and unchanged space/tab/pane, then moves only the old roam layout/mod to the backup. If anything fails, it retains the old candidate. No restart or terminal input. An agent outside a Herdr-managed context must not use this to bypass its focused-session restriction. `--home <app-home>` supports an isolated app home. Symlink installation paths are refused.

To uninstall, first select another layout yourself, move the canonical layout and its two managed companion/reader mod directories outside scanned directories, and retain any pre-existing title mod/art. Restore layouts/mods from the reported backup to roll back. Do not restore global keys/settings over subsequent edits or delete sessions. No restart is required.

## Shared Fay persona (optional, private)

The private [fay-assets persona master](https://github.com/toru-oizumi/fay-assets/blob/main/catalog/fay-persona.md) is the single source of character identity across Muse, Dots and Herdr. This public repository maintains only generic fallback speech and Herdr-specific operational constraints. It does not require private repo access to install, build or test.

After reviewing the master, set `FAY_ASSETS_DIR` to your authorized local checkout and provision the file explicitly. Repeat this copy when the master is updated; it replaces the local persona, so review local changes before refreshing.

```sh
# FAY_ASSETS_DIR points to your authorized local fay-assets checkout.
app_home="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
install -m 600 "$FAY_ASSETS_DIR/catalog/fay-persona.md" "$app_home/fay-character-persona.md"
```

The runtime reads only that local file on each provider conversation (manual or automatic), including both Claude Code and Codex. The file must begin with `<!-- fay-persona:v1 -->` followed by nonempty Markdown, at most 12,000 characters. No background network fetch, credentials, or private CI dependency. Missing, invalid, or unreadable files use the generic fallback; **接続診断** reports whether the local persona or fallback is active. Local provisioning opts into sending this personality text to the configured conversation providers for all groups. Keep it limited to common identity/voice; never include credentials, group-specific information, terminal logs, or personal/work secrets. The local setting cannot grant tools or change scope, authentication, status truthfulness or reply limits. Existing conversation history stays intact. Static offline/status speech remains generic and truthful. Remove the local file to return to fallback.

## Behavior and verification

One unit walks at a time, within one orthogonal cell of its manual home, only into vacant/unreserved cells. Waiting/unknown/done units stop; dragging wins. Hidden windows/layout blocks stop movement decisions. A full board intentionally stays still. Current messages wrap and scroll; **全文 ↗** freezes the opened message while new replies arrive, with selectable text and Esc/close. Old already-truncated history cannot be recovered; new replies retain up to 1600 characters. Click the portrait to cycle outfits. New wording applies to future replies; existing conversation is retained.

```sh
npm run check:edit
npm run validate -- --audit --probes
herdr-app check "$HOME/.config/herdr-app/mods/fay-tactics-atelier"
herdr-app check "$HOME/.config/herdr-app/mods/fay-speech-reader"
```

The common entry runs legacy checks, canonical TS build/lint/format/tests, migration safety tests, static workflow/secret checks and optional audit/negative probes. CI uses locked installs, read-only permissions and SHA-pinned Actions, with no PR secrets. Synthetic and independent native loading/drawing checks do not prove live appearance, physical scrolling/selection or terminal focus return. See [verification](docs/VERIFICATION.md), [runtime guide](runtime/README.md) and [gates](docs/GATES.md). Existing private baseline catalog issues are outside this repository.

## Early checks and troubleshooting

```sh
npm run hooks:install
npm run check:edit
```

The Git pre-commit hook is repo-local. The optional Codex PostToolUse hook needs user approval in `/hooks` or Settings > Hooks; until then run the common command manually after edits. Neither changes global configuration. Repair errors and rerun the reported command; formatting is the only automatic fix. CI checks stay required even when local hooks are disabled.

A stopped/full grid is expected when no safe neighboring cell exists. Unknown/undetected status is not “zero waiting.” For provider issues, use the existing connection diagnostics and local example in `runtime/examples`; never publish credentials. If migration refuses a different active layout or rendering/context mismatch, keep the trial and inspect the reported backup. Native `window` state must be imported from `herdr`, distinct from the non-callable global object. Do not restart work shells to troubleshoot.
