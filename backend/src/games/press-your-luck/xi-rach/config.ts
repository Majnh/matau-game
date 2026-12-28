import { text } from "../../../contracts/game-config";
import { pointGame } from "../../table-config";

export function getRecommendedConfig(n:number) {
  return {unit:1,turnSeconds:n>=6?15:25,bonus:true};
}
export const manifest=pointGame("xi-rach",text("Xì Rách","Xi Rach"),8,
  ["#963926","#38132c","#ffc349","#f27024"],[
  text("Gần 21 hơn nhà cái, quá 21 là quắc.","Beat the dealer without going over 21."),
  text("Đủ 16 được dằn. Nhà cái đi cuối, đủ 15 được xét lẻ hoặc cả bàn.","Stand at 16. Dealer acts last and may check one or all at 15."),
  text("Xì Bàng thắng xì dách, rồi ngũ linh, rồi bài thường.","Two aces beat blackjack, then five cards, then regular hands."),
  text("Xì Bàng ×3, xì dách và ngũ linh ×2 khi bật thưởng.","Bonuses pay triple for aces, double for blackjack or five cards."),
  text("Át 1, 10 hoặc 11. Từ ba lá không tính 11.","Aces score 1, 10 or 11. No 11 from three cards."),
  text("Từ bốn lá Át tính 1. Cùng quắc thì hòa.","From four cards, aces count one. Two busts tie.")
],"bonus",text("Nhân điểm bài đặc biệt","Special hand multipliers"),getRecommendedConfig);
export const GameConfigSchema=manifest.settingsSchema;
