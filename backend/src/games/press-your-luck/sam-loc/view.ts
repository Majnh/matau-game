import {frame,option} from "../../french";
import {text} from "../../../contracts/game-config";
import type {State} from "./rules";
import {plays} from "./cards";
export function view(s:State,id:string|null){
  const v=frame(s,id,s.calling?text("Báo Sâm?","Call Sam?"):text("Sâm Lốc","Sam Loc"),s.board,
    i=>s.passed.includes(i)?"—":s.players[i]!.hand.length+" ♠"+(i===s.caller?" ★":""));
  if(v.actor===id){
    if(s.calling)v.options=[option("skip","Không báo","Skip"),option("sam","Báo Sâm","Call Sam")];
    else{
      v.picks=plays(v.hand,s.board);
      v.hint=v.picks[0];
      if(!s.board.length && s.players[(s.actor+1)%s.players.length]!.hand.length===1)
        v.status=text("Ghế kế còn 1 lá","Next seat has one card");
      if(s.board.length)v.options.push(option("pass","Bỏ lượt","Pass"));
      v.options.push(option("play","Đánh","Play"));
    }
  }
  return v;
}
