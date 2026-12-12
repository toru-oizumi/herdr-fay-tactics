# Fay Tactics Atelier

An original 16-bit tactical sidebar for Herdr: a gridded highland, tiny units, a pixel strategist and readable dialogue. The right side remains the active tab's real terminals.

![Synthetic design preview](preview.svg)

The mod reads only local named spaces matching `Fay Tactics` exactly. Override `scopeName` in the layout mod's props for another personal space. It never creates a space, launches a process, reads files or fetches the network. The map and roster focus an agent using Herdr's `agent.focus`, after checking its current membership again. Eight units appear per page; all units remain reachable. Native pixel rectangles avoid image-loader differences. The preview is an original synthetic illustration, not a session capture.

| Situation | Display |
| --- | --- |
| No configured scope in the projection | 対象未設定 |
| No exact named local target | 対象なし |
| Target exists, no reporting agents | エージェント未検出 |
| Connection loading/unavailable, duplicate targets, incomplete or unknown reports | 状態不明 |
| All detected reports valid, none blocked | 確認できた入力待ち 0件 |
| A valid blocked report | 入力待ち N件 |

Unknown and incomplete reports keep waiting count unknown. Known units remain visible during partial uncertainty. Only recognized, currently scoped addresses can focus. Status reflects host reports; a running shell without a report is not a confirmed idle agent. Workspaces outside scope remain accessible through Herdr's ordinary navigation, but never enter this roster. The scoped mod intentionally leaves the global next-agent order alone.

## Install separately

Requires Herdr app 0.1.21 or a compatible API, including `machines()`. Copy `layouts/fay-tactics-atelier.json` and `mods/fay-tactics-atelier/` into your Herdr app home only if those names are unused. Never overwrite an existing layout/mod. Run `herdr-app check <new-mod-folder>` and select `herdr-app do layout.switch '{"name":"fay-tactics-atelier"}'`. Select your previous layout to return; remove only these newly added files to uninstall. No settings, keybindings or running sessions need changing. The fixed sidebar is 350 logical pixels; the whole left panel scrolls on short windows. The right side uses Herdr's shipped sheet tabs/pane mods and your terminal theme.

## Develop

Use Node 24.23.0, `npm ci --ignore-scripts`, and `mise install` for the two exact static-tool versions in mise.toml. No runtime npm dependency is shipped to Herdr.

- After editing: `npm run check:edit` (offline types, lint, format, synthetic tests and public-file boundary).
- Before commit: `npm run validate` (also actionlint and gitleaks, offline after tool provisioning).
- Before publication: `npm run validate -- --audit --probes` (also current registry advisories; network required only for audit).
- Local Git hook: `npm run hooks:install`. It rejects unstaged tracked edits so the tested tree matches the index. Stage source changes before committing.
- Codex hook: review `.codex/hooks.json` in `/hooks` or Settings > Hooks. Approval is intentionally not automated. Until approved, run the edit command manually.
- Negative gate probes: `node scripts/probe-gates.mjs`. They run in disposable local copies and never commit broken fixtures to this repo.

See [verification and limitations](docs/VERIFICATION.md), [gate rationale](docs/GATES.md), and [rebuild recipe](RECIPE.md). CI synthetic success never substitutes for a Mac native check or an actual click/focus test.
