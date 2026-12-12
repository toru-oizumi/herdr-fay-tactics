import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { install, uninstall } from "../scripts/install.mjs";

test("install and uninstall only new unchanged names", () => {
  const home = mkdtempSync(join(tmpdir(), "fay-install-"));
  try {
    writeFileSync(join(home, "settings.json"), "synthetic settings");
    install(home);
    assert.throws(() => install(home), /already exists/);
    assert.equal(
      readFileSync(join(home, "settings.json"), "utf8"),
      "synthetic settings",
    );
    const source = join(home, "mods/fay-tactics-atelier/main.js"),
      original = readFileSync(source);
    writeFileSync(source, "synthetic local customization");
    assert.throws(() => uninstall(home), /modified/);
    assert.ok(existsSync(join(home, "layouts/fay-tactics-atelier.json")));
    writeFileSync(source, original);
    const extra = join(home, "mods/fay-tactics-atelier/keep.txt");
    writeFileSync(extra, "preserve");
    assert.throws(() => uninstall(home), /unknown file/);
    rmSync(extra);
    uninstall(home);
    assert.equal(existsSync(source), false);
    assert.equal(
      readFileSync(join(home, "settings.json"), "utf8"),
      "synthetic settings",
    );
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("documented installer CLI runs and rejects a collision", () => {
  const home = mkdtempSync(join(tmpdir(), "fay-install-cli-"));
  const cli = (...args) =>
    spawnSync(
      process.execPath,
      ["scripts/install.mjs", "--home", home, ...args],
      { encoding: "utf8" },
    );
  try {
    assert.equal(cli().status, 0);
    const conflict = cli();
    assert.equal(conflict.status, 1);
    assert.match(conflict.stderr, /already exists/);
    assert.equal(cli("--remove").status, 0);
    assert.equal(cli("--unexpected").status, 1);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
