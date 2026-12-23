import type { Card } from "./cards";
import { total, type State } from "./rules";

export function getSpectatorView(s: State) {
  return { menu: s.menu, turn: s.turn, course: s.course,
    players: s.players.map(p => ({ id: p.id, plate: [...p.plate], score: total(p), tea: p.tea,
      sauces: p.sauces, ready: !!p.selected, remaining: p.hand.length })),
    hand: [] as Card[], selected: null as string | null };
}
export function getPlayerView(s: State, id: string) {
  const me = s.players.find(p => p.id === id)!;
  return { ...getSpectatorView(s), hand: me.hand.map(c => ({ ...c })), selected: me.selected };
}
export const getForbiddenTokensForViewer = (s: State, id: string | null) =>
  [s.deck.seed, ...s.deck.pile.map(c => c.id), ...s.players.flatMap(p => p.id === id ? [] : p.hand.map(c => c.id))];