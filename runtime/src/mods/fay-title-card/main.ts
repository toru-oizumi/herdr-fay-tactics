import type { AsyncContext } from "gpui-kit";
import { div, image, View } from "gpui-kit";
import { checking, closeOverlay, props } from "herdr";

const asset = "mods/fay-title-card/assets/fay-starlit.png";
export default class FayTitleCard extends View {
  size = { width: 560, height: 760 };
  declare handle: ReturnType<AsyncContext["focus_handle"]>;
  init(_props: unknown, cx: AsyncContext) {
    this.handle = cx.focus_handle();
    if (checking()) return;
    this.handle.focus();
    if (props()?.startup) cx.timer.after(5000, () => this.dismiss());
  }
  dismiss() {
    const id = props()?.overlay;
    if (id) closeOverlay(id);
  }
  render() {
    const height = Math.max(
        120,
        Math.min((this.size.width - 32) * 1.5, this.size.height - 144),
      ),
      width = (height * 2) / 3;
    return div()
      .id("fay-title-card-root")
      .track_focus(this.handle)
      .size_full()
      .min_h(0)
      .flex()
      .flex_col()
      .items_center()
      .justify_center()
      .p(12)
      .gap(8)
      .bg("#090f25")
      .border_1()
      .border_color("#d6ae61")
      .on_size_change((size, cx) => {
        if (
          Math.abs(size.width - this.size.width) > 1 ||
          Math.abs(size.height - this.size.height) > 1
        ) {
          this.size = size;
          cx.notify();
        }
      })
      .on_key_down((event, cx) => {
        if (event.key === "escape") {
          this.dismiss();
          cx.stop_propagation();
        }
      })
      .child(
        div()
          .h(32)
          .flex_none()
          .font_family("Georgia")
          .text_size(26)
          .text_color("#f2d693")
          .child("FAY TACTICS"),
      )
      .child(
        div()
          .h(20)
          .flex_none()
          .text_size(14)
          .text_color("#c1d9e4")
          .child("月夜の星図"),
      )
      .child(
        image(asset)
          .id("fay-title-card-art")
          .w(width)
          .h(height)
          .flex_none()
          .cursor_pointer()
          .on_click(() => this.dismiss()),
      )
      .child(
        div()
          .id("fay-title-card-dismiss")
          .h(32)
          .px(16)
          .flex_none()
          .flex()
          .items_center()
          .text_size(12)
          .text_color("#dfc488")
          .cursor_pointer()
          .hover((el) => el.bg("#24314a"))
          .on_click(() => this.dismiss())
          .child(
            props()?.startup
              ? "まもなく作戦ボードへ  ·  今すぐ閉じる"
              : "Esc で戻る  ·  閉じる",
          ),
      );
  }
}
