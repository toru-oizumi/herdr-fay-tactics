import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
export function violations(name, content) {
  const issues = [];
  const runtimeSource =
    /^runtime\/(?:src\/mods\/fay-(?:tactics-atelier|title-card)\/[a-z-]+\.ts|types\/[a-z-]+\.d\.ts|test\/[a-z.-]+\.mjs|layouts\/fay-tactics\.json|examples\/fay-tactics-providers\.example\.json|mods\/fay-(?:tactics-atelier|title-card)\/mod\.json|package(?:-lock)?\.json|biome\.json|tsconfig\.json|README\.md|LICENSE|\.gitignore|\.node-version)$/.test(
      name,
    );
  const runtimeImage =
    /^runtime\/mods\/fay-(?:tactics-atelier|title-card)\/assets\/[a-z0-9-]+\.(?:png|gif)$/.test(
      name,
    );
  if (
    !runtimeSource &&
    !runtimeImage &&
    !/^(mods|layouts|test|types|scripts|docs|\.github|\.codex)\//.test(name) &&
    !new Set([
      "README.md",
      "README.ja.md",
      "RECIPE.md",
      "AGENTS.md",
      "LICENSE",
      "package.json",
      "package-lock.json",
      "tsconfig.json",
      "biome.json",
      ".gitignore",
      ".node-version",
      "mise.toml",
      "preview.svg",
    ]).has(name)
  )
    issues.push("unexpected public file");
  if (
    (/\.(png|gif|jpe?g|webp|pem|key|env|log|zip)$/i.test(name) &&
      !runtimeImage) ||
    name.includes(".local/")
  )
    issues.push("private/binary artifact forbidden");
  if (
    /\/(?:Users|home)\/[^/\s]+/.test(content) ||
    /[A-Z]:\\Users\\/.test(content)
  )
    issues.push("personal absolute path forbidden");
  return issues;
}
export function publicFiles() {
  return [
    ...new Set(
      execFileSync(
        "git",
        ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
        { encoding: "utf8" },
      )
        .split("\0")
        .filter(Boolean),
    ),
  ];
}
export function audit() {
  const issues = [];
  for (const name of publicFiles()) {
    if (lstatSync(name).isSymbolicLink()) {
      issues.push(`${name}:1: symlink forbidden`);
      continue;
    }
    for (const reason of violations(name, readFileSync(name, "utf8")))
      issues.push(`${name}:1: ${reason}`);
  }
  if (issues.length) throw new Error(issues.join("\n"));
  return publicFiles();
}
