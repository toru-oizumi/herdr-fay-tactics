import { generatedArt } from "./art-data.js";

/** @type {Map<string, [number,number,number,number,string][]>} */
const cache = new Map();
/** @param {string} value */
function decode(value) {
  const alphabet =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
    out = [];
  let bits = 0,
    count = 0;
  for (const ch of value) {
    if (ch === "=") break;
    bits = (bits << 6) | alphabet.indexOf(ch);
    count += 6;
    if (count >= 8) {
      count -= 8;
      out.push((bits >> count) & 255);
    }
  }
  return out;
}
/** @param {"terrain"|"portrait"} kind */
export function sourceRectangles(kind) {
  const found = cache.get(kind);
  if (found) return found;
  const asset = generatedArt[kind],
    runs = decode(asset.runs);
  /** @type {[number,number,number,number,string][]} */
  const rectangles = [];
  /** @type {Map<string,number>} */
  let previous = new Map();
  let p = 0;
  for (let y = 0; y < asset.height; y++) {
    const next = new Map();
    let x = 0;
    while (x < asset.width) {
      const width = runs[p++],
        index = runs[p++];
      if (!width || index >= asset.palette.length || x + width > asset.width)
        throw new Error(`Invalid ${kind} pixel run`);
      if (index !== 0 || !asset.transparent) {
        const key = `${x}:${width}:${index}`,
          old = previous.get(key);
        if (old !== undefined) {
          rectangles[old][3]++;
          next.set(key, old);
        } else {
          next.set(key, rectangles.length);
          rectangles.push([x, y, width, 1, asset.palette[index]]);
        }
      }
      x += width;
    }
    previous = next;
  }
  if (p !== runs.length) throw new Error(`Trailing ${kind} pixel data`);
  cache.set(kind, rectangles);
  return rectangles;
}
/** @param {"terrain"|"portrait"} kind @param {number} x @param {number} y @param {number} width @param {number} height @returns {import("../../types/host.js").Primitive[]} */
export function pixelArt(kind, x, y, width, height) {
  const source = generatedArt[kind];
  return sourceRectangles(kind).map(([px, py, w, h, color]) => ({
    kind: "rect",
    x: x + (px * width) / source.width,
    y: y + (py * height) / source.height,
    w: (w * width) / source.width,
    h: (h * height) / source.height,
    color,
  }));
}
