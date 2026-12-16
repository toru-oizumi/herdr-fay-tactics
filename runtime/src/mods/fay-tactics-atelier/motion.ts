import type { ActivityEvent } from "./activity.js";
import type { BoardRow, Snapshot } from "./model.js";

interface SpriteMotion {
  left: number;
  top: number;
  loops: ["left" | "top", { from: number; to: number; period: number }][];
}
export const fayOutfits = [
  { id: "strategist", name: "王都の軍師" },
  { id: "starmage", name: "星渡りの魔法使い" },
  { id: "market", name: "朝凪市場の案内役" },
  { id: "moonward", name: "月光療院の祈祷師" },
  { id: "lantern", name: "灯火番のファイ" },
];

export function portraitAsset(
  state: { busy?: boolean; checkingAuth?: boolean },
  snapshot: Pick<Snapshot, "waiting">,
  reaction: ActivityEvent | null,
  outfit = fayOutfits[0],
) {
  const thinking = state.busy || state.checkingAuth;
  const celebrating = reaction?.kind === "done";
  const alert = reaction?.kind === "blocked" || snapshot.waiting > 0;
  if (outfit.id !== "strategist") {
    const expression =
      thinking || (!celebrating && alert) ? "serious" : "smile";
    return `fay-outfit-${outfit.id}-${expression}-v2.png`;
  }
  if (thinking) return "fay-portrait-thinking.png";
  if (celebrating) return "fay-portrait-happy.png";
  if (alert) return "fay-portrait-alert.png";
  return "fay-portrait.png";
}

export function mapFacing(
  cellLeft: number,
  cellWidth: number,
  mapWidth: number,
) {
  return cellLeft + cellWidth / 2 > mapWidth / 2 ? "left" : "right";
}

export function spriteMotion(
  unit: Pick<BoardRow, "status">,
  cellWidth: number,
  cellHeight: number,
  iconWidth: number,
  iconHeight: number,
  facing = "right",
): SpriteMotion {
  const center = Math.round((cellWidth - iconWidth) / 2);
  const left = Math.max(0, center);
  const top = Math.max(0, Math.floor((cellHeight - iconHeight - 20) / 2));
  const direction = facing === "left" ? -1 : 1;
  const travel = Math.min(16, Math.max(0, center - 3));
  if (unit.status === "working") {
    return {
      left,
      top,
      loops: [
        [
          "left",
          {
            from: left - travel * direction,
            to: left + travel * direction,
            period: 2300,
          },
        ],
        ["top", { from: top, to: Math.max(0, top - 3), period: 420 }],
      ],
    };
  }
  if (unit.status === "done") {
    return {
      left,
      top,
      loops: [["top", { from: top, to: Math.max(0, top - 5), period: 770 }]],
    };
  }
  if (unit.status === "idle") {
    return {
      left,
      top,
      loops: [["top", { from: top, to: Math.max(0, top - 2), period: 1650 }]],
    };
  }
  return { left, top, loops: [] };
}
