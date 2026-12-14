import type { Snapshot } from "./model.js";
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export type ActivityKind = "blocked" | "done" | "working";
export interface ActivityEvent {
  id: string;
  scope: string;
  space: string;
  spaceName: string;
  address: string;
  kind: ActivityKind;
  count: number;
  at: number;
  read: boolean;
}
export type ActivityStatuses = Map<
  string,
  { space: string; state: string | null }
>;

import { statusInfo } from "./model.js";

const key = "fay-tactics:activity:v1";
export const activityLimit = 48;
export const reactionDuration = 4500;

const activityLabels = {
  blocked: {
    title: statusInfo("blocked")[1],
    mark: "!",
    color: "#ffd7a0",
    surface: "#392c26",
  },
  done: {
    title: statusInfo("done")[1],
    mark: "✓",
    color: "#8ce6c6",
    surface: "#1e3938",
  },
  working: { title: "出撃", mark: "◆", color: "#bed3ff", surface: "#273b56" },
} as const;

export function activityLook(kind: ActivityKind) {
  return activityLabels[kind];
}

export function collectActivity(
  previous: ActivityStatuses | undefined,
  snapshot: Snapshot,
  scope: string,
  now: number,
) {
  if (snapshot.kind === "unknown") return { statuses: previous, events: [] };

  const statuses: ActivityStatuses = new Map();
  const collected = new Map<string, ActivityEvent>();
  for (const row of snapshot.rows) {
    if (row.terminalOnly) continue;
    const old = previous?.get(row.address);
    const status = { space: row.space, state: row.status };
    statuses.set(row.address, status);
    if (!previous || (old?.space === row.space && old.state === row.status))
      continue;
    if (!Object.hasOwn(activityLabels, row.status)) continue;
    if (
      row.status === "working" &&
      old?.state !== undefined &&
      old.state !== "idle"
    )
      continue;

    const group = JSON.stringify([row.space, row.status]);
    const event = collected.get(group);
    if (event) {
      event.count++;
      continue;
    }
    collected.set(group, {
      id: JSON.stringify([scope, row.space, row.address, row.status, now]),
      scope,
      space: row.space,
      spaceName: row.spaceName,
      address: row.address,
      kind: row.status as ActivityKind,
      count: 1,
      at: now,
      read: false,
    });
  }
  return { statuses, events: [...collected.values()] };
}

export function readActivity(storage: StorageAdapter): ActivityEvent[] {
  try {
    const data = JSON.parse(storage.getItem(key) ?? "[]");
    return Array.isArray(data)
      ? data
          .filter(
            (item) =>
              item &&
              typeof item.id === "string" &&
              typeof item.scope === "string" &&
              typeof item.space === "string" &&
              typeof item.spaceName === "string" &&
              typeof item.address === "string" &&
              Object.hasOwn(activityLabels, item.kind) &&
              Number.isFinite(item.at) &&
              Number.isInteger(item.count) &&
              item.count > 0,
          )
          .slice(0, activityLimit)
      : [];
  } catch {
    return [];
  }
}

export function saveActivity(
  storage: StorageAdapter,
  activity: ActivityEvent[],
) {
  storage.setItem(key, JSON.stringify(activity.slice(0, activityLimit)));
}

export function reactionText(event: ActivityEvent) {
  if (event.kind === "blocked") return `${event.spaceName}から応答要請です。`;
  if (event.kind === "done") return `${event.spaceName}、任務完了です！`;
  return `${event.spaceName}、出撃しました！`;
}
