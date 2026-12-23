import type { GameManifest, GameSettingField } from "../../../contracts";
import { recommendations, text, seconds } from "../../../contracts/game-config";

export const GameConfigSchema: GameSettingField[] = [
  { key: "deckMode", type: "select", defaultValue: "tactical",
    label: text("Bộ bài", "Deck"), description: text("Chia mười lá mỗi người và mở bốn hàng.", "Deal ten each and open four rows."),
    options: [{ value: "tactical", label: text("Vừa khít · 10×N + 4", "Tight · 10×N + 4") },
      { value: "classic", label: text("Cổ điển · 104", "Classic · 104") }] },
  { key: "penaltyLimit", type: "number", min: 34, max: 66, step: 16, defaultValue: 50,
    label: text("Mốc phạt", "Penalty limit"), description: text("Xét cuối mỗi đợt mười lượt.", "Checked after each ten-turn deal.") },
  { key: "turnSeconds", type: "select", options: [15,20,25,30,35,40].map(seconds), defaultValue: 20,
    label: text("Giờ chọn bài", "Pick timer"), description: text("Cùng chọn bí mật.", "Pick secretly in parallel.") }
];

export function getRecommendedConfig(n: number) {
  return { deckMode: n <= 6 ? "tactical" : "classic", penaltyLimit: n <= 4 ? 50 : 66, turnSeconds: 20 };
}

export const manifest: GameManifest = {
  slug: "xep-so", family: "simultaneous-card", title: text("Xếp Số Né Phạt", "Ember Rows"),
  tagline: text("Lách vào khe số, né ô thứ sáu.", "Slip into a gap and dodge the sixth slot."),
  cardGuide: {
    "55": { name: text("Lửa lớn", "Blaze"), effect: text("Riêng 55 bị 7 phạt.", "55 alone costs 7.") },
    double: { name: text("Số kép", "Doubles"), effect: text("Các số kép khác chịu 5 phạt.", "Other repeated digits cost 5.") },
    ten: { name: text("Tròn chục", "Tens"), effect: text("Bội số 10 chịu 3 phạt.", "Multiples of ten cost 3.") },
    five: { name: text("Đuôi 5", "Ending in five"), effect: text("Đuôi 5 trừ 55 chịu 2 phạt.", "Ending in 5 except 55 costs 2.") },
    base: { name: text("Số thường", "Plain number"), effect: text("Các số còn lại chịu 1 phạt.", "All other numbers cost 1.") }
  },
  quickRules: [
    text("Chọn kín rồi lật cùng lúc. Số nhỏ đi trước vào đuôi thấp hơn gần nhất.", "Reveal together. Place ascending cards after their closest lower end."),
    text("Thấp hơn mọi đuôi thì chọn hàng nhận phạt. Ô thứ sáu gom năm lá.", "Below every end? Choose a row to take. Sixth takes all five."),
    text("Mỗi đợt có một lần dập lửa, giảm tối đa 3 phạt khi gom hàng.", "Once per deal, cool a captured row by up to 3 points.")
  ],
  minPlayers: 3, maxPlayers: 8, estimatedMinutes: [10,18], difficulty: 1, theme: { id: "xep-so-emerald", tablePrimaryHex: "#0F4C3A", tableSecondaryHex: "#063429",
    accentGlowHex: "#FF6B00", cardBackAccentHex: "#10B981", ambientParticle: "sparks", surfaceStyle: "arcane-felt" },
  settingsSchema: GameConfigSchema,
  recommendationsByPlayerCount: recommendations(getRecommendedConfig, (s,n) => {
    const size = s.deckMode === "classic" ? 104 : n * 10 + 4;
    return text(size + " lá · mốc " + s.penaltyLimit, size + " cards · limit " + s.penaltyLimit);
  })
};