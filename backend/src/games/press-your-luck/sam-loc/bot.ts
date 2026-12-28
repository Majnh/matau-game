import type {State} from "./rules";
import {high,plays,shape} from "./cards";
export function bot(s:State){
  const {turn}=s, hand=s.players[s.actor]!.hand;
  const choices=plays(hand,s.board);
  if(s.calling){
    const strong=choices.some(cs=>{
      if(cs.length<7||shape(cs)!.top<12)return false;
      const rest=hand.filter(c=>!cs.includes(c));
      return shape(rest)!==null&&shape(rest)!.top!==15;
    });
    return {turn,type:strong?"sam":"skip"};
  }
  if(s.players[(s.actor+1)%s.players.length]!.hand.length===1 && choices[0]?.length===1)
    return {turn,type:"play",cards:choices.at(-1)};
  const finish=choices.find(cs=>cs.length===hand.length&&shape(cs)!.top!==15);
  const cards=finish??choices.find(cs=>hand.length-cs.length!==1 || hand.some(c=>!cs.includes(c)&&high(c)!==15))
    ?? choices.at(-1);
  return cards?{turn,type:"play",cards}:{turn,type:"pass"};
}
