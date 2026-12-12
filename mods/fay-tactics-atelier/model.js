// Pure data projection; never infer "zero waiting" from missing data.
/** @type {Record<string, [string,string,string] | undefined>} */
export const statuses = {
  blocked: ["!", "入力待ち", "#ffd285"],
  working: ["◆", "進行中", "#85dbc2"],
  done: ["✓", "完了", "#bcb5ff"],
  idle: ["•", "待機", "#adc1c9"],
};
/**
 * @param {import("../../types/host.js").Space[] | null} ss
 * @param {import("../../types/host.js").Agent[] | null} aa
 * @param {import("../../types/host.js").Machine[] | null} mm
 * @param {string|null} name
 * @returns {import("../../types/host.js").Snapshot}
 */
export function project(ss, aa, mm, name = "Fay Tactics") {
  /** @type {import("../../types/host.js").Snapshot} */
  const unknown = {
    kind: "unknown",
    rows: [],
    waiting: null,
    message: "状態不明 · 接続と対象を確認してください",
  };
  if (!name?.trim())
    return {
      kind: "unconfigured",
      rows: [],
      waiting: null,
      message: "対象未設定 · 個人用スペースを指定してください",
    };
  if (
    !Array.isArray(ss) ||
    !Array.isArray(aa) ||
    !Array.isArray(mm) ||
    !mm.some((m) => m.name === null && m.layout === "ready")
  )
    return unknown;
  const targets = ss.filter(
    (s) => s.machine === null && s.named && s.name === name,
  );
  if (targets.length > 1)
    return { ...unknown, message: "状態不明 · 同名スペースが複数あります" };
  if (!targets.length)
    return {
      kind: "absent",
      rows: [],
      waiting: null,
      message: "対象なし · 個人用スペースを選んでください",
    };
  const s = targets[0];
  if (!Array.isArray(s.tabs)) return unknown;
  const candidates = aa.filter((a) => a.space === s.id);
  /** @param {import("../../types/host.js").Agent} a */
  const valid = (a) =>
    typeof a.address === "string" &&
    a.address.length > 0 &&
    s.tabs.some((t) => t.id === a.tab);
  const rows = candidates
    .filter(valid)
    .sort(
      (a, b) =>
        Number(b.status === "blocked") - Number(a.status === "blocked") ||
        a.address.localeCompare(b.address),
    );
  if (
    candidates.some(
      (a) => !valid(a) || !a.status || !Object.hasOwn(statuses, a.status),
    )
  )
    return {
      ...unknown,
      rows,
      message: "状態不明 · 一部の報告を確認できません",
    };
  if (!rows.length)
    return {
      kind: "undetected",
      rows,
      waiting: null,
      message: "エージェント未検出 · 状態報告を待っています",
    };
  const waiting = rows.filter((a) => a.status === "blocked").length;
  return {
    kind: "ready",
    rows,
    waiting,
    message: waiting
      ? `入力待ち ${waiting}件 · 駒を選んで会いに行こう`
      : "確認できた入力待ち 0件",
  };
}
/** @param {import("../../types/host.js").Snapshot} snapshot @param {string} address */
export function focusable(snapshot, address) {
  return snapshot.rows.some(
    (a) =>
      a.address === address && a.status && Object.hasOwn(statuses, a.status),
  );
}

/** @param {string|null} status @returns {[string,string,string]} */
export function statusInfo(status) {
  return (
    (status && Object.hasOwn(statuses, status) && statuses[status]) || [
      "?",
      "状態不明",
      "#a9b9be",
    ]
  );
}
