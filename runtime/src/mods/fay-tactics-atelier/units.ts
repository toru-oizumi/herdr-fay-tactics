import type { Color } from "./model.js";

interface Hero {
  style: number;
  sprite: number;
  art: string;
  name: string;
  role: string;
  protagonist: boolean;
  accent: Color;
  glow: Color;
}

import type { BoardRow } from "./model.js";
export const unitStyleCount = 24;

const privateHero: Hero = {
  style: 8,
  sprite: 9,
  art: "hero-circe",
  name: "キルケー",
  role: "大魔導士",
  protagonist: true,
  accent: "#e4bbff",
  glow: "#9566dd88",
};
const harborHero: Hero = {
  style: 14,
  sprite: 14,
  art: "hero-brynhild",
  name: "ブリュンヒルデ",
  role: "竜騎士",
  protagonist: true,
  accent: "#ffdc94",
  glow: "#d2743688",
};
const sanctuaryHero: Hero = {
  style: 13,
  sprite: 21,
  art: "hero-eir",
  name: "エイル",
  role: "大司祭",
  protagonist: true,
  accent: "#9dffe1",
  glow: "#41bda888",
};
const protagonists = new Map([
  ["private", privateHero],
  ["harbor", harborHero],
  ["sanctuary", sanctuaryHero],
]);
const reservedStyles = new Set(
  [...protagonists.values()].map(({ style }) => style),
);
const regularStyles = Array.from(
  { length: unitStyleCount },
  (_, style) => style,
).filter((style) => !reservedStyles.has(style));

// Sprite order: male originals, female originals, alternating palette variants.
const spriteGenders: ("male" | "female")[] = [
  "male",
  "male",
  "male",
  "male",
  "male",
  "male",
  "male",
  "male",
  "female",
  "female",
  "female",
  "female",
  "female",
  "female",
  "female",
  "female",
  "male",
  "female",
  "male",
  "female",
  "male",
  "female",
  "male",
  "female",
];

// The original male and female rows and the alternate palettes share this order.
const unitRoles = [
  "基本兵",
  "魔術師",
  "弓兵",
  "斧戦士",
  "盗賊",
  "僧侶",
  "槍兵",
  "召喚士",
];

const mythicNames = {
  male: [
    "アポロン",
    "ヘルメス",
    "オルフェウス",
    "ペルセウス",
    "テセウス",
    "カストル",
    "ポルックス",
    "オデュッセウス",
    "イアソン",
    "アキレウス",
    "ヘクトル",
    "ヘラクレス",
    "シグルズ",
    "バルドル",
    "フレイ",
    "テュール",
    "ゼウス",
    "ポセイドン",
    "ハデス",
    "アレス",
    "ディオニュソス",
    "ヘパイストス",
    "プロメテウス",
    "アトラス",
    "ベレロポン",
    "ディオメデス",
    "パトロクロス",
    "カドモス",
    "トール",
    "ロキ",
    "オーディン",
    "ヴィーザル",
  ],
  female: [
    "アテナ",
    "アルテミス",
    "アリアドネ",
    "ペルセポネ",
    "カリュプソ",
    "セレネ",
    "イリス",
    "エオス",
    "ヘスティア",
    "ダフネ",
    "エウリュディケ",
    "アンドロメダ",
    "カッサンドラ",
    "ニケ",
    "フレイヤ",
    "スカジ",
    "ヘラ",
    "アフロディテ",
    "デメテル",
    "ヘカテ",
    "テティス",
    "レト",
    "メティス",
    "ムネモシュネ",
    "アンピトリテ",
    "ヘベ",
    "エレクトラ",
    "エウロペ",
    "ナウシカア",
    "フリッグ",
    "イドゥン",
    "シヴ",
  ],
};
const surnames = [
  "ルーン",
  "ノクス",
  "アステル",
  "アルバ",
  "セレス",
  "ヴェイル",
  "オルム",
  "リラ",
  "ステラ",
  "ソル",
  "ネーヴェ",
  "アウラ",
  "フェン",
  "ルクス",
  "ウンブラ",
  "アルク",
  "リム",
  "オーブ",
  "ミスト",
  "フロスト",
  "ライム",
  "サーブル",
  "エーテル",
  "レーヴ",
  "モント",
  "ヴァレ",
  "シルヴァ",
  "マーレ",
  "カエルム",
  "アウリス",
  "セイル",
  "ウェル",
];

export function protagonistFor(spaceName: string) {
  return protagonists.get(spaceName.toLowerCase());
}

function spaceKey(row: BoardRow) {
  return row.spaceName || String(row.space);
}

export function unitIdentity(row: BoardRow) {
  const originalName = spaceKey(row);
  const protagonist = protagonistFor(row.hero ?? originalName);
  if (protagonist) {
    return { ...protagonist, gender: spriteGenders[protagonist.sprite] };
  }

  // Hash the Space alone so a tab change or another Space cannot reassign it.
  const key = originalName.normalize("NFC");
  let hash = 2166136261;
  for (const char of key) {
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619);
  }
  const value = hash >>> 0;
  const style = regularStyles[value % regularStyles.length];
  const gender = spriteGenders[style];
  const names = mythicNames[gender];
  const givenName = names[(value >>> 4) % names.length];
  const surname = surnames[(value >>> 16) % surnames.length];
  return {
    style,
    sprite: style,
    art: null,
    gender,
    name: `${givenName}・${surname}`,
    role: unitRoles[style % unitRoles.length],
    protagonist: false,
    accent: null,
    glow: null,
  };
}

export function unitIdentities(rows: BoardRow[]) {
  const units = new Map<string, ReturnType<typeof unitIdentity>>();
  const spacesByName = new Map<string, string[]>();
  for (const row of rows) {
    const key = spaceKey(row);
    if (units.has(key)) continue;
    const unit = unitIdentity(row);
    units.set(key, unit);
    const keys = spacesByName.get(unit.name) ?? [];
    keys.push(key);
    spacesByName.set(unit.name, keys);
  }

  for (const keys of spacesByName.values()) {
    if (keys.length < 2) continue;
    keys.sort().forEach((key, index) => {
      const unit = units.get(key);
      if (unit) units.set(key, { ...unit, name: `${unit.name} ${index + 1}` });
    });
  }

  return (row: BoardRow) => units.get(spaceKey(row)) ?? unitIdentity(row);
}
