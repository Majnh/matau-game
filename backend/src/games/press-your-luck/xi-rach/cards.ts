import {rank,sum} from "../../french";
import {text} from "../../../contracts/game-config";

export function value(hand:string[]){
  const ns=hand.map(c=>Math.min(rank(c),10)),aces=ns.filter(n=>n===1).length;
  const low=sum(ns);
  const total=low<=21&&aces&&hand.length<=3 ? Math.max(...[low,low+9,low+10].filter(n=>n<=21)) : low;
  if(hand.length===2&&aces===2)return {power:500,total:21,times:3,label:text("Xì Bàng (AA)","Pair of aces (AA)")};
  if(hand.length===2&&aces===1&&ns.includes(10))return {power:400,total:21,times:2,label:text("Xì Dách (A + 10/J/Q/K)","Blackjack (A + 10/J/Q/K)")};
  if(low>21)return {power:0,total:low,times:1,label:text("Quắc (>21) · Thua","Bust (>21) · Lose")};
  if(hand.length===5)return {power:300-total,total,times:2,label:text("Ngũ Linh (5 lá ≤21)","Five cards ≤21")};
  return {power:total,total,times:1,label:text(total+" điểm",total+" points")};
}

export function badge(hand:string[],minimum=16){
  const {power,total,label}=value(hand);
  if(!power||power>21)return label;
  return total<minimum
    ? text(`Non · ${total} < ${minimum} · Bắt buộc rút thêm`,`Under minimum · ${total} < ${minimum} · Must hit`)
    : text(`Đủ tuổi · ${total} (${minimum}–21)`,`May stand · ${total} (${minimum}–21)`);
}
