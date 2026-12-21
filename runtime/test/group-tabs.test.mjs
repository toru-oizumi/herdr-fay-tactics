import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { actions, find, scrolled, setData } from "./synthetic-host.mjs";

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
const scopes = Array.from({ length: 12 }, (_, i) => ({
  label: `グループ ${i}`,
  prefixes: [`g${i}_`],
  newSpaceFolder: "projects/example",
}));
setData({
  spaces: [],
  agents: [],
  machines: [{ name: null, layout: "ready" }],
  props: { scopeGroups: scopes },
});
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.window = () => ({ visible: true, active: true });
const cx = { notify() {}, timer: { every() {}, after() {} } };
const view = new Atelier();
view.init({}, cx);
view.size = { width: 380, height: 820 };
const board = view.render();
const tabs = find(board, "fay-group-tabs");
const roster = find(board, "fay-roster-header");
assert(tabs.attrs.overflow_x_scrollbar);
assert.equal(tabs.children.length, 12);
assert(
  tabs.children.every((tab) => tab.attrs.w[0] >= 96 && tab.attrs.flex_none),
);
assert(!find(tabs, "space-create-toggle"));
const create = find(roster, "space-create-toggle");
assert(create.children.includes("Spaceを作成"));
find(tabs, "group-11").attrs.on_click[0]({}, cx);
assert.equal(scrolled.at(-1), 11);
const press = (id) => find(view.render(), id).attrs.on_click[0]({}, cx);
press("space-create-toggle");
const opened = view.render();
const openedTabs = find(opened, "fay-group-tabs");
const index = opened.children.findIndex(
  (node) => node?.attrs?.id?.[0] === "fay-roster-header",
);
assert(index >= 0);
assert(find(opened.children[index + 1], "space-name"));
assert(!find(openedTabs, "space-name"));
view.spaceInput.set_value("next");
press("space-submit");
assert.deepEqual(actions.at(-1), {
  name: "space.new",
  args: {
    name: "g11_next",
    machine: "",
    folder: "/synthetic/projects/example",
  },
});
assert(!find(view.render(), "space-name"));
console.log(
  "Verified 12 horizontally scrolling tabs, separate roster create button, and prefix from the selected group.",
);
