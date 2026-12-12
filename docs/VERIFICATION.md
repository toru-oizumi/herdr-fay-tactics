# Verification record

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
