import {FiniteDeck,sha256} from "../../core/fair-rng";
import {active,type Run,legal} from "./state";
export function roll(r:Run,domain:string,n:number){
  legal(Number.isSafeInteger(n)&&n>0&&n<=2**32);
  const limit=2**32-2**32%n;
  for(;;){
    const i=r.streams[domain]??0;
    r.streams[domain]=i+1;
    const v=parseInt(sha256(JSON.stringify([r.seed,domain,i])).slice(0,8),16);
    if(v<limit)return v%n;
  }
}
export const pick=<T>(r:Run,domain:string,list:readonly T[])=>list[roll(r,domain,list.length)]!;
export const chance=(r:Run,domain:string,n:number)=>roll(r,domain,n)<2**active(r,126).length;
export function deal(r:Run){
  const seq=r.streams.shuffle??0;
  r.streams.shuffle=seq+1;
  r.pile=new FiniteDeck(r.fullDeck.map(c=>c.id),r.seed,"solo/"+seq).snapshot().pile;
  r.hand=[];
}
