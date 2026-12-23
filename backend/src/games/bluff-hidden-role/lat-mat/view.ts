import type { RoyalRole } from "../../../contracts/games";
import { active, finalBell, forced, getPendingActorIds, type State } from "./rules";
import type { Card } from "./cards";

export function getSpectatorView(s: State) {
  return { phase: s.phase, turn: s.turn, actor: active(s).id, pending: getPendingActorIds(s),
    forced: forced(s), price: finalBell(s) ? 0 : 7, claim: s.claim, roles: s.roles, copies: s.copies, last: s.last,
    players: s.players.map(p => ({ id: p.id, coins: p.coins, lives: p.hand.length, guard: p.guard,
      exposed: p.exposed, caught: p.caught, lost: p.lost.map(c => c.role) })),
    hand: [] as Card[], inspected: null as RoyalRole | null };
}
export function getPlayerView(s: State, id: string) {
  const p = s.players.find(p => p.id === id)!;
  const inspected = s.phase === "inspect" && active(s).id === id ?
    s.players.find(x => x.id === s.claim!.target)!.hand[0]!.role : null;
  return { ...getSpectatorView(s), hand: p.hand.map(c => ({ ...c })), inspected };
}
export const getForbiddenTokensForViewer = (s: State, id: string | null) => [
  s.deck.seed, ...s.deck.pile.map(c => c.id), ...s.players.flatMap(p => p.id === id ? [] : p.hand.map(c => c.id))
];