# Working agreement

Edit only this repository. It contains original public code and synthetic fixtures. Never copy private art, host settings, terminal output, names, personal absolute paths, credentials or screenshots here. Do not modify installed layouts, existing spaces or sessions as a side effect of tests. Installation and native verification are explicit separate operations.

Fay's shared character source is the private fay-assets `catalog/fay-persona.md`. Consult it only when authorized; the public runtime may consume an explicitly provisioned local copy, never commit its contents. Preserve the generic fallback, per-group isolation, and existing operational constraints. See the root README for the local setup.

After each edit run `npm run check:edit`. Use Node from `.node-version`, `npm ci --ignore-scripts`, and the pinned tools in `mise.toml`. Before a commit run `npm run validate`; before publication use `npm run validate -- --audit --probes`. CI runs the same full entry with audit. Never suppress a check or weaken a rule to make a change pass. Mechanical formatting only: `npm run format`. Repair behavior manually, then rerun the failed command.

`npm run hooks:install` installs only the local Git hook. Do not change global hooks/config. The repo-local Codex PostToolUse hook requires normal review/trust in `/hooks` or Settings > Hooks. Never auto-approve it. Before that approval, use `npm run check:edit` manually. PostToolUse reports a completed edit's failure; it cannot undo edits.

Keep the pure projection and click-time revalidation separate. Missing data must not imply zero waiting. Remote, unnamed, ambiguous and stale targets must never focus a terminal. Test missing/partial/unknown status and disappearing agents. Use the synthetic host for automated tests; it does not prove native layout or keyboard focus. Do not add broad host APIs to the contract to hide type errors.

Done means the common gates pass, negative probes still detect failures, a diff/history/materials review is complete, and native checks and unverified behavior are honestly recorded in docs/VERIFICATION.md. External Actions must retain verified full commit SHAs, read-only permissions and no persisted credentials. PR code receives no secrets. No production workflows are part of this repository.
