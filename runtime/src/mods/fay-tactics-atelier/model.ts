import type { AgentInfo, machines, PaneInfo, SpaceInfo } from "herdr";
export type Color = `#${string}`;
export type StatusPresentation = [string, string, Color];
export interface ScopeGroup {
  label: string;
  hero?: "private" | "harbor" | "sanctuary";
  field?: "private" | "harbor" | "sanctuary";
  names?: string[];
  prefixes?: string[];
  newSpaceFolder?: string;
}
export interface BoardRow {
  address: string;
  space: string;
  spaceName?: string;
  hero?: string;
  tab?: string;
  status: string | null;
  tab_name?: string;
  program?: AgentInfo["program"];
  focused?: boolean;
  since?: number | null;
  changed_at?: number | null;
  terminalOnly?: boolean;
  spaceOnly?: "missing" | "available";
}
export interface Snapshot {
  kind: "unknown" | "unconfigured" | "absent" | "undetected" | "ready";
  rows: BoardRow[];
  waiting: number | null;
  message: string;
}

import { protagonistFor } from "./units.js";

// Pure data projection; never infer "zero waiting" from missing data.
export const statuses: Record<string, StatusPresentation> = {
  blocked: ["!", "応答要請", "#ffd285"],
  working: ["◆", "任務中", "#85dbc2"],
  done: ["✓", "任務完了", "#bcb5ff"],
  idle: ["•", "待機", "#adc1c9"],
};
export function project(
  ss: SpaceInfo[] | null,
  aa: AgentInfo[] | null,
  mm: ReturnType<typeof machines> | null,
  name = "Fay Tactics",
  group?: ScopeGroup,
  panes: PaneInfo[] = [],
): Snapshot {
  const unknown: Snapshot = {
    kind: "unknown",
    rows: [],
    waiting: null,
    message: "状態不明 · 接続と対象を確認してください",
  };
  if (!group && !name?.trim())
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
  const protagonistName = group?.hero
    ? group.names?.[0]
    : group?.names?.find((spaceName) => protagonistFor(spaceName));
  const heroFor = (spaceName: string) =>
    group?.hero
      ? group.names?.includes(spaceName)
        ? group.hero
        : undefined
      : protagonistFor(spaceName)
        ? spaceName
        : undefined;
  const protagonist = protagonistName
    ? protagonistFor(heroFor(protagonistName) ?? "")
    : undefined;
  const targets = ss.filter((space) => {
    if (space.machine !== null) return false;
    // Herdr can show a Space's folder name before it has an explicit name.
    if (
      protagonist &&
      protagonistFor(heroFor(space.name) ?? "") === protagonist
    )
      return true;
    return (
      space.named &&
      (group
        ? group.names?.includes(space.name) ||
          group.prefixes?.some(
            (prefix) => prefix.length > 0 && space.name.startsWith(prefix),
          )
        : space.name === name)
    );
  });
  const targetKeys = targets.map(
    (space) => protagonistFor(heroFor(space.name) ?? "") ?? space.name,
  );
  if (new Set(targetKeys).size !== targets.length)
    return { ...unknown, message: "状態不明 · 同名スペースが複数あります" };
  const missingProtagonist: BoardRow | null =
    protagonistName &&
    !targets.some(
      (space) => protagonistFor(heroFor(space.name) ?? "") === protagonist,
    )
      ? {
          terminalOnly: true,
          spaceOnly: "missing",
          space: "",
          address: `missing-space:${protagonistName}`,
          spaceName: protagonistName,
          hero: heroFor(protagonistName),
          status: null,
        }
      : null;
  if (!targets.length)
    return {
      kind: "absent",
      rows: missingProtagonist ? [missingProtagonist] : [],
      waiting: null,
      message: group
        ? "対象なし · グループに一致するSpaceがありません"
        : "対象なし · 個人用スペースを選んでください",
    };
  const byId = new Map(targets.map((s) => [s.id, s]));
  if (targets.some((s) => !Array.isArray(s.tabs))) return unknown;
  const candidates = aa.filter((a) => byId.has(a.space));
  const valid = (a: AgentInfo) =>
    typeof a.address === "string" &&
    a.address.length > 0 &&
    byId.get(a.space)?.tabs.some((t) => t.id === a.tab);
  const rows: BoardRow[] = candidates
    .filter(valid)
    .map((a) => {
      const spaceName = byId.get(a.space)?.name;
      return { ...a, spaceName, hero: heroFor(spaceName ?? "") };
    })
    .sort(
      (a, b) =>
        Number(b.status === "blocked") - Number(a.status === "blocked") ||
        a.address.localeCompare(b.address),
    );
  const agentSpaces = new Set(candidates.map((a) => a.space));
  for (const space of targets) {
    const hero = heroFor(space.name);
    const isProtagonist = Boolean(hero);
    if (agentSpaces.has(space.id)) {
      if (!isProtagonist || rows.some((row) => row.space === space.id))
        continue;
    } else {
      const tabIds = new Set(space.tabs.map((tab) => tab.id));
      const terminals = panes.filter(
        (pane) => pane.terminal && tabIds.has(pane.tab),
      );
      const pane = terminals[0];
      if (
        pane?.terminal &&
        terminals.every((terminal) => terminal.status === null)
      ) {
        rows.push({
          terminalOnly: true,
          address: pane.terminal,
          space: space.id,
          spaceName: space.name,
          hero,
          tab: pane.tab,
          status: null,
          program: pane.program,
        });
        continue;
      }
    }
    if (isProtagonist) {
      rows.push({
        terminalOnly: true,
        spaceOnly: "available",
        address: `space:${space.id}`,
        space: space.id,
        spaceName: space.name,
        hero,
        status: null,
      });
    }
  }
  if (missingProtagonist) rows.push(missingProtagonist);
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
  if (!candidates.length)
    return {
      kind: "undetected",
      rows,
      waiting: null,
      message: rows.some((row) => row.spaceOnly !== "missing")
        ? "出撃準備 · 部隊名簿からSpaceを開く"
        : "部隊からの報告を待っています。",
    };
  const waiting = rows.filter((a) => a.status === "blocked").length;
  return {
    kind: "ready",
    rows,
    waiting,
    message: waiting
      ? `応答要請 ${waiting}件。返答を待っている部隊があります。`
      : "届いている応答要請はありません。",
  };
}
export function focusable(snapshot: Snapshot, address: string) {
  return snapshot.rows.some(
    (a) =>
      !a.terminalOnly &&
      a.address === address &&
      a.status &&
      Object.hasOwn(statuses, a.status),
  );
}

export function waitingAgents(snapshot: Snapshot) {
  if (snapshot.kind !== "ready") return [];
  const since = (agent: BoardRow) =>
    Number.isFinite(agent.since) ? agent.since : Number.MAX_SAFE_INTEGER;
  return snapshot.rows
    .filter((row) => !row.terminalOnly && row.status === "blocked")
    .sort((a, b) => since(a) - since(b) || a.address.localeCompare(b.address));
}

export function statusInfo(status: string | null): StatusPresentation {
  return (
    (status && Object.hasOwn(statuses, status) && statuses[status]) || [
      "?",
      "状態不明",
      "#a9b9be",
    ]
  );
}

export function newSpaceSpec(
  group: ScopeGroup | undefined,
  input: string,
  localSpaces: SpaceInfo[],
  userHome: string,
) {
  const prefix = group?.prefixes?.find(
    (value) => typeof value === "string" && value.length,
  );
  const label = input.trim().replace(/\s+/g, "-");
  if (
    !prefix ||
    !label ||
    label === prefix ||
    [...label].some((char) => {
      const code = char.charCodeAt(0);
      return code < 32 || code === 127 || char === "/" || char === "\\";
    })
  )
    return null;
  const name = label.startsWith(prefix) ? label : `${prefix}${label}`;
  if (
    [...name].length > 64 ||
    localSpaces.some(
      (space) =>
        space.machine === null &&
        space.name.toLowerCase() === name.toLowerCase(),
    )
  )
    return null;
  const folder = group.newSpaceFolder;
  const safeFolder =
    typeof folder === "string" &&
    folder
      .split("/")
      .every((part) => /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(part));
  return {
    name,
    machine: "",
    folder: safeFolder ? `${userHome}/${folder}` : userHome,
  };
}
