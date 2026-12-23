import {high,strength} from "./cards";
import {limits,type State} from "./rules";
export function bot(s:State){
  const p=s.players[s.actor]!,{call,min,max,canRaise}=limits(s),turn=s.turn;
  const power=strength([...p.hand,...s.board]).kind;
  const big=p.hand.some(c=>high(c)>=12);
  if(canRaise && p.at<0 && (power>=2 || (power===1&&big)) && s.price<=4)
    return {type:"raise",amount:Math.min(max,min+1),turn};
  return {type:call>(big?6:2)&&!power?"fold":"call",turn};
}
