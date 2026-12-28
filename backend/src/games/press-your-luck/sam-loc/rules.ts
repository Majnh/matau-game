import { type Setup,text,matchSettings } from "../../../contracts/game-config";
import type {CardMove} from "../../../contracts/playing";
import {deal,pay,result,show,rank} from "../../french";
import {manifest} from "./config";
import {asc,beats,shape,instant} from "./cards";

export function setup(input:Setup){
  const s=deal(input,manifest,10);
  s.players.forEach(p=>p.hand.sort(asc));
  const state={...s,white:false,calling:!!matchSettings(manifest,input).callSam,caller:-1,leader:s.actor,
    board:[] as string[],passed:[] as number[],winner:-1};
  const winner=s.players.map((_,i)=>(s.actor+i)%s.players.length).find(i=>instant(s.players[i]!.hand));
  if(winner!==undefined){state.white=true;finish(state,winner);}
  return state;
}
export type State=ReturnType<typeof setup>;
function finish(s:State,winner:number,loser=-1){
  s.over=true;s.winner=winner;
  const win=s.players[winner]!;
  if(loser>=0){
    const message=text("Đền cả bàn","Table penalty");
    for(const p of s.players)if(p!==s.players[loser])pay(s,s.players[loser]!,p,20,message);
    s.winner=-1;
    return;
  }
  for(const p of s.players)if(p!==win){
    if(s.white||s.caller===winner)pay(s,p,win,20,s.white?text("Ăn trắng ×20","Instant ×20"):text("Báo Sâm ×20","Sam ×20"));
    else{
      pay(s,p,win,p.hand.length===10?15:p.hand.length,p.hand.length===10?text("Cóng","Untouched"):text("Còn bài","Cards left"));
      const twos=p.hand.filter(c=>rank(c)===2).length;
      if(twos)pay(s,p,win,5*twos,text("Thối 2","Twos left"));
    }
  }
}
export function apply(s:State,m:CardMove){
  const i=s.actor,p=s.players[i]!,next=(j:number)=>(j+1)%s.players.length;
  if(s.calling){
    if(m.type==="sam"){s.caller=i;s.calling=false;s.leader=i;s.note=text(p.name+" báo Sâm",p.name+" called Sam");}
    else if(m.type==="skip"){s.actor=next(i);s.calling=s.actor!==s.dealer;}
    else throw Error("Declare first");
    return;
  }
  if(m.type==="pass" && s.board.length)s.passed.push(i);
  else{
    const cs=m.cards??[];
    if(m.type!=="play"||new Set(cs).size!==cs.length||cs.some(c=>!p.hand.includes(c))||!beats(cs,s.board))throw Error("Invalid play");
    p.hand=p.hand.filter(c=>!cs.includes(c));
    const cut=s.board.length>0&&s.board.length<=2&&s.board.every(c=>rank(c)===2);
    if(cut)pay(s,s.players[s.leader]!,p,5*s.board.length,
      text("Chặt Heo ×"+5*s.board.length,"Cut twos ×"+5*s.board.length));
    s.spent.push(...cs);
    s.board=cs;s.leader=i;s.note=text(p.name+" đánh",p.name+" played");
    if(cut)s.note=text(p.name+" chặt Heo +"+p.lines.at(-1)!.points,p.name+" cut twos +"+p.lines.at(-1)!.points);
    if(s.caller>=0 && i!==s.caller)return finish(s,i,s.caller);
    if(!p.hand.length)return finish(s,i,shape(cs)!.top===15?i:-1);
  }
  do s.actor=next(s.actor); while(s.passed.includes(s.actor));
  if(s.actor===s.leader){
    s.board=[];s.passed=[];s.note=text("Ra bộ mới","Lead a new trick");
  }
}
export function settle(s:State){
  const win=s.players[s.winner];
  return result(s,win?text(win.name+" thắng",win.name+" wins"):s.caller>=0?text("Đền Sâm","Sam blocked"):text("Về 2, đền làng","Finished on two"),
    i=>{const cards=show(s.players[i]!.hand);return text(cards||"Hết bài",cards||"Out of cards");},
    i=>s.winner<0?s.players[i]!.net>0:i===s.winner);
}
