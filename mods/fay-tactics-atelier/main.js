import { div, View } from "gpui-kit";
import { agents, machines, props, run, spaces } from "herdr";
import { art } from "./art.js";
import { focusable, project, statusInfo } from "./model.js";

const c = {
  ink: "#f5eed5",
  gold: "#e2bf75",
  muted: "#a9b9be",
  panel: "#1c2b3e",
  line: "#526779",
};
const col = () => div().flex().flex_col();
/** @param {string} s @param {number} n @param {string} color */
const text = (s, n = 12, color = c.ink) =>
  div().text_size(n).text_color(color).child(s);
const frame = () =>
  col().bg(c.panel).border_1().border_color(c.line).p(10).gap(6).flex_none();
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
    const s = snapshot(),
      pages = Math.max(1, Math.ceil(s.rows.length / 8));
    this.page = Math.min(this.page, pages - 1);
    const rows = s.rows.slice(this.page * 8, this.page * 8 + 8);
    const board = div()
      .relative()
      .w(320)
      .h(192)
      .flex_none()
      .child(art("terrain", 320, 192));
    rows.forEach((a, i) => {
      const st = statusInfo(a.status);
      board.child(
        col()
          .absolute()
          .left(16 + (i % 4) * 76)
          .top(30 + Math.floor(i / 4) * 78)
          .w(60)
          .items_center()
          .gap(1)
          .id(`map-${a.address}`)
          .cursor_pointer()
          .on_click(() => this.focus(a.address))
          .child(art("unit", 28, 32))
          .child(
            text(`${this.page * 8 + i + 1} ${st[0]}`, 11, st[2])
              .bg("#152437")
              .px(5),
          ),
      );
    });
    return col()
      .size_full()
      .min_h(0)
      .bg("#101d30")
      .p(14)
      .gap(10)
      .id("atelier-root")
      .overflow_y_scrollbar()
      .child(
        col()
          .flex_none()
          .gap(3)
          .child(text("F A Y   T A C T I C S", 19, c.gold).font_weight(700))
          .child(text("ATELIER  /  作戦の小さな窓", 10, c.muted)),
      )
      .child(
        frame()
          .p(0)
          .child(
            div()
              .flex()
              .justify_between()
              .px(10)
              .py(6)
              .child(text("01  星渡りの高原", 12, c.gold))
              .child(text(`${s.rows.length} UNITS`, 10, c.muted)),
          )
          .child(board)
          .child(
            text("駒をクリック → 実ターミナルへ", 10, c.muted).px(10).pb(7),
          ),
      )
      .child(
        frame().child(
          div()
            .flex()
            .gap(10)
            .items_center()
            .child(art("portrait", 60, 68).flex_none())
            .child(
              col()
                .flex_1()
                .min_w(0)
                .gap(5)
                .child(text("軍師  /  FAY", 11, c.gold))
                .child(text(s.message, 13, s.waiting ? "#ffd285" : c.ink)),
            ),
        ),
      )
      .child(
        div()
          .flex()
          .justify_between()
          .flex_none()
          .child(text("02  部隊名簿", 13, c.gold))
          .child(text(`${this.page + 1} / ${pages}`, 11, c.muted)),
      )
      .child(
        col()
          .gap(5)
          .flex_none()
          .children(
            rows.length
              ? rows.map((a, i) => {
                  const st = statusInfo(a.status);
                  return div()
                    .flex()
                    .items_center()
                    .gap(9)
                    .p(8)
                    .bg(a.focused ? "#32465c" : c.panel)
                    .border_1()
                    .border_color(a.focused ? c.gold : c.line)
                    .id(`unit-${a.address}`)
                    .cursor_pointer()
                    .hover((el) => el.bg("#33465b"))
                    .on_click(() => this.focus(a.address))
                    .child(
                      text(
                        String(this.page * 8 + i + 1).padStart(2, "0"),
                        16,
                        c.gold,
                      ),
                    )
                    .child(
                      col()
                        .flex_1()
                        .min_w(0)
                        .gap(2)
                        .child(text(a.tab_name || "セッション", 13).truncate())
                        .child(
                          text(
                            a.program?.name || "Agent",
                            10,
                            c.muted,
                          ).truncate(),
                        ),
                    )
                    .child(text(`${st[0]} ${st[1]}`, 11, st[2]));
                })
              : [
                  frame().child(
                    text(
                      s.kind === "absent"
                        ? "ローカルの「Fay Tactics」スペースが対象です。"
                        : "検出できた部隊をここに表示します。",
                      12,
                      c.muted,
                    ),
                  ),
                ],
          ),
      )
      .child(
        div()
          .flex()
          .justify_between()
          .flex_none()
          .children(
            pages > 1
              ? [
                  text("← 前の部隊", 11, c.gold)
                    .cursor_pointer()
                    .on_click((_, cx) => {
                      this.page = Math.max(0, this.page - 1);
                      cx.notify();
                    }),
                  text("次の部隊 →", 11, c.gold)
                    .cursor_pointer()
                    .on_click((_, cx) => {
                      this.page = Math.min(pages - 1, this.page + 1);
                      cx.notify();
                    }),
                ]
              : [],
          ),
      )
      .child(
        text(
          "! 入力待ち   ◆ 進行中   ✓ 完了   • 待機",
          10,
          c.muted,
        ).flex_none(),
      )
      .child(
        text("LOCAL ONLY · 対象名の完全一致で絞り込み", 9, c.muted).flex_none(),
      );
  }
}
