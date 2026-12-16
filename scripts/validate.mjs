import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { audit } from "./public-boundary.mjs";
import { tool } from "./tools.mjs";

const edit = process.argv.includes("--edit");
function run(label, command, args) {
  const r = spawnSync(command, args, { encoding: "utf8" });
  if (r.status !== 0) {
    console.error(r.stdout || "");
    console.error(r.stderr || r.error?.message || "");
    throw new Error(
      `${label}:1: failed. Rerun npm run ${edit ? "check:edit" : "validate"}`,
    );
  }
  console.log(`PASS ${label}`);
}
function checkTool(name, version, args) {
  const v = tool(name, name === "gitleaks" ? ["version"] : ["-version"]);
  if (v.status !== 0 || !v.stdout?.includes(version))
    throw new Error(
      `${name}:1: require ${version}; provision pinned tools from mise.toml`,
    );
  const r = tool(name, args);
  if (r.status !== 0) {
    console.error(r.stdout || "");
    console.error(r.stderr || "");
    throw new Error(`${name}:1: failed. Rerun npm run validate`);
  }
  console.log(`PASS ${name}`);
}
try {
  if (Number(process.versions.node.split(".")[0]) !== 24)
    throw new Error("package.json:1: Node 24 required");
  const files = audit();
  console.log("PASS public file boundary");
  run("strict types", process.execPath, [
    "node_modules/typescript/bin/tsc",
    "-p",
    "tsconfig.json",
  ]);
  run("lint and format", process.execPath, [
    "node_modules/@biomejs/biome/bin/biome",
    "check",
    "--error-on-warnings",
    ".",
  ]);
  run("canonical TypeScript build", "npm", [
    "--prefix",
    "runtime",
    "run",
    "build",
  ]);
  run("canonical migration safety", process.execPath, [
    "--test",
    "test/runtime-install.test.js",
  ]);
  run("synthetic tests", process.execPath, [
    "--test",
    "test/model.test.js",
    "test/view.test.js",
    "test/gates.test.js",
    "test/install.test.js",
    "test/docs.test.js",
    "test/scene.test.js",
  ]);
  run("synthetic preview", process.execPath, [
    "scripts/preview.mjs",
    "--check",
  ]);
  run("canonical TypeScript runtime", "npm", [
    "--prefix",
    "runtime",
    "run",
    "check",
  ]);
  if (edit) process.exit(0);
  checkTool("actionlint", "1.7.12", [".github/workflows/checks.yml"]);
  const temp = mkdtempSync(join(tmpdir(), "fay-public-"));
  try {
    for (const file of files) {
      const dest = join(temp, file);
      mkdirSync(dirname(dest), { recursive: true });
      cpSync(file, dest);
    }
    checkTool("gitleaks", "8.30.1", ["dir", temp, "--no-banner", "--redact"]);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  const head = spawnSync("git", ["rev-parse", "--verify", "HEAD"], {
    encoding: "utf8",
  });
  if (head.status === 0)
    checkTool("gitleaks", "8.30.1", ["git", ".", "--no-banner", "--redact"]);
  else
    console.log(
      "INFO no commit history yet; file scan completed, history scan starts after first commit",
    );
  if (process.argv.includes("--audit"))
    run("locked dependency audit", "npm", ["audit", "--audit-level=low"]);
  if (process.argv.includes("--probes"))
    run("negative gate probes", process.execPath, ["scripts/probe-gates.mjs"]);
  console.log("PASS all required gates");
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
