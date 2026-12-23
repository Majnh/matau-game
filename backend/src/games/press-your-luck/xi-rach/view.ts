import {frame,option} from "../../french";
import {text} from "../../../contracts/game-config";
import {limit,type State} from "./rules";
import {value} from "./cards";
export function view(s:State,id:string|null){
  const bank=s.players[s.dealer]!;
  const v=frame(s,id,text("Cái · "+bank.name,"Dealer · "+bank.name),s.over?bank.hand:[],
    i=>(i===s.dealer?"♛ ":"")+(s.over?value(s.players[i]!.hand).total:s.players[i]!.hand.length+" ♠"));
  if(v.hand.length)v.status=value(v.hand).label;
  if(v.actor===id){
    v.options=[option("hit","Rút","Hit")];
    const {total}=value(v.hand);
    if(total>=limit(s))v.options.push(option("stand",s.actor===s.dealer?"Xét bài":"Dằn","Stand"));
    else v.status=text(total+" điểm · Đủ "+limit(s)+" được dằn",total+" points · Stand from "+limit(s));
  }
  if(s.over)v.players.forEach((p,i)=>p.shown=s.players[i]!.hand);
  return v;
}
