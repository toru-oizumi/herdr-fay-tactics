import assert from "node:assert/strict";
import { test } from "node:test";
import { focusable, project } from "../mods/fay-tactics-atelier/model.js";

const machine = [{ name: null, layout: "ready" }];
const space = {
  id: "demo-space",
  name: "Fay Tactics",
  named: true,
  machine: null,
  tabs: [{ id: "demo-tab" }],
};
const agent = (status = "idle", extra = {}) => ({
  space: "demo-space",
  tab: "demo-tab",
  address: "demo-unit",
  status,
  ...extra,
});
const view = (ss = [space], aa = [agent()], mm = machine) =>
  project(ss, aa, mm);
test("absence, undetected and confirmed zero are distinct", () => {
  assert.equal(view([]).kind, "absent");
  assert.equal(view([space], []).kind, "undetected");
  assert.equal(view([space], []).waiting, null);
  assert.equal(view().waiting, 0);
});
test("unknown connectivity and ambiguous scope never claim zero", () => {
  for (const mm of [
    [],
    [{ name: null, layout: "loading" }],
    [{ name: null, layout: "unavailable" }],
  ])
    assert.equal(view([space], [], mm).waiting, null);
  assert.equal(view([space, { ...space, id: "duplicate" }]).kind, "unknown");
});
test("remote and unnamed lookalikes cannot enter personal scope", () => {
  assert.equal(view([{ ...space, machine: "remote" }]).kind, "absent");
  assert.equal(view([{ ...space, named: false }]).kind, "absent");
  assert.equal(
    view([space], [agent("blocked", { space: "work" })]).kind,
    "undetected",
  );
});
test("inconsistent or unrecognized reports fail closed", () => {
  for (const a of [
    agent(null),
    agent("future-status"),
    agent("constructor"),
    agent("__proto__"),
    agent("idle", { tab: "gone" }),
    agent("blocked", { address: "" }),
  ])
    assert.equal(view([space], [a]).kind, "unknown");
});
test("blocked first, count correct, focus rejects departed units", () => {
  const v = view(
    [space],
    [
      agent("working", { address: "demo-b" }),
      agent("blocked", { address: "demo-a" }),
      agent("done", { address: "demo-c" }),
    ],
  );
  assert.equal(v.waiting, 1);
  assert.equal(v.rows[0].address, "demo-a");
  assert.equal(focusable(v, "demo-a"), true);
  assert.equal(focusable(view([space], []), "demo-a"), false);
});
test("large rosters are retained and unknown statuses are not focusable", () => {
  assert.equal(
    view(
      [space],
      Array.from({ length: 25 }, (_, i) =>
        agent("idle", { address: `demo-${i}` }),
      ),
    ).rows.length,
    25,
  );
  assert.equal(
    focusable(view([space], [agent("future-status")]), "demo-unit"),
    false,
  );
});

test("unconfigured scope is explicit", () => {
  assert.equal(project([space], [agent()], machine, null).kind, "unconfigured");
  assert.equal(project([space], [agent()], machine, "").waiting, null);
});
