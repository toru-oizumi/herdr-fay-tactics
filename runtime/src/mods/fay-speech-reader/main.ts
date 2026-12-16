import { View, div, type Context } from "gpui-kit";
import { TextView } from "gpui-base";
import { props, checking, closeOverlay } from "herdr";
function escaped(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\n", "<br>");
}
export default class SpeechReader extends View {
  declare handle: ReturnType<Context["focus_handle"]>;
  text = "";
  scope = "";
  init(_props: unknown, cx: Context) {
    this.handle = cx.focus_handle();
    this.text = String(props()?.text ?? "表示する発言がありません。");
    this.scope = String(props()?.scope ?? "ファイ");
    if (!checking()) this.handle.focus();
  }
  dismiss() {
    const id = props()?.overlay;
    if (id) closeOverlay(id);
  }
  render() {
    const close = () => this.dismiss();
    return div()
      .id("fay-speech-reader")
      .track_focus(this.handle)
      .size_full()
      .min_w(0)
      .min_h(0)
      .flex()
      .flex_col()
      .p(14)
      .gap(10)
      .bg("#101a2a")
      .border_1()
      .border_color("#d6ae61")
      .on_key_down((event, cx) => {
        if (event.key === "escape") {
          close();
          cx.stop_propagation();
        }
      })
      .child(
        div()
          .flex()
          .items_center()
          .gap(6)
          .flex_none()
          .child(
            div()
              .flex_1()
              .min_w(0)
              .text_size(15)
              .text_color("#f1d396")
              .child(`ファイ · ${this.scope}`),
          )
          .child(
            div()
              .id("fay-reader-close")
              .px(10)
              .py(5)
              .cursor_pointer()
              .text_color("#f1d396")
              .on_click(close)
              .child("閉じる · Esc"),
          ),
      )
      .child(
        div()
          .id("fay-reader-scroll")
          .flex_1()
          .min_h(0)
          .min_w(0)
          .w_full()
          .overflow_y_scrollbar()
          .child(
            div()
              .w_full()
              .min_w(0)
              .whitespace_normal()
              .text_size(15)
              .text_color("#e6edf6")
              .child(
                TextView.html(
                  "fay-reader-text",
                  `<span>${escaped(this.text)}</span>`,
                ).selectable(true),
              ),
          ),
      )
      .child(
        div()
          .flex_none()
          .text_size(11)
          .text_color("#a4b6cb")
          .child(
            "開いた時の発言です。新しい発言が届いても、この内容は変わりません。",
          ),
      );
  }
}
