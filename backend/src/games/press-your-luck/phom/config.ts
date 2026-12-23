import { text } from "../../../contracts/game-config";
import { pointGame } from "../../table-config";

export function getRecommendedConfig(n: number) {
  return { buyIn: 100, unit: 1, turnSeconds: n === 3 ? 40 : 25, send: true };
}

export const manifest = pointGame(
  "phom",
  text("Phỏm (Tá Lả)", "Phom (Ta La)"),
  4,
  ["#552785", "#24133f", "#e2bbff", "#9b59d6"],
  [
    text("Ghép 3+ lá cùng số hoặc dây đồng chất từ 3 lá trở lên thành Phỏm.", "Meld 3+ matching ranks or a suited run of 3+ cards."),
    text("Đến lượt: Ăn lá vừa đánh để tạo phỏm hoặc Bốc nọc, rồi đánh ra 1 lá rác.", "Take the discard into a meld or draw from stock, then discard 1 card."),
    text("Chia bài không có bất kỳ đôi hay cạp dây nào được Ù Khan ăn ngay ×5!", "Dealt a hand with zero pairs or suited draws? Win instantly via Ù Khan ×5!"),
    text("Đủ 4 lượt hạ phỏm & gửi bài. Đã hạ mà bị ăn cây chốt sẽ được Tái hạ (đi thêm lượt)!", "After 4 discards, lower melds & lay off. If your post-lower discard is eaten, get a Tái turn!"),
    text("Ăn lần lượt ×1, ×2, ×3. Ăn chốt ×4. Móm mất 4, Ù ăn 5, Ù tròn 10 lá ×10.", "Eaten cards cost ×1, ×2, ×3; chốt ×4. No meld costs 4; Ù pays 5; 10-card Ù ×10."),
    text("Cho người sau ăn đủ 3 lá dẫn tới Ù phải đền cả làng.", "Feed 3 cards to a winning player and pay for the whole table."),
    text("Điểm rác: A = 1, 2..10 giữ nguyên, J = 11, Q = 12, K = 13. Ít điểm rác nhất thắng.", "Deadwood: A=1, J=11, Q=12, K=13. Lowest deadwood wins."),
  ],
  "send",
  text("Tự gửi bài khi hạ", "Automatic layoffs"),
  getRecommendedConfig
);
export const GameConfigSchema = manifest.settingsSchema;
