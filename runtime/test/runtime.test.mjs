import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { find } from "./synthetic-host.mjs";

const mock = new URL("./synthetic-host.mjs", import.meta.url).href;
registerHooks({
  resolve(name, context, next) {
    return ["gpui-kit", "gpui-base", "herdr"].includes(name)
      ? { url: mock, shortCircuit: true }
      : next(name, context);
  },
});
const { default: Atelier } = await import(
  "../mods/fay-tactics-atelier/main.js"
);
const { buildBoard, mapColumnsForWidth, mapSlotAt, placeMapUnits } =
  await import("../mods/fay-tactics-atelier/scene.js");
const { fayOutfits, portraitAsset } = await import(
  "../mods/fay-tactics-atelier/motion.js"
);
const rows = Array.from({ length: 15 }, (_, index) => ({
  address: `agent-${index}`,
  space: `space-${index}`,
  spaceName: `private-${index.toString().padStart(2, "0")}`,
  status: "working",
}));
const snapshot = { kind: "ready", rows, waiting: 0, message: "状況報告" };
for (const [width, columns] of [
  [320, 4],
  [499, 4],
  [500, 5],
  [599, 5],
  [600, 6],
  [900, 6],
]) {
  assert.equal(mapColumnsForWidth(width), columns);
  const board = buildBoard(
    snapshot,
    "private",
    "all",
    0,
    0,
    "priority",
    columns,
  );
  assert.equal(board.map.columns, columns);
  assert.equal(board.map.rows.length, columns * 2);
  assert.equal(board.roster.rows.length, 8);
  const next = buildBoard(
    snapshot,
    "private",
    "all",
    0,
    1,
    "priority",
    columns,
  );
  assert.equal(next.map.rows.length, rows.length - columns * 2);
  assert.equal(next.map.rows[0].address, rows[columns * 2].address);
  assert.equal(
    mapSlotAt({ x: width - 1, y: 199 }, width, 200, columns),
    columns * 2 - 1,
  );
  assert.equal(mapSlotAt({ x: width, y: 199 }, width, 200, columns), -1);
  assert.equal(
    placeMapUnits(board.map.rows, undefined, columns).length,
    columns * 2,
  );
}
const view = new Atelier();
const focused = [];
view.focus = (address) => focused.push(address);
const cx = { notify() {}, timer: { every() {}, after() {} } };
const width = 600;
const board = buildBoard(snapshot, "private", "all", 0, 0, "priority", 6);
const render = () => view.renderMap(board, width, 200);
const location = (x, y) => ({
  position: { x, y },
  local_position: { x, y },
  pressed_button: "left",
});
find(render(), "map-agent-0").attrs.on_mouse_down[1](location(50, 50), cx);
render().attrs.on_window_mouse_move[0](location(550, 150), cx);
render().attrs.on_window_mouse_up[1](location(550, 150), cx);
assert.deepEqual(find(render(), "map-agent-0").attrs.left, [500]);
assert.deepEqual(find(render(), "map-agent-0").attrs.top, [100]);
assert.deepEqual(find(render(), "map-agent-11").attrs.left, [0]);
find(render(), "map-agent-0").attrs.on_mouse_down[1](location(550, 150), cx);
render().attrs.on_window_mouse_up[1](location(550, 150), cx);
assert.deepEqual(focused, ["agent-0"]);
const narrow = buildBoard(snapshot, "private", "all", 0, 0, "priority", 4);
assert.deepEqual(
  find(view.renderMap(narrow, 400, 200), "map-agent-0").attrs.left,
  [0],
);

assert.deepEqual(
  fayOutfits.map(({ id }) => id),
  ["strategist", "starmage", "market", "moonward", "lantern"],
);
const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
};
const state = { history: [] };
view.init({}, cx);
for (const outfit of fayOutfits) {
  const panel = view.renderCompanion(state, snapshot, 500, 180, null);
  const portrait = find(panel, "fay-change-outfit");
  assert(portrait.attrs.tooltip[0].includes(outfit.name));
  assert(
    find(
      portrait,
      `fay-portrait-${portraitAsset(state, snapshot, null, outfit)}`,
    ),
  );
  portrait.attrs.on_click[0]({}, cx);
}
assert.equal(view.outfitIndex, 0);
storage.set("fay-tactics:outfit", "moonward");
const reopened = new Atelier();
reopened.init({}, cx);
assert.equal(fayOutfits[reopened.outfitIndex].id, "moonward");
storage.set("fay-tactics:outfit", "unknown");
const fallback = new Atelier();
fallback.init({}, cx);
assert.equal(fallback.outfitIndex, 0);
for (const outfit of fayOutfits.slice(1)) {
  assert(
    portraitAsset({ busy: true }, snapshot, null, outfit).endsWith(
      "-serious-v2.png",
    ),
  );
  assert(
    portraitAsset({}, { waiting: 1 }, { kind: "done" }, outfit).endsWith(
      "-smile-v2.png",
    ),
  );
  assert(
    portraitAsset({}, { waiting: 1 }, null, outfit).endsWith("-serious-v2.png"),
  );
}
console.log(
  "Verified 8/10/12 units across width thresholds, independent roster pagination, six-column drag and click, and 5-outfit cycling, expression selection and restoration.",
);
