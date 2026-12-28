import {pending,type State} from "./rules";
import {value} from "./cards";
export function bot(s:State){
  const n=value(s.players[s.actor]!.hand).total;
  if(s.actor===s.dealer&&n>=15){
    const target=pending(s).sort((a,b)=>b.hand.length-a.hand.length)[0];
    if(target&&target.hand.length>=4)return {turn:s.turn,type:"checkSeat",targetPlayerId:target.id};
  }
  return {turn:s.turn,type:n<=16?"hit":"stand"};
}
