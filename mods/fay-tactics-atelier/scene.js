import { pixelArt } from "./art.js";
import { statusInfo } from "./model.js";
export const palette = {
  night: "#080f26",
  navy: "#101a36",
  panel: "#14213d",
  shadow: "#020716",
  gold: "#d9ae56",
  light: "#f8dfa0",
  deepGold: "#72532f",
  ink: "#f4eedb",
  muted: "#b7c8c9",
  teal: "#75cabb",
};
export const geometry = {
  width: 640,
  map: { x: 32, y: 86, w: 576, h: 432 },
  portrait: { x: 8, y: 548, w: 224, h: 224 },
  dialogue: { x: 246, y: 560, w: 376, h: 218 },
  rosterY: 840,
};
/** @param {import("../../types/host.js").Snapshot} snapshot @param {number} page */
export function buildScene(snapshot, page = 0) {
  const c = palette;
  /** @type {import("../../types/host.js").Primitive[]} */
  const items = [];
  /** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} color */
  const rect = (x, y, w, h, color) =>
    items.push({ kind: "rect", x, y, w, h, color });
  /** @param {number} x @param {number} y @param {string} value @param {number} size @param {string} color @param {"ui"|"serif"|"mono"} font */
  const text = (x, y, value, size = 13, color = c.ink, font = "ui") =>
    items.push({ kind: "text", x, y, text: value, size, color, font });
  /** @param {number} x @param {number} y @param {number} w @param {number} h */
  const frame = (x, y, w, h) => {
    rect(x + 3, y + 4, w, h, c.shadow);
    rect(x, y, w, h, c.deepGold);
    rect(x + 1, y + 1, w - 2, h - 2, c.light);
    rect(x + 3, y + 3, w - 6, h - 6, c.night);
    rect(x + 6, y + 6, w - 12, h - 12, c.gold);
    rect(x + 7, y + 7, w - 14, h - 14, c.navy);
    for (const cx of [x + 7, x + w - 15])
      for (const cy of [y + 7, y + h - 15]) {
        rect(cx, cy, 8, 2, c.light);
        rect(cx, cy, 2, 8, c.light);
        rect(cx + 4, cy + 4, 3, 3, c.gold);
      }
  };
  const pages = Math.max(1, Math.ceil(snapshot.rows.length / 8)),
    safePage = Math.min(Math.max(0, page), pages - 1),
    rows = snapshot.rows.slice(safePage * 8, safePage * 8 + 8),
    height = Math.max(1040, geometry.rosterY + rows.length * 44 + 90);
  rect(0, 0, 640, height, c.night);
  for (let i = 0; i < 8; i++)
    rect(
      0,
      i * 8,
      640,
      8,
      [
        "#0b142e",
        "#0d1730",
        "#0e1831",
        "#0f1932",
        "#101a33",
        "#111b34",
        "#101a33",
        "#0e1831",
      ][i],
    );
  rect(14, 12, 612, 1, c.deepGold);
  rect(14, 61, 612, 1, c.gold);
  items.push({
    kind: "text",
    x: 0,
    y: 17,
    w: 640,
    align: "center",
    text: "FAY TACTICS",
    size: 27,
    color: c.light,
    font: "serif",
  });
  items.push({
    kind: "text",
    x: 0,
    y: 48,
    w: 640,
    align: "center",
    text: "THE STARFALL ATELIER",
    size: 8,
    color: c.muted,
    font: "mono",
  });
  for (const x of [40, 590]) {
    rect(x, 31, 6, 6, c.gold);
    rect(x + 2, 29, 2, 10, c.light);
    rect(x - 14, 33, 10, 1, c.gold);
    rect(x + 10, 33, 10, 1, c.gold);
  }
  frame(18, 68, 604, 474);
  items.push(...pixelArt("terrain", 32, 86, 576, 432));
  // A light board grid overlays the artwork; the plate underneath stays identical in both renderers.
  for (let x = 1; x < 12; x++) rect(32 + x * 48, 86, 1, 432, "#173c3b20");
  for (let y = 1; y < 9; y++) rect(32, 86 + y * 48, 576, 1, "#173c3b20");
  rect(34, 88, 234, 29, "#0b172bdc");
  text(44, 95, "01  星渡りの渓谷", 13, c.light);
  text(500, 526, `${snapshot.rows.length} UNITS`, 10, c.gold, "mono");
  text(34, 526, "駒を選ぶ → 実ターミナルへ", 10, c.muted);
  const spots = [
    [150, 180],
    [230, 155],
    [310, 160],
    [390, 190],
    [180, 235],
    [250, 230],
    [325, 250],
    [405, 235],
  ];
  rows.forEach((a, i) => {
    const [mx, my] = spots[i],
      x = 32 + mx,
      y = 86 + my,
      st = statusInfo(a.status);
    rect(x - 3, y + 42, 43, 8, "#091826b0");
    // New shaded 24x32 unit, enlarged to 36x48; presentation only, no new role/status rules.
    const unit = [
      "........nnnnnn..........",
      "......nnhaaaann.........",
      ".....nhaallllaan........",
      ".....nhaalllllaan.......",
      ".....nhallllllaann......",
      ".....nhallfflllaan......",
      "......naffffflaan.......",
      "......naffeffean........",
      ".......nfffffan.........",
      ".......nffmffn..........",
      "......ttnfffnntt........",
      ".....tttgnnnngttt.......",
      "....ttttgbbbbgtttt......",
      "...tttttgbbbbgttttt.....",
      "..tttttggbbbbggttttt....",
      "..tttttgnbbbbngttttt....",
      "..ttttngnbbbbnngtttt....",
      "..tttnngnbbbbnngtttt....",
      "...nnnngnbbbbgngtttn....",
      "....ffnggbbbbggnttn.....",
      "....ffnggbbbbggnnn......",
      "......ngbbbbbbgn........",
      "......ngbbbbbbgn........",
      "......nggbbbbggn........",
      "......nnnbbbnnnn........",
      ".......nnnnnnnn.........",
      ".......ndd..nddn........",
      ".......ndd..nddn........",
      "......nddd..ndddn.......",
      "......nggg..ngggn.......",
      ".....nnnnn..nnnnnn......",
      "........................",
    ];
    const colors = {
      n: "#102039",
      h: "#3d5c75",
      a: "#7e9dba",
      l: "#c8e1db",
      f: "#edc79c",
      e: "#25405b",
      m: "#a6635b",
      t: "#388b91",
      g: "#d9ad5d",
      b: "#2a3c62",
      d: "#24324a",
    };
    unit.forEach((row, py) => {
      [...row].forEach((v, px) => {
        if (v !== ".")
          rect(
            x + px * 1.5,
            y + py * 1.5,
            1.5,
            1.5,
            colors[/** @type {keyof typeof colors} */ (v)],
          );
      });
    });
    if (a.status === "blocked" || a.focused) {
      const gold = a.status === "blocked" ? c.light : c.gold;
      for (const dx of [-6, 35]) {
        rect(x + dx, y - 4, 9, 3, gold);
        rect(x + dx, y + 48, 9, 3, gold);
        rect(x + dx, y - 4, 3, 10, gold);
        rect(x + dx, y + 41, 3, 10, gold);
      }
    }
    if (a.status === "blocked") {
      rect(x + 30, y - 22, 23, 24, c.deepGold);
      rect(x + 32, y - 20, 19, 20, "#a34135");
      text(x + 38, y - 21, "!", 19, c.light, "serif");
    }
    rect(x - 3, y + 53, 48, 17, "#0a172be8");
    text(x + 1, y + 54, `${safePage * 8 + i + 1} ${st[0]}`, 11, st[2], "mono");
    items.push({
      kind: "hit",
      x: x - 6,
      y: y - 22,
      w: 62,
      h: 96,
      id: `map-${a.address}`,
      address: a.address,
    });
  });
  items.push(...pixelArt("portrait", 8, 548, 224, 224));
  frame(246, 560, 376, 218);
  text(266, 582, "軍師 ファイ  /  FAY", 14, c.light, "serif");
  rect(266, 610, 326, 1, c.deepGold);
  rect(266, 611, 326, 1, c.gold);
  text(
    266,
    627,
    snapshot.waiting ? "INPUT REQUIRED" : "TACTICAL DESK",
    18,
    c.light,
    "serif",
  );
  const chars = [...snapshot.message];
  for (let i = 0; i < chars.length; i += 23)
    text(
      266,
      662 + Math.floor(i / 23) * 24,
      chars.slice(i, i + 23).join(""),
      14,
      c.ink,
    );
  text(266, 744, "次の一手を、ここから。", 12, c.muted);
  text(18, 794, "◆  星渡りの軍師  ◆", 11, c.gold, "serif");
  text(28, 820, "02  部隊名簿", 13, c.light, "serif");
  text(548, 820, `${safePage + 1} / ${pages}`, 11, c.muted, "mono");
  rect(28, 842, 584, 1, c.deepGold);
  rows.forEach((a, i) => {
    const y = 850 + i * 44,
      st = statusInfo(a.status);
    rect(26, y, 588, 38, a.focused ? "#213b53" : c.navy);
    rect(26, y, 2, 38, a.focused ? c.light : c.deepGold);
    text(
      38,
      y + 10,
      String(safePage * 8 + i + 1).padStart(2, "0"),
      15,
      c.gold,
      "mono",
    );
    text(
      78,
      y + 6,
      [...(a.tab_name || "セッション")].slice(0, 22).join(""),
      13,
      c.ink,
    );
    text(
      78,
      y + 23,
      [...(a.program?.name || "Agent")].slice(0, 40).join(""),
      9,
      c.muted,
    );
    text(496, y + 12, `${st[0]} ${st[1]}`, 11, st[2]);
    items.push({
      kind: "hit",
      x: 26,
      y,
      w: 588,
      h: 38,
      id: `unit-${a.address}`,
      address: a.address,
    });
  });
  if (!rows.length)
    text(
      30,
      862,
      snapshot.kind === "absent"
        ? "ローカルの「Fay Tactics」スペースが対象です。"
        : "検出できた部隊をここに表示します。",
      12,
      c.muted,
    );
  const footer = Math.max(954, 850 + rows.length * 44 + 8);
  if (pages > 1) {
    text(28, footer, "← 前の部隊", 12, c.gold);
    text(520, footer, "次の部隊 →", 12, c.gold);
    items.push(
      {
        kind: "hit",
        x: 26,
        y: footer,
        w: 100,
        h: 26,
        id: "page-prev",
        action: "prev",
      },
      {
        kind: "hit",
        x: 510,
        y: footer,
        w: 108,
        h: 26,
        id: "page-next",
        action: "next",
      },
    );
  }
  text(28, footer + 30, "! 入力待ち   ◆ 進行中   ✓ 完了   • 待機", 10, c.muted);
  text(
    28,
    footer + 50,
    "LOCAL ONLY · 対象名の完全一致で絞り込み",
    9,
    c.muted,
    "mono",
  );
  return { width: 640, height, items, page: safePage, pages };
}
