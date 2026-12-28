import {frame,option} from "../../french";
import {text} from "../../../contracts/game-config";
import type {State} from "./rules";
import {plays,analyzeCombo} from "./cards";
export function view(s:State,id:string|null){
  const v=frame(s,id,s.calling?text("Báo Sâm?","Call Sam?"):text("Sâm Lốc","Sam Loc"),s.board,
    i=>s.passed.includes(i)?"—":s.players[i]!.hand.length+" ♠"+(i===s.caller?" ★":""));
  v.nextSeatLastCardWarning=!s.over&&!s.calling&&s.players[(s.actor+1)%s.players.length]!.hand.length===1;
  if(v.actor===id){
    if(s.calling)v.options=[option("skip","Không báo","Skip"),option("sam","Báo Sâm","Call Sam")];
    else{
      v.picks=plays(v.hand,s.board);
      const groups=v.picks.filter(cs=>cs.length>1);
      v.comboSuggestions=groups.map(cards=>({cards,label:analyzeCombo(cards,s.board).label}));
      v.hint=v.nextSeatLastCardWarning?groups[0]??v.picks.at(-1):v.picks[0];
      if(v.nextSeatLastCardWarning)
        v.status=text("Báo 1 · Đánh bộ hoặc lá đơn cao nhất để chặn ghế sau",
          "Next seat has one card · Lead a group or play your highest single");
      if(s.board.length)v.options.push(option("pass","Bỏ lượt","Pass"));
      v.options.push(option("play","Đánh","Play"));
    }
  }
  return v;
}
