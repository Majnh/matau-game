import { expect, it } from "vitest";
import type { MatchResult, RoomPlayerSeat } from "../contracts";
import { MatchIsolation } from "./fair-rng";
import { settle } from "./settlement";

const faction = { vi: "Phe mặt trăng", en: "Moon team" };
const role = { vi: "Tiên tri", en: "Seer" };
function fixture() {
  const seats: RoomPlayerSeat[] = ["A","B","C"].map((playerId, seatIndex) => ({
    seatIndex, playerId, displayName: playerId, avatarId: "a", isHost: seatIndex === 0, isReady: false,
    status: "CONNECTED", sessionScore: 10, consecutiveTimeouts: 0
  }));
  const result: MatchResult = {
    mode: "FACTION_VICTORY", headline: { vi: "Phe mặt trăng thắng", en: "Moon team wins" },
    subheadline: { vi: "Hai người sống sót", en: "Two survivors" },
    entries: seats.map(({ playerId }, i) => ({
      playerId, displayName: "override", rank: i < 2 ? 1 : 3, isWinner: i < 2,
      faction: i < 2 ? faction : { vi: "Phe mặt trời", en: "Sun team" }, revealedHiddenRoles: [role],
      totalMatchPoints: 3, sessionScoreDelta: i < 2 ? 2 : -1,
      fateSummary: i < 2 ? { vi: "Sống sót", en: "Survived" } : { vi: "Bị loại", en: "Eliminated" },
      pointBreakdown: [{ label: { vi: "Điểm vòng", en: "Round points" }, points: 3 }]
    }))
  };
  return { seats, result };
}

it("reports tied winners, bilingual roles and cumulative session scores", () => {
  const { seats, result } = fixture();
  const match = MatchIsolation.create();
  const report = settle(result, seats, match, "test", 10);
  expect(report.entries[0]).toMatchObject({ displayName: "A", faction, revealedHiddenRoles: [role] });
  expect(report.entries.filter(e => e.isWinner)).toHaveLength(2);
  expect(report).toMatchObject({ matchId: match.matchId, publicSeedHash: match.publicSeedHash,
    revealedSeed: match.seed, finishedAtEpochMs: 10 });
  settle(result, seats, MatchIsolation.create(), "test", 20);
  expect(seats.map(s => s.sessionScore)).toEqual([14,14,8]);
});

it("rejects mismatched totals, missing translations or duplicate players without partial scoring", () => {
  const { seats, result } = fixture();
  const commit = () => settle(result, seats, MatchIsolation.create(), "test", 10);
  const last = result.entries[2]!;
  last.totalMatchPoints = 4;
  expect(commit).toThrow();
  last.totalMatchPoints = 3;
  last.fateSummary.en = "";
  expect(commit).toThrow();
  last.fateSummary.en = "Eliminated";
  last.playerId = "A";
  expect(commit).toThrow();
  expect(seats.map(s => s.sessionScore)).toEqual([10,10,10]);
});