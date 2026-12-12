import { readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "gpui-kit")
      return {
        url: new URL("../test/host-mock.js", import.meta.url).href,
        shortCircuit: true,
      };
    return next(specifier, context);
  },
});
const { art } = await import("../mods/fay-tactics-atelier/art.js");
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const rect = (x, y, w, h, color) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
const text = (x, y, s, n = 13, color = "#f5eed5") =>
  `<text x="${x}" y="${y}" font-size="${n}" fill="${color}" font-family="monospace">${esc(s)}</text>`;
const picture = (kind, w, h, x, y) => {
  const root = art(kind, w, h);
  let svg = `<g transform="translate(${x} ${y})" shape-rendering="crispEdges">`;
  if (root.attributes.bg) svg += rect(0, 0, w, h, root.attributes.bg[0]);
  for (const el of root.items) {
    const a = el.attributes;
    svg += rect(a.left?.[0] || 0, a.top?.[0] || 0, a.w[0], a.h[0], a.bg[0]);
  }
  return `${svg}</g>`;
};
let svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="680" viewBox="0 0 1000 680"><title>Fay Tactics Atelier — synthetic design illustration</title>';
svg += rect(0, 0, 1000, 680, "#101d30") + rect(350, 0, 650, 680, "#181b22");
svg +=
  text(16, 28, "F A Y  T A C T I C S", 20, "#e2bf75") +
  text(16, 49, "ATELIER / SYNTHETIC DESIGN", 11, "#a9b9be");
svg +=
  text(16, 80, "01  STARFALL HIGHLANDS", 13, "#e2bf75") +
  picture("terrain", 320, 192, 15, 96);
for (let i = 0; i < 4; i++)
  svg +=
    picture("unit", 28, 32, 50 + i * 76, 130) +
    text(
      54 + i * 76,
      180,
      `${i + 1} ${["!", "◆", "✓", "•"][i]}`,
      12,
      "#ffd285",
    );
svg +=
  rect(15, 310, 320, 96, "#1c2b3e") +
  picture("portrait", 60, 68, 25, 324) +
  text(98, 340, "STRATEGIST / FAY", 12, "#e2bf75") +
  text(98, 366, "1 unit needs you.", 14) +
  text(98, 389, "Select a unit to focus.", 11, "#a9b9be");
svg += text(15, 436, "02  ROSTER", 14, "#e2bf75");
for (let i = 0; i < 4; i++)
  svg +=
    rect(15, 451 + i * 46, 320, 40, "#1c2b3e") +
    text(25, 476 + i * 46, String(i + 1).padStart(2, "0"), 16, "#e2bf75") +
    text(
      60,
      476 + i * 46,
      ["Star survey", "Bridge design", "Road scouting", "Camp setup"][i],
    ) +
    text(266, 476 + i * 46, ["WAIT", "WORK", "DONE", "IDLE"][i], 11, "#a9b9be");
svg +=
  text(370, 28, "REAL ACTIVE TAB / NATIVE TERMINAL", 13, "#e2bf75") +
  text(375, 80, "demo > build --fixture", 14) +
  text(375, 115, "Synthetic terminal example", 14, "#85dbc2") +
  text(375, 145, "No personal session data.", 13, "#a9b9be") +
  text(
    375,
    615,
    "Original native pixel art. No private assets.",
    12,
    "#a9b9be",
  ) +
  text(375, 641, "Illustration; not a native screenshot.", 12, "#a9b9be") +
  "</svg>\n";
const output = new URL("../preview.svg", import.meta.url);
if (process.argv.includes("--check")) {
  if (readFileSync(output, "utf8") !== svg)
    throw new Error("preview.svg:1: stale; rerun node scripts/preview.mjs");
} else writeFileSync(output, svg);
