import { bi } from "../../kit";
export const numberOf = (card:string) => Number(card.slice(-3));
export function numeral(n:number) {
  const cost = n===55?7:n%11===0?5:n%10===0?3:n%5===0?2:1;
  return {cost,id:String(n),label:"◆".repeat(cost>4?1:cost)+(cost>4?" ×"+cost:""),tag:String(n),ink:["","#075d80","#752d99","#b04c11","","#b21e41","","#c12428"][cost]};
}
export const copy = {
  round:bi("Đợt","Deal"), choose:bi("Chọn một lá số","Choose a number"), take:bi("Chạm một hàng để lấy phạt","Tap a row to take it"),
  waits:bi("đang chọn hàng","is choosing a row"), lock:bi("Chốt lá","Lock pick"), pending:bi("Đã chốt","Locked"),
  cool:bi("Dập lửa","Cool down"), used:bi("Đã dùng","Used"), limit:bi("Mốc","Limit"), penalty:bi("phạt","penalty"),
  help:bi("Dùng một lần mỗi đợt, giảm tối đa 3 phạt lượt này.","Once per deal, reduce this turn’s penalty by up to 3."),
  example:bi("42 vào ô thứ sáu. Nhận 7 phạt, còn 4 nếu dập lửa.","42 fills slot six. Take 7 penalties, or 4 with cooling.")
};