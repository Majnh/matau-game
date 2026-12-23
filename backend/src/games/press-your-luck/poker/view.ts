import { vnd } from "../../../contracts/playing";
import { frame, option, sum } from "../../french";
import { text } from "../../../contracts/game-config";
import { strength } from "./cards";
import { buildPotSlices, limits, type State } from "./rules";

export function view(s: State, id: string | null) {
  const pots = buildPotSlices(s);
  const totalPot = s.over
    ? pots.reduce((acc, sl) => acc + sl.amount, 0)
    : sum(s.players.map((p) => p.paid)) * s.unit;
  const streetName = s.over ? "Showdown" : ["Preflop", "Flop", "Turn", "River"][s.street]!;
  const v = frame(s, id, text(streetName, streetName), s.board, (i) => {
    const p = s.players[i]!;
    if (p.folded) return "Đã bỏ";
    if (p.stack === 0 && p.paid > 0) return (s.dealer === i ? "D · " : "") + "ALL-IN";
    const betChip = p.bet > 0 ? `🪙 ${vnd(p.bet * s.unit)}` : "";
    return [s.dealer === i ? "Dealer" : "", betChip].filter(Boolean).join(" · ") || "Đang theo";
  });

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
  } else if (id) {
    // Help viewer immediately see their own live hand rank once Flop/Turn/River is out
    const me = s.players.find((p) => p.id === id);
    if (me && !me.folded && s.board.length >= 3) {
      const myEval = strength([...s.board, ...me.hand]);
      v.status = text(
        `${s.note.vi} · Bài bạn đang có: ${myEval.label.vi}`,
        `${s.note.en} · Your hand: ${myEval.label.en}`
      );
    }
  }

  v.players.forEach((p, i) => {
    const sp = s.players[i]!;
    p.balance = (sp.stack + (s.over ? sp.paid + sp.net / s.unit : 0)) * s.unit;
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
    if (canRaise) v.options.push({ ...option("raise", "Tố thêm", "Raise"), min, max });
  }
  return v;
}
