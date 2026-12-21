// Pure presentation copy. Never infer success from missing or partial reports.
export const lines: Record<string, string[]> = {
  greeting: [
    "おかえり。席、空けといたよ",
    "待ってたよ。今日はどこから見よう？",
    "ここにいるよ。ひとつずついこうね",
  ],
  working: [
    "あと一歩。私も見てるね",
    "いってらっしゃい。ここは任せてね",
    "動き出したね。隣で見守ってるよ",
  ],
  done: [
    "おつかれさま！ 旗、立てとくね",
    "完了の合図だよ。よくがんばったね",
    "ひと区切りだね。肩、ゆるめよっか",
  ],
  blocked: [
    "呼ばれてるよ。一緒に見よう",
    "返事を待ってるみたい。ここで待ってるね",
    "合図が届いたよ。急がず確かめようね",
  ],
  unknown: [
    "まだ様子が見えないの。確かめてから進もうね",
    "報告が揃っていないみたい。決めつけずに待とうね",
  ],
  absent: [
    "まだ部隊が見えないよ。対象のSpaceを選ぼう",
    "ここは空いてるよ。部隊を選んだら呼んでね",
  ],
  undetected: [
    "Spaceは見えてるよ。エージェントの報告はまだみたい",
    "部隊の報告はまだ届いてないの。少し待とうね",
  ],
  unconfigured: ["どの部隊を見よう？ 対象を決めたら教えてね"],
};
export function pickLine(kind: string, variant = 0) {
  const choices = Object.hasOwn(lines, kind) ? lines[kind] : lines.unknown;
  const index = Number.isFinite(variant) ? Math.abs(Math.trunc(variant)) : 0;
  return choices[index % choices.length];
}
export function welcomeSpeech(
  current: {
    kind: string;
    rows: { status?: string; terminalOnly?: boolean }[];
    waiting: number | null;
  },
  variant = 0,
) {
  if (current.kind !== "ready") return pickLine(current.kind, variant);
  if (
    current.waiting === null ||
    current.rows.some(
      (row) =>
        !row.terminalOnly &&
        !["blocked", "working", "idle", "done"].includes(row.status),
    )
  )
    return pickLine("unknown", variant);
  if (current.waiting > 0)
    return `応答要請 ${current.waiting}件。${pickLine("blocked", variant)}`;
  if (current.rows.some((row) => row.status === "working"))
    return pickLine("working", variant);
  return pickLine("greeting", variant);
}
export function escapeSpeech(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\n", "<br>");
}
export function speechId(text: string) {
  let hash = 2166136261;
  for (const char of text)
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619);
  return (hash >>> 0).toString(36);
}
export function readerSnapshot(text: string, scope: string) {
  return { text: String(text), scope: String(scope) };
}
