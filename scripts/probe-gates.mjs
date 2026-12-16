import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { publicFiles } from "./public-boundary.mjs";

const source = fileURLToPath(new URL("../", import.meta.url));
const temp = mkdtempSync(join(tmpdir(), "fay-gate-probe-"));
const run = (command, args, input) =>
  spawnSync(command, args, { cwd: temp, encoding: "utf8", input });
const ok = (command, args) => {
  const r = run(command, args);
  assert.equal(r.status, 0, r.stdout + r.stderr);
};
try {
  for (const file of publicFiles()) {
    mkdirSync(dirname(join(temp, file)), { recursive: true });
    copyFileSync(join(source, file), join(temp, file));
  }
  cpSync(join(source, "node_modules"), join(temp, "node_modules"), {
    recursive: true,
  });
  ok("git", ["init", "-b", "main"]);
  ok("git", ["config", "user.name", "Fixture"]);
  ok("git", ["config", "user.email", "fixture@example.invalid"]);
  ok("git", ["config", "commit.gpgsign", "false"]);
  ok("git", ["config", "core.hooksPath", "scripts/hooks"]);
  const file = "mods/fay-tactics-atelier/model.js",
    original = readFileSync(join(temp, file), "utf8");
  writeFileSync(
    join(temp, file),
    `${original}\n/** @type {number} */\nexport const brokenProbe = "not a number";\n`,
  );
  let r = run(
    process.execPath,
    ["scripts/post-edit.mjs"],
    JSON.stringify({
      hook_event_name: "PostToolUse",
      tool_name: "apply_patch",
    }),
  );
  assert.equal(r.status, 2);
  assert.match(r.stderr, /TS2322/);
  console.log("PASS edit-hook rejects type error with diagnostic");
  ok("git", ["add", "."]);
  r = run("git", ["commit", "-m", "Synthetic broken probe"]);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /TS2322/);
  assert.notEqual(run("git", ["rev-parse", "--verify", "HEAD"]).status, 0);
  console.log("PASS real git commit blocked before first commit");
  writeFileSync(join(temp, file), original);
  ok("git", ["add", "."]);
  ok("git", ["commit", "-m", "Synthetic repaired fixture"]);
  console.log("PASS repair allows real pre-commit and commit");
  const probes = [
    [
      "source-art",
      "runtime/mods/fay-title-card/assets/source-probe.png",
      () => {
        const bytes = Buffer.alloc(24);
        bytes.write("PNG", 1);
        bytes.writeUInt32BE(1254, 16);
        bytes.writeUInt32BE(1254, 20);
        return bytes;
      },
      /source-sized art forbidden/,
    ],
    [
      "format",
      "test/fixture.json",
      (s) => JSON.stringify(JSON.parse(s)),
      /lint and format/,
    ],
    [
      "behavior",
      file,
      (s) =>
        s.replace(
          'a.status === "blocked").length',
          'a.status === "idle").length',
        ),
      /synthetic tests/,
    ],
    [
      "workflow",
      ".github/workflows/checks.yml",
      (s) => `${s}unexpected_property: true\n`,
      /actionlint/,
    ],
    [
      "public-path",
      "docs/probe.md",
      () => ["", "Users", "synthetic-person", "secret"].join("/"),
      /personal absolute path/,
    ],
    [
      "secret",
      "docs/probe.md",
      () =>
        `token = ${"ghp_"}${createHash("sha256").update("synthetic-gate-fixture").digest("base64url").replace(/[-_]/g, "9").slice(0, 36)}\n`,
      /gitleaks/,
    ],
  ];
  for (const [label, name, mutate, expected] of probes) {
    const target = join(temp, name);
    let prior = null;
    try {
      prior = readFileSync(target, "utf8");
    } catch {}
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, mutate(prior || ""));
    r = run(process.execPath, ["scripts/validate.mjs"]);
    assert.notEqual(r.status, 0, `${label} unexpectedly passed`);
    assert.match(r.stdout + r.stderr, expected);
    console.log(`PASS ${label} corruption rejected by common entry`);
    if (prior === null) rmSync(target);
    else writeFileSync(target, prior);
  }
  r = run(
    process.execPath,
    ["scripts/post-edit.mjs"],
    JSON.stringify({
      hook_event_name: "PostToolUse",
      tool_name: "apply_patch",
    }),
  );
  assert.equal(r.status, 0, r.stderr);
  ok(process.execPath, ["scripts/validate.mjs"]);
  console.log("PASS repaired edit hook and all offline gates");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
