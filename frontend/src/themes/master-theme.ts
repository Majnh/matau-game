import type { BilingualText, GameFamily, GameVisualTheme } from "../contracts";

export const MATAU_LOBBY_THEME: GameVisualTheme = {
  id: "matau-master-lobby",
  tablePrimaryHex: "#2563EB",
  tableSecondaryHex: "#9333EA",
  accentGlowHex: "#00C2FF",
  cardBackAccentHex: "#FFD600",
  ambientParticle: "neon-orbs",
  surfaceStyle: "cyber-vortex",
};

export interface AvatarPreset {
  id: string;
  emoji: string;
  bgHex: string;
  ringHex: string;
  name: BilingualText;
}

export const AVATAR_CATALOG: readonly AvatarPreset[] = [
  { id: "ace-skull", emoji: "💀", bgHex: "#DB2777", ringHex: "#F472B6", name: { vi: "Át Hồng", en: "Pink Ace" } },
  { id: "jade-mage", emoji: "🧙", bgHex: "#16A34A", ringHex: "#4ADE80", name: { vi: "Phù Thủy", en: "Jade Mage" } },
  { id: "ember-fox", emoji: "🦊", bgHex: "#EA580C", ringHex: "#FB923C", name: { vi: "Cáo Lửa", en: "Ember Fox" } },
  { id: "cyan-rook", emoji: "🏰", bgHex: "#0284C7", ringHex: "#38BDF8", name: { vi: "Thành Trì", en: "Cyan Rook" } },
  { id: "holo-chip", emoji: "🎰", bgHex: "#7C3AED", ringHex: "#C084FC", name: { vi: "Phỉnh Tím", en: "Holo Chip" } },
  { id: "gold-nova", emoji: "👑", bgHex: "#CA8A04", ringHex: "#FACC15", name: { vi: "Vương Giả", en: "Gold Crown" } },
  { id: "crimson-oni", emoji: "👹", bgHex: "#DC2626", ringHex: "#F87171", name: { vi: "Mặt Nạ Đỏ", en: "Crimson Mask" } },
  { id: "astro-cat", emoji: "🐱", bgHex: "#2563EB", ringHex: "#60A5FA", name: { vi: "Mèo Vũ Trụ", en: "Astro Cat" } },
  { id: "lantern-chef", emoji: "🍜", bgHex: "#B45309", ringHex: "#FBBF24", name: { vi: "Đầu Bếp", en: "Master Chef" } },
  { id: "mine-dwarf", emoji: "⛏️", bgHex: "#57534E", ringHex: "#F59E0B", name: { vi: "Thợ Mỏ", en: "Gold Miner" } },
  { id: "cyber-bot", emoji: "🤖", bgHex: "#0D9488", ringHex: "#2DD4BF", name: { vi: "Máy Đấu", en: "Arcade Bot" } },
  { id: "lucky-dragon", emoji: "🐉", bgHex: "#9333EA", ringHex: "#FDE047", name: { vi: "Rồng Thiêng", en: "Holo Dragon" } },
];

export function getAvatarPreset(avatarId: string): AvatarPreset {
  return AVATAR_CATALOG.find((a) => a.id === avatarId) ?? AVATAR_CATALOG[0]!;
}

export interface FamilyVisualMeta {
  family: GameFamily;
  badgeColorHex: string;
  cardTiltDeg: number;
  heroIcon: "crown" | "cards" | "pickaxe" | "gem" | "dice";
  playerRangeLabel: string;
  title: BilingualText;
  shortTitle: BilingualText;
  subtitle: BilingualText;
}

export const GAME_FAMILY_LIST: readonly FamilyVisualMeta[] = [
  {
    family: "bluff-hidden-role",
    badgeColorHex: "#FF4747",
    cardTiltDeg: -8,
    heroIcon: "crown",
    playerRangeLabel: "3–8P",
    title: { vi: "Ẩn Vai & Đấu Trí", en: "Bluff & Hidden Role" },
    shortTitle: { vi: "ẨN VAI", en: "BLUFF" },
    subtitle: { vi: "Đọc vị, tung hỏa mù, bắt bài lật mặt nghẹt thở", en: "Deceive rivals and call out bluffs at the right second" },
  },
  {
    family: "simultaneous-card",
    badgeColorHex: "#00C2FF",
    cardTiltDeg: -4,
    heroIcon: "cards",
    playerRangeLabel: "3–8P",
    title: { vi: "Đồng Thời Lật Bài", en: "Simultaneous Card" },
    shortTitle: { vi: "ĐỒNG THỜI", en: "SYNC CARD" },
    subtitle: { vi: "Không chờ lượt — cả bàn úp và lật bài cùng một nhịp", en: "Zero downtime — everyone picks and reveals together" },
  },
  {
    family: "map-sabotage",
    badgeColorHex: "#FF9900",
    cardTiltDeg: 0,
    heroIcon: "pickaxe",
    playerRangeLabel: "3–8P",
    title: { vi: "Bản Đồ & Phá Hoại", en: "Map & Sabotage" },
    shortTitle: { vi: "PHÁ HOẠI", en: "SABOTAGE" },
    subtitle: { vi: "Đào đường tìm kho báu hoặc âm thầm gài bẫy đồng đội", en: "Carve tunnels toward gold while traitors collapse the path" },
  },
  {
    family: "press-your-luck",
    badgeColorHex: "#FFD600",
    cardTiltDeg: 4,
    heroIcon: "gem",
    playerRangeLabel: "3–8P",
    title: { vi: "Cược Nhân Phẩm", en: "Press Your Luck" },
    shortTitle: { vi: "NHÂN PHẨM", en: "LUCK RUSH" },
    subtitle: { vi: "Đi tiếp gom kim cương hay rút lui trước khi sập hầm?", en: "Push deeper for gems or escape before the second trap hits" },
  },
  {
    family: "dice-engine-combo",
    badgeColorHex: "#9333EA",
    cardTiltDeg: 8,
    heroIcon: "dice",
    playerRangeLabel: "3–6P",
    title: { vi: "Xúc Xắc & Dây Chuyền", en: "Dice & Engine Combo" },
    shortTitle: { vi: "XÚC XẮC", en: "DICE COMBO" },
    subtitle: { vi: "Đổ xúc xắc kích hoạt chuỗi nổ xu khắp bàn chơi", en: "Roll dice that trigger coin-multiplying combos on every turn" },
  },
];

export function hexToRgbNormalized(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.padEnd(6, "0").slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [0.15, 0.39, 0.92];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

export function applyThemeCssVariables(theme: GameVisualTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--table-primary", theme.tablePrimaryHex);
  root.style.setProperty("--table-secondary", theme.tableSecondaryHex);
  root.style.setProperty("--table-glow", theme.accentGlowHex);
  root.style.setProperty("--card-back-accent", theme.cardBackAccentHex);
}
