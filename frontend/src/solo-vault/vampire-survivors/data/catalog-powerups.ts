import type { VsPowerUpKey } from "../../../contracts/vampire-survivors";

export interface VsPowerUpDef {
  key: VsPowerUpKey;
  icon: string;
  accent: string;
  maxRank: number;
  baseCost: number;
  perRankLabel: { vi: string; en: string };
}

export const VS_POWERUP_LIST: readonly VsPowerUpDef[] = [
  { key: "might", icon: "🌿", accent: "#6ee7b7", maxRank: 5, baseCost: 200, perRankLabel: { vi: "+5% Sát thương mỗi bậc", en: "+5% Might per rank" } },
  { key: "armor", icon: "🛡", accent: "#93c5fd", maxRank: 3, baseCost: 600, perRankLabel: { vi: "-1 Sát thương nhận vào mỗi bậc", en: "-1 incoming damage per rank" } },
  { key: "maxHp", icon: "🖤", accent: "#f87171", maxRank: 3, baseCost: 200, perRankLabel: { vi: "+10% Máu tối đa mỗi bậc", en: "+10% Max Health per rank" } },
  { key: "recovery", icon: "🍅", accent: "#fb7185", maxRank: 5, baseCost: 200, perRankLabel: { vi: "+0.1 HP hồi/giây mỗi bậc", en: "+0.1 HP/s recovery per rank" } },
  { key: "cooldown", icon: "📘", accent: "#60a5fa", maxRank: 2, baseCost: 900, perRankLabel: { vi: "-2.5% Hồi chiêu mỗi bậc", en: "-2.5% Cooldown per rank" } },
  { key: "area", icon: "🕯", accent: "#fcd34d", maxRank: 2, baseCost: 300, perRankLabel: { vi: "+5% Phạm vi đòn đánh mỗi bậc", en: "+5% Attack Area per rank" } },
  { key: "speed", icon: "🧤", accent: "#a5b4fc", maxRank: 2, baseCost: 300, perRankLabel: { vi: "+10% Tốc độ đạn mỗi bậc", en: "+10% Projectile Speed per rank" } },
  { key: "duration", icon: "🔮", accent: "#c084fc", maxRank: 2, baseCost: 400, perRankLabel: { vi: "+15% Thời gian tồn tại chiêu mỗi bậc", en: "+15% Weapon Duration per rank" } },
  { key: "amount", icon: "💍", accent: "#fde047", maxRank: 1, baseCost: 5000, perRankLabel: { vi: "+1 Đạn/đòn đánh cho mọi vũ khí", en: "+1 Projectile for all weapons" } },
  { key: "moveSpeed", icon: "🪽", accent: "#bae6fd", maxRank: 2, baseCost: 100, perRankLabel: { vi: "+5% Tốc độ chạy mỗi bậc", en: "+5% MoveSpeed per rank" } },
  { key: "magnet", icon: "🧲", accent: "#38bdf8", maxRank: 5, baseCost: 100, perRankLabel: { vi: "+25% Bán kính hút ngọc mỗi bậc", en: "+25% Pickup Radius per rank" } },
  { key: "luck", icon: "🍀", accent: "#4ade80", maxRank: 5, baseCost: 100, perRankLabel: { vi: "+10% May mắn (Rương 3/5, Crit) mỗi bậc", en: "+10% Luck (Chests, Crits) per rank" } },
  { key: "growth", icon: "👑", accent: "#fbbf24", maxRank: 5, baseCost: 200, perRankLabel: { vi: "+3% Kinh nghiệm nhận thêm mỗi bậc", en: "+3% XP Growth per rank" } },
  { key: "greed", icon: "🎭", accent: "#facc15", maxRank: 5, baseCost: 100, perRankLabel: { vi: "+10% Vàng nhận thêm mỗi bậc", en: "+10% Gold Greed per rank" } },
  { key: "curse", icon: "💀", accent: "#e879f9", maxRank: 5, baseCost: 166, perRankLabel: { vi: "+10% Tốc độ, Máu & Số lượng quái mỗi bậc", en: "+10% Enemy Speed, HP & Count per rank" } },
  { key: "revival", icon: "🍰", accent: "#fda4af", maxRank: 2, baseCost: 10000, perRankLabel: { vi: "+1 Mạng hồi sinh trong trận mỗi bậc", en: "+1 Revival per run per rank" } },
  { key: "reroll", icon: "🎲", accent: "#e2e8f0", maxRank: 4, baseCost: 200, perRankLabel: { vi: "+1 Lượt Đổi thẻ (Reroll) mỗi ván", en: "+1 Level-up Reroll per run" } },
  { key: "skip", icon: "⏭", accent: "#cbd5e1", maxRank: 4, baseCost: 100, perRankLabel: { vi: "+1 Lượt Bỏ qua (Skip) mỗi ván", en: "+1 Level-up Skip per run" } },
  { key: "banish", icon: "🚫", accent: "#fca5a5", maxRank: 4, baseCost: 500, perRankLabel: { vi: "+1 Lượt Loại bỏ vĩnh viễn (Banish) mỗi ván", en: "+1 Level-up Banish per run" } },
  { key: "seal", icon: "🔒", accent: "#f59e0b", maxRank: 10, baseCost: 10000, perRankLabel: { vi: "+1 Ô khóa vật phẩm trong Collection", en: "+1 Collection Seal slot" } },
];

export const VS_POWERUP_MAP: Record<VsPowerUpKey, VsPowerUpDef> = Object.fromEntries(
  VS_POWERUP_LIST.map((item) => [item.key, item]),
) as Record<VsPowerUpKey, VsPowerUpDef>;

export function totalPowerUpRanks(ranks: Record<VsPowerUpKey, number>): number {
  let sum = 0;
  for (const key of Object.keys(ranks) as VsPowerUpKey[]) {
    sum += ranks[key] ?? 0;
  }
  return sum;
}

export function powerUpPrice(baseCost: number, rankBought: number, totalBought: number): number {
  return Math.floor(baseCost * (1 + rankBought) * (1 + totalBought / 10));
}
