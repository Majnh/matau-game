import { bi } from "../../kit";

export const goal = bi("Gần 21 nhất — Đấu Nhà Cái", "Closest to 21 — Beat the Dealer");

export const copy = {
  dealerRole: bi("♛ CÁI", "♛ DEALER"),
  dealerBanner: bi("♛ Nhà Cái", "♛ Dealer"),
  stock: bi("Nọc còn", "Deck"),
  cards: bi("lá", "cards"),
  unit: bi("Mức cược", "Unit"),
  bonusOn: bi("Thưởng ×2/×3", "×2/×3 Bonus"),
  phasePlayers: bi("Nhà Con rút bài (Cần ≥16đ để Dằn)", "Players draw (Need ≥16 to Stand)"),
  phaseDealer: bi("♛ Nhà Cái đang xét bàn!", "♛ Dealer's turn to check!"),
  phaseFinished: bi("🏁 Tổng kết ván Xì Rách", "🏁 Hand Showdown"),
  hitBtn: bi("🃏 Rút thêm", "🃏 Hit"),
  standBtn: bi("✋ Dằn bài", "✋ Stand"),
  standLocked: (min: number) => bi(`✋ Dằn (Cần ≥${min}đ)`, `✋ Stand (Need ≥${min})`),
  revealAllBtn: bi("⚡ Xét toàn bộ bàn", "⚡ Reveal all"),
  revealAllLocked: bi("⚡ Xét cả bàn (Cần ≥15đ)", "⚡ Reveal all (Need ≥15)"),
  dealerCheckHint: bi(
    "Chạm 🔍 Xét nhà này trên ghế từng nhà, hoặc bấm ⚡ Xét toàn bộ bàn!",
    "Tap 🔍 Check on any player seat, or click ⚡ Reveal all!"
  ),
  uncheckedLeft: (n: number) =>
    bi(`Còn ${n} nhà chưa xét`, `${n} unchecked seat${n === 1 ? "" : "s"} left`),
  example: bi("Át và J tạo Xì Dách (21đ · ×2).", "An Ace and a Jack make Blackjack (21 · ×2)."),
};
