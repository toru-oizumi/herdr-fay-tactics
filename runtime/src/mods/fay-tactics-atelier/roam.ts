export interface RoamUnit {
  address: string;
  status?: string | null;
  terminalOnly?: boolean;
}
export interface RoamState {
  signature: string;
  positions: Record<string, number>;
  facing: Record<string, "left" | "right">;
  cursor: number;
  nextAt: number;
  inFlightUntil: number;
  from: number;
  to: number;
}
// Local presentation only: no host commands, status writes, storage, or terminal IO.
export const roamPeriod = 1800;
export const roamDuration = 650;
export function resetRoam(
  homes: (RoamUnit | null)[],
  columns: number,
): RoamState {
  return {
    signature: JSON.stringify([columns, homes.map((u) => u?.address ?? null)]),
    positions: Object.fromEntries(
      homes.flatMap((u, i) => (u ? [[u.address, i]] : [])),
    ),
    facing: {},
    cursor: 0,
    nextAt: 0,
    inFlightUntil: 0,
    from: -1,
    to: -1,
  };
}
export function stepRoam(
  previous: RoamState | undefined,
  homes: (RoamUnit | null)[],
  columns: number,
  {
    now,
    visible,
    dragging,
  }: { now: number; visible: boolean; dragging: boolean },
) {
  let state = previous;
  const initial = resetRoam(homes, columns);
  if (!state || state.signature !== initial.signature) state = initial;
  if (!visible || dragging)
    return { state: { ...state, nextAt: now + roamPeriod }, changed: false };
  if (now < state.nextAt || now < state.inFlightUntil)
    return { state, changed: false };
  const positions = { ...state.positions };
  const facing = { ...state.facing };
  const occupied = new Set(Object.values(positions));
  const reservedHomes = new Map(
    homes.flatMap((u, i) => (u ? [[i, u.address]] : [])),
  );
  for (let offset = 0; offset < homes.length; offset++) {
    const index = (state.cursor + offset) % homes.length;
    const unit = homes[index];
    if (
      !unit ||
      unit.terminalOnly ||
      !["working", "idle"].includes(unit.status ?? "")
    )
      continue;
    const at = positions[unit.address];
    const x = at % columns,
      y = Math.floor(at / columns),
      hx = index % columns,
      hy = Math.floor(index / columns);
    const choices = [at + 1, at + columns, at - 1, at - columns];
    // Rotate decisions, rather than synchronizing units or drawing random frames.
    const phase = Math.floor(now / roamPeriod) + index;
    for (let n = 0; n < choices.length; n++) {
      const target = choices[(n + phase) % choices.length];
      const tx = target % columns,
        ty = Math.floor(target / columns);
      if (
        target < 0 ||
        target >= homes.length ||
        Math.abs(tx - x) + Math.abs(ty - y) !== 1 ||
        Math.abs(tx - hx) + Math.abs(ty - hy) > 1 ||
        occupied.has(target) ||
        (reservedHomes.has(target) &&
          reservedHomes.get(target) !== unit.address)
      )
        continue;
      positions[unit.address] = target;
      facing[unit.address] =
        tx < x ? "left" : tx > x ? "right" : (facing[unit.address] ?? "right");
      return {
        state: {
          ...state,
          positions,
          facing,
          cursor: (index + 1) % homes.length,
          nextAt: now + roamPeriod,
          inFlightUntil: now + roamDuration,
          from: at,
          to: target,
        },
        changed: true,
      };
    }
  }
  return { state: { ...state, nextAt: now + roamPeriod }, changed: false };
}
export function roamingSlots<T extends RoamUnit>(
  homes: (T | null)[],
  state: RoamState | undefined,
): (T | null)[] {
  const slots: (T | null)[] = Array(homes.length).fill(null);
  for (const unit of homes)
    if (unit)
      slots[state?.positions[unit.address] ?? homes.indexOf(unit)] = unit;
  return slots;
}
export function shownRoamBlock(tree: unknown, mod: string): boolean {
  if (!tree || typeof tree !== "object") return false;
  const node = tree as {
    hidden?: boolean;
    type?: string;
    content?: { mod?: string };
    children?: unknown[];
  };
  if (node.hidden || node.type === "stack") return false;
  return (
    node.content?.mod === mod ||
    (node.children ?? []).some((child) => shownRoamBlock(child, mod))
  );
}
