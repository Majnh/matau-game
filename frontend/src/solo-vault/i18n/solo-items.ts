import type { BiText } from "./solo-i18n";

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
