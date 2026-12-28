import {type Setup,matchSettings,text} from "../../../contracts/game-config";
import type {CardMove} from "../../../contracts/playing";
import {deal,pay,pull,result,show} from "../../french";
import {manifest} from "./config";
import {value} from "./cards";
export function setup(input:Setup){
  const base=deal(input,manifest,2);
  const s={...base,bonus:!!matchSettings(manifest,input).bonus,checked:base.players.map(()=>false),stood:base.players.map(()=>false)};
  advance(s);
  return s;
}
export type State=ReturnType<typeof setup>;
export const limit=(s:State)=>s.actor===s.dealer?15:16;
export const pending=(s:State)=>s.players.filter((_,i)=>i!==s.dealer&&!s.checked[i]);

function check(s:State,i:number){
  const dealer=s.players[s.dealer]!,p=s.players[i]!;
  const bank=value(dealer.hand),hand=value(p.hand);
  s.checked[i]=true;
  if(hand.power===bank.power)return;
  const win=hand.power>bank.power,best=win?hand:bank;
  pay(s,win?dealer:p,win?p:dealer,s.bonus?best.times:1,
    text(p.name+" · "+best.label.vi,p.name+" · "+best.label.en));
}
function advance(s:State){
  const bank=value(s.players[s.dealer]!.hand);
  if(bank.power<400 && pending(s).some(p=>value(p.hand).power<400)){
    for(let step=1;step<=s.players.length;step++){
      const i=(s.dealer+step)%s.players.length;
      const {power}=value(s.players[i]!.hand);
      if(!s.checked[i]&&!s.stood[i]&&power>0&&power<21){
        s.actor=i;
        return;
      }
    }
  }
  for(const p of pending(s))check(s,s.players.indexOf(p));
  s.over=true;
}
export function apply(s:State,m:CardMove){
  const p=s.players[s.actor]!;
  if(s.over)throw Error("Match closed");
  if(m.type==="hit")p.hand.push(pull(s));
  else if(value(p.hand).total<limit(s))throw Error("Must hit");
  else if(m.type==="stand")s.stood[s.actor]=true;
  else if(m.type==="checkSeat"&&s.actor===s.dealer){
    const i=s.players.findIndex(q=>q.id===m.targetPlayerId);
    if(i<0||i===s.dealer||s.checked[i])throw Error("Invalid seat");
    check(s,i);
    if(pending(s).length)return;
  }else throw Error("Invalid action");
  advance(s);
}
export function settle(s:State){
  const bank=s.players[s.dealer]!;
  return result(s,text("Nhà cái · "+bank.name,"Dealer · "+bank.name),i=>{
    const hand=s.players[i]!.hand,label=value(hand).label;
    return text(show(hand)+" · "+label.vi,show(hand)+" · "+label.en);
  });
}
