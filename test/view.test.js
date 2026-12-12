import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import fixture from "./fixture.json" with { type: "json" };
import { calls, find, setData, words } from "./host-mock.js";

registerHooks({
  resolve(specifier, context, next) {
    if (["gpui-kit", "herdr"].includes(specifier))
      return {
        url: new URL("./host-mock.js", import.meta.url).href,
        shortCircuit: true,
      };
    return next(specifier, context);
  },
});
const { default: Atelier } = await import(
  "../mods/fay-tactics-atelier/main.js"
);
const setup = () =>
  setData({
    ...structuredClone(fixture),
    props: { scopeName: fixture.scopeName },
  });
test("map and roster click route only the scoped terminal", () => {
  setup();
  const view = new Atelier();
  const tree = view.render();
  assert.match(words(tree), /入力待ち 1件/);
  find(tree, "map-demo-1").click();
  find(tree, "unit-demo-2").click();
  assert.deepEqual(calls, [
    { name: "agent.focus", args: { terminal: "demo-1" } },
    { name: "agent.focus", args: { terminal: "demo-2" } },
  ]);
});
test("click checks live scope again after render", () => {
  setup();
  const tree = new Atelier().render();
  setData({ ...structuredClone(fixture), props: { scopeName: "other-space" } });
  find(tree, "map-demo-1").click();
  assert.deepEqual(calls, []);
});
test("departure, tab mismatch and ambiguous scope reject stale clicks", () => {
  for (const mutate of [
    (d) => {
      d.agents = [];
    },
    (d) => {
      d.spaces[0].tabs = [];
    },
    (d) => {
      d.spaces.push({ ...d.spaces[0], id: "duplicate" });
    },
  ]) {
    setup();
    const tree = new Atelier().render();
    const next = {
      ...structuredClone(fixture),
      props: { scopeName: fixture.scopeName },
    };
    mutate(next);
    setData(next);
    find(tree, "unit-demo-1").click();
    assert.deepEqual(calls, []);
  }
});
test("ready zero is explicit and unknown never presents zero", () => {
  setup();
  const next = structuredClone(fixture);
  next.props = { scopeName: fixture.scopeName };
  next.agents[0].status = "idle";
  setData(next);
  assert.match(words(new Atelier().render()), /確認できた入力待ち 0件/);
  next.agents[0].status = "future";
  setData(next);
  assert.match(words(new Atelier().render()), /状態不明/);
  assert.doesNotMatch(words(new Atelier().render()), /入力待ち 0件/);
});
test("pagination preserves address keys and every unit is reachable", () => {
  setup();
  const next = structuredClone(fixture);
  next.props = { scopeName: fixture.scopeName };
  next.agents = Array.from({ length: 17 }, (_, i) => ({
    ...next.agents[1],
    address: `demo-${i}`,
  }));
  setData(next);
  const v = new Atelier();
  let tree = v.render();
  assert.ok(find(tree, "map-demo-0"));
  v.page = 2;
  tree = v.render();
  assert.ok(find(tree, "unit-demo-9") || find(tree, "unit-demo-8"));
});

test("blank configured scope renders unconfigured without exposing a unit", () => {
  setup();
  setData({ ...structuredClone(fixture), props: { scopeName: "" } });
  const tree = new Atelier().render();
  assert.match(words(tree), /対象未設定/);
  assert.equal(find(tree, "map-demo-1"), undefined);
});
