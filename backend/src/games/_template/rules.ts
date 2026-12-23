import type { MaTauGamePlugin, MatchResult } from "../../contracts";
import { deal } from "./cards";

export function setupMatch({ players, seed, settings }: Parameters<MaTauGamePlugin["setupMatch"]>[0]) {
  const ids = players.map(p => p.playerId);
  return { players, cards: deal(ids, seed), turn: 0, limit: ids.length * Number(settings.rounds),
    multiplier: settings.bonus ? 2 : 1 };
}

export type State = ReturnType<typeof setupMatch>;
export type Action = { type: "pass" };
export const isMatchOver = (s: State) => s.turn >= s.limit;
export function getPendingActorIds(s: State) {
  return isMatchOver(s) ? [] : [s.players[s.turn % s.players.length]!.playerId];
}
export function applyAction(s: State, id: string, action: Action) {
  if (getPendingActorIds(s)[0] !== id || action?.type !== "pass") throw Error("Invalid action");
  return { ...s, turn: s.turn + 1 };
}

export function settleMatch(s: State): MatchResult {
  if (!isMatchOver(s)) throw Error("Not finished");
  const value = (id: string) => Number(s.cards[id]!.split("-").pop()) * s.multiplier;
  return {
    mode: "HIGHEST_COMBO",
    headline: { vi: "Kết quả", en: "Results" },
    subheadline: { vi: "Lá cao nhất thắng", en: "Highest card wins" },
    entries: s.players.map(({ playerId, displayName }) => {
      const points = value(playerId);
      const rank = 1 + s.players.filter(p => value(p.playerId) > points).length;
      return { playerId, displayName, rank, isWinner: rank === 1,
        totalMatchPoints: points, sessionScoreDelta: points,
        fateSummary: rank === 1 ? { vi: "Thắng nhờ lá cao nhất", en: "Won with the highest card" } :
          { vi: "Thua vì lá thấp hơn", en: "Lost with a lower card" },
        pointBreakdown: [{ label: { vi: "Giá trị lá sau thưởng", en: "Card value after bonus" }, points }]
      };
    })
  };
}