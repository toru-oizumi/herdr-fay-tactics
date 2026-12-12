import { spawnSync } from "node:child_process";
export function tool(name, args, options = {}) {
  const direct = spawnSync(name, args, { encoding: "utf8", ...options });
  if (!direct.error && !direct.stderr?.includes("No version is set for shim"))
    return direct;
  const versions = { actionlint: "1.7.12", gitleaks: "8.30.1" };
  return spawnSync(
    "mise",
    ["x", `${name}@${versions[name]}`, "--", name, ...args],
    { encoding: "utf8", ...options },
  );
}
