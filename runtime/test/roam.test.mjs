import assert from "node:assert/strict";
import { test } from "node:test";
import {
  resetRoam,
  stepRoam,
  roamingSlots,
  shownRoamBlock,
  roamDuration,
  roamPeriod,
} from "../mods/fay-tactics-atelier/roam.js";
import { project, focusable } from "../mods/fay-tactics-atelier/model.js";
const unit = (address, status = "working") => ({ address, status });
const formation = () => [
  unit("synthetic-a"),
  unit("synthetic-b"),
  null,
  null,
  null,
  null,
  null,
  unit("synthetic-wait", "blocked"),
];
const step = (s, h, now, extra = {}) =>
  stepRoam(s, h, 4, { now, visible: true, dragging: false, ...extra });
test("staggered decisions, one mover, adjacent empty cells, bounded home radius", () => {
  const homes = formation(),
    original = structuredClone(homes);
  let state = resetRoam(homes, 4),
    count = 0;
  const moved = new Set();
  for (let now = 0; now < 900000; now += roamPeriod) {
    const before = { ...state.positions },
      result = step(state, homes, now);
    state = result.state;
    const changes = Object.keys(before).filter(
      (a) => before[a] !== state.positions[a],
    );
    assert.ok(changes.length <= 1);
    const values = Object.values(state.positions);
    assert.equal(new Set(values).size, values.length);
    if (result.changed) {
      count++;
      moved.add(changes[0]);
      assert.ok(!Object.values(before).includes(state.to));
      assert.equal(state.inFlightUntil - now, roamDuration);
      assert.ok(roamPeriod > roamDuration);
      const from = state.from,
        to = state.to;
      assert.equal(
        Math.abs((from % 4) - (to % 4)) +
          Math.abs(Math.floor(from / 4) - Math.floor(to / 4)),
        1,
      );
    }
    for (let i = 0; i < homes.length; i++)
      if (homes[i]) {
        const pos = state.positions[homes[i].address];
        assert.ok(
          Math.abs((pos % 4) - (i % 4)) +
            Math.abs(Math.floor(pos / 4) - Math.floor(i / 4)) <=
            1,
        );
      }
    assert.equal(state.positions["synthetic-wait"], 7);
  }
  assert.ok(count > 100);
  assert.equal(moved.size, 2);
  assert.deepEqual(homes, original);
});
test("no second decision while a native transition reserves start and destination", () => {
  const homes = formation();
  const first = step(undefined, homes, 0);
  assert.ok(first.changed);
  for (const now of [1, 300, 649, 650, 1799]) {
    const next = step(first.state, homes, now);
    assert.equal(next.changed, false);
    assert.deepEqual(next.state.positions, first.state.positions);
  }
});
test("waiting, unknown, done and terminal-only units never walk; blocked rover stays put", () => {
  for (const status of ["blocked", "done", null, "unrecognized"]) {
    const h = [unit("a", status), ...Array(7).fill(null)];
    const r = step(undefined, h, 10000);
    assert.equal(r.changed, false);
  }
  const h = [{ ...unit("a"), terminalOnly: true }, ...Array(7).fill(null)];
  assert.equal(step(undefined, h, 10000).changed, false);
  const homes = formation();
  const first = step(undefined, homes, 0);
  const mover = Object.keys(first.state.positions).find(
    (a) => first.state.positions[a] !== resetRoam(homes, 4).positions[a],
  );
  const blocked = homes.map((u) =>
    u ? { ...u, status: u.address === mover ? "blocked" : u.status } : null,
  );
  let state = first.state;
  for (let now = 1800; now < 20000; now += 1800) {
    state = step(state, blocked, now).state;
    assert.equal(state.positions[mover], first.state.positions[mover]);
  }
});
test("hidden and drag checks do not move or create notify-worthy updates", () => {
  const homes = formation(),
    first = step(undefined, homes, 0).state;
  for (const extra of [{ visible: false }, { dragging: true }]) {
    const r = step(first, homes, 10000, extra);
    assert.equal(r.changed, false);
    assert.deepEqual(r.state.positions, first.positions);
    assert.ok(r.state.nextAt > 10000);
  }
});
test("full board has no unsafe fallback; identity disappears and resize reset safely", () => {
  const full = Array.from({ length: 8 }, (_, i) => unit(`synthetic-${i}`));
  assert.equal(step(undefined, full, 10000).changed, false);
  const homes = formation();
  const first = step(undefined, homes, 0).state;
  const removed = homes.map((u) => (u?.address === "synthetic-a" ? null : u));
  const next = step(first, removed, 0).state;
  assert.equal(next.positions["synthetic-a"], undefined);
  const resized = stepRoam(first, homes, 5, {
    now: 0,
    visible: false,
    dragging: false,
  }).state;
  assert.equal(resized.signature, resetRoam(homes, 5).signature);
});
test("drop formation becomes new home without altering the exact row identities", () => {
  const homes = formation();
  const state = step(undefined, homes, 0).state;
  const displayed = roamingSlots(homes, state);
  for (const row of homes.filter(Boolean))
    assert.equal(
      displayed.find((u) => u?.address === row.address),
      row,
    );
  const source = displayed.findIndex((u) => u?.address === "synthetic-a"),
    target = 7;
  [displayed[source], displayed[target]] = [
    displayed[target],
    displayed[source],
  ];
  const anchored = resetRoam(displayed, 4);
  assert.equal(anchored.positions["synthetic-a"], target);
  assert.equal(new Set(Object.values(anchored.positions)).size, 3);
});
test("scope hidden, other layout and other board views fail closed", () => {
  const node = {
    type: "row",
    children: [
      {
        type: "column",
        children: [{ content: { mod: "fay-tactics-atelier" } }],
      },
    ],
  };
  assert.equal(shownRoamBlock(node, "fay-tactics-atelier"), true);
  assert.equal(
    shownRoamBlock({ ...node, hidden: true }, "fay-tactics-atelier"),
    false,
  );
  assert.equal(
    shownRoamBlock(
      { type: "stack", children: node.children },
      "fay-tactics-atelier",
    ),
    false,
  );
  assert.equal(shownRoamBlock(node, "other-mod"), false);
});
test("baseline projection distinguishes absence/unknown/zero and click rejects stale terminals", () => {
  const machines = [{ name: null, layout: "ready" }],
    space = {
      id: "synthetic-space",
      name: "Fay Tactics",
      named: true,
      machine: null,
      tabs: [{ id: "synthetic-tab" }],
    };
  const row = {
    ...unit("synthetic-terminal"),
    space: space.id,
    tab: "synthetic-tab",
  };
  assert.equal(project([], [], machines).kind, "absent");
  assert.equal(project([space], [], machines).kind, "undetected");
  assert.equal(project([space], [], machines).waiting, null);
  assert.equal(project([space], [row], machines).waiting, 0);
  assert.equal(
    project([space], [{ ...row, status: null }], machines).waiting,
    null,
  );
  assert.equal(project([space], [row], machines, null).kind, "unconfigured");
  assert.equal(focusable(project([space], [row], machines), row.address), true);
  assert.equal(focusable(project([space], [], machines), row.address), false);
});
test("two homes competing for a shared vacancy never collide", () => {
  const homes = [
    unit("shared-a"),
    null,
    unit("shared-b"),
    null,
    null,
    null,
    null,
    null,
  ];
  let state;
  for (let now = 0; now < 180000; now += roamPeriod) {
    const result = step(state, homes, now);
    state = result.state;
    assert.equal(new Set(Object.values(state.positions)).size, 2);
  }
});
test("occupied shared vacancy is rejected when the other unit is already there", () => {
  const homes = [
    unit("shared-a"),
    null,
    unit("shared-b"),
    null,
    null,
    null,
    null,
    null,
  ];
  const state = resetRoam(homes, 4);
  state.positions["shared-a"] = 1;
  state.cursor = 2;
  const result = step(state, homes, 0);
  assert.notEqual(result.state.positions["shared-b"], 1);
  assert.equal(new Set(Object.values(result.state.positions)).size, 2);
});
