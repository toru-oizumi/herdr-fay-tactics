import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  finishMigration,
  installRuntime,
} from "../scripts/install-runtime.mjs";

function fixture() {
  const root = mkdtempSync(join(realpathSync(tmpdir()), "fay-unify-")),
    home = join(root, "app");
  mkdirSync(join(home, "layouts"), { recursive: true });
  const legacy = {
    type: "row",
    children: [
      {
        content: {
          mod: "fay-tactics-roam",
          props: {
            roamEnabled: true,
            showTitleOnOpen: false,
            scopeGroups: [
              {
                label: "Synthetic",
                names: ["Synthetic"],
                field: "private",
                hero: "private",
              },
            ],
          },
        },
      },
    ],
  };
  writeFileSync(
    join(home, "layouts/fay-tactics-roam.json"),
    JSON.stringify(legacy),
  );
  writeFileSync(join(home, "layouts/fay-tactics.json"), "{}");
  writeFileSync(join(home, "keys.json"), "untouched keys");
  writeFileSync(join(home, "settings.json"), "untouched settings");
  for (const mod of [
    "fay-tactics-atelier",
    "fay-tactics-roam",
    "fay-title-card",
  ]) {
    mkdirSync(join(home, "mods", mod, "assets"), { recursive: true });
    writeFileSync(join(home, "mods", mod, "main.js"), "old " + mod);
    writeFileSync(
      join(home, "mods", mod, "assets/local.png"),
      "synthetic local asset",
    );
  }
  return { root, home, legacy, backup: join(root, "backup") };
}
test("canonical install backs up both, inherits only selected props, preserves keys/title, and can reinstall", () => {
  const f = fixture();
  try {
    assert.throws(() => installRuntime(f.home), /exists/);
    installRuntime(f.home, { update: true, backupRoot: f.backup });
    const layout = JSON.parse(
      readFileSync(join(f.home, "layouts/fay-tactics.json")),
    );
    assert.equal(layout.children[0].content.mod, "fay-tactics-atelier");
    assert.deepEqual(
      layout.children[0].content.props,
      f.legacy.children[0].content.props,
    );
    for (const name of ["keys.json", "settings.json"])
      assert.equal(
        readFileSync(join(f.home, name), "utf8"),
        readFileSync(join(f.backup, name), "utf8"),
      );
    assert.equal(
      readFileSync(join(f.home, "mods/fay-title-card/main.js"), "utf8"),
      "old fay-title-card",
    );
    for (const mod of ["fay-tactics-atelier", "fay-tactics-roam"])
      assert.equal(
        readFileSync(join(f.backup, "mods", mod, "main.js"), "utf8"),
        "old " + mod,
      );
    assert.ok(existsSync(join(f.home, "layouts/fay-tactics-roam.json")));
    let switched = false;
    const context = {
      space: "synthetic-space",
      tab: "synthetic-tab",
      focused_pane: "synthetic-pane",
      errors: [],
    };
    const actions = [];
    finishMigration(f.home, {
      invoke: (name, args) => {
        actions.push([name, args]);
        if (name === "status")
          return {
            ...context,
            layout: switched ? "fay-tactics" : "fay-tactics-roam",
          };
        switched = true;
        return { ok: true };
      },
    });
    assert.deepEqual(
      actions.map((a) => a[0]),
      ["status", "layout.switch", "status"],
    );
    assert.equal(actions[1][1].name, "fay-tactics");
    assert.ok(!existsSync(join(f.home, "layouts/fay-tactics-roam.json")));
    assert.ok(
      existsSync(join(f.backup, "retired/mods/fay-tactics-roam/main.js")),
    );
    installRuntime(f.home, {
      update: true,
      backupRoot: join(f.root, "reinstall-backup"),
    });
    assert.deepEqual(readdirSync(join(f.home, "layouts")), [
      "fay-tactics.json",
    ]);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});
test("failed/other-layout/changed-terminal native checks retain active legacy candidate", () => {
  for (const failure of ["other", "render", "terminal"]) {
    const f = fixture();
    try {
      installRuntime(f.home, { update: true, backupRoot: f.backup });
      let count = 0;
      const invoke = (name) => {
        if (name !== "status") return { ok: true };
        count++;
        return {
          layout:
            failure === "other"
              ? "plain"
              : count === 1
                ? "fay-tactics-roam"
                : "fay-tactics",
          space: failure === "terminal" && count > 1 ? "changed" : "same",
          errors:
            failure === "render" && count > 1
              ? ["synthetic render failure"]
              : [],
        };
      };
      assert.throws(() => finishMigration(f.home, { invoke }));
      assert.ok(existsSync(join(f.home, "layouts/fay-tactics-roam.json")));
      assert.ok(existsSync(join(f.home, "mods/fay-tactics-roam/main.js")));
    } finally {
      rmSync(f.root, { recursive: true, force: true });
    }
  }
});
test("installer refuses dangling destination symlink before writes", () => {
  const f = fixture();
  try {
    rmSync(join(f.home, "mods/fay-tactics-atelier"), { recursive: true });
    symlinkSync(
      join(f.root, "missing"),
      join(f.home, "mods/fay-tactics-atelier"),
    );
    assert.throws(
      () => installRuntime(f.home, { update: true, backupRoot: f.backup }),
      /symlink/,
    );
    assert.equal(
      readFileSync(join(f.home, "layouts/fay-tactics.json"), "utf8"),
      "{}",
    );
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});
test("partial existing mod cannot be overwritten by fresh install", () => {
  const f = fixture();
  try {
    rmSync(join(f.home, "layouts/fay-tactics.json"));
    assert.throws(
      () => installRuntime(f.home, { backupRoot: f.backup }),
      /exists/,
    );
    assert.equal(
      readFileSync(join(f.home, "mods/fay-tactics-atelier/main.js"), "utf8"),
      "old fay-tactics-atelier",
    );
    assert.ok(!existsSync(f.backup));
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});
