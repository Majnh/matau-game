import { score, type State } from "./rules";

export function getSpectatorView(s: State) {
  return { turn: s.turn, round: s.round, rows: s.rows, limit: s.limit, deckSize: s.size,
    moves: s.moves, revealed: s.queue, choosingRow: s.queue[0]?.id ?? null,
    players: s.players.map(p => ({ id: p.id, penalties: score(p), cards: p.hand.length,
      ready: !!p.selected, cooled: p.cooled })),
    hand: [] as string[], selected: null as State["players"][number]["selected"] };
}
export function getPlayerView(s: State, id: string) {
  const me = s.players.find(p => p.id === id)!;
  return { ...getSpectatorView(s), hand: [...me.hand], selected: me.selected };
}
export const getForbiddenTokensForViewer = (s: State, id: string | null) =>
  [s.seed, ...s.reserve, ...s.players.flatMap(p => p.id === id ? [] : p.hand)];