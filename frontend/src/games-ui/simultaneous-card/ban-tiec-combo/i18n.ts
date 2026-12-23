import type { Dish } from "../../../contracts/games";
import type { LocaleCode } from "../../../contracts";
import { bi } from "../../kit";

const food = {
  wasabi:[bi("Sốt cay","Sauce"),"×3","#b13316",bi("Nhân ba bò tiếp theo trong mâm","Triple the next beef this course")],
  wagyu:[bi("Bò nướng","Beef"),"+3","#95223e",bi("Có sốt được 9 điểm","Worth 9 with sauce")],
  dumpling:[bi("Há cảo","Dumpling"),"1–5","#85401c",bi("Mỗi chiếc thêm một điểm, tối đa 5","Each adds one more point, up to 5")],
  dessert:[bi("Bánh đôi","Cake"),"+6","#b52c78",bi("Bánh lẻ 1 điểm, cả cặp 6 điểm","One cake scores 1, a pair scores 6")],
  tea:[bi("Trà sữa","Boba"),"±6","#5d3ca5",bi("Cuối ván nhiều nhất +6, không ly nào −6","Most cups +6, no cups −6 at game end")],
  chili:[bi("Ớt","Chili"),"+1","#b31e38",bi("Cướp 2 nếu ghế kế chọn bò hoặc há cảo","Steal 2 if next seat picks beef or dumpling")],
  hotpot:[bi("Lẩu chung","Hotpot"),"+2","#881437",bi("Thêm 2 mỗi hàng xóm cùng lật lẩu","Add 2 per neighbor also revealing hotpot")]
} as const;
export function dish(id:Dish,l:LocaleCode) {
  const [name,tag,ink,hint]=food[id];
  return {id,tag,ink,label:name[l],hint:hint[l]};
}
export const copy = {
  course:bi("Mâm","Course"), pick:bi("Giữ món & chuyền","Keep & pass"), wait:bi("Đã giữ món","Dish locked"),
  choose:bi("Giữ một món, chuyền phần còn lại ↻","Keep one, pass the rest ↻"), sauce:bi("Sốt","Sauce"),
  example:bi("Đặt sốt trước bò để nhận 9 điểm thay vì 3.","Sauce first, then beef for 9 points instead of 3.")
};