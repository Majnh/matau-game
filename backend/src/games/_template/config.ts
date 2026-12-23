import type { GameManifest, GameSettingField } from "../../contracts";

export const GameConfigSchema: GameSettingField[] = [
  { key: "turnSeconds", type: "number", step: 1, min: 5, max: 120, defaultValue: 30,
    label: { vi: "Thời gian lượt", en: "Turn timer" },
    description: { vi: "Số giây cho mỗi lượt", en: "Seconds per turn" } },
  { key: "rounds", type: "number", step: 1, min: 1, max: 10, defaultValue: 3,
    label: { vi: "Số vòng", en: "Rounds" },
    description: { vi: "Mỗi người đi một lượt mỗi vòng", en: "One turn per player per round" } },
  { key: "bonus", type: "boolean", defaultValue: false,
    label: { vi: "Thưởng", en: "Bonus" },
    description: { vi: "Nhân đôi điểm", en: "Double points" } },
];

export function getRecommendedConfig(playerCount: number) {
  return { rounds: 3, turnSeconds: 60 - 5 * playerCount, bonus: false };
}

export const manifest: GameManifest = {
  slug: "template", family: "simultaneous-card",
  title: { vi: "Mẫu thử", en: "Template" },
  tagline: { vi: "Kiểm tra nền tảng", en: "Platform test" },
  quickRules: [
    { vi: "Mỗi người giữ kín một lá bài.", en: "Keep your card hidden." },
    { vi: "Hết vòng cuối, lá cao nhất thắng.", en: "The highest card wins after the last round." }
  ],
  minPlayers: 3, maxPlayers: 8, estimatedMinutes: [1, 5], difficulty: 1,
  theme: { id: "template", tablePrimaryHex: "#101020", tableSecondaryHex: "#305050",
    accentGlowHex: "#0088FF", cardBackAccentHex: "#FFD077",
    ambientParticle: "sparks", surfaceStyle: "arcane-felt" },
  settingsSchema: GameConfigSchema,
  recommendationsByPlayerCount: Array.from({ length: 6 }, (_, i) => {
    const playerCount = i + 3;
    const recommendedSettings = getRecommendedConfig(playerCount);
    const time = recommendedSettings.turnSeconds;
    return { playerCount, recommendedSettings,
      badge: { vi: "Khuyên dùng cho " + playerCount + " người", en: "Recommended for " + playerCount + " players" },
      summary: { vi: time + " giây mỗi lượt", en: time + " seconds per turn" } };
  })
};