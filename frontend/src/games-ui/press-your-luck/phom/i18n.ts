import { bi } from "../../kit";

export const goal = bi("Ít điểm rác nhất", "Lowest deadwood wins");

export const phomCopy = {
  unit: bi("Mức cược", "Unit"),
  stock: bi("Nọc bài", "Stock"),
  stockLeft: (n: number) => bi(`Nọc còn ${n} lá`, `${n} left in stock`),
  latestDiscard: bi("Lá vừa đánh", "Latest discard"),
  chotBadge: bi("🔥 CÂY CHỐT ×4", "🔥 CHỐT ×4"),
  chotMini: bi("CHỐT ×4", "CHỐT×4"),
  tableOpen: bi("Chưa có lá đánh ra", "No discard yet"),
  drawBtn: bi("📥 Bốc Nọc", "📥 Draw Stock"),
  drawTaiBtn: bi("📥 Bốc Tái", "📥 Draw Tái"),
  eatBtn: (card: string) => bi(`🍽️ Ăn lá ${card} (+Tạo Phỏm)`, `🍽️ Take ${card} (+Meld)`),
  eatChotBtn: (card: string) => bi(`🔥 Ăn Chốt ${card} (+4 cược)!`, `🔥 Take Chốt ${card} (×4)!`),
  noMeldMatch: bi("Không ghép được Phỏm", "No meld match"),
  discardBtn: bi("Đánh rác", "Discard"),
  lowerDiscardBtn: bi("Hạ & Đánh chốt", "Lower & Discard"),
  sendBtn: (n: number) => bi(`📤 Gửi bài (${n} lá)`, `📤 Lay off (${n})`),
  sendConfirmBtn: (pts: number) => bi(`📤 Gửi & Hạ (-${pts}đ)`, `📤 Lay off & Lower (-${pts})`),
  sendPreview: (items: string, pts: number) =>
    bi(`📤 Tự gửi khi hạ: ${items} (giảm ${pts} điểm rác!)`, `📤 Auto layoff on lower: ${items} (-${pts} pts!)`),
  sendCardWarning: bi(
    "💡 Lá này gửi được vào Phỏm bàn — nên giữ lại để trừ điểm rác!",
    "💡 This card can lay off onto a table meld — keep it to cut deadwood!"
  ),
  deadwoodTotal: (pts: number) => bi(`Tổng điểm rác: ${pts} điểm`, `Deadwood: ${pts} pts`),
  uReadyBadge: bi("🎉 0 ĐIỂM — ĐỦ Ù!", "🎉 0 PTS — Ù READY!"),
  meldTag: bi("PHỎM", "MELD"),
  waitTag: bi("Cạ chờ", "Draw"),
  sendTag: bi("Gửi", "Send"),
  eatenTag: bi("Đã ăn", "Eaten"),
  discardsTag: bi("Rác", "Discards"),
  meldsTag: bi("Phỏm hạ", "Melds"),
  noMeldWarn: bi("Chưa có Phỏm", "No meld yet"),
  lockToast: bi(
    "🔒 Lá này đang ghép Phỏm với cây bạn đã ăn nên không thể đánh bỏ",
    "🔒 This card is locked in a meld with a card you ate and cannot be discarded"
  ),
  sortGroup: bi("Xếp theo Phỏm-Cạ", "Group by Melds"),
  sortRank: bi("Xếp theo Số", "Sort by Rank"),
  chooseDiscard: bi("Chọn 1 lá rác trên tay để đánh xuống", "Pick 1 deadwood card to discard"),
  chooseLowerDiscard: bi(
    "Vòng Hạ bài: Chọn 1 lá rác cuối cùng để Hạ Phỏm & Đánh chốt",
    "Final Round: Pick 1 card to Lower Melds & Discard"
  ),
  chooseDrawOrEat: (card: string, canEat: boolean, isChot: boolean) =>
    canEat
      ? isChot
        ? bi(`🔥 Có thể Ăn Chốt ${card} (×4) hoặc Bốc Nọc!`, `🔥 Take Chốt ${card} (×4) or Draw Stock!`)
        : bi(`🍽️ Có thể Ăn lá ${card} tạo Phỏm hoặc Bốc Nọc!`, `🍽️ Take ${card} to form a Meld or Draw Stock!`)
      : bi("Tới lượt bạn — Bấm Bốc Nọc để rút bài", "Your turn — Tap Draw Stock to draw"),
  yourTurn: bi("🟢 Tới lượt bạn", "🟢 Your turn"),
  otherTurn: (name: string) => bi(`Lượt ${name}`, `${name}’s turn`),
  taiBadge: bi("⚡ TÁI HẠ!", "⚡ EXTRA TÁI TURN!"),
  loweredTag: bi("Đã hạ", "Lowered"),
  cardsLeft: (n: number) => bi(`${n} lá`, `${n}c`),
};
