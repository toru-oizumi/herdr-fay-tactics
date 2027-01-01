import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  lines,
  pickLine,
  welcomeSpeech,
  escapeSpeech,
  speechId,
  readerSnapshot,
} from "../mods/fay-tactics-atelier/speech.js";
import {
  instructions,
  readLocalPersona,
  conversationInstructions,
  personaStatus,
  readHistory,
  saveHistory,
} from "../mods/fay-tactics-atelier/companion.js";
import { providerInvocation } from "../mods/fay-tactics-atelier/providers.js";
import {
  reactionText,
  activityLook,
} from "../mods/fay-tactics-atelier/activity.js";
import {
  fayOutfits,
  portraitAsset,
} from "../mods/fay-tactics-atelier/motion.js";
test("state-aware varied lines never call unknown or absent reports success", () => {
  for (const kind of ["unknown", "absent", "unconfigured", "undetected"])
    for (let n = 0; n < 6; n++) {
      const line = welcomeSpeech({ kind, rows: [], waiting: null }, n);
      assert.ok(line.length);
      assert.ok(!/任務完了|問題なし|成功/.test(line));
    }
  assert.equal(
    welcomeSpeech({ kind: "ready", rows: [{ status: null }], waiting: 0 }),
    pickLine("unknown"),
  );
  assert.match(
    welcomeSpeech({ kind: "ready", rows: [], waiting: 2 }),
    /応答要請 2件/,
  );
  assert.equal(new Set(lines.done).size, 3);
  assert.ok(instructions.includes("お茶や休憩は個性の一部"));
  assert.ok(instructions.includes("同じセリフを繰り返さない"));
  assert.ok(
    !Object.values(lines)
      .flat()
      .some((s) => s.includes("お茶")),
  );
});
test("long Japanese content survives current/full reader and persistence", () => {
  const text = "長い日本語の返答です。\n<表示> & 続き。".repeat(45);
  const frozen = readerSnapshot(text, "Synthetic");
  const latest = "次の発言";
  assert.equal(frozen.text, text);
  assert.notEqual(frozen.text, latest);
  const store = new Map(),
    storage = {
      getItem: (k) => store.get(k),
      setItem: (k, v) => store.set(k, v),
    };
  saveHistory(storage, "Synthetic", [{ role: "assistant", text }]);
  assert.equal(readHistory(storage, "Synthetic")[0].text, text);
  assert.ok(escapeSpeech(text).includes("&lt;表示&gt; &amp;"));
  assert.notEqual(speechId(text), speechId(latest));
});
function nodes() {
  const items = [];
  const make = () => {
    const data = { children: [], handlers: {}, styles: {} };
    const proxy = new Proxy(data, {
      get: (o, k) =>
        k in o
          ? o[k]
          : (...a) => {
              if (k === "id") o.id = a[0];
              else if (k === "child") o.children.push(a[0]);
              else if (k.startsWith("on_")) o.handlers[k] = a[0];
              else o.styles[k] = a;
              return proxy;
            },
    });
    items.push(data);
    return proxy;
  };
  return { items, make };
}
test("actual companion render wraps/scrolls at narrow width and opens a frozen current message", () => {
  const source = readFileSync(
    new URL("../mods/fay-tactics-atelier/main.js", import.meta.url),
    "utf8",
  );
  const method = source.slice(
    source.indexOf("  renderCompanion("),
    source.indexOf("  renderRoster("),
  );
  const n = nodes(),
    opens = [],
    ctx = {
      v_flex: n.make,
      h_flex: n.make,
      div: n.make,
      image: n.make,
      text: n.make,
      button: (id, title, callback) =>
        n.make().id(id).on_click(callback).child(title),
      TextView: { html: (id, html) => n.make().id(id).child(html) },
      Input: { new: n.make },
      fayOutfits,
      portraitAsset,
      activityLook,
      reactionText,
      welcomeSpeech,
      escapeSpeech,
      speechId,
      readerSnapshot,
      scopeName: () => "Synthetic",
      openOverlay: (spec) => opens.push(spec),
      c: {
        text: "#fff",
        gold: "#fea",
        deep: "#000",
        surface: "#111",
        muted: "#aaa",
      },
      assets: "synthetic/",
    };
  vm.createContext(ctx);
  vm.runInContext(
    "class Trial {" + method + "};globalThis.view=new Trial();",
    ctx,
  );
  Object.assign(ctx.view, {
    groupIndex: 0,
    outfitIndex: 0,
    input: {},
    submit() {},
    diagnose() {},
  });
  const long = "日本語の長い発言です。".repeat(100),
    state = { history: [{ role: "assistant", text: long }], automatic: false };
  const current = { kind: "ready", rows: [], waiting: 0 };
  ctx.view.renderCompanion(state, current, 320, 188, null);
  assert.ok(n.items.some((i) => i.styles.whitespace_normal));
  assert.ok(n.items.some((i) => i.styles.overflow_y_scrollbar));
  assert.ok(
    n.items.some((i) =>
      i.children.some((c) => typeof c === "string" && c.includes(long)),
    ),
  );
  n.items.find((i) => i.id === "fay-read-full").handlers.on_click();
  assert.equal(opens.length, 1);
  assert.equal(opens[0].mod, "fay-speech-reader");
  assert.equal(opens[0].props.text, long);
  state.history.push({ role: "assistant", text: "次の発言" });
  ctx.view.renderCompanion(state, current, 320, 188, null);
  assert.equal(opens[0].props.text, long);
  assert.ok(n.items.some((i) => i.id === "fay-chat-input"));
  assert.ok(n.items.some((i) => i.id === "fay-summary"));
  assert.ok(n.items.some((i) => i.id === "fay-send"));
});
test("real reader keeps snapshot, owns keyboard focus and dismisses Esc/button", () => {
  const src = readFileSync(
    new URL("../mods/fay-speech-reader/main.js", import.meta.url),
    "utf8",
  )
    .replace(/^import .*;\n/gm, "")
    .replace("export default class", "class");
  const n = nodes();
  let text = "最初の発言",
    closed = 0,
    focused = 0,
    stopped = 0;
  const ctx = {
    View: class {},
    div: n.make,
    TextView: { html: (id, html) => n.make().id(id).child(html) },
    props: () => ({ text, scope: "Synthetic", overlay: "synthetic-overlay" }),
    checking: () => false,
    closeOverlay: (id) => {
      assert.equal(id, "synthetic-overlay");
      closed++;
    },
  };
  vm.createContext(ctx);
  vm.runInContext(src + ";globalThis.view=new SpeechReader();", ctx);
  ctx.view.init({}, { focus_handle: () => ({ focus: () => focused++ }) });
  text = "次の発言";
  ctx.view.render();
  assert.equal(ctx.view.text, "最初の発言");
  assert.equal(focused, 1);
  const root = n.items.find((i) => i.id === "fay-speech-reader");
  root.handlers.on_key_down(
    { key: "x" },
    {
      stop_propagation() {
        stopped++;
      },
    },
  );
  assert.equal(closed, 0);
  root.handlers.on_key_down(
    { key: "escape" },
    {
      stop_propagation() {
        stopped++;
      },
    },
  );
  assert.equal(closed, 1);
  assert.equal(stopped, 1);
  n.items.find((i) => i.id === "fay-reader-close").handlers.on_click();
  assert.equal(closed, 2);
  assert.ok(
    n.items.some(
      (i) => i.id === "fay-reader-scroll" && i.styles.overflow_y_scrollbar,
    ),
  );
});
test("actual delayed request keeps full reply and cannot replace an open reader snapshot", async () => {
  const source = readFileSync(
    new URL("../mods/fay-tactics-atelier/main.js", import.meta.url),
    "utf8",
  );
  const method = source.slice(
    source.indexOf("  request(cx,"),
    source.indexOf("  pager("),
  );
  const state = {
    history: [{ role: "assistant", text: "開いた時の発言" }],
    busy: false,
    checkingAuth: false,
  };
  const frozen = readerSnapshot(state.history[0].text, "Synthetic");
  let complete, task, stored;
  const ctx = {
    checking: () => false,
    scopeName: () => "Synthetic",
    snapshot: () => ({ kind: "ready", rows: [], waiting: 0 }),
    routeFor: async () => ({ provider: "claude" }),
    providerName: () => "Synthetic",
    providerHistory: (history) => history,
    readLocalPersona: async () => ({
      prompt: "synthetic persona",
      source: "local",
    }),
    readTextFile: async () => null,
    appHome: () => "/synthetic",
    providerInvocation: (_home, _route, _input, persona) => {
      assert.equal(persona, "synthetic persona");
      return { command: "synthetic-provider", args: [] };
    },
    exec: () => new Promise((resolve) => (complete = resolve)),
    home: () => "",
    compactStatus: () => ({ state: "ready" }),
    providerReply: (_route, result) => result,
    routeKey: () => "synthetic-route",
    saveHistory: (_s, _scope, history) => (stored = history),
    localStorage: {},
    Date,
  };
  vm.createContext(ctx);
  vm.runInContext(
    "class Trial {" + method + "};globalThis.view=new Trial();",
    ctx,
  );
  Object.assign(ctx.view, {
    session: () => state,
    groupIndex: 0,
    input: { value: () => "", set_value() {} },
    drafts: new Map(),
  });
  const cx = { notify() {}, spawn: (fn) => (task = fn({ notify() {} })) };
  ctx.view.request(
    cx,
    "Synthetic",
    { kind: "ready", rows: [], waiting: 0 },
    "合成の質問",
    undefined,
    "manual",
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(state.busy, true);
  assert.equal(frozen.text, "開いた時の発言");
  const long = "新しい返答を省略せずに読みたい。".repeat(60);
  complete({ reply: long, error: null });
  await task;
  assert.equal(state.error, "");
  assert.equal(state.busy, false);
  assert.equal(state.history.at(-1).text, long);
  assert.equal(stored.at(-1).text, long);
  assert.equal(frozen.text, "開いた時の発言");
});
test("copy variants fail closed for invalid kind/seed, and original strategist expressions stay unchanged", () => {
  assert.equal(pickLine("constructor", NaN), lines.unknown[0]);
  for (const name of [
    "fay-portrait.png",
    "fay-portrait-alert.png",
    "fay-portrait-happy.png",
    "fay-portrait-thinking.png",
  ]) {
    assert.equal(
      createHash("sha256")
        .update(
          readFileSync(
            new URL(
              "../mods/fay-tactics-atelier/assets/" + name,
              import.meta.url,
            ),
          ),
        )
        .digest("hex"),
      {
        "fay-portrait-thinking.png":
          "c00d66393307edd6d9afba850c188b9e4f0cc42db6b10f6f9a538a8865e0f0b4",
        "fay-portrait-alert.png":
          "25f8d3f144198d22c041838be92d4a29e5e3f26a7a9b3037bed69a5960f168ba",
        "fay-portrait.png":
          "8550a9d4622b13e72de486925fba11feb35d04e32a20a1b72dc2752492eaee25",
        "fay-portrait-happy.png":
          "4766a6b6a937c42e5d7ce6cb933c7dd69e3d98ceab568f8e64f9b781a344c90a",
      }[name],
    );
  }
});
test("all generated outfit states resolve to present versioned PNGs; strategist mapping is original", () => {
  for (const outfit of fayOutfits) {
    for (const busy of [false, true]) {
      const file = portraitAsset({ busy }, { waiting: 0 }, null, outfit);
      assert.ok(file.endsWith(outfit.id === "strategist" ? ".png" : "-v2.png"));
      const bytes = readFileSync(
        new URL("../mods/fay-tactics-atelier/assets/" + file, import.meta.url),
      );
      assert.equal(bytes.readUInt32BE(16), 300);
      assert.equal(bytes.readUInt32BE(20), 300);
    }
  }
  assert.equal(
    portraitAsset({}, { waiting: 0 }, null, fayOutfits[0]),
    "fay-portrait.png",
  );
});

test("local persona is read explicitly, refreshed and safely falls back", async () => {
  const marker = "<!-- fay-persona:v1 -->";
  const path = "/synthetic/fay-character-persona.md";
  let raw = marker + "\n初回の合成人格";
  const read = async (actual) => {
    assert.equal(actual, path);
    return raw;
  };
  assert.deepEqual(await readLocalPersona(read, "/synthetic"), {
    prompt: "初回の合成人格",
    source: "local",
  });
  raw = marker + "\r\n更新した合成人格";
  assert.equal(
    (await readLocalPersona(read, "/synthetic")).prompt,
    "更新した合成人格",
  );
  for (const [value, source] of [
    [null, "missing"],
    ["普通のファイル", "invalid"],
    [marker + "\n", "invalid"],
    [marker + "\n" + "a".repeat(12001), "invalid"],
  ]) {
    raw = value;
    const result = await readLocalPersona(read, "/synthetic");
    assert.deepEqual(result, { prompt: null, source });
    assert.equal(conversationInstructions(result.prompt), instructions);
    assert.match(personaStatus(result.source), /標準/);
  }
  assert.deepEqual(
    await readLocalPersona(async () => {
      throw Error("synthetic");
    }, "/synthetic"),
    { prompt: null, source: "unreadable" },
  );
});

test("both providers apply the local persona only to conversation, preserving constraints", () => {
  const persona = "合成の星読み人格";
  const input = {
    history: [],
    status: { state: "unknown" },
    question: "質問",
    mode: "manual",
  };
  for (const provider of ["claude-code", "codex"]) {
    const route = { provider, configDir: ".synthetic" };
    const call = providerInvocation("/synthetic", route, input, persona);
    const prompt =
      provider === "claude-code"
        ? call.args[call.args.indexOf("--system-prompt") + 1]
        : call.args.at(-1);
    assert.ok(prompt.includes(persona));
    assert.ok(prompt.includes(instructions));
    assert.ok(prompt.indexOf(persona) < prompt.indexOf(instructions));
    assert.ok(
      !providerInvocation("/synthetic", route, undefined, persona)
        .args.join(" ")
        .includes(persona),
    );
    assert.ok(
      !providerInvocation("/synthetic", route, input)
        .args.join(" ")
        .includes(persona),
    );
  }
});
