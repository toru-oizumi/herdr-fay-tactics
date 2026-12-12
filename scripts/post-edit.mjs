import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
let event;
try {
  event = JSON.parse(readFileSync(0, "utf8"));
} catch {
  console.error("hooks.json:1: Invalid hook input; rerun npm run check:edit");
  process.exit(2);
}
if (event.hook_event_name !== "PostToolUse") process.exit(0);
// Do not interpret or execute tool arguments. This repository is the only target.
const result = spawnSync(process.execPath, ["scripts/validate.mjs", "--edit"], {
  cwd: root,
  encoding: "utf8",
});
if (result.status !== 0) {
  console.error((result.stdout || "") + (result.stderr || ""));
  console.error(
    "scripts/post-edit.mjs:1: Repair the failure, then rerun npm run check:edit",
  );
  process.exit(2);
}
