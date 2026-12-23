import { describe, expect, it } from "vitest";
import { runZeroTokenGameAudit, formatAuditMarkdown } from "./audit-harness.js";
import type { MaTauGamePlugin } from "../contracts/index.js";

const mockPlugin: MaTauGamePlugin<
  { round: number; secrets: Record<string, string>; players: string[] },
  { pick: number },
  { round: number; mySecret: string | null }
> = {
  manifest: {
    slug: "smoke-mock",
    family: "simultaneous-card",
    title: { vi: "Bản Thử Máy Kiểm Định", en: "Harness Smoke Check" },
    tagline: { vi: "Kiểm tra máy chạy 600 ván 0-token", en: "600-match 0-token smoke check" },
    minPlayers: 3,
    maxPlayers: 8,
    estimatedMinutes: [5, 10],
    difficulty: 1,
    theme: {
      id: "smoke",
      tablePrimaryHex: "#2563EB",
      tableSecondaryHex: "#1E1B4B",
      accentGlowHex: "#00C2FF",
      cardBackAccentHex: "#FFD600",
      ambientParticle: "sparks",
      surfaceStyle: "cyber-vortex",
    },
    settingsSchema: [],
    recommendationsByPlayerCount: [
      {
        playerCount: 4,
        badge: { vi: "Chuẩn 4 người", en: "4P Standard" },
        summary: { vi: "3 vòng nhanh", en: "Quick 3 rounds" },
        recommendedSettings: { rounds: 3 },
      },
    ],
  },
  getRecommendedSettings: () => ({ rounds: 3 }),
  setupMatch: ({ players }) => ({
    round: 0,
    players: players.map((p) => p.playerId),
    secrets: Object.fromEntries(players.map((p) => [p.playerId, `SECRET_OF_${p.playerId}`])),
  }),
  isMatchOver: (s) => s.round >= 3,
  getPendingActorIds: (s) => (s.round >= 3 ? [] : [s.players[s.round % s.players.length]!]),
  applyAction: (s) => ({ ...s, round: s.round + 1 }),
  getBotAction: () => ({ pick: 1 }),
  getPlayerView: (s, viewerId) => ({ round: s.round, mySecret: s.secrets[viewerId] ?? null }),
  getSpectatorView: (s) => ({ round: s.round, mySecret: null }),
  getForbiddenTokensForViewer: (s, viewerId) =>
    Object.entries(s.secrets)
      .filter(([pid]) => pid !== viewerId)
      .map(([, sec]) => sec),
  checkInvariant: (s) => (Object.keys(s.secrets).length === s.players.length ? null : "Secret count mismatch"),
  settleMatch: (s) => ({
    matchId: "m1",
    gameSlug: "smoke-mock",
    mode: "HIGHEST_COMBO",
    headline: { vi: "Hoàn tất", en: "Done" },
    subheadline: { vi: "Xong", en: "Finished" },
    publicSeedHash: "hash",
    revealedSeed: "seed",
    finishedAtEpochMs: Date.now(),
    entries: s.players.map((pid, idx) => ({
      playerId: pid,
      displayName: pid,
      rank: idx + 1,
      isWinner: idx === 0,
      totalMatchPoints: 10 - idx,
      sessionScoreDelta: idx === 0 ? 1 : 0,
      fateSummary: { vi: "Hợp lệ", en: "Valid" },
      pointBreakdown: [{ label: { vi: "Điểm cơ bản", en: "Base" }, points: 10 - idx }],
    })),
  }),
};

describe("Zero-Token 600-Match Audit Harness", () => {
  it("runs 600 matches across 3P/5P/8P with zero hidden leaks and formats compact report", () => {
    const res = runZeroTokenGameAudit(mockPlugin, 200);
    expect(res.passed).toBe(true);
    expect(res.totalMatches).toBe(600);
    const md = formatAuditMarkdown(mockPlugin, res);
    expect(md).toContain("ĐẠT 100% (PASSED)");
  });
});
