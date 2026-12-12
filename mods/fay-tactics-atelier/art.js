import { div } from "gpui-kit";

// Original pixel drawings, rendered as native rectangles for 0.1.21 compatibility.
/** @type {Record<string,string>} */
const palette = {
  ".": "#14263b",
  h: "#c1d6c9",
  f: "#f0d3aa",
  e: "#182b40",
  r: "#ac6778",
  g: "#dfc47b",
  b: "#7babb1",
};
const portrait = [
  "............",
  "...hhhhhhh..",
  "..hhhhhhhhb.",
  "..hhhhhffbb.",
  "..hhhhfffbb.",
  "..hhfffffbb.",
  "..hhfefefbb.",
  "..bbfffffbb.",
  "..bbfffffbb.",
  "..bbfffrrbb.",
  "...brrrrrr..",
  "..rrrrrrrrr.",
  ".rrrgrrrrrrr",
  "rrrrrrrrrrrr",
];
const unit = [
  "...hhhh...",
  "..hhhhhh..",
  "...ffff...",
  "...fefe...",
  "...ffff.g.",
  "..rrrrr.g.",
  ".rrrrrrrgg",
  ".rrrrrrrg.",
  "..grrrg.g.",
  "..g...g...",
];
/** @param {"terrain"|"portrait"|"unit"} kind @param {number} width @param {number} height */
export function art(kind, width, height) {
  const root = div().relative().w(width).h(height).flex_none();
  /** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} color */
  const rect = (x, y, w, h, color) =>
    div().absolute().left(x).top(y).w(w).h(h).bg(color);
  if (kind === "terrain") {
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 10; x++)
        root.child(
          rect(
            x * 32,
            y * 32,
            31,
            31,
            ["#477567", "#4e7e6b", "#54826d"][(x + y * 2) % 3],
          ),
        );
    for (let x = 0; x < 10; x++)
      root.child(rect(x * 32, 144 - Math.floor(x / 2) * 16, 32, 24, "#c3b188"));
    for (const [x, y] of [
      [8, 8],
      [280, 12],
      [250, 146],
      [8, 102],
      [152, 6],
    ]) {
      root
        .child(rect(x + 8, y, 8, 8, "#203e4d"))
        .child(rect(x + 4, y + 8, 16, 8, "#203e4d"))
        .child(rect(x, y + 16, 24, 8, "#203e4d"))
        .child(rect(x + 9, y + 24, 6, 8, "#918367"));
    }
  } else {
    const pixels = kind === "portrait" ? portrait : unit;
    const px = width / pixels[0].length,
      py = height / pixels.length;
    pixels.forEach((row, y) => {
      [...row].forEach((v, x) => {
        if (v !== ".") root.child(rect(x * px, y * py, px, py, palette[v]));
      });
    });
    if (kind === "portrait")
      root.border_1().border_color("#dfc47b").bg("#14263b");
  }
  return root;
}
