import {rank} from "../../french";
export const high=(c:string)=>rank(c)<3?rank(c)+13:rank(c);
export const asc=(a:string,b:string)=>high(a)-high(b);
export function shape(cards:string[]){
  const ranks=cards.map(high).sort((a,b)=>a-b);
  if(!ranks.length) return null;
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
  return !!a && (!b || (a.kind===b.kind && a.top>b.top) || (a.kind===4&&b.kind===1&&b.top===15));
}
export function plays(hand:string[],board:string[]){
  const out:string[][]=[];
  const groups=Array.from({length:15},(_,i)=>hand.filter(c=>rank(c)===(i===14?1:i)));
  function extend(start:number,i:number,soFar:string[]){
    if(i>14 || i===14 && start<=2)return;
    for(const c of groups[i]!){
      const more=[...soFar,c];
      if(more.length>=3)out.push(more);
      extend(start,i+1,more);
    }
  }
  for(let r=1;r<=13;r++){
    const g=groups[r]!;
    for(let mask=1;mask<1<<g.length;mask++)out.push(g.filter((_,j)=>mask&(1<<j)));
    extend(r,r,[]);
  }
  return out.filter(cards=>beats(cards,board)).sort((a,b)=>b.length-a.length||shape(a)!.top-shape(b)!.top);
}

export function instant(cs:string[]){
  const counts=Array.from({length:13},(_,i)=>cs.filter(c=>rank(c)===i+1).length);
  return cs.length===10 && (counts[1]===4 || shape(cs)?.kind===20 ||
    counts.every(n=>n%2===0)||counts.filter(n=>n>=3).length===3||
    cs.every(c=>"HD".includes(c[1]!)==="HD".includes(cs[0]![1]!)));
}
