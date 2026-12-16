import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  shownRoamBlock,
  resetRoam,
  stepRoam,
  roamingSlots,
  roamDuration,
  roamPeriod,
} from "../mods/fay-tactics-atelier/roam.js";
import {
  placeMapUnits,
  mapSlotAt,
  mapLines,
  unitAsset,
} from "../mods/fay-tactics-atelier/scene.js";
import { mapFacing, spriteMotion } from "../mods/fay-tactics-atelier/motion.js";
import { focusable } from "../mods/fay-tactics-atelier/model.js";
const src = readFileSync(
  new URL("../mods/fay-tactics-atelier/main.js", import.meta.url),
  "utf8",
);
function host() {
  const nodes = [];
  let current,
    visible = true,
    now = 10000;
  let inCheck = false;
  let tree = {
    type: "row",
    children: [{ content: { mod: "fay-tactics-atelier" } }],
  };
  const commands = [];
  const node = () => {
    const data = { handlers: {}, transitions: [], children: [] };
    const proxy = new Proxy(data, {
      get: (obj, k) =>
        k in obj
          ? obj[k]
          : (...args) => {
              if (k === "id") obj.name = args[0];
              if (k === "child") obj.children.push(args[0]);
              if (k === "on_mouse_down" || k === "on_window_mouse_up")
                obj.handlers[k] = args[1];
              if (k === "on_window_mouse_move") obj.handlers[k] = args[0];
              if (k === "transition") obj.transitions.push(args);
              return proxy;
            },
    });
    nodes.push(data);
    return proxy;
  };
  const ctx = {
    View: class {},
    window: { visible: true }, // Actual gpui-shell global shape: not callable.
    hostWindow: () => (visible === null ? null : { visible }),
    props: () => ({ roamEnabled: true }),
    checking: () => inCheck,
    layout: () => tree,
    shownRoamBlock,
    div: node,
    v_flex: node,
    image: node,
    text: node,
    assets: "synthetic/",
    c: { deep: "#000", goldBg: "#333" },
    mapLines,
    placeMapUnits,
    mapSlotAt,
    unitAsset,
    mapFacing,
    spriteMotion,
    resetRoam,
    stepRoam,
    roamingSlots,
    roamDuration,
    roamPeriod,
    focusable,
    snapshot: () => current,
    run: (name, args) => commands.push([name, args]),
    Date: { now: () => now },
    scopeName: () => "Synthetic",
    buildBoard: () => ({ map: { rows: current.rows } }),
  };
  vm.createContext(ctx);
  const focus = src.slice(
    src.indexOf("  focus(address,"),
    src.indexOf("  focusWaiting("),
  );
  const tick = src.slice(
    src.indexOf("  roamVisible("),
    src.indexOf("  renderMap("),
  );
  const render = src.slice(
    src.indexOf("  renderMap("),
    src.indexOf("  renderHistory("),
  );
  vm.runInContext(
    "class Trial extends View {" +
      focus +
      tick +
      render +
      "};globalThis.view=new Trial();",
    ctx,
  );
  const v = ctx.view;
  Object.assign(v, {
    groupIndex: 0,
    filter: "all",
    rosterPage: 0,
    mapPage: 0,
    mapLayouts: new Map(),
    roamStates: new Map(),
    mapDrag: null,
    boardView: "map",
  });
  const rows = ["a", "b", "c"].map((address, i) => ({
    address: `synthetic-${address}`,
    status: i === 2 ? "blocked" : "working",
    state: ["!", "Synthetic", "#fff"],
    name: "Synthetic",
    sprite: i,
    space: "synthetic-space",
    tab: "synthetic-tab",
  }));
  current = { kind: "ready", rows };
  const board = {
    map: { columns: 4, page: 0, rows },
    field: { asset: "synthetic.png" },
  };
  const renderMap = () => {
    nodes.length = 0;
    v.renderMap(board, 400, 200);
  };
  return {
    v,
    nodes,
    commands,
    rows,
    renderMap,
    setChecking: (value) => (inCheck = value),
    setTree: (value) => (tree = value),
    setCurrent: (value) => (current = value),
    setVisible: (value) => (visible = value),
    setNow: (value) => (now = value),
  };
}
test("actual map handlers click the pressed terminal during transition, reject stale identity", () => {
  const h = host();
  h.renderMap();
  const node = h.nodes.find((n) => n.name === "map-synthetic-a"),
    map = h.nodes.find((n) => n.name === "fay-map");
  node.handlers.on_mouse_down({ position: { x: 105, y: 20 } });
  map.handlers.on_window_mouse_up(
    { position: { x: 106, y: 20 }, local_position: { x: 106, y: 20 } },
    { notify() {} },
  );
  assert.equal(h.commands.length, 1);
  assert.equal(h.commands[0][0], "agent.focus");
  assert.equal(h.commands[0][1].terminal, "synthetic-a");
  h.setCurrent({ kind: "absent", rows: [] });
  node.handlers.on_mouse_down({ position: { x: 20, y: 20 } });
  map.handlers.on_window_mouse_up(
    { position: { x: 20, y: 20 }, local_position: { x: 20, y: 20 } },
    { notify() {} },
  );
  assert.equal(h.commands.length, 1);
});
test("actual drag cancels roaming and drop reanchors without executing a terminal command", () => {
  const h = host();
  h.renderMap();
  const key = h.v.roamFrame.key;
  const node = h.nodes.find((n) => n.name === "map-synthetic-a"),
    map = h.nodes.find((n) => n.name === "fay-map");
  node.handlers.on_mouse_down({ position: { x: 20, y: 20 } });
  map.handlers.on_window_mouse_move(
    {
      pressed_button: "left",
      position: { x: 370, y: 170 },
      local_position: { x: 370, y: 170 },
    },
    { notify() {} },
  );
  let notifications = 0;
  h.v.tickRoam({
    notify() {
      notifications++;
    },
  });
  assert.equal(notifications, 0);
  map.handlers.on_window_mouse_up(
    { position: { x: 370, y: 170 }, local_position: { x: 370, y: 170 } },
    { notify() {} },
  );
  assert.equal(h.commands.length, 0);
  assert.equal(h.v.mapLayouts.get(key)[7], "synthetic-a");
  assert.equal(h.v.roamStates.has(key), false);
  h.renderMap();
  assert.equal(h.v.roamStates.get(key).positions["synthetic-a"], 7);
});
test("actual render uses stable native transitions; blocked and hidden units do not transition", () => {
  const h = host();
  h.renderMap();
  h.renderMap();
  assert.ok(
    h.nodes.find((n) => n.name === "map-synthetic-a").transitions.length,
  );
  assert.equal(
    h.nodes.find((n) => n.name === "map-synthetic-c").transitions.length,
    0,
  );
  h.setVisible(false);
  h.renderMap();
  assert.equal(
    h.nodes.find((n) => n.name === "map-synthetic-a").transitions.length,
    0,
  );
  let notifications = 0;
  h.v.tickRoam({
    notify() {
      notifications++;
    },
  });
  assert.equal(notifications, 0);
});

test("real visible path renders multiple units with non-callable global window", () => {
  const h = host();
  assert.equal(h.v.roamVisible(), true);
  h.renderMap();
  h.renderMap();
  assert.equal(
    h.nodes.filter((n) =>
      ["map-synthetic-a", "map-synthetic-b", "map-synthetic-c"].includes(
        n.name,
      ),
    ).length,
    3,
  );
  h.setVisible(false);
  assert.equal(h.v.roamVisible(), false);
  h.renderMap();
  h.setVisible(null);
  assert.equal(h.v.roamVisible(), false);
  h.setVisible(true);
  h.setChecking(true);
  assert.equal(h.v.roamVisible(), false);
  h.setChecking(false);
  h.setTree({ hidden: true, content: { mod: "fay-tactics-atelier" } });
  assert.equal(h.v.roamVisible(), false);
  h.setTree({ content: { mod: "fay-tactics-atelier" } });
  h.v.boardView = "history";
  assert.equal(h.v.roamVisible(), false);
});
