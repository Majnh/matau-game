import { text } from "../../../contracts/game-config";
import { pointGame } from "../../table-config";

export function getRecommendedConfig(n: number) {
  return { buyIn: 100, unit: 1, turnSeconds: n >= 6 ? 15 : 25, ante: false };
}

export const manifest = pointGame(
  "poker",
  text("Poker (Texas Hold’em)", "Poker (Texas Hold’em)"),
  8,
  ["#134b88", "#081c42", "#7bdeff", "#387bf2"],
  [
    text("Texas Hold’em: Ghép bộ 5 lá mạnh nhất từ 2 lá tẩy trên tay + 5 lá chung trên bàn.", "Texas Hold’em: Build your best 5-card hand from 2 hole cards + 5 board cards."),
    text("Mù nhỏ 1, mù lớn 2. Tới lượt chọn Xem / Theo, Tố thêm chip hoặc Bỏ bài.", "Small blind 1, big blind 2. Check/Call, Raise chips, or Fold."),
    text("Chia 3 vòng bài chung: Flop (3 lá) → Turn (+1 lá) → River (+1 lá) rồi Đấu bài (Showdown).", "3 board streets: Flop (3) → Turn (+1) → River (+1), then Showdown."),
    text("Người ít tiền All-in ăn Pot Chính theo mức đã góp; phần dư tách riêng thành Pot Phụ.", "Short-stack All-ins contest the Main Pot; deeper bets form separate Side Pots."),
    text("Thứ tự độ mạnh: Mậu thầu < Một đôi < Hai đôi < Sám cô < Sảnh < Thùng < Cù lũ < Tứ quý < Thùng phá sảnh.", "Hand ranks: High card < Pair < Two pair < Trips < Straight < Flush < Full house < Quads < Straight flush."),
  ],
  "ante",
  text("Góp trước 1 chip (Ante)", "1-chip Ante"),
  getRecommendedConfig
);
export const GameConfigSchema = manifest.settingsSchema;
