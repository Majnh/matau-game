import type { Dish, FeastAction } from "../../../contracts/games";
import { count, type State } from "./rules";

export function getBotAction(s: State, id: string): FeastAction {
  const i = s.players.findIndex(p => p.id === id);
  const me = s.players[i]!, next = s.players[(i+1) % s.players.length]!;
  const bestTea = Math.max(...s.players.map(p => p.tea));
  const remaining = me.hand.length - 1;
  const weight = (dish: Dish) => {
    switch (dish) {
      case "wasabi": return remaining > me.sauces + 1 ? 3.7 - me.sauces : 0;
      case "wagyu": return me.sauces ? 9 : next.sauces ? 4.4 : 3;
      case "dumpling": return Math.min(5, 1 + count(me.plate,dish)) + Math.min(1.8, remaining * 0.35);
      case "dessert": return count(me.plate,dish) % 2 ? 5 : remaining ? 2.4 : 1;
      case "tea": return !me.tea ? 6 : me.tea + 1 < bestTea ? 0.5 : s.course === 3 ? 4 : 1.7;
      case "chili": return next.sauces || count(next.plate,"dumpling") > 1 ? 4.1 : 1.6;
      case "hotpot": return 2.7 + count(next.plate,dish) * 0.35;
    }
  };
  const card = me.hand.reduce((a,b) => weight(a.dish) >= weight(b.dish) ? a : b);
  return { type: "pick", turn: s.turn, card: card.id };
}