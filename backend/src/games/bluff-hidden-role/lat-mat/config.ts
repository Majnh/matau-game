import type { GameManifest, GameSettingField } from "../../../contracts";
import { recommendations, text, seconds } from "../../../contracts/game-config";

import { names } from "./cards";

export const GameConfigSchema: GameSettingField[] = [
  { key: "turnSeconds", type: "select", options: [15,25,40].map(seconds), defaultValue: 25,
    label: text("Thời gian lượt", "Turn timer"), description: text("Áp dụng cả khi bắt bài.", "Also applies to challenges.") },
  { key: "enableInquisitor", type: "boolean", defaultValue: false, minPlayersToEnable: 6,
    label: text("Phán Quan", "Inquisitor"), description: text("Từ 6 người, xem và có thể đổi một vai đối thủ.", "With 6+, inspect and optionally replace a rival role.") },
  { key: "startingCoins", type: "number", min: 0, max: 5, step: 1, defaultValue: 2,
    label: text("Xu khởi điểm", "Starting coins"), description: text("Mỗi người nhận cùng số xu.", "Equal coins for everyone.") },
  { key: "mandatoryCoupCoins", type: "select", defaultValue: 10,
    label: text("Bắt buộc Lật Mặt", "Forced unmask"), description: text("Đủ mốc phải chi 7 xu để lật một vai.", "At this threshold spend 7 coins to unmask a role."),
    options: [8,10].map(value => ({ value, label: text(value + " xu", value + " coins") })) }
];

export function getRecommendedConfig(n: number) {
  return { turnSeconds: n >= 7 ? 15 : 25, startingCoins: n >= 7 ? 3 : 2,
    enableInquisitor: n >= 6, mandatoryCoupCoins: n >= 6 ? 8 : 10 };
}

export const manifest: GameManifest = {
  slug: "lat-mat", family: "bluff-hidden-role", title: text("Lật Mặt Hoàng Gia", "Royal Bluff"),
  tagline: text("Mạo nhận quyền lực, bắt quả tang lời nói dối.", "Claim power and catch a liar."),
  cardGuide: {
    duke: { name: names.duke, effect: text("Thu 3 xu.", "Collect 3 coins.") },
    assassin: { name: names.assassin, effect: text("Trả trước 3 xu để phá khiên hoặc hạ một vai.", "Pay 3 upfront to break a shield or remove one role.") },
    captain: { name: names.captain, effect: text("Lấy tối đa 2 xu của một đối thủ.", "Take up to 2 coins from a rival.") },
    contessa: { name: names.contessa, effect: text("Nhận 2 xu và một khiên chặn ám sát. Khiên không cộng dồn.", "Gain 2 coins and one non-stacking shield against assassination.") },
    envoy: { name: names.envoy, effect: text("Nhận 1 xu và đổi một vai trên tay.", "Gain 1 coin and exchange a role.") },
    inquisitor: { name: names.inquisitor, effect: text("Nhận 1 xu, xem riêng và có thể đổi vai đầu của đối thủ.", "Gain 1 coin, inspect a rival’s first role and optionally replace it.") }
  },
  quickRules: [
    text("Giữ hai vai kín. Nhận một xu an toàn hoặc xưng vai bất kỳ.", "Keep two roles secret. Take one safe coin or claim any enabled role."),
    text("Bắt đúng thì người nói dối mất vai. Bắt sai thì bạn mất vai.", "A liar loses a role. A mistaken challenger loses one instead."),
    text("Trả 7 xu để lật một vai. Người cuối cùng còn vai thắng.", "Spend 7 coins to unmask a role. Last survivor wins.")
  ],
  minPlayers: 3, maxPlayers: 8, estimatedMinutes: [8,15], difficulty: 2, theme: { id: "lat-mat-velvet", tablePrimaryHex: "#6B0F1A", tableSecondaryHex: "#340817",
    accentGlowHex: "#FFD600", cardBackAccentHex: "#FF4747", ambientParticle: "gold-dust", surfaceStyle: "royal-velvet" },
  settingsSchema: GameConfigSchema,
  recommendationsByPlayerCount: recommendations(getRecommendedConfig, s => text(
    (s.enableInquisitor ? "Có Phán Quan" : "Năm vai") + " · " + s.startingCoins + " xu · " + s.turnSeconds + " giây",
    (s.enableInquisitor ? "Inquisitor" : "Five roles") + " · " + s.startingCoins + " coins · " + s.turnSeconds + "s"))
};