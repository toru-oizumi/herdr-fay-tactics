// A synthetic host: no shell, network, filesystem, or live session access.
export let data = {
  spaces: [],
  agents: [],
  machines: [{ name: null, layout: "ready" }],
  props: null,
};
export const calls = [];
export function setData(next) {
  data = next;
  calls.length = 0;
}
export const spaces = () => data.spaces,
  agents = () => data.agents,
  machines = () => data.machines,
  props = () => data.props;
export const run = (name, args) => calls.push({ name, args });
export class View {}
export function div() {
  const node = { items: [], attributes: {}, click: null };
  const proxy = new Proxy(node, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === "child")
        return (item) => {
          target.items.push(item);
          return proxy;
        };
      if (key === "children")
        return (items) => {
          target.items.push(...items);
          return proxy;
        };
      if (key === "on_click")
        return (callback) => {
          target.click = callback;
          return proxy;
        };
      return (...args) => {
        target.attributes[key] = args;
        return proxy;
      };
    },
  });
  return proxy;
}
export function find(root, id) {
  if (root?.attributes?.id?.[0] === id) return root;
  for (const child of root?.items || []) {
    if (typeof child !== "string") {
      const match = find(child, id);
      if (match) return match;
    }
  }
}
export function words(root) {
  return (root?.items || [])
    .flatMap((c) => (typeof c === "string" ? [c] : words(c)))
    .join(" ");
}
