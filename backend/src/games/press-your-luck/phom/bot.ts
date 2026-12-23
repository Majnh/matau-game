import { mayTake, type State } from "./rules";
import { options } from "./cards";

export function bot(s: State) {
  const p = s.players[s.actor]!;
  if (s.discard) {
    return { type: "discard", cards: [options(p.hand, p.taken)[0]!.c], turn: s.turn };
  }
  if (mayTake(s)) return { type: "take", turn: s.turn };
  return { type: "draw", turn: s.turn };
}
