import {type Setup,matchSettings,text} from "../../../contracts/game-config";
import type {CardMove} from "../../../contracts/playing";
import {deal,pay,pull,result,show} from "../../french";
import {manifest} from "./config";
import {value} from "./cards";
export function setup(input:Setup){
  const base=deal(input,manifest,2);
  const s={...base,bonus:!!matchSettings(manifest,input).bonus,stood:base.players.map(()=>false)};
  advance(s);
  return s;
}
export type State=ReturnType<typeof setup>;
function advance(s:State){
  const dealer=s.players[s.dealer]!,bank=value(dealer.hand);
  const order=s.players.map((_,i)=>(s.dealer+1+i)%s.players.length);
  const active=order.find(i=>{
    const power=value(s.players[i]!.hand).power;
    return !s.stood[i] && power>0 && power<21;
  });
  const regular=s.players.some((p,i)=>i!==s.dealer && value(p.hand).power<400);
  if(bank.power<400 && regular && active!==undefined){
    s.actor=active;
    return;
  }
  s.over=true;
  for(const p of s.players)if(p!==dealer){
    const hand=value(p.hand);
    if(hand.power===bank.power)continue;
    const win=hand.power>bank.power;
    const best=win?hand:bank;
    pay(s,win?dealer:p,win?p:dealer,s.bonus?best.times:1,
      text(p.name+" · "+best.label.vi,p.name+" · "+best.label.en));
  }
}
export const limit=(s:State)=>s.actor===s.dealer?15:16;
export function apply(s:State,m:CardMove){
  const p=s.players[s.actor]!;
  if(m.type==="hit")p.hand.push(pull(s));
  else if(m.type==="stand"&&value(p.hand).total>=limit(s))s.stood[s.actor]=true;
  else throw Error("Invalid stand");
  advance(s);
}
export function settle(s:State){
  const bank=s.players[s.dealer]!;
  return result(s,text("Nhà cái · "+bank.name,"Dealer · "+bank.name),i=>{
    const hand=s.players[i]!.hand,label=value(hand).label;
    return text(show(hand)+" · "+label.vi,show(hand)+" · "+label.en);
  });
}
