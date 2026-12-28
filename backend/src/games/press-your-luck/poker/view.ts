import { vnd } from "../../../contracts/playing";
import { frame, option, sum } from "../../french";
import { text } from "../../../contracts/game-config";
import { describe, strength } from "./cards";
import { buildPotSlices, limits, type State } from "./rules";

export function view(s: State, id: string | null) {
  const pots = buildPotSlices(s);
  const totalPot = s.over
    ? pots.reduce((acc, sl) => acc + sl.amount, 0)
    : sum(s.players.map((p) => p.paid)) * s.unit;
  const stage=s.over?text("Kết quả","Showdown"):[
    text("Trước Flop","Preflop"),text("Flop · 3 lá","Flop"),
    text("Turn · Lá thứ tư","Turn"),text("River · Lá cuối","River")
  ][s.street]!;
  const v = frame(s,id,stage,s.board,i=>{
    const p=s.players[i]!;
    if(p.folded)return text("Đã bỏ","Folded");
    if(!p.stack)return text("Tất tay","All-in");
    return text("Đang theo","In hand");
  });
  if(v.hand.length)v.myHandStrength=describe([...v.hand,...s.board]);
  v.totalPot = totalPot;
  v.pots = pots;

  const live = s.players.filter((p) => !p.folded);
  const showdown = s.over && live.length > 1;
  const evals = showdown ? s.players.map((p) => (p.folded ? null : strength([...s.board, ...p.hand]))) : [];
  const topScore = showdown ? Math.max(...live.map((p) => evals[s.players.indexOf(p)]!.score)) : -1;
  const topWinners = showdown ? live.filter((p) => evals[s.players.indexOf(p)]!.score === topScore) : live;

  if (s.over) {
    if (showdown) {
      const winRank = evals[s.players.indexOf(topWinners[0]!)]!.label;
      const winNames = topWinners.map((w) => w.name).join(" & ");
      v.winningCards = [...new Set(topWinners.flatMap((w) => evals[s.players.indexOf(w)]!.bestFive))];
      v.showdownHeadline = text(
        `🏆 ${winNames} thắng với bộ ${winRank.vi.toUpperCase()}!`,
        `🏆 ${winNames} wins with ${winRank.en.toUpperCase()}!`
      );
    } else if (live[0]) {
      v.showdownHeadline = text(
        `🏆 ${live[0].name} ăn trọn Pot (Cả bàn đã bỏ bài)`,
        `🏆 ${live[0].name} takes the Pot (Others folded)`
      );
    }
  } else if(v.myHandStrength){
    v.status=text(s.note.vi+" · "+v.myHandStrength.vi,s.note.en+" · "+v.myHandStrength.en);
  }

  v.players.forEach((p, i) => {
    const sp = s.players[i]!;
    p.balance = (sp.stack + (s.over ? sp.paid + sp.net / s.unit : 0)) * s.unit;
    const offset=(i+s.players.length-s.dealer)%s.players.length;
    p.roleTag=offset===0?"D":offset===1?"SB":offset===2?"BB":null;
    p.streetBet=sp.bet;
    p.bet = sp.bet * s.unit;
    p.out = sp.folded;
    if (showdown && !sp.folded) {
      p.shown = sp.hand;
      p.handRank = evals[i]?.label;
      p.isWinner = topWinners.includes(sp) || sp.net > 0;
    }
  });

  if (id === v.actor && !s.over) {
    const { call, canRaise, min, max } = limits(s);
    v.options = [
      option("fold", "Bỏ bài", "Fold"),
      call
        ? option("call", `Theo +${vnd(call * s.unit)}`, `Call +${vnd(call * s.unit)}`)
        : option("call", "Xem (Check)", "Check"),
    ];
    if(canRaise){
      v.options.push({...option("raise","Tố đến","Raise to"),min,max});
      const afterCall=totalPot/s.unit+call;
      const size=(fraction:number)=>Math.min(max,Math.max(min,s.price+Math.round(afterCall*fraction)));
      v.quickRaises=[
        {label:text("Tối thiểu","Min"),amount:min},
        {label:text("1/2 Pot","1/2 Pot"),amount:size(.5)},
        {label:text("3/4 Pot","3/4 Pot"),amount:size(.75)},
        {label:text("Pot","Pot"),amount:size(1)},
        {label:text("Tất tay","All-In"),amount:max}
      ];
    }
  }
  return v;
}
