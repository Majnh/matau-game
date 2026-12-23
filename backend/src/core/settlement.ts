import { z } from "zod";
import type { MatchResult, RoomPlayerSeat, SettlementReport } from "../contracts";
import { MatchIsolation } from "./fair-rng";

const label = z.object({ vi: z.string().trim().min(1), en: z.string().trim().min(1) });
const points = z.number().finite();
const result = z.object({
  mode: z.enum(["LAST_STANDING", "LOWEST_PENALTY", "HIGHEST_COMBO", "FACTION_VICTORY", "TABLE_POINTS"]),
  headline: label, subheadline: label,
  entries: z.array(z.object({
    playerId: z.string(), displayName: z.string(), rank: z.number().int().positive(),
    isWinner: z.boolean(), faction: label.optional(), revealedHiddenRoles: label.array().optional(),
    totalMatchPoints: points, sessionScoreDelta: points, fateSummary: label,
    pointBreakdown: z.array(z.object({ label, points })).min(1), awardBadge: label.optional()
  }))
});

export function settle(raw: MatchResult, seats: RoomPlayerSeat[],
  match: ReturnType<typeof MatchIsolation.create>, gameSlug: string, now: number): SettlementReport {
  const parsed = result.parse(raw);
  const entries = new Map(parsed.entries.map(e => [e.playerId, e]));
  if (entries.size !== seats.length || parsed.entries.length !== seats.length) throw Error("Roster mismatch");
  if(parsed.mode==="TABLE_POINTS" && (parsed.entries.some(e=>!Number.isSafeInteger(e.totalMatchPoints) ||
    e.sessionScoreDelta!==e.totalMatchPoints) || parsed.entries.reduce((n,e)=>n+e.sessionScoreDelta,0)!==0))
    throw Error("Unbalanced point table");
  const scores = seats.map(seat => {
    const entry = entries.get(seat.playerId);
    if (!entry || entry.rank > seats.length || (parsed.mode === "FACTION_VICTORY" && !entry.faction))
      throw Error("Invalid result");
    entry.displayName = seat.displayName;
    const sum = entry.pointBreakdown.reduce((total, line) => total + line.points, 0);
    if (Math.abs(sum - entry.totalMatchPoints) > 1e-8) throw Error("Points mismatch");
    return points.parse(seat.sessionScore + entry.sessionScoreDelta);
  });
  const revealedSeed = MatchIsolation.reveal(match);
  seats.forEach((seat, i) => { seat.sessionScore = scores[i]!; });
  return { ...parsed, matchId: match.matchId, gameSlug, publicSeedHash: match.publicSeedHash,
    revealedSeed, finishedAtEpochMs: now };
}
