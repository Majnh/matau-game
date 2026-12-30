export type SoloLocale = "vi" | "en";

export interface BiText {
  vi: string;
  en: string;
}

export const pickText = (t: BiText, lang: SoloLocale): string =>
  lang === "vi" ? t.vi : t.en;

export const HAND_COLORS = [
  "#efefef",
  "#95acff",
  "#65efaf",
  "#fae37e",
  "#ffc052",
  "#f87d75",
  "#caa0ef",
] as const;

export function getHandLevelColor(level: number): string {
  if (level <= 1) return HAND_COLORS[0];
  return HAND_COLORS[((Math.ceil(Math.abs(level) / 6) * 6 + level + 4) % 6) + 1] ?? "#efefef";
}

export const POKER_HAND_INFO: Record<string, { name: BiText; desc: BiText; planet: string }> = {
  "Flush Five": {
    name: { vi: "Flush Five (Ngũ Quý Đồng Chất)", en: "Flush Five" },
    desc: { vi: "5 lá bài cùng hạng và cùng chất.", en: "5 cards with the same rank and same suit." },
    planet: "Eris",
  },
  "Flush House": {
    name: { vi: "Flush House (Cù Lũ Đồng Chất)", en: "Flush House" },
    desc: { vi: "Bộ Ba và Một Đôi đều cùng một chất.", en: "A Three of a Kind and a Pair all sharing the same suit." },
    planet: "Ceres",
  },
  "Five of a Kind": {
    name: { vi: "Five of a Kind (Ngũ Quý)", en: "Five of a Kind" },
    desc: { vi: "5 lá bài có cùng một hạng.", en: "5 cards with the same rank." },
    planet: "Planet X",
  },
  "Straight Flush": {
    name: { vi: "Straight Flush (Thùng Phá Sảnh)", en: "Straight Flush" },
    desc: { vi: "5 lá liên tiếp theo thứ tự hạng và cùng một chất.", en: "5 cards in a row (consecutive ranks) with all cards sharing the same suit." },
    planet: "Neptune",
  },
  "Four of a Kind": {
    name: { vi: "Four of a Kind (Tứ Quý)", en: "Four of a Kind" },
    desc: { vi: "4 lá bài cùng hạng. Có thể đánh kèm 1 lá lẻ.", en: "4 cards with the same rank. They may be played with 1 other unscored card." },
    planet: "Mars",
  },
  "Full House": {
    name: { vi: "Full House (Cù Lũ)", en: "Full House" },
    desc: { vi: "Kết hợp Bộ Ba cùng hạng và Một Đôi cùng hạng khác.", en: "A Three of a Kind and a Pair." },
    planet: "Earth",
  },
  Flush: {
    name: { vi: "Flush (Thùng)", en: "Flush" },
    desc: { vi: "5 lá bài bất kỳ có cùng một chất.", en: "5 cards that share the same suit." },
    planet: "Jupiter",
  },
  Straight: {
    name: { vi: "Straight (Sảnh)", en: "Straight" },
    desc: { vi: "5 lá bài có hạng liên tiếp nhau.", en: "5 cards in a row (consecutive ranks)." },
    planet: "Saturn",
  },
  "Three of a Kind": {
    name: { vi: "Three of a Kind (Sám Cô)", en: "Three of a Kind" },
    desc: { vi: "3 lá bài có cùng một hạng.", en: "3 cards with the same rank." },
    planet: "Venus",
  },
  "Two Pair": {
    name: { vi: "Two Pair (Thú / Hai Đôi)", en: "Two Pair" },
    desc: { vi: "2 cặp đôi có hạng khác nhau.", en: "2 pairs of cards with different ranks." },
    planet: "Uranus",
  },
  Pair: {
    name: { vi: "Pair (Một Đôi)", en: "Pair" },
    desc: { vi: "2 lá bài có cùng một hạng.", en: "2 cards that share the same rank." },
    planet: "Mercury",
  },
  "High Card": {
    name: { vi: "High Card (Mậu Thầu)", en: "High Card" },
    desc: { vi: "Khi không tạo thành bộ nào, tính điểm 1 lá bài cao nhất.", en: "If the played hand is not any of the above hands, only the highest rank card scores." },
    planet: "Pluto",
  },
};

export const DECK_INFO: Record<string, { title: string; desc: BiText; unlock: BiText }> = {
  red: {
    title: "Red Deck",
    desc: { vi: "+1 lượt Bỏ bài (Discard) mỗi vòng", en: "+1 discard every round" },
    unlock: { vi: "Mở sẵn từ đầu", en: "Unlocked from start" },
  },
  blue: {
    title: "Blue Deck",
    desc: { vi: "+1 lượt Đánh bài (Hand) mỗi vòng", en: "+1 hand every round" },
    unlock: { vi: "Khám phá ít nhất 20 vật phẩm trong Bộ sưu tập", en: "Discover at least 20 items from your collection" },
  },
  yellow: {
    title: "Yellow Deck",
    desc: { vi: "Khởi đầu thêm +$10", en: "Start with extra $10" },
    unlock: { vi: "Khám phá ít nhất 50 vật phẩm trong Bộ sưu tập", en: "Discover at least 50 items from your collection" },
  },
  green: {
    title: "Green Deck",
    desc: { vi: "Cuối vòng: +$2/Hand dư, +$1/Discard dư. Không nhận Tiền Lãi", en: "End of round: $2 per remaining Hand, $1 per remaining Discard. Earn no Interest" },
    unlock: { vi: "Khám phá ít nhất 75 vật phẩm trong Bộ sưu tập", en: "Discover at least 75 items from your collection" },
  },
  black: {
    title: "Black Deck",
    desc: { vi: "+1 ô Joker, -1 lượt Đánh bài mỗi vòng", en: "+1 Joker slot, -1 hand every round" },
    unlock: { vi: "Khám phá ít nhất 100 vật phẩm trong Bộ sưu tập", en: "Discover at least 100 items from your collection" },
  },
  magic: {
    title: "Magic Deck",
    desc: { vi: "Khởi đầu có Voucher Crystal Ball và 2 lá The Fool", en: "Start run with Crystal Ball voucher and 2 copies of The Fool" },
    unlock: { vi: "Thắng 1 ván bằng Red Deck ở bất kỳ độ khó nào", en: "Win a run with Red Deck on any Stake" },
  },
  nebula: {
    title: "Nebula Deck",
    desc: { vi: "Khởi đầu có Voucher Telescope, -1 ô Consumable", en: "Start run with Telescope voucher, -1 consumable slot" },
    unlock: { vi: "Thắng 1 ván bằng Blue Deck ở bất kỳ độ khó nào", en: "Win a run with Blue Deck on any Stake" },
  },
  ghost: {
    title: "Ghost Deck",
    desc: { vi: "Thẻ Spectral xuất hiện trong Shop, khởi đầu có lá Hex", en: "Spectral cards may appear in the shop, start with a Hex card" },
    unlock: { vi: "Thắng 1 ván bằng Yellow Deck ở bất kỳ độ khó nào", en: "Win a run with Yellow Deck on any Stake" },
  },
  abandoned: {
    title: "Abandoned Deck",
    desc: { vi: "Khởi đầu không có lá Hình (J, Q, K) trong bộ bài", en: "Start run with no Face Cards in your deck" },
    unlock: { vi: "Thắng 1 ván bằng Green Deck ở bất kỳ độ khó nào", en: "Win a run with Green Deck on any Stake" },
  },
  checkered: {
    title: "Checkered Deck",
    desc: { vi: "Bộ bài gồm 26 lá Bích (♠) và 26 lá Cơ (♥)", en: "Start run with 26 Spades and 26 Hearts in deck" },
    unlock: { vi: "Thắng 1 ván bằng Black Deck ở bất kỳ độ khó nào", en: "Win a run with Black Deck on any Stake" },
  },
  zodiac: {
    title: "Zodiac Deck",
    desc: { vi: "Khởi đầu có Tarot Merchant, Planet Merchant và Overstock", en: "Start run with Tarot Merchant, Planet Merchant, and Overstock" },
    unlock: { vi: "Thắng 1 ván ở độ khó Red Stake trở lên", en: "Win a run with any deck on Red Stake or harder" },
  },
  painted: {
    title: "Painted Deck",
    desc: { vi: "+2 lá cầm trên tay, -1 ô Joker", en: "+2 hand size, -1 Joker slot" },
    unlock: { vi: "Thắng 1 ván ở độ khó Green Stake trở lên", en: "Win a run with any deck on Green Stake or harder" },
  },
  anaglyph: {
    title: "Anaglyph Deck",
    desc: { vi: "Mỗi khi hạ Boss Blind, nhận 1 Double Tag", en: "After defeating each Boss Blind, gain a Double Tag" },
    unlock: { vi: "Thắng 1 ván ở độ khó Black Stake trở lên", en: "Win a run with any deck on Black Stake or harder" },
  },
  plasma: {
    title: "Plasma Deck",
    desc: { vi: "Cân bằng Chips và Mult khi tính điểm tay bài. X2 mốc điểm Blind", en: "Balance Chips and Mult when calculating score. X2 base Blind size" },
    unlock: { vi: "Thắng 1 ván ở độ khó Blue Stake trở lên", en: "Win a run with any deck on Blue Stake or harder" },
  },
  erratic: {
    title: "Erratic Deck",
    desc: { vi: "Toàn bộ Hạng và Chất của 52 lá được xáo ngẫu nhiên", en: "All Ranks and Suits in deck are randomized" },
    unlock: { vi: "Thắng 1 ván ở độ khó Orange Stake trở lên", en: "Win a run with any deck on Orange Stake or harder" },
  },
};

export const STAKE_INFO: Record<string, { title: string; desc: BiText }> = {
  white: { title: "White Stake", desc: { vi: "Độ khó cơ bản", en: "Base Difficulty" } },
  red: { title: "Red Stake", desc: { vi: "Small Blind không thưởng tiền", en: "Small Blind gives no reward money" } },
  green: { title: "Green Stake", desc: { vi: "Mốc điểm yêu cầu tăng nhanh hơn mỗi Ante", en: "Required score scales faster for each Ante" } },
  black: { title: "Black Stake", desc: { vi: "Shop có thể bán Joker Eternal (Không thể bán/hủy)", en: "Shop can have Eternal Jokers (Can't be sold or destroyed)" } },
  blue: { title: "Blue Stake", desc: { vi: "-1 lượt Bỏ bài (Discard)", en: "-1 Discard" } },
  purple: { title: "Purple Stake", desc: { vi: "Mốc điểm yêu cầu tăng rất mạnh mỗi Ante", en: "Required score scales even faster for each Ante" } },
  orange: { title: "Orange Stake", desc: { vi: "Shop có Joker Perishable (Vô hiệu sau 5 vòng)", en: "Shop can have Perishable Jokers (Debuffed after 5 Rounds)" } },
  gold: { title: "Gold Stake", desc: { vi: "Shop có Joker Rental (Giá $1, trừ $3 cuối mỗi vòng)", en: "Shop can have Rental Jokers (Costs $3 per round)" } },
};

export const BOSS_DESCRIPTIONS: Record<string, BiText> = {
  small_blind: { vi: "Không có hiệu ứng đặc biệt", en: "No special effects" },
  big_blind: { vi: "Không có hiệu ứng đặc biệt", en: "No special effects" },
  hook: { vi: "Tự bỏ ngẫu nhiên 2 lá trên tay mỗi khi đánh bài", en: "Discards 2 random cards per hand played" },
  ox: { vi: "Đánh tay bài hay dùng nhất sẽ đưa tiền về $0", en: "Playing your most played hand sets money to $0" },
  house: { vi: "Tay bài đầu tiên rút úp mặt", en: "First hand is drawn face down" },
  wall: { vi: "Blind khổng lồ (4X mốc điểm)", en: "Extra large blind (4X base)" },
  wheel: { vi: "Tỷ lệ 1/7 lá bài rút ra bị úp mặt", en: "1 in 7 cards get drawn face down" },
  arm: { vi: "Giảm 1 Level của tay bài Poker vừa đánh", en: "Decrease level of played poker hand" },
  club: { vi: "Mọi lá bài Chuồn (♣) bị vô hiệu (Debuffed)", en: "All Club cards are debuffed" },
  fish: { vi: "Các lá rút thêm sau khi đánh đều bị úp mặt", en: "Cards drawn face down after each hand played" },
  psychic: { vi: "Bắt buộc đánh đủ 5 lá bài", en: "Must play 5 cards" },
  goad: { vi: "Mọi lá bài Bích (♠) bị vô hiệu (Debuffed)", en: "All Spade cards are debuffed" },
  water: { vi: "Bắt đầu vòng với 0 lượt Bỏ bài", en: "Start with 0 discards" },
  window: { vi: "Mọi lá bài Rô (♦) bị vô hiệu (Debuffed)", en: "All Diamond cards are debuffed" },
  manacle: { vi: "-1 số lá cầm trên tay", en: "-1 Hand Size" },
  eye: { vi: "Cấm lặp lại loại tay bài Poker trong vòng này", en: "No repeat hand types this round" },
  mouth: { vi: "Chỉ được đánh duy nhất 1 loại tay bài cả vòng", en: "Play only 1 hand type this round" },
  plant: { vi: "Mọi lá bài Hình (J, Q, K) bị vô hiệu", en: "All face cards are debuffed" },
  serpent: { vi: "Sau khi Đánh hoặc Bỏ bài luôn rút đúng 3 lá", en: "After Play or Discard, always draw 3 cards" },
  pillar: { vi: "Các lá đã đánh ở Ante này bị vô hiệu (Debuffed)", en: "Cards played previously this Ante are debuffed" },
  needle: { vi: "Chỉ có duy nhất 1 lượt Đánh bài", en: "Play only 1 hand" },
  head: { vi: "Mọi lá bài Cơ (♥) bị vô hiệu (Debuffed)", en: "All Heart cards are debuffed" },
  tooth: { vi: "Mất $1 cho mỗi lá bài đánh ra", en: "Lose $1 per card played" },
  flint: { vi: "Chia đôi Chips và Mult gốc của tay bài", en: "Base Chips and Mult are halved" },
  mark: { vi: "Mọi lá bài Hình rút ra bị úp mặt", en: "All face cards are drawn face down" },
  amber_acorn: { vi: "Úp mặt và tráo vị trí toàn bộ thẻ Joker", en: "Flips and shuffles all Joker cards" },
  verdant_leaf: { vi: "Vô hiệu mọi lá bài cho tới khi bán 1 Joker", en: "All cards debuffed until 1 Joker sold" },
  violet_vessel: { vi: "Siêu Boss khổng lồ (6X mốc điểm)", en: "Very large blind (6X base)" },
  crimson_heart: { vi: "Vô hiệu ngẫu nhiên 1 Joker mỗi tay bài", en: "One random Joker disabled every hand" },
  cerulean_bell: { vi: "Luôn ép chọn bắt buộc 1 lá bài trên tay", en: "Forces 1 card to always be selected" },
};

export * from "./solo-items";
