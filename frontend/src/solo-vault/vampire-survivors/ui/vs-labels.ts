import type { VsPowerUpKey, VsStageModifiers } from "../../../contracts/vampire-survivors";

export type VsLang = "vi" | "en";

export const VS_STAT_LABELS: Record<string, { vi: string; en: string; icon: string }> = {
  maxHp: { vi: "Máu tối đa", en: "Max Health", icon: "❤️" },
  recovery: { vi: "Hồi máu", en: "Recovery", icon: "🍅" },
  armor: { vi: "Giáp", en: "Armor", icon: "🛡" },
  moveSpeed: { vi: "Tốc chạy", en: "MoveSpeed", icon: "🪽" },
  might: { vi: "Sức mạnh", en: "Might", icon: "🌿" },
  speed: { vi: "Tốc đạn", en: "Speed", icon: "🧤" },
  duration: { vi: "Thời lượng", en: "Duration", icon: "🔮" },
  area: { vi: "Phạm vi", en: "Area", icon: "🕯" },
  cooldown: { vi: "Hồi chiêu", en: "Cooldown", icon: "📘" },
  amount: { vi: "Số lượng", en: "Amount", icon: "💍" },
  revival: { vi: "Hồi sinh", en: "Revival", icon: "🍰" },
  magnet: { vi: "Hút ngọc", en: "Magnet", icon: "🧲" },
  luck: { vi: "May mắn", en: "Luck", icon: "🍀" },
  growth: { vi: "Kinh nghiệm", en: "Growth", icon: "👑" },
  greed: { vi: "Vàng", en: "Greed", icon: "🎭" },
  curse: { vi: "Lời nguyền", en: "Curse", icon: "💀" },
  reroll: { vi: "Đổi thẻ", en: "Reroll", icon: "🎲" },
  skip: { vi: "Bỏ qua", en: "Skip", icon: "⏭" },
  banish: { vi: "Loại bỏ", en: "Banish", icon: "🚫" },
};

export const VS_POWERUP_NAMES: Record<VsPowerUpKey, { vi: string; en: string }> = {
  might: { vi: "Sức mạnh", en: "Might" },
  armor: { vi: "Giáp", en: "Armor" },
  maxHp: { vi: "Máu tối đa", en: "Max Health" },
  recovery: { vi: "Hồi máu", en: "Recovery" },
  cooldown: { vi: "Hồi chiêu", en: "Cooldown" },
  area: { vi: "Phạm vi", en: "Area" },
  speed: { vi: "Tốc đạn", en: "Speed" },
  duration: { vi: "Thời lượng", en: "Duration" },
  amount: { vi: "Số lượng", en: "Amount" },
  moveSpeed: { vi: "Tốc chạy", en: "MoveSpeed" },
  magnet: { vi: "Hút ngọc", en: "Magnet" },
  luck: { vi: "May mắn", en: "Luck" },
  growth: { vi: "Kinh nghiệm", en: "Growth" },
  greed: { vi: "Vàng", en: "Greed" },
  curse: { vi: "Lời nguyền", en: "Curse" },
  revival: { vi: "Hồi sinh", en: "Revival" },
  reroll: { vi: "Đổi thẻ", en: "Reroll" },
  skip: { vi: "Bỏ qua", en: "Skip" },
  banish: { vi: "Loại bỏ", en: "Banish" },
  seal: { vi: "Phong ấn", en: "Seal" },
};

export const VS_MODIFIER_COPY: Record<keyof VsStageModifiers, { name: string; desc: { vi: string; en: string } }> = {
  hyper: { name: "Hyper", desc: { vi: "+50% Tốc chạy & +50% Vàng, quái nhanh hơn.", en: "+50% MoveSpeed & +50% Gold, faster enemies." } },
  hurry: { name: "Hurry (15 min)", desc: { vi: "Đồng hồ chạy ×2 — nén ván 30p còn 15p!", en: "Clock runs 2× faster — 15 min run!" } },
  endless: { name: "Endless", desc: { vi: "Không có Red Death phút 30, quái mạnh dần vô hạn.", en: "No Red Death at 30:00; endless scaling waves." } },
  arcanas: { name: "Arcanas", desc: { vi: "Chọn thẻ Arcana.", en: "Arcana cards." } },
  inverse: { name: "Inverse", desc: { vi: "Độ khó đảo ngược +200% Vàng.", en: "Inverse mode +200% Gold." } },
  limitBreak: { name: "Limit Break", desc: { vi: "Vũ khí vượt trần cấp 8.", en: "Weapons scale past Lv8." } },
};
