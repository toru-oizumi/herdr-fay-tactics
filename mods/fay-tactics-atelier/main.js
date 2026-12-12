import { div, View } from "gpui-kit";
import { agents, machines, props, run, spaces } from "herdr";
import { focusable, project } from "./model.js";
import { buildScene } from "./scene.js";

const snapshot = () =>
  project(spaces(), agents(), machines(), props()?.scopeName ?? "Fay Tactics");
export default class Atelier extends View {
  page = 0;
  /** @param {string} address */
  focus(address) {
    if (focusable(snapshot(), address))
      run("agent.focus", { terminal: address });
  }
  render() {
    const scene = buildScene(snapshot(), this.page);
    this.page = scene.page;
    const surface = div()
      .relative()
      .w(scene.width)
      .h(scene.height)
      .overflow_hidden()
      .flex_none();
    for (const item of scene.items) {
      const element = div().absolute().left(item.x).top(item.y);
      if (item.kind === "rect")
        surface.child(element.w(item.w).h(item.h).bg(item.color));
      else if (item.kind === "text") {
        if (item.align === "center")
          element.w(item.w || scene.width).text_center();
        surface.child(
          element
            .text_size(item.size)
            .text_color(item.color)
            .font_family(
              item.font === "serif"
                ? "Georgia"
                : item.font === "mono"
                  ? "Menlo"
                  : "Hiragino Sans",
            )
            .child(item.text),
        );
      } else
        surface.child(
          element
            .w(item.w)
            .h(item.h)
            .id(item.id)
            .cursor_pointer()
            .hover((el) => el.border_1().border_color("#d9ae56"))
            .on_click((_, cx) => {
              if (item.address) this.focus(item.address);
              else {
                this.page =
                  item.action === "prev"
                    ? Math.max(0, this.page - 1)
                    : Math.min(scene.pages - 1, this.page + 1);
                cx.notify();
              }
            }),
        );
    }
    return div()
      .flex()
      .flex_col()
      .size_full()
      .min_h(0)
      .bg("#080f26")
      .id("atelier-root")
      .overflow_y_scrollbar()
      .child(surface);
  }
}
