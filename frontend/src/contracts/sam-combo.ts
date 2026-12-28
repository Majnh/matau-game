/**
 * [AUTO-SYNCED CONTRACT FILE — DO NOT EDIT DIRECTLY IN FRONTEND]
 * Source of truth: backend/src/contracts/
 * Run `npm run sync` from the repository root after modifying contracts.
 */

import {text} from "./game-config";
const rank=(c:string)=>Number(c.slice(2));
export const high=(c:string)=>rank(c)<3?rank(c)+13:rank(c);
export const asc=(a:string,b:string)=>high(a)-high(b);
export function shape(cards:string[]){
  const ranks=cards.map(high).sort((a,b)=>a-b);
  if(cards.length===8 && new Set(cards).size===8 && ranks[0]===ranks[3] &&
    ranks[4]===ranks[7] && ranks[0]!==ranks[4])return {kind:8,top:ranks[7]!};
  if(new Set(cards).size!==cards.length||!ranks.length) return null;
  const count=ranks.length;
  if(count<=4 && ranks[0]===ranks.at(-1)) return {kind:count,top:ranks[0]!};
  if(count<3) return null;
  const run=(ns:number[])=>ns.every((x,i)=>x===ns[0]!+i);
  if(run(ranks)&&ranks.at(-1)!<=14)return {kind:10+count,top:ranks.at(-1)!};
  const low=cards.map(rank).sort((a,b)=>a-b);
  return run(low)?{kind:10+count,top:low.at(-1)!}:null;
}
export function beats(cards:string[],board:string[]){
  const a=shape(cards), b=shape(board);
  return !!a && (!b || (a.kind===b.kind && a.top>b.top) || (a.kind===4&&b.kind===1&&b.top===15)
    || (a.kind===8&&b.kind===2&&b.top===15));
}

const face=(n:number)=>n===15?"2":n===14||n===1?"A":n>10?"JQK"[n-11]:String(n);
export function analyzeCombo(cards:string[],board:string[]=[],hand?:string[]){
  const a=shape(cards),b=shape(board);
  if(hand&&cards.some(c=>!hand.includes(c)))return {valid:false,label:text("Lá ngoài tay","Card not in hand")};
  if(!a)return {valid:false,label:text("Chọn cùng hạng hoặc sảnh liên tiếp từ 3 lá","Pick equal ranks or a run of 3+ cards")};
  const n=cards.length,range=`(${face(a.top-n+1)}→${face(a.top)})`;
  const label=a.kind>10?text(`Sảnh ${n} lá ${range}`,`Run of ${n} ${range}`):
    a.kind===8?text("Hai tứ quý","Two quads"):
    text(["","Lẻ","Đôi","Sám","Tứ quý"][n]+" "+face(a.top),["","Single","Pair","Trips","Quads"][n]+" "+face(a.top));
  if(beats(cards,board))return {valid:true,label};
  if(b?.top===15&&b.kind<=2)return {valid:false,label:b.kind===1?
    text("Cần tứ quý chặt Heo","Use quads to cut a two"):
    text("Cần hai tứ quý chặt đôi Heo","Use two quads to cut paired twos")};
  return {valid:false,label:a.kind===b?.kind?text("Cần hạng cao hơn","Play a higher rank"):
    text("Cần cùng bộ và số lá","Match the combination and length")};
}
