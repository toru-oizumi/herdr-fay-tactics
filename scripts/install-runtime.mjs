import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../runtime/", import.meta.url));
const canonical = "fay-tactics",
  legacy = "fay-tactics-roam";
const mods = ["fay-tactics-atelier", "fay-speech-reader", "fay-title-card"];
const recordName = ".fay-tactics-install.json";
function files(dir, prefix = "") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    if (item.isSymbolicLink())
      throw Error(`Refuse source symlink: ${item.name}`);
    const name = join(prefix, item.name);
    return item.isDirectory() ? files(join(dir, item.name), name) : [name];
  });
}
function noSymlink(path) {
  for (let current = resolve(path); ; current = dirname(current)) {
    if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink())
      throw Error("Refuse symlink in installation path");
    if (dirname(current) === current) break;
  }
}
export function canonicalLayout(layout) {
  const result = structuredClone(layout);
  const walk = (node) => {
    if (node.content?.mod === legacy) node.content.mod = "fay-tactics-atelier";
    for (const child of node.children ?? []) walk(child);
  };
  walk(result);
  return result;
}
export function installRuntime(
  home,
  { update = false, layout, backupRoot } = {},
) {
  home = resolve(home);
  noSymlink(home);
  for (const name of [...mods, legacy]) noSymlink(join(home, "mods", name));
  for (const name of [canonical, legacy])
    noSymlink(join(home, "layouts", `${name}.json`));
  const target = join(home, "layouts", `${canonical}.json`);
  if (
    [
      target,
      join(home, "mods", "fay-tactics-atelier"),
      join(home, "mods", "fay-speech-reader"),
    ].some(existsSync) &&
    !update
  )
    throw Error(
      "Canonical layout exists; use --update only after reviewing the backup plan",
    );
  if (!existsSync(join(root, "mods/fay-tactics-atelier/main.js")))
    throw Error("Build first: npm --prefix runtime run build");
  const stamp = new Date().toISOString().replaceAll(":", "-");
  const backup =
    backupRoot ??
    resolve(home, "..", "herdr-layout-backups", `fay-unified-${stamp}`);
  if (
    backup === home ||
    backup.startsWith(join(home, "layouts")) ||
    backup.startsWith(join(home, "mods"))
  )
    throw Error("Backup must be outside scanned layout/mod directories");
  noSymlink(backup);
  mkdirSync(backup, { recursive: true });
  for (const relative of [
    `layouts/${canonical}.json`,
    `layouts/${legacy}.json`,
    ...mods.map((name) => `mods/${name}`),
    `mods/${legacy}`,
    "keys.json",
    "settings.json",
  ]) {
    const path = join(home, relative);
    if (existsSync(path)) {
      mkdirSync(dirname(join(backup, relative)), { recursive: true });
      cpSync(path, join(backup, relative), {
        recursive: true,
        errorOnExist: true,
        force: false,
      });
    }
  }
  const current =
    layout ??
    JSON.parse(
      readFileSync(
        existsSync(join(home, "layouts", `${legacy}.json`))
          ? join(home, "layouts", `${legacy}.json`)
          : existsSync(target)
            ? target
            : join(root, "layouts", `${canonical}.json`),
        "utf8",
      ),
    );
  const managed = [];
  for (const mod of mods) {
    if (mod === "fay-title-card" && existsSync(join(home, "mods", mod)))
      continue;
    for (const file of files(join(root, "mods", mod))) {
      if (file.endsWith(".d.ts") || file === "jsconfig.json") continue;
      const relative = join("mods", mod, file);
      const dest = join(home, relative);
      mkdirSync(dirname(dest), { recursive: true });
      cpSync(join(root, relative), dest);
      managed.push(relative);
    }
  }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(
    target,
    JSON.stringify(canonicalLayout(current), null, 2) + "\n",
  );
  writeFileSync(
    join(home, recordName),
    JSON.stringify(
      { backup, managedFiles: managed, canonical, legacy },
      null,
      2,
    ) + "\n",
  );
  return {
    backup,
    legacyRetained: existsSync(join(home, "layouts", `${legacy}.json`)),
  };
}
function native(command, args) {
  return JSON.parse(
    execFileSync(
      "herdr-app",
      command === "status"
        ? ["status"]
        : ["do", command, JSON.stringify(args ?? {})],
      { encoding: "utf8" },
    ),
  );
}
// Invoke explicitly from a user-owned entry point; installation never switches a window.
export function finishMigration(
  home,
  {
    invoke = native,
    settle = () =>
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500),
  } = {},
) {
  const record = JSON.parse(readFileSync(join(home, recordName), "utf8"));
  const before = invoke("status");
  if (![canonical, legacy].includes(before.layout))
    throw Error(
      "Another layout is active; refusing to switch or retire anything",
    );
  const result = invoke("layout.switch", { name: canonical });
  if (result.error)
    throw Error("Native switch failed; legacy remains available");
  settle();
  const after = invoke("status");
  if (after.layout !== canonical || after.errors?.length)
    throw Error("Canonical rendering not confirmed; legacy remains available");
  for (const key of ["space", "tab", "focused_pane"])
    if (after[key] !== before[key])
      throw Error(
        "Terminal context changed; legacy remains available for recovery",
      );
  for (const relative of [`layouts/${legacy}.json`, `mods/${legacy}`]) {
    const from = join(home, relative);
    if (!existsSync(from)) continue;
    const to = join(record.backup, "retired", relative);
    if (existsSync(to))
      throw Error(
        "Retirement backup already exists; preserve both copies and inspect",
      );
    mkdirSync(dirname(to), { recursive: true });
    renameSync(from, to);
  }
  return { backup: record.backup, canonical };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const args = process.argv.slice(2),
      index = args.indexOf("--home");
    const allowed = new Set(["--home", "--update", "--finish-migration"]);
    for (const arg of args)
      if (arg.startsWith("--") && !allowed.has(arg))
        throw Error(`Unknown option ${arg}`);
    const home =
      index < 0
        ? (process.env.HERDR_APP_HOME ?? join(homedir(), ".config/herdr-app"))
        : args[index + 1];
    if (!home || home.startsWith("--")) throw Error("--home needs a directory");
    const result = args.includes("--finish-migration")
      ? finishMigration(home)
      : installRuntime(home, { update: args.includes("--update") });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
