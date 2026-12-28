import {frame,option} from "../../french";
import {text} from "../../../contracts/game-config";
import {limit,pending,type State} from "./rules";
import {badge,value} from "./cards";

export function view(s:State,id:string|null){
  const bank=s.players[s.dealer]!,dealer=s.actor===s.dealer;
  const v=frame(s,id,text("Cái · "+bank.name,"Dealer · "+bank.name),s.over?bank.hand:[],
    i=>(i===s.dealer?"♛ ":"")+s.players[i]!.hand.length+" ♠");
  v.phase=s.over?"finished":dealer?"dealer":"players";
  v.players.forEach((p,i)=>{
    const hand=s.players[i]!.hand;
    p.checked=s.checked[i];
    p.net=s.players[i]!.net;
    if(s.over||p.checked)p.shown=hand;
    if(p.shown||p.id===id)p.handBadge=badge(hand,i===s.dealer?15:16);
    if(p.id===id)v.status=v.handBadge=p.handBadge!;
  });
  if(v.actor===id){
    v.options=[option("hit","Rút","Hit")];
    if(value(v.hand).total>=limit(s)){
      v.options.push(dealer?option("stand","Xét cả bàn","Reveal all"):option("stand","Dằn","Stand"));
      if(dealer)for(const p of pending(s))v.options.push({
        ...option("checkSeat","Xét "+p.name,"Check "+p.name),targetPlayerId:p.id
      });
    }
  }
  return v;
}
