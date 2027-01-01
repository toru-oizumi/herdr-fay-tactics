import {
  welcomeSpeech,
  escapeSpeech,
  speechId,
  readerSnapshot,
} from "./speech.js";
import {
  resetRoam,
  stepRoam,
  roamingSlots,
  shownRoamBlock,
  roamDuration,
  roamPeriod,
  type RoamState,
} from "./roam.js";
import type { AsyncContext, ClickEvent, Context, Point } from "gpui-kit";
import type { ActivityEvent, ActivityStatuses } from "./activity.js";
import type { Pending, SpeechMode, TimingState, Turn } from "./companion.js";
import type { Color, ScopeGroup, Snapshot } from "./model.js";
import type { Route } from "./providers.js";
import type { Board } from "./scene.js";

interface Session extends TimingState {
  history: Turn[];
  error: string;
  diagnostic: string;
  pending: Pending;
}
interface Page {
  page: number;
  pages: number;
}
interface Drag {
  key: string;
  address: string;
  slot: number;
  start: Point;
  dx: number;
  dy: number;
  moved: boolean;
  target: number;
}

import {
  h_flex,
  Input,
  InputState,
  ScrollHandle,
  TextView,
  v_flex,
} from "gpui-base";
import { div, image, View } from "gpui-kit";
import {
  agents,
  appHome,
  checking,
  layout,
  exec,
  home,
  machines,
  notify,
  openOverlay,
  panes,
  props,
  readTextFile,
  run,
  spaces,
  window as hostWindow,
} from "herdr";
import {
  activityLimit,
  activityLook,
  collectActivity,
  reactionDuration,
  reactionText,
  readActivity,
  saveActivity,
} from "./activity.js";
import {
  compactStatus,
  nextSpeech,
  personaStatus,
  readLocalPersona,
  readAutomatic,
  readHistory,
  saveAutomatic,
  saveHistory,
} from "./companion.js";
import {
  focusable,
  newSpaceSpec,
  project,
  statusInfo,
  waitingAgents,
} from "./model.js";
import {
  fayOutfits,
  mapFacing,
  portraitAsset,
  spriteMotion,
} from "./motion.js";
import {
  codexChatGPTAuthenticated,
  providerAuth,
  providerHistory,
  providerInvocation,
  providerName,
  providerReply,
  providerSettingsFile,
  readProvider,
  reconnectCommand,
  routeKey,
} from "./providers.js";
import {
  buildBoard,
  mapColumnsForWidth,
  mapLines,
  mapSlotAt,
  placeMapUnits,
  rosterSorts,
  unitAsset,
} from "./scene.js";

async function routeFor(scope: string) {
  let raw: string;
  try {
    raw = await readTextFile(`${appHome()}/${providerSettingsFile}`);
  } catch {
    throw new Error("接続設定ファイルを読み取れませんでした。");
  }
  return readProvider(raw, scope);
}

const assets = "mods/fay-tactics-atelier/assets/";
const titleSeenKey = "fay-tactics:startup-title-shown";
const outfitKey = "fay-tactics:outfit";
const c = {
  background: "#101a2a",
  surface: "#172538",
  raised: "#203149",
  deep: "#0d1727",
  edge: "#34465e",
  text: "#e6edf6",
  muted: "#a4b6cb",
  gold: "#f1d396",
  goldBg: "#3c3224",
} as const;
const filters = [
  ["all", "すべて"],
  ["waiting", statusInfo("blocked")[1]],
  ["active", "出撃中"],
  ["preparing", "出撃準備"],
];
const groups = (): ScopeGroup[] => props()?.scopeGroups ?? [];
const scopeName = (index: number) =>
  groups()[index]?.label ?? props()?.scopeName ?? "Fay Tactics";
const readWorld = () => ({
  spaces: spaces(),
  agents: agents(),
  machines: machines(),
  panes: panes(),
});
const snapshot = (index: number, world = readWorld()) =>
  project(
    world.spaces,
    world.agents,
    world.machines,
    props()?.scopeName ?? "Fay Tactics",
    groups()[index],
    world.panes,
  );

function text(value: string | number, size = 13, color: Color = c.text) {
  return div().text_size(size).text_color(color).child(value);
}

function button(
  id: string,
  title: string,
  onClick: (e: ClickEvent, cx: Context) => void,
  selected = false,
) {
  return div()
    .id(id)
    .h(29)
    .px(8)
    .flex()
    .items_center()
    .justify_center()
    .rounded(6)
    .bg(selected ? c.goldBg : c.raised)
    .text_color(selected ? c.gold : c.text)
    .text_size(12)
    .cursor_pointer()
    .hover((el) => el.opacity(0.84))
    .on_click(onClick)
    .child(title);
}

export default class Atelier extends View {
  groupIndex = 0;
  rosterPage = 0;
  mapPage = 0;
  mapLayouts = new Map<string, (string | null)[]>();
  mapDrag: Drag | null = null;
  roamStates = new Map<string, RoamState>();
  roamFrame: { key: string; columns: number } | null = null;
  filter = "all";
  boardView = "map";
  rosterSort = "priority";
  creatingSpace = false;
  spaceError = "";
  activity: ActivityEvent[] = [];
  activityDirty = false;
  activityPage = 0;
  motionUntil = 0;
  recentStatuses = new Map<string, ActivityStatuses>();
  size = { width: 500, height: 820 };
  startupTitleAttempted = false;
  sessions = new Map<string, Session>();
  drafts = new Map<string, string>();
  outfitIndex = 0;

  declare groupScroll: ScrollHandle;
  declare input: InputState;
  declare spaceInput: InputState;

  init(_props: unknown, cx: AsyncContext) {
    this.groupScroll = ScrollHandle.new();
    this.input = InputState.new({ placeholder: "ファイに聞く…" });
    this.input.on("submit", (_e, context) => this.submit(context));
    this.spaceInput = InputState.new({ placeholder: "Space名" });
    this.spaceInput.on("submit", (_e, context) => this.createSpace(context));
    this.activity = readActivity(localStorage);
    const outfitId = localStorage.getItem(outfitKey);
    this.outfitIndex = Math.max(
      0,
      fayOutfits.findIndex(({ id }) => id === outfitId),
    );
    const sort = localStorage.getItem("fay-tactics:rosterSort");
    if (rosterSorts.some(([mode]) => mode === sort)) this.rosterSort = sort;
    if (!checking()) {
      cx.timer.after(180, () => this.showStartupTitle());
      cx.timer.every(roamPeriod, (context) => this.tickRoam(context));
      cx.timer.every(2000, (context) => this.flushActivity(context));
    }
  }

  showTitle(startup = false) {
    if (checking()) return;
    const overlay = openOverlay({
      mod: "fay-title-card",
      props: { startup },
      kind: "dialog",
      width: 560,
      height: 0.92,
      frame: "none",
    });
    if (overlay) sessionStorage.setItem(titleSeenKey, "yes");
  }

  showStartupTitle() {
    if (
      this.startupTitleAttempted ||
      checking() ||
      props()?.showTitleOnOpen !== true ||
      sessionStorage.getItem(titleSeenKey)
    )
      return;
    const surface = hostWindow();
    if (!surface?.visible || surface.active === false) return;
    this.startupTitleAttempted = true;
    try {
      this.showTitle(true);
    } catch {
      // Title artwork must not block the board if the title-card mod is unavailable.
    }
  }

  session(scope: string): Session {
    if (!this.sessions.has(scope)) {
      this.sessions.set(scope, {
        history: readHistory(localStorage, scope),
        automatic: readAutomatic(localStorage, scope),
        pending: { blocked: 0, done: 0, working: 0 },
        lastInteraction: Date.now(),
        lastRequest: 0,
        busy: false,
        checkingAuth: false,
        diagnostic: "",
        reconnect: null,
        error: "",
      });
    }
    return this.sessions.get(scope);
  }

  switchGroup(index: number, cx: Context) {
    this.drafts.set(scopeName(this.groupIndex), this.input.value());
    this.groupIndex = index;
    this.groupScroll.scroll_to_item(index);
    this.session(scopeName(index)).lastInteraction = Date.now();
    this.creatingSpace = false;
    this.spaceError = "";
    this.rosterPage = 0;
    this.mapPage = 0;
    this.mapDrag = null;
    this.input.set_value(this.drafts.get(scopeName(index)) ?? "");
    cx.notify();
  }

  focus(address: string, terminalOnly: boolean) {
    const current = snapshot(this.groupIndex);
    if (terminalOnly) {
      const target = current.rows.find(
        (row) => row.terminalOnly && row.address === address,
      );
      if (target?.spaceOnly === "available")
        run("space.select", { id: target.space });
      else if (target?.tab) run("tab.select", { id: target.tab });
    } else if (focusable(current, address)) {
      run("agent.focus", { terminal: address });
    }
  }

  focusWaiting(index: number, scope: string, address: string, cx: Context) {
    if (this.groupIndex !== index || scopeName(index) !== scope) return;
    const current = snapshot(index);
    if (!waitingAgents(current).some((row) => row.address === address)) {
      notify({
        title: "この部隊は現在、返答を待っていません",
        timeout: 1600,
        level: "info",
      });
      cx.notify();
      return;
    }
    run("agent.focus", { terminal: address });
  }

  createSpace(cx: Context) {
    if (checking() || !this.creatingSpace) return;
    const spec = newSpaceSpec(
      groups()[this.groupIndex],
      this.spaceInput.value(),
      spaces(),
      home(),
    );
    if (!spec) {
      this.spaceError = "Space名が空、重複、または使用できない名前です。";
      cx.notify();
      return;
    }
    this.spaceError = "";
    this.creatingSpace = false;
    this.spaceInput.set_value("");
    this.spaceInput.blur();
    this.filter = "all";
    this.rosterPage = 0;
    run("space.new", spec);
    cx.notify();
  }

  recordActivity(
    projections: { scope: string; current: Snapshot }[],
    now: number,
  ) {
    const latest: ActivityEvent[] = [];
    for (const { scope, current } of projections) {
      const result = collectActivity(
        this.recentStatuses.get(scope),
        current,
        scope,
        now,
      );
      this.recentStatuses.set(scope, result.statuses);
      if (!result.events.length) continue;
      latest.push(...result.events);
      const state = this.session(scope);
      if (!state.automatic) continue;
      for (const event of result.events) {
        state.pending[event.kind] += event.count;
      }
    }
    if (latest.length) {
      const priority = { blocked: 0, done: 1, working: 2 };
      latest.sort((a, b) => priority[a.kind] - priority[b.kind]);
      this.activity = [...latest, ...this.activity].slice(0, activityLimit);
      this.activityDirty = true;
      this.motionUntil = now + reactionDuration;
    }
  }

  flushActivity(cx: Context) {
    if (this.activityDirty) {
      saveActivity(localStorage, this.activity);
      this.activityDirty = false;
    }
    if (!hostWindow()?.visible) return;
    this.showStartupTitle();
    const now = Date.now();
    if (this.motionUntil && now >= this.motionUntil) {
      this.motionUntil = 0;
      cx.notify();
    }
    const scope = scopeName(this.groupIndex);
    const state = this.session(scope);
    const mode = nextSpeech(state.pending, now, state);
    if (!mode) return;
    const current = snapshot(this.groupIndex);
    if (current.kind === "unknown") return;
    const pending = mode === "event" ? state.pending : undefined;
    if (pending) state.pending = { blocked: 0, done: 0, working: 0 };
    this.request(cx, scope, current, "", pending, mode);
  }

  openActivity(event: ActivityEvent, cx: Context) {
    const index = groups().length
      ? groups().findIndex((group) => group.label === event.scope)
      : scopeName(0) === event.scope
        ? 0
        : -1;
    const current = index >= 0 ? snapshot(index) : null;
    const target =
      current?.kind === "ready" &&
      current.rows.find(
        (row) =>
          !row.terminalOnly &&
          row.space === event.space &&
          row.address === event.address &&
          (event.kind !== "blocked" || row.status === "blocked"),
      );
    this.activity = this.activity.map((item) =>
      item.id === event.id ? { ...item, read: true } : item,
    );
    this.activityDirty = true;
    if (target && focusable(current, target.address)) {
      if (index !== this.groupIndex) this.switchGroup(index, cx);
      run("agent.focus", { terminal: target.address });
    } else {
      notify({
        title: "この通知の端末は現在開けません",
        timeout: 1600,
        level: "info",
      });
    }
    cx.notify();
  }

  renderActivity(height: number, page: Page & { rows: ActivityEvent[] }) {
    const feed = v_flex()
      .id(`fay-activity-feed-${page.page}`)
      .h(height)
      .min_h(0)
      .gap(5)
      .p(7)
      .rounded(8)
      .bg(c.deep)
      .overflow_y_scrollbar();
    if (!this.activity.length)
      feed.child(text("まだ戦況報告は届いていません。", 12, c.muted));
    for (const event of page.rows) {
      const look = activityLook(event.kind);
      const caption = v_flex()
        .flex_1()
        .min_w(0)
        .gap(2)
        .child(text(event.spaceName, 13).truncate())
        .child(
          text(
            `${event.scope} · ${new Date(event.at).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}`,
            10,
            c.muted,
          ),
        );
      const label =
        event.count > 1 ? `${look.title} ${event.count}` : look.title;
      feed.child(
        h_flex()
          .id(`activity-${event.id}`)
          .h(42)
          .flex_none()
          .gap(6)
          .px(6)
          .rounded(5)
          .bg(event.read ? c.surface : look.surface)
          .items_center()
          .cursor_pointer()
          .hover((el) => el.bg(c.raised))
          .on_click((_e, cx) => this.openActivity(event, cx))
          .child(text(look.mark, 14, look.color).flex_none())
          .child(caption)
          .child(text(label, 11, look.color).flex_none()),
      );
    }
    return feed;
  }

  submit(cx: Context, shortcut?: string) {
    const question = (shortcut ?? this.input.value()).trim();
    const scope = scopeName(this.groupIndex);
    const state = this.session(scope);
    if (!question || state.busy || state.checkingAuth) return;
    if (!shortcut) {
      this.input.set_value("");
      this.drafts.delete(scope);
    }
    state.lastInteraction = Date.now();
    this.request(
      cx,
      scope,
      snapshot(this.groupIndex),
      question,
      undefined,
      "manual",
    );
  }

  diagnose(cx: Context) {
    const scope = scopeName(this.groupIndex);
    const state = this.session(scope);
    if (checking() || state.checkingAuth || state.busy) return;
    state.checkingAuth = true;
    state.reconnect = null;
    state.diagnostic = "会話プロバイダーの認証を確認しています…";
    cx.notify();
    cx.spawn(async (context) => {
      let route: Route | undefined;
      try {
        route = await routeFor(scope);
        const call = providerInvocation(home(), route);
        const result = await exec(call.command, call.args, {
          cwd: "/tmp",
          timeout: 15_000,
        });
        const { message, command } = providerAuth(route, result);
        const persona = await readLocalPersona(readTextFile, appHome());
        state.diagnostic = `[${scope} · ${providerName(route)}] ${message} / ${personaStatus(persona.source)}`;
        state.reconnect = command;
      } catch (error) {
        state.diagnostic = route
          ? `${providerName(route)}の起動を確認できませんでした。`
          : error instanceof Error
            ? error.message
            : String(error);
      } finally {
        state.checkingAuth = false;
        context.notify();
      }
    });
  }

  request(
    cx: Context,
    scope: string,
    current: Snapshot,
    question: string | null,
    events: Pending | null,
    mode: SpeechMode,
  ) {
    if (checking()) return;
    const state = this.session(scope);
    if (state.busy || state.checkingAuth) return;
    state.busy = true;
    state.reconnect = null;
    state.error = "";
    state.diagnostic = "";
    state.lastRequest = Date.now();
    cx.notify();
    cx.spawn(async (context) => {
      let route: Route | undefined;
      let errorMessage: string | undefined;
      try {
        route = await routeFor(scope);
        errorMessage = `${providerName(route)}を起動できませんでした。「接続診断」で確認してください。`;
        if (route.provider === "codex") {
          const auth = providerInvocation(home(), route);
          const result = await exec(auth.command, auth.args, {
            cwd: "/tmp",
            timeout: 15_000,
          });
          if (!codexChatGPTAuthenticated(result)) {
            const { message, command } = providerAuth(route, result);
            errorMessage = message;
            state.reconnect = command;
            throw new Error("Codex has no ChatGPT session for this profile");
          }
        }
        const persona = await readLocalPersona(readTextFile, appHome());
        const call = providerInvocation(
          home(),
          route,
          {
            history: providerHistory(state.history, route),
            status: compactStatus(current),
            question,
            events,
            mode,
          },
          persona.prompt,
        );
        const result = await exec(call.command, call.args, {
          cwd: "/tmp",
          timeout: 60_000,
        });
        const { reply, error, authRequired } = providerReply(route, result);
        if (!reply) {
          errorMessage = error;
          if (authRequired) state.reconnect = reconnectCommand(route);
          throw new Error("Provider did not reply");
        }
        errorMessage =
          "返答を受け取りましたが、会話履歴を保存できませんでした。";
        const connection = routeKey(route);
        const line = [...reply.trim()].slice(0, 1600).join("");
        const newTurns: Turn[] = question
          ? [
              {
                role: "user",
                text: [...question].slice(0, 1600).join(""),
                route: connection,
              },
              { role: "assistant", text: line, route: connection },
            ]
          : [{ role: "report", text: line, route: connection }];
        state.history = [...state.history, ...newTurns].slice(-16);
        saveHistory(localStorage, scope, state.history);
      } catch (error) {
        state.error =
          errorMessage ??
          (error instanceof Error ? error.message : String(error));
        if (question) {
          if (scope === scopeName(this.groupIndex) && !this.input.value())
            this.input.set_value(question);
          else if (!this.drafts.has(scope)) this.drafts.set(scope, question);
        }
      } finally {
        state.busy = false;
        context.notify();
      }
    });
  }

  pager(id: string, state: Page, turn: (page: number) => void) {
    const { page, pages } = state;
    if (pages <= 1) return div();
    const row = h_flex().gap(5).items_center();
    if (page > 0)
      row.child(
        button(`${id}-prev`, "‹", (_e, cx) => {
          turn(page - 1);
          cx.notify();
        }),
      );
    row.child(text(`${page + 1} / ${pages}`, 11, c.muted));
    if (page + 1 < pages)
      row.child(
        button(`${id}-next`, "›", (_e, cx) => {
          turn(page + 1);
          cx.notify();
        }),
      );
    return row;
  }

  roamVisible() {
    return (
      props()?.roamEnabled !== false &&
      !checking() &&
      hostWindow()?.visible === true &&
      this.boardView === "map" &&
      shownRoamBlock(layout(), "fay-tactics-atelier")
    );
  }

  tickRoam(cx: Context) {
    if (!this.roamVisible() || this.mapDrag || !this.roamFrame) return;
    const { key, columns } = this.roamFrame;
    // Revalidate status and membership now, never from the previous frame.
    const current = snapshot(this.groupIndex);
    const rows = buildBoard(
      current,
      scopeName(this.groupIndex),
      this.filter,
      this.rosterPage,
      this.mapPage,
      this.rosterSort,
      columns,
    ).map.rows;
    const homes = placeMapUnits(rows, this.mapLayouts.get(key), columns);
    const result = stepRoam(this.roamStates.get(key), homes, columns, {
      now: Date.now(),
      visible: true,
      dragging: false,
    });
    this.roamStates.set(key, result.state);
    if (result.changed) cx.notify();
  }

  renderMap(board: Board, width: number, height: number) {
    const { columns } = board.map;
    const key = JSON.stringify([this.groupIndex, columns, board.map.page]);
    const homes = placeMapUnits(
      board.map.rows,
      this.mapLayouts.get(key),
      columns,
    );
    const previous = this.roamStates.get(key);
    const initial = resetRoam(homes, columns);
    const state =
      previous?.signature === initial.signature ? previous : initial;
    this.roamStates.set(key, state);
    this.roamFrame = { key, columns };
    const slots = roamingSlots(homes, state);
    const activeDrag = () => {
      const drag = this.mapDrag;
      return drag?.key === key && slots[drag.slot]?.address === drag.address
        ? drag
        : null;
    };
    const map = div()
      .id("fay-map")
      .relative()
      .w(width)
      .h(height)
      .rounded(8)
      .overflow_hidden()
      .bg(c.deep)
      .on_window_mouse_move((event, cx) => {
        const drag = activeDrag();
        if (!drag) return;
        if (event.pressed_button !== "left") {
          this.mapDrag = null;
          cx.notify();
          return;
        }
        drag.dx = event.position.x - drag.start.x;
        drag.dy = event.position.y - drag.start.y;
        drag.moved ||= Math.hypot(drag.dx, drag.dy) >= 5;
        if (drag.moved) {
          drag.target = mapSlotAt(event.local_position, width, height, columns);
          cx.notify();
        }
      })
      .on_window_mouse_up("left", (event, cx) => {
        const drag = activeDrag();
        this.mapDrag = null;
        if (!drag) return;
        const target = mapSlotAt(event.local_position, width, height, columns);
        const moved =
          drag.moved ||
          Math.hypot(
            event.position.x - drag.start.x,
            event.position.y - drag.start.y,
          ) >= 5;
        if (!moved) this.focus(drag.address, false);
        if (moved && target >= 0 && target !== drag.slot) {
          const addresses = slots.map((unit) => unit?.address ?? null);
          [addresses[drag.slot], addresses[target]] = [
            addresses[target],
            addresses[drag.slot],
          ];
          this.mapLayouts.set(key, addresses);
          this.roamStates.delete(key);
        }
        cx.notify();
      });
    // Herdr fits the texture inside its element. Size the 4:3 art first and
    // crop it at the map edges so the unit grid always sits over terrain.
    const artScale = Math.max(width / 4, height / 3);
    const artWidth = artScale * 4;
    const artHeight = artScale * 3;
    map.child(
      image(assets + board.field.asset)
        .id("battlefield")
        .absolute()
        .left((width - artWidth) / 2)
        .top((height - artHeight) / 2)
        .w(artWidth)
        .h(artHeight),
    );
    const cell = width / columns;
    const cellHeight = height / mapLines;
    const drag = activeDrag();
    if (drag?.moved && drag.target >= 0 && drag.target !== drag.slot) {
      map.child(
        div()
          .absolute()
          .left((drag.target % columns) * cell)
          .top(Math.floor(drag.target / columns) * cellHeight)
          .w(cell)
          .h(cellHeight)
          .rounded(5)
          .bg(c.goldBg)
          .opacity(0.55),
      );
    }
    let carried: ReturnType<typeof v_flex> | null = null;
    slots.forEach((unit, index) => {
      if (!unit) return;
      const moving = drag?.moved && drag.slot === index;
      const offsetX = moving ? drag.dx : 0;
      const offsetY = moving ? drag.dy : 0;
      const x = Math.round((index % columns) * cell);
      const y = Math.round(Math.floor(index / columns) * cellHeight);
      const iconW = unit.protagonist ? 48 : 34;
      const iconH = unit.protagonist ? 62 : 46;
      const unitNode = v_flex()
        .id(`map-${unit.address}`)
        .absolute()
        .left(x + offsetX)
        .top(y + offsetY)
        .w(cell)
        .h(cellHeight)
        .overflow_hidden()
        .items_center()
        .justify_end()
        .pb(2)
        .on_mouse_down("left", (event) => {
          this.mapDrag = {
            key,
            address: unit.address,
            slot: index,
            start: event.position,
            dx: 0,
            dy: 0,
            moved: false,
            target: index,
          };
        });
      if (moving) unitNode.cursor_grabbing();
      else {
        unitNode.cursor_grab().hover((el) => el.opacity(0.86));
        // Stop position transitions immediately for waiting/unknown units and while dragging.
        if (
          !drag &&
          previous?.signature === initial.signature &&
          this.roamVisible() &&
          ["working", "idle"].includes(unit.status)
        )
          unitNode
            .transition("left", roamDuration)
            .transition("top", roamDuration);
      }
      const facing =
        state.facing[unit.address] ?? mapFacing(x + offsetX, cell, width);
      const motion = spriteMotion(unit, cell, cellHeight, iconW, iconH, facing);
      const sprite = image(assets + unitAsset(unit, true, facing))
        .id(`map-art-${unit.address}-${unit.status}-${facing}`)
        .absolute()
        .left(motion.left)
        .top(motion.top)
        .w(iconW)
        .h(iconH);
      for (const [axis, policy] of this.roamVisible() && !drag
        ? motion.loops.filter(([axis]) => axis === "top")
        : []) {
        if (policy.from !== policy.to) sprite.loop(axis, policy);
      }
      unitNode.child(sprite);
      const title = `${unit.protagonist ? "★ " : `${unit.state[0]} `}${unit.name}`;
      const label = text(title, 11, unit.accent ?? unit.state[2])
        .id(`map-label-${unit.address}`)
        .bg(c.deep)
        .rounded(5)
        .px(4)
        .py(2)
        .max_w(cell - 5)
        .truncate();
      if (unit.status === "blocked")
        label.loop("opacity", { from: 0.73, to: 1, period: 1300 });
      unitNode.child(label);
      if (moving) carried = unitNode;
      else map.child(unitNode);
    });
    if (carried) map.child(carried);
    if (!board.deployed) {
      map.child(
        text("出撃中の部隊はありません", 12, c.muted)
          .absolute()
          .left(8)
          .top(8)
          .bg(c.deep)
          .rounded(5)
          .px(6)
          .py(4),
      );
    }
    return map;
  }

  renderHistory(state: Session, height: number) {
    const panel = v_flex()
      .id(`fay-history-${this.groupIndex}`)
      .h(height)
      .min_h(0)
      .gap(7)
      .p(8)
      .rounded(8)
      .bg(c.deep)
      .overflow_y_scrollbar();
    if (!state.history.length)
      panel.child(text("このグループの会話はまだありません。", 12, c.muted));
    for (const turn of state.history) {
      const who =
        turn.role === "user"
          ? "あなた"
          : turn.role === "report"
            ? "ファイ · 戦況報告"
            : "ファイ";
      panel.child(
        v_flex()
          .gap(3)
          .p(7)
          .rounded(5)
          .bg(c.surface)
          .child(text(who, 11, c.gold))
          .child(text(turn.text, 13)),
      );
    }
    return panel;
  }

  renderCompanion(
    state: Session,
    current: Snapshot,
    width: number,
    height: number,
    reaction: ActivityEvent | null,
  ) {
    const last = [...state.history]
      .reverse()
      .find((turn) => turn.role !== "user");
    const portraitWidth = width >= 460 ? 146 : width >= 380 ? 116 : 96;
    const speech = state.busy
      ? "うん、ちょっと考えさせてね…"
      : state.diagnostic ||
        state.error ||
        (current.kind === "unknown"
          ? welcomeSpeech(current, state.history.length)
          : (reaction && `[${reaction.scope}] ${reactionText(reaction)}`) ||
            last?.text ||
            welcomeSpeech(current, state.history.length));
    const color =
      state.error && !state.diagnostic && !state.busy ? "#ffbc9c" : c.text;
    const copyable =
      !state.busy &&
      !state.checkingAuth &&
      Boolean(state.diagnostic || state.error);
    const command = copyable ? state.reconnect : null;
    const speechDetails = command ? `${speech}\n${command}` : speech;
    const speechScroll = v_flex()
      .id(`fay-speech-${this.groupIndex}-${speechId(speechDetails)}`)
      .size_full()
      .min_w(0)
      .min_h(0)
      .overflow_y_scrollbar();
    if (copyable) {
      const escaped = speechDetails
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll("\n", "<br>");
      speechScroll.pr(62).child(
        div()
          .text_size(13)
          .text_color(color)
          .child(
            TextView.html(
              `fay-diagnostic-text-${this.groupIndex}`,
              `<span>${escaped}</span>`,
            ).selectable(true),
          ),
      );
    } else {
      speechScroll.child(
        div()
          .w_full()
          .min_w(0)
          .whitespace_normal()
          .text_size(13)
          .text_color(color)
          .child(
            TextView.html(
              `fay-current-${speechId(speech)}`,
              `<span>${escapeSpeech(speech)}</span>`,
            ).selectable(true),
          ),
      );
    }
    const speechBox = v_flex()
      .id("fay-current-speech")
      .relative()
      .h(Math.max(56, height - 121))
      .min_h(56)
      .min_w(0)
      .gap(3)
      .child(
        button("fay-read-full", "全文 ↗", () => {
          const frozen = readerSnapshot(
            speechDetails,
            scopeName(this.groupIndex),
          );
          openOverlay({
            mod: "fay-speech-reader",
            props: frozen,
            kind: "dialog",
            width: 0.9,
            height: 0.8,
            frame: "none",
          });
        })
          .h(22)
          .flex_none(),
      )
      .child(speechScroll.flex_1());
    if (copyable) {
      speechBox.child(
        button("fay-copy-diagnostic", "コピー", (_e, cx) => {
          cx.write_to_clipboard(speechDetails);
          notify({
            title: "診断結果をコピーしました",
            timeout: 1600,
            level: "success",
          });
        })
          .absolute()
          .right(3)
          .top(0),
      );
    }
    const extra = command
      ? button(
          "fay-copy-reconnect",
          "コマンドをコピー",
          (_e, cx) => {
            cx.write_to_clipboard(command);
            notify({
              title: "再接続コマンドをコピーしました",
              timeout: 1600,
              level: "success",
            });
          },
          true,
        )
      : button("fay-next", "次の一手は？", (_e, cx) =>
          this.submit(cx, "次は何から見ればいい？"),
        );
    const shortcuts = h_flex()
      .gap(5)
      .child(
        button("fay-summary", "戦況", (_e, cx) =>
          this.submit(cx, "いまの部隊の状況をまとめて。"),
        ).flex_1(),
      )
      .child(extra.flex_1());
    if (!command) {
      shortcuts.child(
        button("fay-smalltalk", "ひと息", (_e, cx) =>
          this.submit(cx, "ひと息。ファイさんらしい短い雑談をひとつ。"),
        ),
      );
    }
    const talk = v_flex()
      .flex_1()
      .min_w(0)
      .min_h(0)
      .gap(5)
      .child(
        h_flex()
          .items_center()
          .gap(6)
          .child(text("ファイ", 16, c.gold).flex_1())
          .child(
            button("fay-diagnostics", "接続診断", (_e, cx) =>
              this.diagnose(cx),
            ),
          )
          .child(
            button(
              "fay-auto",
              state.automatic ? "自動報告 ON" : "自動報告 OFF",
              (_e, cx) => {
                state.automatic = !state.automatic;
                state.pending = { blocked: 0, done: 0, working: 0 };
                state.lastInteraction = Date.now();
                saveAutomatic(
                  localStorage,
                  scopeName(this.groupIndex),
                  state.automatic,
                );
                cx.notify();
              },
              state.automatic,
            ),
          ),
      )
      .child(speechBox)
      .child(shortcuts)
      .child(
        h_flex()
          .gap(5)
          .child(
            Input.new(this.input)
              .id("fay-chat-input")
              .h(31)
              .flex_1()
              .min_w(0)
              .px(7)
              .rounded(6)
              .bg(c.deep)
              .text_color(c.text)
              .text_size(13),
          )
          .child(button("fay-send", "送信", (_e, cx) => this.submit(cx), true)),
      );
    const outfit = fayOutfits[this.outfitIndex];
    const face = portraitAsset(state, current, reaction, outfit);
    const outfitHint = `衣装を替える · 現在は「${outfit.name}」`;
    const portrait = div()
      .id("fay-change-outfit")
      .relative()
      .w(portraitWidth)
      .h_full()
      .flex_none()
      .rounded(6)
      .overflow_hidden()
      .cursor_pointer()
      .hover((el) => el.opacity(0.88))
      .accessibility_label(outfitHint)
      .tooltip(outfitHint)
      .on_click((_event, cx) => {
        this.outfitIndex = (this.outfitIndex + 1) % fayOutfits.length;
        localStorage.setItem(outfitKey, fayOutfits[this.outfitIndex].id);
        cx.notify();
      })
      .child(
        image(assets + face)
          .id(`fay-portrait-${face}`)
          .w_full()
          .h_full(),
      );
    const look = reaction ? activityLook(reaction.kind) : null;
    if (look) {
      portrait.child(
        text(look.mark, 19, look.color)
          .id(`fay-reaction-${reaction.kind}`)
          .absolute()
          .right(4)
          .top(4)
          .px(5)
          .rounded(5)
          .bg(look.surface)
          .loop("opacity", { from: 0.52, to: 1, period: 800 }),
      );
    }
    return h_flex()
      .h(height)
      .flex_none()
      .gap(9)
      .p(7)
      .rounded(9)
      .bg(look?.surface ?? c.surface)
      .child(portrait)
      .child(talk);
  }

  renderRoster(board: Board, height: number, scope: string) {
    const list = v_flex()
      .id(`fay-roster-${this.groupIndex}-${this.filter}-${board.roster.page}`)
      .h(height)
      .min_h(0)
      .gap(5)
      .overflow_y_scrollbar();
    const index = this.groupIndex;
    for (const unit of board.roster.rows) {
      const caption = v_flex()
        .flex_1()
        .min_w(0)
        .gap(2)
        .child(
          text(
            `${unit.protagonist ? "★ " : ""}${unit.name} · ${unit.role}`,
            13,
            unit.accent ?? c.text,
          ),
        )
        .child(text(unit.spaceName, 11, c.muted));
      if (unit.spaceTags?.length)
        caption.child(text(unit.spaceTags.join(" · "), 10, c.muted));
      const row = h_flex()
        .id(`roster-${unit.address}`)
        .w_full()
        .min_h(51)
        .flex_none()
        .gap(7)
        .p(5)
        .rounded(6)
        .items_center()
        .bg(unit.focused ? c.raised : c.surface)
        .child(
          image(assets + unitAsset(unit))
            .id(`roster-art-${unit.address}`)
            .w(31)
            .h(41)
            .flex_none(),
        )
        .child(caption)
        .child(
          text(
            unit.waitingCount
              ? `${statusInfo("blocked")[1]} ${unit.waitingCount}`
              : unit.state[1],
            11,
            unit.state[2],
          )
            .px(5)
            .py(4)
            .rounded(5)
            .bg(c.deep)
            .flex_none(),
        );
      if (unit.spaceOnly !== "missing")
        row
          .cursor_pointer()
          .hover((el) => el.bg(c.raised))
          .on_click((_e, cx) => {
            if (unit.waitingCount)
              this.focusWaiting(index, scope, unit.address, cx);
            else this.focus(unit.address, unit.terminalOnly);
          });
      list.child(row);
    }
    if (!board.roster.rows.length)
      list.child(text("該当する部隊はありません。", 12, c.muted));
    return list;
  }

  render() {
    const scopes = groups();
    this.groupIndex = Math.min(this.groupIndex, Math.max(0, scopes.length - 1));
    const scope = scopeName(this.groupIndex);
    const world = readWorld();
    const projections = (scopes.length ? scopes : [{ label: scope }]).map(
      (group, index) => ({
        scope: group.label,
        current: snapshot(index, world),
      }),
    );
    const now = Date.now();
    if (!checking()) this.recordActivity(projections, now);
    const current = projections[this.groupIndex].current;
    const state = this.session(scope);
    const width = Math.max(320, Math.floor(this.size.width) - 20);
    const board = buildBoard(
      current,
      scope,
      this.filter,
      this.rosterPage,
      this.mapPage,
      this.rosterSort,
      mapColumnsForWidth(width),
      groups()[this.groupIndex]?.field,
    );
    const reaction = this.motionUntil > now ? this.activity[0] : null;
    const pages = Math.max(1, Math.ceil(this.activity.length / 12));
    this.activityPage = Math.min(this.activityPage, pages - 1);
    const activityPage = {
      page: this.activityPage,
      pages,
      rows: this.activity.slice(
        this.activityPage * 12,
        this.activityPage * 12 + 12,
      ),
    };
    const unread = this.activity.filter((event) => !event.read).length;
    this.rosterPage = board.roster.page;
    this.mapPage = board.map.page;
    const mapHeight = Math.min(
      226,
      Math.max(168, Math.floor(this.size.height * 0.27)),
    );
    const companionHeight = this.size.height < 640 ? 188 : 214;
    const waitingTarget = board.waiting[0];
    const waitingHeight = waitingTarget ? 42 : 0;
    const rosterHeight = Math.max(
      96,
      Math.floor(this.size.height) -
        mapHeight -
        companionHeight -
        202 -
        waitingHeight -
        (this.creatingSpace ? 43 : 0),
    );
    const tabs = h_flex()
      .id("fay-group-tabs")
      .w_full()
      .min_w(0)
      .h(35)
      .gap(5)
      .flex_none()
      .overflow_x_scrollbar()
      .track_scroll(this.groupScroll);
    const sharedWidth = Math.floor(
      (width - 5 * Math.max(0, scopes.length - 1)) / Math.max(1, scopes.length),
    );
    scopes.forEach((group, index) => {
      const labelWidth = [...group.label].reduce(
        (total, char) => total + (char <= "~" ? 7 : 13),
        18,
      );
      const tabWidth = Math.max(96, sharedWidth, Math.min(168, labelWidth));
      tabs.child(
        button(
          `group-${index}`,
          group.label,
          (_e, cx) => this.switchGroup(index, cx),
          index === this.groupIndex,
        )
          .w(tabWidth)
          .flex_none()
          .truncate(),
      );
    });
    const filtersRow = h_flex().gap(4);
    for (const [value, title] of filters)
      filtersRow.child(
        button(
          `filter-${value}`,
          title,
          (_e, cx) => {
            this.filter = value;
            this.rosterPage = 0;
            cx.notify();
          },
          this.filter === value,
        ),
      );

    const panel = v_flex()
      .id("atelier-root")
      .size_full()
      .min_h(0)
      .overflow_y_scrollbar()
      .bg(c.background)
      .p(10)
      .gap(7)
      .on_size_change((size, cx) => {
        if (
          Math.floor(size.width) !== Math.floor(this.size.width) ||
          Math.floor(size.height) !== Math.floor(this.size.height)
        ) {
          this.mapDrag = null;
          this.size = size;
          if (scopes.length) this.groupScroll.scroll_to_item(this.groupIndex);
          cx.notify();
        }
      })
      .child(
        h_flex()
          .items_center()
          .gap(5)
          .flex_none()
          .child(
            text("FAY TACTICS", 17, c.gold)
              .id("fay-open-title")
              .flex_1()
              .cursor_pointer()
              .on_click(() => this.showTitle()),
          )
          .child(
            button(
              "activity-toggle",
              unread ? `報告 ${unread}` : "報告",
              (_e, cx) => {
                this.mapDrag = null;
                this.boardView =
                  this.boardView === "activity" ? "map" : "activity";
                cx.notify();
              },
              this.boardView === "activity",
            ),
          )
          .child(
            button("terminal-only", "ターミナルに集中", () =>
              run("layout.toggle", { id: "sidebar" }),
            ),
          ),
      )
      .child(tabs);

    const boardTitle =
      this.boardView === "activity"
        ? "戦況報告"
        : this.boardView === "history"
          ? "ファイとの作戦会議"
          : board.field.title;
    const boardHeader = h_flex()
      .items_center()
      .gap(5)
      .flex_none()
      .child(text(boardTitle, 15, c.gold).flex_1());
    if (this.boardView === "map") {
      boardHeader.child(
        this.pager("map", board.map, (page) => {
          this.mapDrag = null;
          this.mapPage = page;
        }),
      );
    }
    if (this.boardView === "activity") {
      boardHeader.child(
        this.pager("activity", activityPage, (page) => {
          this.activityPage = page;
        }),
      );
      if (unread)
        boardHeader.child(
          button("activity-read-all", "すべて既読", (_e, cx) => {
            this.activity = this.activity.map((item) => ({
              ...item,
              read: true,
            }));
            this.activityDirty = true;
            cx.notify();
          }),
        );
    }
    boardHeader.child(
      button(
        "fay-history-toggle",
        this.boardView === "map" ? "会話を開く" : "戦場へ",
        (_e, cx) => {
          this.mapDrag = null;
          this.boardView = this.boardView === "map" ? "history" : "map";
          cx.notify();
        },
        this.boardView === "history",
      ),
    );
    const primary =
      this.boardView === "activity"
        ? this.renderActivity(mapHeight, activityPage)
        : this.boardView === "history"
          ? this.renderHistory(state, mapHeight)
          : this.renderMap(board, width, mapHeight);
    panel
      .child(boardHeader)
      .child(primary.flex_none())
      .child(
        this.renderCompanion(state, current, width, companionHeight, reaction),
      );

    if (waitingTarget) {
      const index = this.groupIndex;
      panel.child(
        h_flex()
          .id("fay-waiting-actions")
          .items_center()
          .gap(5)
          .px(6)
          .h(35)
          .rounded(7)
          .bg(c.surface)
          .flex_none()
          .child(
            text(
              `${statusInfo("blocked")[1]} ${board.waiting.length}隊`,
              11,
              c.gold,
            ).flex_none(),
          )
          .child(text(waitingTarget.spaceName, 12).flex_1().min_w(0).truncate())
          .child(
            button(
              "fay-open-waiting",
              "端末を開く",
              (_e, cx) => {
                this.focusWaiting(index, scope, waitingTarget.address, cx);
              },
              true,
            ),
          ),
      );
    }
    const sortIndex = rosterSorts.findIndex(
      ([mode]) => mode === this.rosterSort,
    );
    panel.child(
      h_flex()
        .id("fay-roster-header")
        .items_center()
        .gap(5)
        .flex_none()
        .child(text("部隊名簿", 15, c.gold).flex_1())
        .child(
          button(
            "space-create-toggle",
            this.creatingSpace ? "作成を閉じる" : "Spaceを作成",
            (_e, cx) => {
              this.creatingSpace = !this.creatingSpace;
              this.spaceError = "";
              if (this.creatingSpace) this.spaceInput.focus();
              else this.spaceInput.blur();
              cx.notify();
            },
            this.creatingSpace,
          ),
        )
        .child(
          button("roster-sort", rosterSorts[sortIndex][1], (_e, cx) => {
            this.rosterSort =
              rosterSorts[(sortIndex + 1) % rosterSorts.length][0];
            this.rosterPage = 0;
            localStorage.setItem("fay-tactics:rosterSort", this.rosterSort);
            cx.notify();
          }),
        )
        .child(
          this.pager("roster", board.roster, (page) => {
            this.rosterPage = page;
          }),
        ),
    );

    if (this.creatingSpace) {
      const prefix = groups()[this.groupIndex]?.prefixes?.[0];
      const creation = v_flex().gap(3).flex_none();
      if (prefix) {
        creation.child(
          h_flex()
            .gap(5)
            .items_center()
            .child(text(prefix, 11, c.gold).flex_none())
            .child(
              Input.new(this.spaceInput)
                .id("space-name")
                .h(29)
                .flex_1()
                .min_w(0)
                .px(6)
                .rounded(6)
                .bg(c.deep)
                .text_color(c.text),
            )
            .child(
              button(
                "space-submit",
                "作成",
                (_e, cx) => this.createSpace(cx),
                true,
              ),
            ),
        );
      } else {
        creation.child(
          text(
            "このグループにSpace名のprefixが設定されていません。",
            11,
            c.muted,
          ),
        );
      }
      if (this.spaceError) creation.child(text(this.spaceError, 11, "#ffbc9c"));
      panel.child(creation);
    }

    return panel
      .child(filtersRow.flex_none())
      .child(this.renderRoster(board, rosterHeight, scope).flex_none());
  }
}
