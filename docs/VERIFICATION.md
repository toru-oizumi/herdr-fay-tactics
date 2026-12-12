# Verification record

Validated on 2026-12-12. No private artwork or history was read or imported. The existing prototype was read to identify its scope and status semantics; implementation and all pixel art here are new. The public Pasture recipe was consulted only for agent.focus behavior. Preview is generated from original native art and synthetic text, not a live capture.

## Local and synthetic checks

- Locked npm ci --ignore-scripts completed. Strict production checkJs, Biome lint/format, Node fixtures, actionlint 1.7.12, gitleaks 8.30.1 and registry npm audit passed (zero reported advisories at execution).
- Node fixtures cover no target, unconfigured target, target without reporting agents, confirmed zero, partial unknown, blocked count, local/named/exact target, duplicate scope, connection availability, unrecognized/prototype-property statuses, stale callbacks, departed units, tab mismatch and pagination. Tests call the actual render callbacks through a synthetic host.
- `node scripts/probe-gates.mjs` used a disposable local repository: the edit hook returned exit 2 with TS2322; an actual git commit failed before HEAD existed; repairing the source allowed the real pre-commit hook and commit. Separate formatting, behavior, workflow, personal-path and high-entropy synthetic-token mutations failed at their expected gates. Final repaired edit/full checks passed.
- A missing public type contract was caught by the disposable-copy check and corrected. Automatically generated host definitions remain excluded; the handwritten used-API contract is included.

## Native Mac checks

- Installed Herdr app reports 0.1.21. herdr-app check passed against this mod. `node scripts/native-check.mjs` additionally passed native initial renders for mixed reporting units, unconfigured scope, no target, no detected agents and unknown connection.
- A newly-created personal test layout and a disposable synthetic reporting process were used. Herdr's own shot showed the native pixel map, unit, portrait, dialogue, roster, actual terminal and one blocked unit. Herdr status had no errors, and hc get confirmed the synthetic OSC 7501 report was blocked.
- The image loader did not display the initial image-based art in this environment; the final UI uses native rectangles instead. All unused image experiments were removed from this repository.
- Existing main layout, existing Fay Tactics layout and prototype source/assets had matching recorded hashes before final publication review. No existing agent or work session was restarted.

## Remaining limits and blocked actions

- Actual pointer click and resulting native keyboard focus are **not verified**. The computer-use surface returned an older/different work view while Herdr's own shot showed the test view; no click was sent to that mismatched view. Synthetic callback tests prove routing arguments and boundary checks only.
- An attempted final update to the newly-created installed mod and creation of a second synthetic tab for a native focus test was rejected before execution by automatic approval review. The stated reason was that writes outside the repository and tab/process creation could violate the no-existing-layout/session-change constraint. The operation was not retried. Final repository code includes later scope/prototype-state hardening that has not been recopied into the installed test mod.
- The new test layout/space may still be selected and its synthetic process may remain running. Returning to the previously selected layout/space and cleaning up only this task's test objects needs a separately approved native operation. Existing original layouts are not overwritten.
- Repo-local Codex hook trust has not been approved automatically. The handler was tested directly, but automatic lifecycle delivery awaits normal /hooks or Settings > Hooks review. Existing global hooks/config are untouched.
- Creating the new public repository was also rejected by automatic approval review for insufficient explicit approval of the exact public creation action. No remote repository was created and no push occurred. GitHub-hosted CI has therefore not run; local equivalent gates passed. The local initial commit is available for review. Existing repositories and visibility were not changed.
- CI results and branch protection are not implied by local validation. The workflow is present; protection requiring its check is an owner setting and has not been enabled implicitly.
