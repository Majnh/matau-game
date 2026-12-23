import type { GameManifest, GameSettingField } from "../../../contracts";
import { recommendations, text, seconds } from "../../../contracts/game-config";

export const GameConfigSchema: GameSettingField[] = [
  { key: "menuPreset", type: "select", defaultValue: "classic", label: text("Thực đơn", "Menu"),
    description: text("Đổi các bộ món và cách ghi điểm.", "Choose dishes and scoring combinations."),
    options: [{ value: "classic", label: text("Cơ bản", "Beginner") },
      { value: "spicy", label: text("Cay", "Spicy") },
      { value: "banquet", label: text("Đại Tiệc · 6–8", "Banquet · 6–8"), minPlayers: 6 }] },
  { key: "turnSeconds", type: "select", options: [15,20,25,30,35].map(seconds), defaultValue: 20,
    label: text("Thời gian chuyền", "Draft timer"), description: text("Chọn một món trước khi chuyền.", "Keep one dish before passing.") }
];

export function getRecommendedConfig(n: number) {
  return { menuPreset: n >= 6 ? "banquet" : n === 5 ? "spicy" : "classic", turnSeconds: n >= 6 ? 25 : 20 };
}

export const manifest: GameManifest = {
  slug: "ban-tiec-combo", family: "simultaneous-card", title: text("Bàn Tiệc Combo", "Night Feast Draft"),
  tagline: text("Giữ món ngon, chuyền phần còn lại.", "Keep a dish, pass the rest."),
  cardGuide: {
    wasabi: { name: text("Sốt cay", "Blaze sauce"), effect: text("Nhân ba bò kế tiếp trong mâm. Mỗi món bò dùng một sốt.", "Triple the next beef this course. Each beef uses one sauce.") },
    wagyu: { name: text("Bò nướng", "Grilled beef"), effect: text("3 điểm, có sốt được 9.", "3 points, or 9 with sauce.") },
    dumpling: { name: text("Há cảo", "Dumpling"), effect: text("Lần lượt cộng 1, 2, 3, 4 rồi 5 mỗi chiếc trong mâm.", "Gain 1, 2, 3, 4 then 5 per dumpling this course.") },
    dessert: { name: text("Bánh đôi", "Twin cakes"), effect: text("Mỗi cặp cùng mâm được 6, bánh lẻ được 1.", "Each pair this course scores 6. A single cake scores 1.") },
    tea: { name: text("Trà sữa", "Boba tea"), effect: text("Cuối ván nhiều nhất +6, không có ly nào −6.", "Most at game end earns 6. No cups loses 6.") },
    chili: { name: text("Ớt", "Chili"), effect: text("+1, cướp 2 nếu ghế kế chọn bò hoặc há cảo.", "Gain 1. Steal 2 if the next seat reveals beef or dumplings.") },
    hotpot: { name: text("Lẩu chung", "Shared hotpot"), effect: text("+2 và thêm 2 mỗi người cạnh bên cùng lật lẩu.", "Gain 2 plus 2 per neighbor revealing hotpot with you.") }
  },
  quickRules: [
    text("Ba mâm, mỗi mâm tám lượt. Cùng chọn một món rồi chuyền theo chiều kim đồng hồ.", "Three courses of eight picks. Reveal together and pass clockwise."),
    text("Đặt sốt trước bò để nhận 9 điểm. Há cảo càng nhiều càng ngon.", "Sauce before beef earns 9. Collect dumplings for growing rewards."),
    text("Gom tráng miệng xuyên ba mâm. Tổng điểm cao nhất thắng.", "Collect desserts across courses. Highest total wins.")
  ],
  minPlayers: 3, maxPlayers: 8, estimatedMinutes: [10,15], difficulty: 1, theme: { id: "ban-tiec-lantern", tablePrimaryHex: "#7C2D12", tableSecondaryHex: "#451A03",
    accentGlowHex: "#F59E0B", cardBackAccentHex: "#FB923C", ambientParticle: "lantern-embers", surfaceStyle: "feast-wood" },
  settingsSchema: GameConfigSchema,
  recommendationsByPlayerCount: recommendations(getRecommendedConfig, (s,n) =>
    text((n < 5 ? "Cơ bản" : n === 5 ? "Cay" : "Đại Tiệc") + " · " + s.turnSeconds + " giây",
      s.menuPreset + " · " + s.turnSeconds + "s"))
};