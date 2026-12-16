# Development gates

| Gate | Purpose and version |
| --- | --- |
| TypeScript 7.0.2 strict checkJs | Typed production JS and handwritten minimal host contract; no generated host files copied |
| Biome 2.6.10 | Syntax/lint and mechanical formatting; complements types rather than duplicating tests |
| Node 24.23.0 node:test | Pure data state boundaries, actual render click callbacks, stale membership and gate failure cases; no network, auth, model calls or live data |
| actionlint 1.7.12 | Workflow schema, expressions and action wiring; no production workflow execution |
| gitleaks 8.30.1 | Redacted public snapshot and available Git history scans using default rules |
| Public-file boundary | Rejects personal absolute paths, screenshots, private/binary artifact extensions, unexpected files and symlinks; complements token scanning |
| npm audit | Locked build dependencies against current registry advisories, low and higher fail. Network needed. No runtime npm dependencies. |

Node/npm dependency resolution is package-lock.json plus npm ci --ignore-scripts. Static-tool versions are in mise.toml; Linux CI archives use recorded SHA256 from official release checksums. The two external Actions were resolved through the upstream GitHub tag API and pinned to full commit SHAs. CI uses pull_request, read-only contents, no secrets, no persisted checkout credentials, no PR-target event and no deployments. CI does not use untrusted executable npm lifecycle scripts. Node is exact through .node-version. Runner OS is ubuntu-24.04; its image is maintained by GitHub rather than frozen byte-for-byte.

Three layers share the entry: reviewed repo-local Codex PostToolUse invokes the fast edit mode, the local pre-commit hook invokes all offline gates, and CI invokes full validation with advisory audit. Hook disabling never changes CI. No autofix runs in any hook. Type/lint/test diagnostics include native file and line where available; wrapper failures name the gate and replay command. Public boundary and missing-tool errors use file:1.

Codex 0.175.0 reported stable hooks support. Existing harness hook event/matcher registrations were inspected without copying or altering their code or global configuration. The [official hook documentation](https://learn.chatgpt.com/docs/hooks) specifies project hooks, tool-name matchers and review/trust. The checked-in hook remains subject to that approval. Manual invocation proves its handler, not automatic lifecycle delivery or approval.

The handwritten host types are checked for production code; fixtures and tooling are linted and executed as tests, not claimed to have full static types. Native herdr-app check is kept outside Linux CI because the GPU host is required. Gitleaks/public-boundary checks reduce leakage risk but cannot establish copyright; all art and code were newly authored here, without importing private assets. No gallery submission is configured.

The visual review adds canonical indexed-art validation and an all-element comparison between the native adapter and shared scene. Only generated art-data.js is omitted from source formatting; strict type checking and canonical/coverage/color tests still validate it. All existing gates and failure probes remain enabled. PNG exports are synthetic and do not establish native GPU performance.

Canonical runtime uses the same root check: TS build, runtime Biome lint/format, actual generated-code fixtures and migration safety run on every `check:edit` and full validation. CI provisions both locked packages without lifecycle scripts. Rendering images are bounded by pixel dimensions and bytes at the public boundary; source-sized art is rejected. The legacy gates and required CI are retained. Generated ESM is rebuilt from TS, ignored in Git and copied by the canonical installer; it is never treated as an independently edited source.
