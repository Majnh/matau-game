import { bi } from "../../kit";

export const copy = {
  guide: bi("Thứ tự 10 tay bài Poker", "10 poker hands ranked"),
  close: bi("Đóng", "Close"),
  now: bi("Đang có", "Current hand"),
  back: bi("Hủy", "Back"),
  raise: bi("Tố thêm", "Raise"),
  total: bi("Tổng pot", "Total pot"),
  mine: bi("Đến lượt bạn", "Your turn"),
  turn: bi("Lượt của", "To act"),
  hole: bi("2 lá tẩy", "2 hole cards"),
  best: bi("Chọn 5 lá mạnh nhất trong 7 lá. Có thể dùng 0, 1 hoặc 2 lá tẩy.",
    "Keep the best five of seven. Use zero, one or both hole cards."),
  streets: bi("Cược trước Flop, rồi cược sau mỗi lần mở bài chung.",
    "Bet before the flop, then again after each street."),
  result: bi("Giữ 5 lá viền vàng để có Thùng phá sảnh lớn.",
    "The five gold cards make a royal flush."),
};

export const ranks = [
  [bi("Thùng phá sảnh lớn", "Royal flush"), "S01 S13 S12 S11 S10"],
  [bi("Thùng phá sảnh", "Straight flush"), "H09 H08 H07 H06 H05"],
  [bi("Tứ quý", "Four of a kind"), "H08 S08 D08 C08 S02"],
  [bi("Cù lũ", "Full house"), "S12 C12 H12 H04 D04"],
  [bi("Thùng", "Flush"), "D01 D10 D08 D07 D03"],
  [bi("Sảnh", "Straight"), "C09 D08 S07 H06 D05"],
  [bi("Sám cô", "Three of a kind"), "C07 D07 H07 S06 H03"],
  [bi("Hai đôi", "Two pair"), "S13 H13 C05 D05 S02"],
  [bi("Một đôi", "One pair"), "S11 D11 S09 C05 H02"],
  [bi("Mậu thầu", "High card"), "C01 D11 S09 C05 H02"],
] as const;