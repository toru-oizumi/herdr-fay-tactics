let data;
export const replies = [];
export const actions = [];
export const requests = [];
export const notices = [];
export const setData = (next) => {
  data = next;
};
export const spaces = () => data.spaces,
  agents = () => data.agents,
  machines = () => data.machines,
  panes = () => [],
  props = () => data?.props,
  home = () => "/synthetic",
  appHome = () => "/synthetic/herdr",
  checking = () => false,
  run = (name, args) => actions.push({ name, args }),
  notify = (notice) => notices.push(notice);
export const readTextFile = async () => data.config;
export const exec = async (command, args) => {
  requests.push({ command, args });
  return replies.shift();
};
const attached = new WeakSet();
export class View {}
export function div() {
  const model = { children: [], attrs: {} };
  const node = new Proxy(model, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => {
        if (attached.has(node))
          throw Error("element was already added to a parent");
        if (key === "child") {
          if (typeof args[0] === "object") {
            if (attached.has(args[0]))
              throw Error("element was already added to a parent");
            attached.add(args[0]);
          }
          target.children.push(args[0]);
        } else {
          target.attrs[key] = args;
        }
        return node;
      };
    },
  });
  return node;
}
export const v_flex = div,
  h_flex = div,
  image = (path) => div().asset(path);
export const TextView = { html: (id, value) => div().id(id).markup(value) };
export const Input = { new: () => div() };
export const InputState = {
  new: () => {
    let value = "";
    return {
      on() {},
      focus() {},
      blur() {},
      value: () => value,
      set_value: (text) => {
        value = text;
      },
    };
  },
};
export function find(node, id) {
  if (node?.attrs?.id?.[0] === id) return node;
  for (const child of node?.children ?? []) {
    const hit = find(child, id);
    if (hit) return hit;
  }
}
export const scrolled = [];
export const ScrollHandle = {
  new: () => ({ scroll_to_item: (index) => scrolled.push(index) }),
};
export const openOverlay = () => "mock-overlay";

export const window = () =>
  data?.surface ??
  (typeof globalThis.window === "function"
    ? globalThis.window()
    : globalThis.window?.visible !== undefined
      ? globalThis.window
      : null);
export const layout = () =>
  data?.layout ?? { content: { mod: "fay-tactics-atelier" } };
export const closeOverlay = () => {};
