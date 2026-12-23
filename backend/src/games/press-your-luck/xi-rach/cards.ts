import {rank,sum} from "../../french";
import {text} from "../../../contracts/game-config";

export function value(hand:string[]){
  const ns=hand.map(c=>Math.min(rank(c),10)),aces=ns.filter(n=>n===1).length;
  const low=sum(ns);
  const total=aces&&hand.length<=3 ? Math.max(...[low,low+9,low+10].filter(n=>n<=21)) : low;
  if(hand.length===2&&aces===2)return {power:500,total:21,times:3,label:text("Xì bàn","Ace pair")};
  if(hand.length===2&&aces===1&&ns.includes(10))return {power:400,total:21,times:2,label:text("Xì dách","Blackjack")};
  if(low>21)return {power:0,total:low,times:1,label:text("Quắc","Bust")};
  if(hand.length===5)return {power:300-total,total,times:2,label:text("Ngũ linh","Five cards")};
  return {power:total,total,times:1,label:text(total+" điểm",total+" points")};
}
