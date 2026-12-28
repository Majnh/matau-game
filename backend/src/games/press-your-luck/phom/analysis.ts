import {text} from "../../../contracts/game-config";
import {show,rank,suit} from "../../french";
import {best,meld,options} from "./cards";
import type {State} from "./rules";

export function pairs(loose:string[]){
  return loose.flatMap((c,i)=>loose.slice(i+1)
    .filter(d=>rank(c)===rank(d)||suit(c)===suit(d)&&Math.abs(rank(c)-rank(d))<=2)
    .map(d=>[c,d]));
}

export function targets(s:State,i:number){
  if(!s.send||s.over)return [];
  const order=s.players.map((_,k)=>(s.dealer+k)%s.players.length);
  return order.slice(0,order.indexOf(i)).flatMap(j=>{
    const p=s.players[j]!;
    return p.table.map(group=>({group,label:p.name+" · "+show(group)}));
  });
}

export function analysis(s:State,i:number){
  const p=s.players[i]!;
  const f=s.over?s.finish[i]!:best(p.hand,p.taken);
  const legal=p.taken.length?options(p.hand,p.taken).map(x=>x.c):p.hand;
  const table=targets(s,i);
  return {
    melds:f.groups.map(group=>group.filter(c=>p.hand.includes(c))),waitingPairs:pairs(f.loose),deadwood:f.loose,deadwoodPoints:f.score,
    lockedEatCards:p.hand.filter(c=>!legal.includes(c)),
    lockReason:text("Không thể đánh lá đã ăn hoặc phá phỏm chứa nó",
      "Keep every taken card in a valid meld"),
    sendableCards:f.groups.length?f.loose.flatMap(card=>table.filter(t=>meld([...t.group,card]))
      .map(t=>({card,targetMeldLabel:t.label}))):[]
  };
}
