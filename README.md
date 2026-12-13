# Fay Tactics Atelier

[English](README.md) | [日本語](README.ja.md)

> Visual review branch: new terrain, a larger expressive portrait and navy/gold dialogue. The left preview and native renderer use the same ordered scene primitives, palette and geometry. Status and focus rules are unchanged. This revision has not been installed or visually verified in a Mac window; native performance still needs review.

An original 16-bit tactical sidebar for Herdr: a gridded highland, numbered units, a pixel strategist, dialogue and a paged roster. The right side remains the active tab's **real terminals**.

![Synthetic design illustration](preview.svg)

## Purpose and boundaries

This is a local, personal-space status view and navigation aid. It is not a terminal emulator, agent launcher, game, unattended controller or permission manager. The mod reads `spaces()`, `agents()`, `machines()` and layout props. Its only command is `agent.focus`; it never sends terminal input, starts programs, reads files or fetches the network. The installer and development scripts are separate tools with the filesystem effects described below.

The default target is the **named local space** `Fay Tactics`, matched exactly. A tab with that name does not qualify. Set `scopeName` in the custom mod's layout props to use another personal space; an explicitly empty value means unconfigured. Remote and unnamed spaces are excluded. More than one matching space is ambiguous. Workspaces outside scope remain accessible through ordinary Herdr navigation, but never enter this roster. The global next-agent order is unchanged.

| Observed situation | Display |
| --- | --- |
| Empty configured target | 対象未設定 / unconfigured |
| No exact named local target | 対象なし / no target |
| Target exists, no reporting agents | エージェント未検出 / no agent detected |
| Connection unavailable/loading, duplicate target, incomplete or unfamiliar reports | 状態不明 / unknown |
| Valid detected reports and no blocked unit | 確認できた入力待ち 0件 / confirmed zero |
| Valid blocked report | 入力待ち N件 / needs input |

Missing reports do not imply zero waiting. During partial uncertainty, known units remain visible and the count stays unknown. The map and roster display up to eight units per page, blocked first, then address order. Clicking either rechecks the current target, tab and recognized status before requesting that exact terminal's focus. A stale or departed unit cannot focus a different workspace. Working, blocked, done and idle use distinct text/symbol/color; unknown reports use `?`. The sidebar scrolls on short windows. Native pixel rectangles avoid image-loader differences.

## Requirements

- Herdr app **0.1.21** was checked on Mac. Compatible versions must expose the used API, including `machines()`, `agent.focus` and the shipped `sheet-side`, `sheet-tabs`, `sheet-pane` mods. Recheck after host upgrades.
- Development: Git, Node **24.23.0** (`.node-version`), npm and the exact lockfile. No runtime npm dependencies are shipped to Herdr.
- Full static checks: actionlint **1.7.12** and gitleaks **8.30.1**; provision with the repo's `mise.toml` or matching official binaries. TypeScript **7.0.2** and Biome **2.6.10** are locked npm dev dependencies.
- Installing tools/dependencies and advisory audit require network access. Synthetic tests and offline validation require no network, credentials, model calls or paid API after provisioning.

## First setup and quick example

```sh
git clone https://github.com/toru-oizumi/herdr-fay-tactics.git
cd herdr-fay-tactics
npm ci --ignore-scripts
mise install
npm run check:edit
npm run validate -- --audit --probes
```

Without a running Herdr window, you can run the synthetic fixture immediately:

```sh
npm test
node scripts/preview.mjs
```

The fixture is [test/fixture.json](test/fixture.json). `preview.svg` is generated from the exact shared runtime scene with original pixel art and synthetic text, **not a session capture**. Regeneration must match the committed preview; edit validation checks this.

## Separate installation and removal

From the repository root:

```sh
herdr-app check mods/fay-tactics-atelier
node scripts/install.mjs
herdr-app do layout.switch '{"name":"fay-tactics-atelier"}'
herdr-app status
```

The installer uses `HERDR_APP_HOME` when set, otherwise Herdr's default configuration location. It copies only the new `fay-tactics-atelier` layout and six mod source files. It refuses either existing name, copies no settings/keys/generated host types, and never launches or restarts a session. For another app home, use `node scripts/install.mjs --home <app-home>` and configure the Herdr CLI for the same app home. The fixed sidebar is 640 logical pixels; the remaining width uses Herdr's active tab and terminal theme.

If a name is taken, stop and rename the new layout/mod and their references before installation. Never overwrite `main`, an existing Fay Tactics layout, or another user's configuration. Change the new layout's `scopeName` prop to an existing personal space; the mod does not create one. Read [RECIPE.md](RECIPE.md) for the node tree and behavior.

To remove the installed files, first return to your **previous layout** using Herdr's layout selector, then run:

```sh
node scripts/install.mjs --remove
```

Use the same `--home <app-home>` if applicable. Removal checks the layout and all six source files against this checkout. Modified files, symlinks or unknown extra files cause it to stop so you can back up and remove them manually. Only unchanged new Atelier files and recognized generated mod metadata are removed; other layouts, settings, keys and sessions stay intact.

## Hooks and repairing failures

```sh
npm run hooks:install
```

This sets `core.hooksPath` **only in this repository**. Pre-commit runs all offline gates and refuses unstaged tracked edits so the tested tree matches the staged source. Stage or stash those edits, fix the reported failure and retry your commit. To remove this repo's hook setting, use `git config --local --unset core.hooksPath`; CI checks remain in place.

The repo-local `.codex/hooks.json` uses Codex's PostToolUse event to run `npm run check:edit` after supported edit/shell tools. Codex **0.175.0** reported hooks support. Normal `/hooks` or Settings > Hooks review/trust is required; approval is never automated. Until reviewed, run the command manually. A post-edit hook detects a completed edit; it cannot undo it. Global hooks/config and existing harness hooks are not changed.

On failure, read the file/line and reason, repair the code, and rerun the named command. Type errors, failed assertions, missing tools and private-file findings require a manual correction. `npm run format` performs mechanical formatting only; hooks never autofix behavior or suppress failures. The isolated negative probes exercise edit-hook failure, real pre-commit rejection, repair and successful commit.

## Local and CI validation

| Entry | Checks |
| --- | --- |
| `npm run check:edit` | Public-file boundary, strict production checkJs, lint/format, synthetic tests, preview consistency |
| `npm run validate` | Edit checks plus workflow actionlint and redacted file/history gitleaks scans |
| `npm run validate -- --audit --probes` | Full checks plus current registry advisories and isolated negative gate probes |
| `node scripts/native-check.mjs` | Separate Mac initial native-render checks; not a GPU layout or click test |

GitHub Actions runs the same full entry for PRs and main pushes. Dependencies use `npm ci --ignore-scripts`; external Actions use verified full commit SHAs; Linux static-tool archives use pinned SHA256. Permissions are read-only, checkout credentials are not persisted, and PR code receives no secrets. There are no deployments or production workflows. Runner images and registry advisories can change; branch protection is an owner setting, not silently configured by these files.

[Verification](docs/VERIFICATION.md) distinguishes local, hosted CI and native results. Synthetic success does not prove actual pointer/keyboard focus. [Gate rationale](docs/GATES.md) describes each tool; [AGENTS.md](AGENTS.md) defines allowed changes and completion criteria.

## Troubleshooting

- **No unit appears:** check an exact named local *space*, not a tab. A plain shell or agent without OSC 7501 reports is undetected, not confirmed idle. Check the host connection before interpreting counts.
- **Unknown status:** check connection readiness, duplicate names and unfamiliar/partial reports. Do not change unknown to zero to hide the issue.
- **Click does nothing:** the unit may have disappeared or moved since rendering. Recheck the target scope/tab. Use `herdr-app status` for host errors. Actual Mac click behavior must be checked separately from mocks.
- **Missing/wrong tool:** install the versions above, run `npm ci --ignore-scripts`, then rerun the failing entry. Do not skip the gate.
- **Install/remove refuses:** a collision or local customization was detected. Preserve the existing files; choose a new name or back up your changes before manual removal.
- **Short window:** scroll the left panel. The sidebar requires 640 logical pixels of width.

## Public materials

Only newly authored generalized code, original pixel drawings and synthetic examples belong here. Private asset originals/history, third-party game art, company logos, personal paths, credentials and real session screenshots are excluded. The illustration contains no personal/working-session content. This repository uses the [MIT license](LICENSE); no Herdr Gallery submission is included.
