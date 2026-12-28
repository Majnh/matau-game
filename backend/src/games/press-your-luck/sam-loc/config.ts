import { text } from "../../../contracts/game-config";
import { pointGame } from "../../table-config";

export function getRecommendedConfig(n:number) {
  return {unit:1,turnSeconds:n>=6?15:25,callSam:true};
}
export const manifest=pointGame("sam-loc",text("Sâm Lốc","Sam Loc"),5,
  ["#006258","#04262c","#63ffd5","#12ac87"],[
  text("Đánh hết 10 lá trước, 3 nhỏ nhất, 2 lớn nhất.","Shed ten cards first. Three is low, two high."),
  text("Chặn cùng bộ lớn hơn. Một/hai tứ quý chặt một/đôi Heo.","Higher matching sets win. One/two quads cut one/two twos."),
  text("Sảnh từ 3 lá, A ở đầu hoặc cuối. Không về 2.","Runs need three. Ace high or low. Never finish on two."),
  text("Về 2 đền mỗi người 20. Chặt 2 ăn 5.","Finishing on two costs 20 each. Cutting a two earns five."),
  text("Báo Sâm ăn 20 mỗi người, bị chặn đền cả bàn.","Call Sam for 20 each. Get blocked and pay the table."),
  text("Mỗi lá còn lại mất 1, mỗi 2 thêm 5. Cóng ×15.","Lose one per card plus five per two. Untouched ×15."),
  text("Trắng ×20 · Tứ 2, sảnh 10, năm đôi, ba sám hoặc đồng màu.","Instant ×20 · Four twos, ten-run, five pairs, three triples or one color.")
],"callSam",text("Báo Sâm","Call Sam"),getRecommendedConfig);
export const GameConfigSchema=manifest.settingsSchema;
