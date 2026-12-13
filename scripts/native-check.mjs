// Explicit Mac host check. Never run this as part of Linux/synthetic CI.
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { project } from "../mods/fay-tactics-atelier/model.js";
import fixture from "../test/fixture.json" with { type: "json" };

const directory = "mods/fay-tactics-atelier";
const main = readFileSync(`${directory}/main.js`, "utf8");
for (const [label, ss, aa, mm, name] of [
  [
    "ready mixed",
    fixture.spaces,
    fixture.agents,
    fixture.machines,
    fixture.scopeName,
  ],
  ["unconfigured", fixture.spaces, fixture.agents, fixture.machines, ""],
  ["absent", [], [], fixture.machines, fixture.scopeName],
  ["undetected", fixture.spaces, [], fixture.machines, fixture.scopeName],
  ["unknown", fixture.spaces, fixture.agents, [], fixture.scopeName],
]) {
  const temp = mkdtempSync(join(tmpdir(), "fay-native-check-"));
  try {
    for (const file of [
      "art.js",
      "art-data.js",
      "scene.js",
      "model.js",
      "mod.json",
    ])
      copyFileSync(`${directory}/${file}`, join(temp, file));
    const snapshot = project(ss, aa, mm, name);
    const patched = main.replace(
      /const snapshot = [\s\S]*?(?=export default class)/,
      `const snapshot = () => (${JSON.stringify(snapshot)});\n`,
    );
    if (patched === main)
      throw new Error("native-check.mjs:1: snapshot injection marker missing");
    writeFileSync(join(temp, "main.js"), patched);
    const r = spawnSync("herdr-app", ["check", temp], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(r.stdout + r.stderr);
    console.log(`PASS native initial render: ${label}`);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
