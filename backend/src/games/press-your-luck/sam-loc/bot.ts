import type {State} from "./rules";
import {high,plays} from "./cards";
export function bot(s:State){
  const {turn}=s, hand=s.players[s.actor]!.hand;
  const choices=plays(hand,s.board);
  if(s.calling)return {turn,type:(choices[0]?.length??0)>=8&&hand.some(c=>high(c)===15)?"sam":"skip"};
  if(s.players[(s.actor+1)%s.players.length]!.hand.length===1 && choices[0]?.length===1)
    return {turn,type:"play",cards:choices.at(-1)};
  const cards=choices.find(cs=>hand.length-cs.length!==1 || hand.some(c=>!cs.includes(c)&&high(c)!==15))
    ?? choices.at(-1);
  return cards?{turn,type:"play",cards}:{turn,type:"pass"};
}
