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

export const TAROT_INFO: Record<string, { numeral: string; desc: BiText; minTargets: number; maxTargets: number }> = {
  "The Fool": { numeral: "0", minTargets: 0, maxTargets: 0, desc: { vi: "Tạo lại lá Tarot hoặc Planet vừa dùng gần nhất", en: "Creates the last Tarot or Planet card used during this run" } },
  "The Magician": { numeral: "I", minTargets: 1, maxTargets: 2, desc: { vi: "Cường hóa tối đa 2 lá đang chọn thành Lucky Card", en: "Enhances up to 2 selected cards to Lucky Cards" } },
  "The High Priestess": { numeral: "II", minTargets: 0, maxTargets: 0, desc: { vi: "Sinh tối đa 2 lá Planet ngẫu nhiên (Cần chỗ trống)", en: "Creates up to 2 random Planet cards (Must have room)" } },
  "The Empress": { numeral: "III", minTargets: 1, maxTargets: 2, desc: { vi: "Cường hóa tối đa 2 lá đang chọn thành Mult Card (+4 Mult)", en: "Enhances up to 2 selected cards to Mult Cards" } },
  "The Emperor": { numeral: "IV", minTargets: 0, maxTargets: 0, desc: { vi: "Sinh tối đa 2 lá Tarot ngẫu nhiên (Cần chỗ trống)", en: "Creates up to 2 random Tarot cards (Must have room)" } },
  "The Hierophant": { numeral: "V", minTargets: 1, maxTargets: 2, desc: { vi: "Cường hóa tối đa 2 lá đang chọn thành Bonus Card (+30 Chips)", en: "Enhances up to 2 selected cards to Bonus Cards" } },
  "The Lovers": { numeral: "VI", minTargets: 1, maxTargets: 1, desc: { vi: "Cường hóa 1 lá đang chọn thành Wild Card (Đủ 4 chất)", en: "Enhances 1 selected card into a Wild Card" } },
  "The Chariot": { numeral: "VII", minTargets: 1, maxTargets: 1, desc: { vi: "Cường hóa 1 lá đang chọn thành Steel Card (X1.5 Mult trên tay)", en: "Enhances 1 selected card into a Steel Card" } },
  Justice: { numeral: "VIII", minTargets: 1, maxTargets: 1, desc: { vi: "Cường hóa 1 lá đang chọn thành Glass Card (X2 Mult, 1/4 vỡ)", en: "Enhances 1 selected card into a Glass Card" } },
  "The Hermit": { numeral: "IX", minTargets: 0, maxTargets: 0, desc: { vi: "Nhân đôi số tiền hiện có (Tối đa +$20)", en: "Doubles money (Max of $20)" } },
  "The Wheel of Fortune": { numeral: "X", minTargets: 0, maxTargets: 0, desc: { vi: "1/4 cơ hội phủ Foil, Holo hoặc Polychrome lên 1 Joker", en: "1 in 4 chance to add Foil, Holographic, or Polychrome to a random Joker" } },
  Strength: { numeral: "XI", minTargets: 1, maxTargets: 2, desc: { vi: "Tăng 1 bậc hạng cho tối đa 2 lá đang chọn", en: "Increases rank of up to 2 selected cards by 1" } },
  "The Hanged Man": { numeral: "XII", minTargets: 1, maxTargets: 2, desc: { vi: "Phá hủy vĩnh viễn tối đa 2 lá đang chọn", en: "Destroys up to 2 selected cards" } },
  Death: { numeral: "XIII", minTargets: 2, maxTargets: 2, desc: { vi: "Chọn 2 lá, biến lá BÊN TRÁI thành bản sao của lá BÊN PHẢI", en: "Select 2 cards, convert the left card into the right card" } },
  Temperance: { numeral: "XIV", minTargets: 0, maxTargets: 0, desc: { vi: "Nhận tổng giá bán của mọi Joker đang có (Tối đa $50)", en: "Gives the total sell value of all current Jokers (Max of $50)" } },
  "The Devil": { numeral: "XV", minTargets: 1, maxTargets: 1, desc: { vi: "Cường hóa 1 lá đang chọn thành Gold Card (+$3 cuối vòng)", en: "Enhances 1 selected card into a Gold Card" } },
  "The Tower": { numeral: "XVI", minTargets: 1, maxTargets: 1, desc: { vi: "Cường hóa 1 lá đang chọn thành Stone Card (+50 Chips)", en: "Enhances 1 selected card into a Stone Card" } },
  "The Star": { numeral: "XVII", minTargets: 1, maxTargets: 3, desc: { vi: "Đổi tối đa 3 lá đang chọn sang chất Rô (♦)", en: "Converts up to 3 selected cards to Diamonds" } },
  "The Moon": { numeral: "XVIII", minTargets: 1, maxTargets: 3, desc: { vi: "Đổi tối đa 3 lá đang chọn sang chất Chuồn (♣)", en: "Converts up to 3 selected cards to Clubs" } },
  "The Sun": { numeral: "XIX", minTargets: 1, maxTargets: 3, desc: { vi: "Đổi tối đa 3 lá đang chọn sang chất Cơ (♥)", en: "Converts up to 3 selected cards to Hearts" } },
  Judgement: { numeral: "XX", minTargets: 0, maxTargets: 0, desc: { vi: "Sinh 1 thẻ Joker ngẫu nhiên (Cần ô Joker trống)", en: "Creates a random Joker card (Must have room)" } },
  "The World": { numeral: "XXI", minTargets: 1, maxTargets: 3, desc: { vi: "Đổi tối đa 3 lá đang chọn sang chất Bích (♠)", en: "Converts up to 3 selected cards to Spades" } },
};

export const SPECTRAL_INFO: Record<string, { desc: BiText; minTargets: number; maxTargets: number }> = {
  Familiar: { minTargets: 0, maxTargets: 0, desc: { vi: "Hủy 1 lá ngẫu nhiên trên tay, thêm 3 lá Hình Cường hóa", en: "Destroy 1 random card in hand, add 3 random Enhanced face cards" } },
  Grim: { minTargets: 0, maxTargets: 0, desc: { vi: "Hủy 1 lá ngẫu nhiên trên tay, thêm 2 lá Át Cường hóa", en: "Destroy 1 random card in hand, add 2 random Enhanced Aces" } },
  Incantation: { minTargets: 0, maxTargets: 0, desc: { vi: "Hủy 1 lá ngẫu nhiên trên tay, thêm 4 lá Số Cường hóa", en: "Destroy 1 random card in hand, add 4 random Enhanced numbered cards" } },
  Talisman: { minTargets: 1, maxTargets: 1, desc: { vi: "Đóng dấu Gold Seal (+$3 khi ghi điểm) vào 1 lá đang chọn", en: "Add a Gold Seal to 1 selected card in your hand" } },
  Aura: { minTargets: 1, maxTargets: 1, desc: { vi: "Phủ Foil, Holographic hoặc Polychrome lên 1 lá đang chọn", en: "Add Foil, Holographic, or Polychrome effect to 1 selected card in hand" } },
  Wraith: { minTargets: 0, maxTargets: 0, desc: { vi: "Sinh 1 Rare Joker ngẫu nhiên, đưa tiền về $0", en: "Creates a random Rare Joker, sets money to $0" } },
  Sigil: { minTargets: 0, maxTargets: 0, desc: { vi: "Biến mọi lá trên tay thành cùng 1 chất ngẫu nhiên", en: "Converts all cards in hand to a single random suit" } },
  Ouija: { minTargets: 0, maxTargets: 0, desc: { vi: "Biến mọi lá trên tay thành cùng 1 hạng ngẫu nhiên, -1 cỡ tay bài", en: "Converts all cards in hand to a single random rank, -1 hand size" } },
  Ectoplasm: { minTargets: 0, maxTargets: 0, desc: { vi: "Phủ Negative (+1 ô Joker) cho 1 Joker, giảm cỡ tay bài", en: "Add Negative to a random Joker, -1 hand size" } },
  Immolate: { minTargets: 0, maxTargets: 0, desc: { vi: "Hủy 5 lá ngẫu nhiên trên tay, nhận ngay $20", en: "Destroys 5 random cards in hand, gain $20" } },
  Ankh: { minTargets: 0, maxTargets: 0, desc: { vi: "Nhân bản 1 Joker ngẫu nhiên và hủy các Joker không Eternal khác", en: "Create a copy of a random Joker, destroy all other Jokers" } },
  "Deja Vu": { minTargets: 1, maxTargets: 1, desc: { vi: "Đóng dấu Red Seal (Kích nổ 2 lần) vào 1 lá đang chọn", en: "Add a Red Seal to 1 selected card in your hand" } },
  Hex: { minTargets: 0, maxTargets: 0, desc: { vi: "Phủ Polychrome (X1.5) lên 1 Joker và hủy các Joker khác", en: "Add Polychrome to a random Joker, destroy all other Jokers" } },
  Trance: { minTargets: 1, maxTargets: 1, desc: { vi: "Đóng dấu Blue Seal (Sinh Planet cuối vòng) vào 1 lá đang chọn", en: "Add a Blue Seal to 1 selected card in your hand" } },
  Medium: { minTargets: 1, maxTargets: 1, desc: { vi: "Đóng dấu Purple Seal (Bỏ bài sinh Tarot) vào 1 lá đang chọn", en: "Add a Purple Seal to 1 selected card in your hand" } },
  Cryptid: { minTargets: 1, maxTargets: 1, desc: { vi: "Tạo 2 bản sao vĩnh viễn của 1 lá bài đang chọn trên tay", en: "Create 2 copies of 1 selected card in your hand" } },
  "The Soul": { minTargets: 0, maxTargets: 0, desc: { vi: "Triệu hồi 1 Legendary Joker huyền thoại! (Cần chỗ trống)", en: "Creates a Legendary Joker (Must have room)" } },
  "Black Hole": { minTargets: 0, maxTargets: 0, desc: { vi: "Tăng +1 Level cho TẤT CẢ mọi tay bài Poker", en: "Upgrade every poker hand by 1 level" } },
};

export const PLANET_HAND_MAP: Record<string, { hand: string; chips: number; mult: number }> = {
  Eris: { hand: "Flush Five", chips: 50, mult: 3 },
  Ceres: { hand: "Flush House", chips: 40, mult: 4 },
  "Planet X": { hand: "Five of a Kind", chips: 35, mult: 3 },
  Neptune: { hand: "Straight Flush", chips: 40, mult: 4 },
  Mars: { hand: "Four of a Kind", chips: 30, mult: 3 },
  Earth: { hand: "Full House", chips: 25, mult: 2 },
  Jupiter: { hand: "Flush", chips: 15, mult: 2 },
  Saturn: { hand: "Straight", chips: 30, mult: 3 },
  Venus: { hand: "Three of a Kind", chips: 20, mult: 2 },
  Uranus: { hand: "Two Pair", chips: 20, mult: 1 },
  Mercury: { hand: "Pair", chips: 15, mult: 1 },
  Pluto: { hand: "High Card", chips: 10, mult: 1 },
};

export const VOUCHER_DESCRIPTIONS: Record<string, BiText> = {
  Overstock: { vi: "+1 ô thẻ bày bán trong Shop", en: "+1 card slot available in shop" },
  "Overstock Plus": { vi: "Thêm +1 ô thẻ bày bán trong Shop", en: "+1 additional card slot available in shop" },
  "Clearance Sale": { vi: "Giảm giá 25% mọi thẻ và gói bài trong Shop", en: "All cards and packs in shop are 25% off" },
  Liquidation: { vi: "Giảm giá 50% mọi thẻ và gói bài trong Shop", en: "All cards and packs in shop are 50% off" },
  Hone: { vi: "Thẻ Foil, Holo, Polychrome xuất hiện gấp 2X", en: "Foil, Holographic, and Polychrome cards appear 2X more often" },
  "Glow Up": { vi: "Thẻ Foil, Holo, Polychrome xuất hiện gấp 4X", en: "Foil, Holographic, and Polychrome cards appear 4X more often" },
  "Reroll Surplus": { vi: "Reroll trong Shop rẻ hơn $2", en: "Rerolls cost $2 less" },
  "Reroll Glut": { vi: "Reroll trong Shop rẻ thêm $2 nữa", en: "Rerolls cost an additional $2 less" },
  "Crystal Ball": { vi: "+1 ô chứa Consumable", en: "+1 consumable slot" },
  "Omen Globe": { vi: "Thẻ Spectral có thể xuất hiện trong Arcana Pack", en: "Spectral cards may appear in any of the Arcana Packs" },
  Telescope: { vi: "Celestial Pack luôn có hành tinh của tay bài đánh nhiều nhất", en: "Celestial Packs always contain the Planet for your most played hand" },
  Observatory: { vi: "Thẻ Planet giữ trên khay cho X1.5 Mult khi đánh đúng tay bài đó", en: "Planet cards in your consumable area give X1.5 Mult for their specified hand" },
  Grabber: { vi: "Vĩnh viễn +1 lượt Đánh bài mỗi vòng", en: "Permanently gain +1 hand per round" },
  "Nacho Tong": { vi: "Vĩnh viễn thêm +1 lượt Đánh bài mỗi vòng", en: "Permanently gain an additional +1 hand per round" },
  Wasteful: { vi: "Vĩnh viễn +1 lượt Bỏ bài mỗi vòng", en: "Permanently gain +1 discard each round" },
  Recyclomancy: { vi: "Vĩnh viễn thêm +1 lượt Bỏ bài mỗi vòng", en: "Permanently gain an additional +1 discard each round" },
  "Tarot Merchant": { vi: "Thẻ Tarot xuất hiện gấp 2X trong Shop", en: "Tarot cards appear 2X more frequently in the shop" },
  "Tarot Tycoon": { vi: "Thẻ Tarot xuất hiện gấp 4X trong Shop", en: "Tarot cards appear 4X more frequently in the shop" },
  "Planet Merchant": { vi: "Thẻ Planet xuất hiện gấp 2X trong Shop", en: "Planet cards appear 2X more frequently in the shop" },
  "Planet Tycoon": { vi: "Thẻ Planet xuất hiện gấp 4X trong Shop", en: "Planet cards appear 4X more frequently in the shop" },
  "Seed Money": { vi: "Nâng trần Tiền Lãi mỗi vòng lên $10", en: "Raise the cap on interest earned in each round to $10" },
  "Money Tree": { vi: "Nâng trần Tiền Lãi mỗi vòng lên $20", en: "Raise the cap on interest earned in each round to $20" },
  Blank: { vi: "Không có tác dụng gì...?", en: "Does nothing?" },
  Antimatter: { vi: "+1 ô chứa Joker!", en: "+1 Joker Slot" },
  "Magic Trick": { vi: "Có thể mua lá bài Tây thường trong Shop", en: "Playing cards can be purchased from the shop" },
  Illusion: { vi: "Bài Tây trong Shop có thể kèm Cường hóa / Edition", en: "Playing cards in shop may have an Enhancement or Edition" },
  Hieroglyph: { vi: "-1 Ante, -1 lượt Đánh bài mỗi vòng", en: "-1 Ante, -1 hand each round" },
  Petroglyph: { vi: "-1 Ante, -1 lượt Bỏ bài mỗi vòng", en: "-1 Ante, -1 discard each round" },
  "Director's Cut": { vi: "Đổi Boss Blind 1 lần mỗi Ante ($10/lần)", en: "Reroll Boss Blind 1 time per Ante, $10 per roll" },
  Retcon: { vi: "Đổi Boss Blind không giới hạn số lần ($10/lần)", en: "Reroll Boss Blind unlimited times, $10 per roll" },
  "Paint Brush": { vi: "+1 cỡ bài cầm trên tay", en: "+1 hand size" },
  Palette: { vi: "Thêm +1 cỡ bài cầm trên tay", en: "+1 hand size" },
};

export const TAG_DESCRIPTIONS: Record<string, BiText> = {
  Uncommon: { vi: "Shop kế tiếp có 1 Uncommon Joker miễn phí", en: "Shop has a free Uncommon Joker" },
  Rare: { vi: "Shop kế tiếp có 1 Rare Joker miễn phí", en: "Shop has a free Rare Joker" },
  Negative: { vi: "Joker thường kế tiếp trong Shop miễn phí & thành Negative", en: "Next base edition shop Joker is free and becomes Negative" },
  Foil: { vi: "Joker thường kế tiếp trong Shop miễn phí & thành Foil", en: "Next base edition shop Joker is free and becomes Foil" },
  Holographic: { vi: "Joker thường kế tiếp trong Shop miễn phí & thành Holographic", en: "Next base edition shop Joker is free and becomes Holographic" },
  Polychrome: { vi: "Joker thường kế tiếp trong Shop miễn phí & thành Polychrome", en: "Next base edition shop Joker is free and becomes Polychrome" },
  Investment: { vi: "Nhận +$25 sau khi hạ Boss Blind", en: "After defeating the Boss Blind, gain $25" },
  Voucher: { vi: "Thêm 1 Voucher vào Shop kế tiếp", en: "Adds one Voucher to the next shop" },
  Boss: { vi: "Đổi ngay Boss Blind hiện tại", en: "Rerolls the Boss Blind" },
  Standard: { vi: "Mở ngay 1 gói Mega Standard Pack miễn phí", en: "Gives a free Mega Standard Pack" },
  Charm: { vi: "Mở ngay 1 gói Mega Arcana Pack miễn phí", en: "Gives a free Mega Arcana Pack" },
  Meteor: { vi: "Mở ngay 1 gói Mega Celestial Pack miễn phí", en: "Gives a free Mega Celestial Pack" },
  Buffoon: { vi: "Mở ngay 1 gói Mega Buffoon Pack miễn phí", en: "Gives a free Mega Buffoon Pack" },
  Handy: { vi: "Nhận $1 cho mỗi tay bài đã đánh trong Run này", en: "Gives $1 per played hand this run" },
  Garbage: { vi: "Nhận $1 cho mỗi lượt Discard chưa dùng trong Run này", en: "Gives $1 per unused discard this run" },
  Ethereal: { vi: "Mở ngay 1 gói Spectral Pack miễn phí", en: "Gives a free Spectral Pack" },
  Coupon: { vi: "Toàn bộ thẻ và gói bài đầu tiên ở Shop tới đều $0", en: "Initial cards and booster packs in next shop are free" },
  Double: { vi: "Nhân đôi Tag kế tiếp bạn nhận (Trừ Double Tag)", en: "Gives a copy of the next selected Tag (Double Tag excluded)" },
  Juggle: { vi: "+3 lá cầm trên tay ở vòng kế tiếp", en: "+3 hand size next round" },
  D6: { vi: "Giá Reroll ở Shop kế tiếp bắt đầu từ $0", en: "Rerolls in next shop start at $0" },
  "Top-up": { vi: "Tạo tối đa 2 Common Joker ngay lập tức (Cần ô trống)", en: "Create up to 2 Common Jokers (Must have room)" },
  Speed: { vi: "Nhận $5 cho mỗi Blind đã bỏ qua trong Run này", en: "Gives $5 per skipped Blind this run" },
  Orbital: { vi: "Nâng +3 Level cho một tay bài Poker ngẫu nhiên", en: "Upgrade a random poker hand by 3 levels" },
  Economy: { vi: "Nhân đôi tiền hiện có (Tối đa +$40)", en: "Doubles your money (Max of $40)" },
};

export const JIMBO_TUTORIAL_STEPS: { phase?: string; text: BiText }[] = [
  {
    text: {
      vi: "Chào đằng ấy! Tên ta là Jimbo. Mục tiêu của bạn là ghi đủ Chips để đánh bại các Blind của nhà cái!",
      en: "Hello there! My name is Jimbo. Your goal is to earn Chips to defeat the enemy Blinds!",
    },
  },
  {
    text: {
      vi: "Hãy bấm nút 'Select' ở cột Small Blind để bắt đầu ván bài đầu tiên, hoặc 'Skip Blind' để lấy thưởng Tag!",
      en: "Press 'Select' on the Small Blind to start the round, or 'Skip Blind' to claim a bonus Tag!",
    },
  },
  {
    text: {
      vi: "Chọn từ 1 tới 5 lá bài tạo thành tay bài Poker (xem bảng Run Info màu đỏ bên trái!), rồi bấm 'Play Hand' hoặc 'Discard'!",
      en: "Select up to 5 cards to form a Poker Hand (check the red Run Info button!), then press 'Play Hand' or 'Discard'!",
    },
  },
  {
    text: {
      vi: "Trong SHOP sau mỗi vòng: mua thẻ Joker (nhớ kéo +Mult sang TRÁI, X-Mult sang PHẢI!), thẻ Planet và xé gói Booster Pack nhé!",
      en: "In the SHOP: buy Jokers (drag +Mult LEFT and X-Mult RIGHT!), Planets, Vouchers, and rip Booster Packs to break the game!",
    },
  },
];

export const JIMBO_QUIPS = {
  loss: [
    { vi: "Ối chà, bạn cũng đang cược láo đấy à?", en: "Oh no, were you bluffing too?" },
    { vi: "Có lẽ bộ bài Go Fish hợp với bạn hơn chăng?", en: "Maybe Go Fish is more our speed..." },
    { vi: "Đừng buồn, nhà cái lúc nào chẳng thắng... trừ khi bạn xếp lại Joker!", en: "Looks like the joke's on us! Try reordering your Jokers next run!" },
  ],
  win: [
    { vi: "Đỉnh nóc kịch trần! Bạn đã phá đảo Ante 8! Muốn thử sức Endless Mode không?", en: "Aces high! You crushed Ante 8! Ready to push into Endless Mode?" },
    { vi: "Bạn chia bài khét đấy! Thử chinh phục Stake cao hơn hoặc Endless xem!", en: "You dealt with that pretty well! Push Endless Mode or try a higher Stake!" },
  ],
};
