// Handwritten contract for the small public API surface used here.
// Validate against the installed host; this is not a replacement for its type files.
export interface Space {
  id: string;
  name: string;
  named: boolean;
  machine: string | null;
  tabs: { id: string }[];
}
export interface Agent {
  address: string;
  space: string;
  tab: string;
  status: string | null;
  tab_name?: string;
  program?: { name: string };
  focused?: boolean;
}
export interface Machine {
  name: string | null;
  layout: "loading" | "ready" | "unavailable";
}
export interface Snapshot {
  kind: "unknown" | "unconfigured" | "absent" | "undetected" | "ready";
  rows: Agent[];
  waiting: number | null;
  message: string;
}
export interface Context {
  notify(): void;
}
export interface Element {
  child(value: Element | string): Element;
  children(value: Element[]): Element;
  flex(): Element;
  flex_col(): Element;
  flex_none(): Element;
  flex_1(): Element;
  size_full(): Element;
  min_h(n: number): Element;
  min_w(n: number): Element;
  p(n: number): Element;
  px(n: number): Element;
  py(n: number): Element;
  pb(n: number): Element;
  w(n: number): Element;
  h(n: number): Element;
  left(n: number): Element;
  top(n: number): Element;
  gap(n: number): Element;
  bg(color: string): Element;
  text_size(n: number): Element;
  text_color(color: string): Element;
  border_1(): Element;
  border_color(color: string): Element;
  font_weight(n: number): Element;
  id(id: string): Element;
  relative(): Element;
  absolute(): Element;
  items_center(): Element;
  justify_between(): Element;
  overflow_y_scrollbar(): Element;
  cursor_pointer(): Element;
  truncate(): Element;
  hover(callback: (element: Element) => Element): Element;
  on_click(callback: (event: unknown, cx: Context) => void): Element;
}
