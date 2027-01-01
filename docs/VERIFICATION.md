# Verification record

## Current late-16-bit review proposal

This review revision changes presentation only. model.js and the right-side terminal behavior remain unchanged. The new terrain and larger portrait were generated independently, not extracted from the privately inspected reference. The SVG and mobile PNG were visually inspected against that reference. Both the native adapter and SVG use scene.js with the same fixture, coordinates, colors, text and hit identities; the view test compares every ordered native element against that scene.

20 tests and the shared local validation entry pass, including existing focus/scope failures, new asset coverage and shared-render consistency. Generated data stays canonical and type-checked; it is validated structurally instead of formatted as handwritten source. Native materialization needs roughly 58,000 primitives for the four-unit fixture, a performance risk to profile before adoption. This revision was not installed, shown or clicked in the Mac app. It is a synthetic visual review; the owner requested live specification work later. No common-use settings or sessions were changed. See [ART.md](ART.md) for provenance, design choices and remaining checks.

The records below describe the earlier main release. They do **not** certify native behavior of this redesign. Review-PR CI must be matched to its own head commit.

## Earlier main-release evidence

Validated on 2026-12-12. No private artwork or history was read or imported. The existing prototype was read to identify its scope and status semantics; implementation and all pixel art here are new. The public Pasture recipe was consulted only for agent.focus behavior. Preview is generated from original native art and synthetic text, not a live capture.

## Local and synthetic checks

- Locked npm ci --ignore-scripts completed. Strict production checkJs, Biome lint/format, 17 Node fixture tests, actionlint 1.7.12, gitleaks 8.30.1 and registry npm audit passed (zero reported advisories at execution).
- Node fixtures cover no target, unconfigured target, target without reporting agents, confirmed zero, partial unknown, blocked count, local/named/exact target, duplicate scope, connection availability, unrecognized/prototype-property statuses, stale callbacks, departed units, tab mismatch and pagination. Tests call the actual render callbacks through a synthetic host.
- `node scripts/probe-gates.mjs` used a disposable local repository: the edit hook returned exit 2 with TS2322; an actual git commit failed before HEAD existed; repairing the source allowed the real pre-commit hook and commit. Separate formatting, behavior, workflow, personal-path and high-entropy synthetic-token mutations failed at their expected gates. Final repaired edit/full checks passed.
- A missing public type contract was caught by the disposable-copy check and corrected. Automatically generated host definitions remain excluded; the handwritten used-API contract is included.

## Native Mac checks

- Installed Herdr app reports 0.1.21. herdr-app check passed against this mod. `node scripts/native-check.mjs` additionally passed native initial renders for mixed reporting units, unconfigured scope, no target, no detected agents and unknown connection.
- A newly-created personal test layout and a disposable synthetic reporting process were used. Herdr's own shot showed the native pixel map, unit, portrait, dialogue, roster, actual terminal and one blocked unit. Herdr status had no errors, and hc get confirmed the synthetic OSC 7501 report was blocked.
- The image loader did not display the initial image-based art in this environment; the final UI uses native rectangles instead. All unused image experiments were removed from this repository.
- Existing main layout, existing Fay Tactics layout and prototype source/assets had matching recorded hashes before final publication review. No existing agent or work session was restarted.

## Continuation after explicit approval

The owner explicitly approved new public repository creation/push and the task-created test objects' final update, verification and cleanup on 2026-12-12. The earlier automatic-review blocks were not bypassed; the approved operations were retried through normal tools.

- The new public repository was created at https://github.com/toru-oizumi/herdr-fay-tactics. No existing repository visibility was changed. Publication/remote HEAD and hosted CI are checked separately from native behavior.
- Final main.js/model.js/art.js were copied only to this task's newly created installed mod. Native herdr-app check passed there.
- A second synthetic tab was created only in this task's test space. Calling the real agent.focus command switched from that tab/pane back to the synthetic blocked agent's tab and pane. Herdr status confirmed the selected space, tab, pane and agent, with no errors. This verifies the native command API, **not pointer delivery**.
- Actual pointer click remains **unverified**. The computer-use surface continued returning a mismatched older work view even after raising the window. No click was sent to that mismatched surface. Synthetic tests exercise the actual click callbacks and current-scope revalidation, but do not substitute for a native click.
- The two synthetic terminals were confirmed to be this task's only test-space terminals before cleanup. The test space was closed, both processes were confirmed finished, and only the unchanged task-created test-only layout file was removed. The final separate Atelier layout/mod remain installed.
- Original main layout selection, space, tab and focused pane were restored and confirmed by Herdr status (no errors). Existing layout/prototype hashes remained unchanged. No existing work session was restarted or ended.
- English README.md and Japanese README.ja.md now contain equivalent commands, linked references, requirements, scope, installation/removal, hooks, repair, validation and troubleshooting. Automated checks compare command blocks and verify local links. Installer function and actual CLI tests use temporary synthetic app homes, verify collision refusal and preserve modified/unknown content.

## Hosted CI evidence

[Checks run 48952794383](https://github.com/toru-oizumi/herdr-fay-tactics/actions/runs/48952794383) completed successfully for public commit `8e6276a1df338973bbdc5ae622f56b284892ba7e`. Logs confirmed locked installation, public-file boundary, strict types, lint/format, synthetic tests, preview consistency, actionlint, file/history gitleaks, dependency audit and negative gate probes. Public visibility and remote main HEAD were independently checked. Later documentation-only revisions should be matched to their own runs.

## Remaining limits

- Repo-local Codex hook trust has not been approved automatically. The handler was tested directly, but automatic lifecycle delivery awaits normal /hooks or Settings > Hooks review. Existing global hooks/config are untouched.
- Hosted CI results must be matched to the published commit at [Actions](https://github.com/toru-oizumi/herdr-fay-tactics/actions). A local pass does not imply a hosted pass. Branch protection remains an owner setting and was not silently configured.
- Native pointer/keyboard delivery must still be checked from a computer-use surface showing the current test window. No production workflow or Herdr Gallery submission was run.

## Canonical runtime integration

The accepted local roaming presentation is ported into canonical `runtime/src/mods/fay-tactics-atelier` TypeScript, based selectively on the existing TypeScript branch. The source-sized local title image and obsolete unused static backdrop are excluded from this public change. New outfit PNGs are rendering derivatives; masters remain in private fay-assets. No personal layout/provider configuration, keys, terminal data, native screenshots or source artwork is included.

Local `npm run validate -- --audit --probes` passed with canonical compilation/lint/format/tests, installer migration safety, unchanged legacy gates, actionlint, file/history gitleaks, locked dependency audit and deliberately broken/repaired hook/CI probes. Runtime regressions cover the actual visible path with a non-callable global window, bounded movement/collisions/drag/click revalidation, delayed full replies, narrow Japanese wrapping/scrolling, frozen reader updates, keyboard dismissal and every outfit asset. Installer tests cover backup, inherited generic props, reinstall, successful single-menu retirement and retention on unknown/render/context failures or symlinks.

Independent Herdr App 0.1.21 checks passed for generated canonical companion/reader code and a synthetic native fixture using four unit statuses plus long Japanese at narrow width. Installation is a separate operation and uses the same tested installer API with a private prepared layout. Both installed variants, title assets and keys/settings are backed up outside scanned directories; the current trial remains available because no live window switch was issued.

**Pending live step:** the user-owned `--finish-migration` entry selects canonical Fay, waits for native processing, checks errors and unchanged terminal context, and only then retires the roam picker entry/mod to the backup. It was tested with fixtures, not run against the user's live window. This agent is outside a Herdr-managed context and does not bypass the skill's focused-session restriction. Actual live appearance/scrolling/focus return and the final one-menu result remain unverified until that step succeeds. GitHub CI status is reported separately from these local/native-check results.

## Shared persona (2027-01-01)

The canonical personality is maintained in private fay-assets. The public runtime accepts an explicitly provisioned local copy, sends it only with configured provider conversations, and keeps Herdr scope, tool restrictions, status semantics and reply limits unchanged. Synthetic tests exercise initial and refreshed local content, missing/invalid/oversized/unreadable files, both provider invocations, auth calls without persona text, and the actual delayed request path using a synthetic persona. The offline fallback needs no private file or internet access. Native file access, actual provider replies and installation on the owner's Mac have not been verified in this change; no private content, provider credentials, or personal configuration is included in the tests or repository.
