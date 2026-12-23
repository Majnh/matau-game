import type { RowAction } from "../../../contracts/games";
import { cost, destination, penalty, value } from "./cards";
import type { State } from "./rules";

export function getBotAction(s: State, id: string): RowAction {
  const me = s.players.find(p => p.id === id)!;
  const prices = s.rows.map(cost);
  const cheapest = Math.min(...prices);
  if (s.queue.length) return { type: "take", turn: s.turn, row: prices.indexOf(cheapest) };
  const choices = me.hand.map(card => {
    const index = destination(s.rows, card);
    const row = s.rows[index];
    const gap = row ? value(card) - value(row.at(-1)!) - 1 : 0;
    const risk = !row ? cheapest : row.length === 5 ? prices[index]! :
      Math.min(1, gap * (s.players.length - 1) / s.size) * cost(row) / (6 - row.length);
    const cool = !me.cooled && (risk >= 3 || me.hand.length === 1);
    return { card, cool, weight: risk - (cool ? Math.min(3, risk) : 0) + gap * 0.025 - penalty(card) * 0.05 };
  });
  const pick = choices.sort((a,b) => a.weight - b.weight)[0]!;
  return { type: "pick", turn: s.turn, card: pick.card, cool: pick.cool };
}