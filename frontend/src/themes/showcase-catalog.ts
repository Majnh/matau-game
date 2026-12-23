import type { GameManifest } from "../contracts";
import { buildRecs } from "./showcase-catalog-extra";

/**
 * Only polished, fully playable games listed here appear in the Lobby and Waiting Room.
 * Keeps Lobby count === Room count 100% matched! Add future game slugs here once verified.
 */
export const ENABLED_PUBLIC_SLUGS: ReadonlySet<string> = new Set(["lat-mat","sam-loc","phom","poker","xi-rach","xep-so","ban-tiec-combo"]);

const COUP_POLISHED_COPY: Pick<GameManifest,"title"|"tagline"|"quickRules"> = {
  title:{vi:"Coup",en:"Coup"},
  tagline:{vi:"Lật mặt hoàng gia",en:"Royal bluff"},
  quickRules:[
    {vi:"Giữ hai vai kín. Người cuối cùng còn vai sẽ thắng.",en:"Keep two roles hidden. Last player standing wins."},
    {vi:"Thu 1 xu, xưng vai hoặc chi 7 xu đảo chính.",en:"Take a coin, claim a role or spend seven to coup."},
    {vi:"Bắt đúng, người nói dối mất vai. Bắt sai, bạn mất vai.",en:"Catch a bluff to cost them a role. Miss and lose yours."}
  ]
};

export const SHOWCASE_GAME_CATALOG: readonly GameManifest[] = [
  {
    slug: "lat-mat",
    family: "bluff-hidden-role",
    ...COUP_POLISHED_COPY,
    minPlayers: 3,
    maxPlayers: 8,
    estimatedMinutes: [8, 15],
    difficulty: 1,
    theme: {
      id: "lat-mat-velvet",
      tablePrimaryHex: "#6B0F1A",
      tableSecondaryHex: "#340817",
      accentGlowHex: "#FFD600",
      cardBackAccentHex: "#FF4747",
      ambientParticle: "gold-dust",
      surfaceStyle: "royal-velvet",
    },
    settingsSchema: [
      {
        key: "turnSeconds",
        type: "select",
        defaultValue: 25,
        options: [
          { value: 15, label: { vi: "15 giây (Nhanh)", en: "15s (Fast)" } },
          { value: 25, label: { vi: "25 giây (Chuẩn dễ chơi)", en: "25s (Recommended)" } },
          { value: 40, label: { vi: "40 giây (Thong thả đọc luật)", en: "40s (Relaxed for beginners)" } },
        ],
        label: { vi: "Thời gian suy nghĩ mỗi lượt", en: "Turn & Challenge Timer" },
        description: { vi: "Thời gian chọn nước đi và bấm Bắt Bài", en: "Time allowed to act or challenge" },
      },
      {
        key: "startingCoins",
        type: "number",
        min: 0,
        max: 5,
        step: 1,
        defaultValue: 2,
        label: { vi: "Xu khởi điểm mỗi người", en: "Starting Coins" },
        description: { vi: "Chuẩn gốc Coup là 2 xu đầu ván", en: "Classic Coup starts everyone with 2 coins" },
      },
      {
        key: "enableInquisitor",
        type: "boolean",
        defaultValue: false,
        label: { vi: "Thêm vai Phán Quan (Inquisitor — từ 6 người)", en: "Expansion Role: Inquisitor (6+ players)" },
        description: { vi: "Cho phép soi kín 1 lá của đối thủ và ép họ đổi lá", en: "Peek at 1 rival card and force a swap if desired" },
      },
      {
        key: "mandatoryCoupCoins",
        type: "select",
        defaultValue: 10,
        options: [
          { value: 8, label: { vi: "8 Xu (Ván nhanh kịch tính)", en: "8 Coins (Fast pace)" } },
          { value: 10, label: { vi: "10 Xu (Chuẩn luật quốc tế Coup)", en: "10 Coins (Classic Coup rule)" } },
        ],
        label: { vi: "Mốc xu bắt buộc phải Lật Mặt (Đảo chính)", en: "Mandatory Coup coin cap" },
        description: { vi: "Chạm mốc xu này bắt buộc phải chi 7 xu hạ 1 mạng đối thủ", en: "Reaching this coin cap forces a 7-coin Coup" },
      },
    ],
    recommendationsByPlayerCount: buildRecs(3, 8, (n) => ({
      settings: {
        turnSeconds: n >= 7 ? 15 : 25,
        startingCoins: n >= 7 ? 3 : 2,
        enableInquisitor: n >= 6,
        mandatoryCoupCoins: n >= 6 ? 8 : 10,
      },
      vi: n >= 6 ? `Bàn đông ${n} người: Bật thêm Phán Quan · Mốc bắt buộc lật 8 xu` : `Chuẩn Coup quốc tế cho ${n} người: 5 Nhân vật · 2 xu đầu ván · 25s/lượt`,
      en: n >= 6 ? `${n}P Table: Inquisitor enabled · 8-coin mandatory Coup` : `Classic Coup for ${n}P: 5 Roles · 2 starting coins · 25s turns`,
    })),
  },
];

export function mergeGameCatalog(liveManifests: readonly GameManifest[]): {
  catalog: GameManifest[];
  liveSlugs: ReadonlySet<string>;
} {
  const filteredLive = liveManifests
    .filter((m) => ENABLED_PUBLIC_SLUGS.has(m.slug))
    .map((m) => (m.slug === "lat-mat" ? { ...m, ...COUP_POLISHED_COPY } : m));

  const liveMap = new Map(filteredLive.map((m) => [m.slug, m]));
  const merged: GameManifest[] = [...filteredLive];
  for (const preset of SHOWCASE_GAME_CATALOG) {
    if (ENABLED_PUBLIC_SLUGS.has(preset.slug) && !liveMap.has(preset.slug)) {
      merged.push(preset);
    }
  }
  return { catalog: merged, liveSlugs: new Set(liveMap.keys()) };
}
