import {high,strength} from "./cards";
import {limits,type State} from "./rules";
import {suit,sum} from "../../french";

export function bot(s:State){
  const p=s.players[s.actor]!,{call,min,max,canRaise}=limits(s),turn=s.turn;
  const pot=sum(s.players.map(q=>q.paid));
  const odds=call/Math.max(1,pot+call);
  const {kind,kickers}=strength([...p.hand,...s.board]);
  const top=Math.max(...p.hand.map(high));
  const suited=suit(p.hand[0]!)===suit(p.hand[1]!);
  // Heuristic, using only hole cards, board and public bets.
  let power=kind===0?top/50:kind===1 ? .28+kickers[0]!/50:Math.min(.93,.42+kind*.09);
  if(!s.street&&!kind)power+=(suited ? .06:0)+Math.min(...p.hand.map(high))/80;
  if(s.board.length===5&&strength(s.board).score===strength([...p.hand,...s.board]).score)
    power=1/s.players.filter(q=>!q.folded).length;
  if(canRaise&&p.at<0&&power>=.52&&power>odds+.25)
    return {type:"raise",amount:Math.min(max,Math.max(min,s.price+Math.round((pot+call)*.5))),turn};
  return {type:odds>power?"fold":"call",turn};
}
