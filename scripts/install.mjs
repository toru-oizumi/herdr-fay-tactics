import {
  constants,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  unlinkSync,
} from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const layout = "layouts/fay-tactics-atelier.json",
  mod = "mods/fay-tactics-atelier";
const names = [
  "main.js",
  "model.js",
  "art.js",
  "art-data.js",
  "scene.js",
  "mod.json",
];
export function install(home) {
  for (const name of [layout, mod])
    if (existsSync(join(home, name)))
      throw new Error(
        `${name}:1: name already exists; choose another name instead of overwriting`,
      );
  mkdirSync(join(home, "layouts"), { recursive: true });
  mkdirSync(join(home, "mods"), { recursive: true });
  mkdirSync(join(home, mod));
  for (const name of names)
    copyFileSync(
      join(root, mod, name),
      join(home, mod, name),
      constants.COPYFILE_EXCL,
    );
  copyFileSync(join(root, layout), join(home, layout), constants.COPYFILE_EXCL);
}
export function uninstall(home) {
  const paths = [layout, ...names.map((n) => `${mod}/${n}`)];
  if (lstatSync(join(home, mod)).isSymbolicLink())
    throw new Error(`${mod}:1: refuse symlink`);
  for (const name of paths) {
    const dest = join(home, name);
    if (
      lstatSync(dest).isSymbolicLink() ||
      !readFileSync(dest).equals(readFileSync(join(root, name)))
    )
      throw new Error(
        `${name}:1: modified or symlink; back it up and remove manually`,
      );
  }
  const allowed = new Set([...names, "gpui-kit.d.ts", "jsconfig.json"]);
  if (readdirSync(join(home, mod)).some((name) => !allowed.has(name)))
    throw new Error(
      `${mod}:1: unknown file present; preserve it and remove manually`,
    );
  unlinkSync(join(home, layout));
  rmSync(join(home, mod), { recursive: true });
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const args = process.argv.slice(2),
      index = args.indexOf("--home");
    if (
      args.some(
        (a) => a.startsWith("--") && !["--home", "--remove"].includes(a),
      )
    )
      throw new Error("install.mjs:1: unknown argument");
    const home =
      index < 0
        ? process.env.HERDR_APP_HOME || join(homedir(), ".config", "herdr-app")
        : args[index + 1];
    if (!home || home.startsWith("--"))
      throw new Error("install.mjs:1: --home requires a directory");
    if (args.includes("--remove")) uninstall(home);
    else install(home);
    console.log(
      args.includes("--remove")
        ? "Removed only the unchanged Atelier files"
        : "Installed separate Atelier files; existing names were not overwritten",
    );
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
