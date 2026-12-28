import {rank} from "../../french";
import {beats,shape} from "../../../contracts/sam-combo";
export {high,asc,beats,shape,analyzeCombo} from "../../../contracts/sam-combo";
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
  const quads=groups.slice(1,14).filter(g=>g.length===4);
  if(quads.length===2)out.push(quads.flat());
  return out.filter(cards=>beats(cards,board)).sort((a,b)=>b.length-a.length||shape(a)!.top-shape(b)!.top);
}

export function instant(cs:string[]){
  const counts=Array.from({length:13},(_,i)=>cs.filter(c=>rank(c)===i+1).length);
  return cs.length===10 && (counts[1]===4 || shape(cs)?.kind===20 ||
    counts.every(n=>n%2===0)||counts.filter(n=>n>=3).length===3||
    cs.every(c=>"HD".includes(c[1]!)==="HD".includes(cs[0]![1]!)));
}
