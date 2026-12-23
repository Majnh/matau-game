import type { State } from "./rules";

export const getSpectatorView = (s: State) => ({ turn: s.turn, card: null });
export const getPlayerView = (s: State, id: string) => ({ turn: s.turn, card: s.cards[id] ?? null });
export const getForbiddenTokensForViewer = (s: State, id: string | null) =>
  Object.entries(s.cards).filter(([owner]) => owner !== id).map(([, card]) => card);