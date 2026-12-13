import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../mods/fay-tactics-atelier/model.js";
import {
  buildScene,
  geometry,
  palette,
} from "../mods/fay-tactics-atelier/scene.js";
import fixture from "../test/fixture.json" with { type: "json" };

const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
/** Same ordered primitives used by main.js. Only the terminal example is synthetic. */
const snapshot = project(
    fixture.spaces,
    fixture.agents,
    fixture.machines,
    fixture.scopeName,
  ),
  scene = buildScene(snapshot, 0);
function primitives() {
  return scene.items
    .filter((p) => p.kind !== "hit")
    .map((p) =>
      p.kind === "rect"
        ? `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${p.color}"/>`
        : `<text x="${p.align === "center" ? p.x + (p.w || 0) / 2 : p.x}" text-anchor="${p.align === "center" ? "middle" : "start"}" y="${p.y + p.size}" font-size="${p.size}" fill="${p.color}" font-family="${p.font === "serif" ? "Georgia,serif" : p.font === "mono" ? "Menlo,monospace" : "Hiragino Sans,sans-serif"}">${esc(p.text)}</text>`,
    )
    .join("");
}
const panel = primitives(),
  heading = "<title>Fay Tactics Atelier: shared-scene synthetic review</title>";
const text = (x, y, s, size = 14, color = palette.ink) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-family="Menlo,monospace">${esc(s)}</text>`;
const terminal =
  `<rect x="${geometry.width}" width="960" height="${scene.height}" fill="${palette.night}"/><rect x="${geometry.width + 12}" y="12" width="936" height="1082" fill="#10182c" stroke="${palette.deepGold}"/>` +
  text(
    672,
    43,
    "SYNTHETIC TERMINAL  /  actual tab stays native",
    13,
    palette.gold,
  ) +
  text(678, 100, "$ git diff --stat", 20, "#bbdb7d") +
  text(678, 148, "4 files changed, 186 insertions(+), 42 deletions(-)", 16) +
  text(678, 202, "src/map.ts          | 64 ++++++++++++++++++", 16) +
  text(678, 239, "src/portrait.ts     | 38 +++++++++++", 16) +
  text(678, 276, "src/dialogue.ts     | 52 ++++++++++++++", 16) +
  text(678, 313, "test/scene.test.ts  | 32 +++++++++", 16) +
  text(678, 394, "$ npm test", 20, "#bbdb7d") +
  text(678, 440, "PASS synthetic sample", 16, palette.teal) +
  text(678, 490, "$ _", 20, "#bbdb7d") +
  text(
    674,
    1032,
    "SYNTHETIC REVIEW — not a Mac screenshot",
    13,
    palette.muted,
  ) +
  text(
    674,
    1060,
    "Left: exact shared runtime scene and palette",
    12,
    palette.muted,
  );
const full = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${scene.height}" viewBox="0 0 1600 ${scene.height}">${heading}${panel}${terminal}</svg>\n`;
const mobile = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="${scene.height}" viewBox="0 0 640 ${scene.height}">${heading}${panel}</svg>\n`;
if (process.argv.includes("--check")) {
  if (readFileSync(new URL("../preview.svg", import.meta.url), "utf8") !== full)
    throw new Error("preview.svg:1: stale; rerun node scripts/preview.mjs");
} else {
  writeFileSync(new URL("../preview.svg", import.meta.url), full);
  if (process.argv.includes("--mobile"))
    writeFileSync(
      new URL("../.local/fay-tactics-late16-mobile.svg", import.meta.url),
      mobile,
    );
}
console.log(
  `Shared scene: ${scene.items.length} primitives, ${scene.width}x${scene.height}`,
);
