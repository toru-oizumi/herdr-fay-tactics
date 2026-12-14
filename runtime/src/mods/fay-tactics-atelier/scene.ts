import type { Point } from "gpui-kit";
import type { BoardRow, Snapshot, StatusPresentation } from "./model.js";
import type { unitIdentity } from "./units.js";
export type Unit = BoardRow &
  ReturnType<typeof unitIdentity> & {
    state: StatusPresentation;
    spaceTags?: string[];
    waitingCount?: number;
  };
export type Board = ReturnType<typeof buildBoard>;

import { statusInfo, waitingAgents } from "./model.js";
import { protagonistFor, unitIdentities } from "./units.js";

const fieldByGroup = new Map([
  ["harbor", { title: "朝凪の魚市場", asset: "map-foodison.png" }],
  ["sanctuary", { title: "月光の療院", asset: "map-pulmogate.png" }],
]);
const privateField = { title: "星渡りの渓谷", asset: "map-private.png" };
export const mapLines = 2;
const rosterPageSize = 8;

export function mapColumnsForWidth(width: number) {
  return Math.max(4, Math.min(6, Math.floor(width / 100)));
}

export function mapSlotAt(
  point: Point | undefined,
  width: number,
  height: number,
  columns: number,
) {
  if (
    !point ||
    point.x < 0 ||
    point.y < 0 ||
    point.x >= width ||
    point.y >= height
  )
    return -1;
  return (
    Math.floor(point.y / (height / mapLines)) * columns +
    Math.floor(point.x / (width / columns))
  );
}

export function placeMapUnits<T extends { address: string }>(
  rows: T[],
  previous: (string | null)[] | undefined,
  columns: number,
) {
  const slots: (T | null)[] = Array(columns * mapLines).fill(null);
  const unplaced: T[] = [];
  for (const row of rows) {
    const slot = previous?.indexOf(row.address) ?? -1;
    if (slot < 0) unplaced.push(row);
    else slots[slot] = row;
  }
  for (const row of unplaced) slots[slots.indexOf(null)] = row;
  return slots;
}
const statusOrder = ["blocked", "done", "working", "idle", "preparing"];

function tagSpaces(rows: BoardRow[]) {
  const bySpace = new Map<string, Map<string, number>>();
  for (const row of rows) {
    if (row.spaceOnly === "missing") continue;
    const state = row.terminalOnly ? "preparing" : row.status;
    if (!statusOrder.includes(state)) continue;
    const counts = bySpace.get(row.space) ?? new Map();
    counts.set(state, (counts.get(state) ?? 0) + 1);
    bySpace.set(row.space, counts);
  }
  return bySpace;
}

function spaceTags(counts: Map<string, number> | undefined) {
  return statusOrder
    .filter((status) => status !== "blocked" && counts?.has(status))
    .map((status) => {
      const label = status === "preparing" ? "出撃準備" : statusInfo(status)[1];
      const count = counts.get(status);
      return count > 1 ? `${label} ${count}` : label;
    });
}

function paginate<T>(rows: T[], page: number, pageSize: number) {
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const active = Math.max(0, Math.min(pages - 1, page));
  return {
    page: active,
    pages,
    rows: rows.slice(active * pageSize, (active + 1) * pageSize),
  };
}

export const rosterSorts = [
  ["priority", "戦況順"],
  ["space", "Space名順"],
  ["updated", "最新順"],
];

const statusRank = new Map(statusOrder.map((status, index) => [status, index]));

function sortRoster(rows: Unit[], mode: string) {
  const bySpace = (a: Unit, b: Unit) =>
    a.spaceName.localeCompare(b.spaceName) ||
    a.address.localeCompare(b.address);
  const rank = (row: Unit) =>
    statusRank.get(row.terminalOnly ? "preparing" : row.status) ??
    statusOrder.length;
  if (mode === "space") return [...rows].sort(bySpace);
  if (mode === "updated")
    return [...rows].sort(
      (a, b) =>
        (b.changed_at ?? b.since ?? -1) - (a.changed_at ?? a.since ?? -1) ||
        bySpace(a, b),
    );
  return [...rows].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      Number(b.protagonist) - Number(a.protagonist) ||
      bySpace(a, b),
  );
}

export function buildBoard(
  snapshot: Snapshot,
  label: string,
  filter: string,
  rosterPage: number,
  mapPage: number,
  sort = "priority",
  mapColumns = 4,
  fieldKey?: string,
) {
  const unitFor = unitIdentities(snapshot.rows);
  const rows: Unit[] = [...snapshot.rows]
    .sort(
      (a, b) =>
        Number(Boolean(protagonistFor(b.hero ?? b.spaceName ?? ""))) -
        Number(Boolean(protagonistFor(a.hero ?? a.spaceName ?? ""))),
    )
    .map((row) => {
      const unit = unitFor(row);
      return {
        ...row,
        ...unit,
        spaceName: row.spaceName || row.tab_name || "セッション",
        state:
          row.spaceOnly === "missing"
            ? ["—", "対象Spaceなし", "#9baec2"]
            : row.terminalOnly
              ? [">_", "出撃準備", "#a9c7ec"]
              : statusInfo(row.status),
      };
    });
  const deployed = rows
    .filter((row) => !row.terminalOnly)
    .sort(
      (a, b) =>
        a.spaceName.localeCompare(b.spaceName) ||
        a.address.localeCompare(b.address),
    );
  const deployedByAddress = new Map(deployed.map((row) => [row.address, row]));
  const statesBySpace = tagSpaces(rows);
  const waitingBySpace = new Map<string, Unit>();
  for (const row of waitingAgents(snapshot)) {
    if (waitingBySpace.has(row.space)) continue;
    const counts = statesBySpace.get(row.space);
    waitingBySpace.set(row.space, {
      ...deployedByAddress.get(row.address),
      spaceTags: spaceTags(counts),
      waitingCount: counts.get("blocked"),
    });
  }
  const waiting = [...waitingBySpace.values()];
  const roster =
    filter === "active"
      ? deployed
      : filter === "waiting"
        ? waiting
        : filter === "preparing"
          ? rows.filter(
              (row) => row.terminalOnly && row.spaceOnly !== "missing",
            )
          : rows;
  return {
    field: fieldByGroup.get((fieldKey ?? label)?.toLowerCase()) ?? privateField,
    roster: paginate(sortRoster(roster, sort), rosterPage, rosterPageSize),
    map: {
      ...paginate(deployed, mapPage, mapColumns * mapLines),
      columns: mapColumns,
    },
    deployed: deployed.length,
    waiting,
  };
}

export function unitAsset(
  unit: Pick<Unit, "art" | "sprite" | "status">,
  animate = false,
  facing: "left" | "right" = "right",
) {
  const prefix = unit.art ?? `unit-${unit.sprite + 1}`;
  const orientation = facing === "left" ? "-left" : "";
  if (animate && (unit.status === "idle" || unit.status === "working")) {
    return `${prefix}-${unit.status}${orientation}.gif`;
  }
  return `${prefix}${unit.status === "done" ? "-smile" : ""}${orientation}.png`;
}
