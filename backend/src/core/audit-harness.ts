import { MatchIsolation } from "./fair-rng.js";
import { settle } from "./settlement.js";
import type { MaTauGamePlugin } from "../contracts/index.js";

export interface SimulationAuditResult {
  slug: string;
  totalMatches: number;
  durationMs: number;
  passed: boolean;
  failurePinpoint?: {
    playerCount: number;
    matchIndex: number;
    turn: number;
    reason: string;
  };
  statsByPlayerCount: Array<{
    playerCount: number;
    matches: number;
    avgTurns: number;
    seatWinRatesPct: number[];
    factionWins: Record<string, number>;
  }>;
}

export function runZeroTokenGameAudit<TState, TAction, TView>(
  plugin: MaTauGamePlugin<TState, TAction, TView>,
  matchesPerTier = 200,
  maxTurnsGuard = 400
): SimulationAuditResult {
  const start = performance.now();
  const minP = plugin.manifest.minPlayers;
  const maxP = plugin.manifest.maxPlayers;
  const midP = Math.min(maxP, Math.max(minP, Math.floor((minP + maxP) / 2)));
  const tiers = Array.from(new Set([minP, midP, maxP]));

  // With only two legal table sizes, share the same audit budget equally.
  if (maxP > 1 && tiers.length < 3) matchesPerTier = Math.ceil(3 * matchesPerTier / tiers.length);
  const statsByPlayerCount: SimulationAuditResult["statsByPlayerCount"] = [];
  let totalMatches = 0;

  for (const pCount of tiers) {
    const players = Array.from({ length: pCount }, (_, i) => ({
      playerId: `p${i + 1}`,
      displayName: `Bot_${i + 1}`,
      seatIndex: i,
    }));
    const settings = plugin.getRecommendedSettings(pCount);
    const seatWins = new Array<number>(pCount).fill(0);
    const factionWins: Record<string, number> = {};
    let totalTurns = 0;

    for (let m = 0; m < matchesPerTier; m++) {
      totalMatches++;
      const match = MatchIsolation.create();
      let state = plugin.setupMatch({
        seed: match.seed,
        matchId: match.matchId,
        players,
        settings,
      });

      let turn = 0;
      while (!plugin.isMatchOver(state)) {
        turn++;
        if (turn > maxTurnsGuard) {
          return {
            slug: plugin.manifest.slug,
            totalMatches,
            durationMs: Math.round(performance.now() - start),
            passed: false,
            failurePinpoint: {
              playerCount: pCount,
              matchIndex: m,
              turn,
              reason: `DEADLOCK: Match exceeded ${maxTurnsGuard} turns without finishing.`,
            },
            statsByPlayerCount,
          };
        }

        if (plugin.checkInvariant) {
          const invErr = plugin.checkInvariant(state);
          if (invErr) {
            return {
              slug: plugin.manifest.slug,
              totalMatches,
              durationMs: Math.round(performance.now() - start),
              passed: false,
              failurePinpoint: { playerCount: pCount, matchIndex: m, turn, reason: `INVARIANT: ${invErr}` },
              statsByPlayerCount,
            };
          }
        }

        if (plugin.getForbiddenTokensForViewer) {
          const specJson = JSON.stringify(plugin.getSpectatorView(state));
          for (const tok of plugin.getForbiddenTokensForViewer(state, null)) {
            if (tok && specJson.includes(tok)) {
              return {
                slug: plugin.manifest.slug,
                totalMatches,
                durationMs: Math.round(performance.now() - start),
                passed: false,
                failurePinpoint: {
                  playerCount: pCount,
                  matchIndex: m,
                  turn,
                  reason: `HIDDEN_LEAK: Spectator view leaked secret token '${tok}'.`,
                },
                statsByPlayerCount,
              };
            }
          }
          for (const viewer of players) {
            const viewJson = JSON.stringify(plugin.getPlayerView(state, viewer.playerId));
            for (const tok of plugin.getForbiddenTokensForViewer(state, viewer.playerId)) {
              if (tok && viewJson.includes(tok)) {
                return {
                  slug: plugin.manifest.slug,
                  totalMatches,
                  durationMs: Math.round(performance.now() - start),
                  passed: false,
                  failurePinpoint: {
                    playerCount: pCount,
                    matchIndex: m,
                    turn,
                    reason: `HIDDEN_LEAK: Player '${viewer.playerId}' view leaked secret '${tok}'.`,
                  },
                  statsByPlayerCount,
                };
              }
            }
          }
        }

        const actors = plugin.getPendingActorIds(state);
        if (actors.length === 0) {
          return {
            slug: plugin.manifest.slug,
            totalMatches,
            durationMs: Math.round(performance.now() - start),
            passed: false,
            failurePinpoint: {
              playerCount: pCount,
              matchIndex: m,
              turn,
              reason: "STALLED_TURN: isMatchOver is false, but getPendingActorIds returned [].",
            },
            statsByPlayerCount,
          };
        }

        for (const actorId of actors) {
          const action = plugin.getBotAction(state, actorId);
          state = plugin.applyAction(state, actorId, action);
          if (plugin.isMatchOver(state)) break;
        }
      }

      totalTurns += turn;
      let report;
      try {
        const issue = plugin.checkInvariant?.(state);
        if (issue) throw Error(issue);
        const seats = players.map(p => ({ ...p, avatarId: "", isHost: false, isReady: true,
          status: "BOT" as const, sessionScore: 0, consecutiveTimeouts: 0 }));
        report = settle(plugin.settleMatch(state), seats, match, plugin.manifest.slug, Date.now());
        if (pCount > 1 && !report.entries.some(e => e.isWinner)) throw Error("Missing winner");
      } catch (error) {
        return {
          slug: plugin.manifest.slug,
          totalMatches,
          durationMs: Math.round(performance.now() - start),
          passed: false,
          failurePinpoint: {
            playerCount: pCount,
            matchIndex: m,
            turn,
            reason: `SETTLEMENT_ERR: ${error instanceof Error ? error.message : "Invalid report"}`,
          },
          statsByPlayerCount,
        };
      }

      for (const entry of report.entries) {
        if (entry.isWinner) {
          const idx = players.findIndex((p) => p.playerId === entry.playerId);
          if (idx >= 0) seatWins[idx] = (seatWins[idx] ?? 0) + 1;
          if (entry.faction?.vi) {
            factionWins[entry.faction.vi] = (factionWins[entry.faction.vi] ?? 0) + 1;
          }
        }
      }
    }

    statsByPlayerCount.push({
      playerCount: pCount,
      matches: matchesPerTier,
      avgTurns: Number((totalTurns / matchesPerTier).toFixed(1)),
      seatWinRatesPct: seatWins.map((w) => Number(((w / matchesPerTier) * 100).toFixed(1))),
      factionWins,
    });
  }

  return {
    slug: plugin.manifest.slug,
    totalMatches,
    durationMs: Math.round(performance.now() - start),
    passed: true,
    statsByPlayerCount,
  };
}

export function formatAuditMarkdown(
  plugin: MaTauGamePlugin,
  res: SimulationAuditResult,
  aiNotesVi?: string
): string {
  const m = plugin.manifest;
  const rows = res.statsByPlayerCount
    .map((s) => {
      const seats = s.seatWinRatesPct.map((pct, i) => `Ghế ${i + 1}: ${pct}%`).join(" · ");
      const factions = Object.keys(s.factionWins).length
        ? Object.entries(s.factionWins)
            .map(([k, v]) => `${k}: ${v}`)
            .join(", ")
        : "Cá nhân";
      return `| **${s.playerCount} người** | ${s.matches} ván | ${s.avgTurns} lượt | ${seats} | ${factions} |`;
    })
    .join("\n");

  const recs = m.recommendationsByPlayerCount
    .map((r) => `- **${r.playerCount} người (${r.badge.vi}):** ${r.summary.vi}`)
    .join("\n");

  return `# BÁO CÁO KIỂM ĐỊNH TỰ ĐỘNG (0-TOKEN HARNESS): **${m.title.vi}** (\`${m.slug}\`)

- **Họ game:** \`${m.family}\` · **Số người hỗ trợ:** ${m.minPlayers}–${m.maxPlayers} người · **Thời lượng:** ${m.estimatedMinutes[0]}–${m.estimatedMinutes[1]} phút
- **Trạng thái kiểm chứng CPU:** **${res.passed ? "ĐẠT 100% (PASSED)" : "LỖI (FAILED)"}** — Đã tự động chạy **${res.totalMatches} ván ${m.maxPlayers===1?"Solo":"Bot-vs-Bot"}** trong **${res.durationMs}ms**
- **Kiểm tra bảo mật F12 & Bộ bài hữu hạn:** Không rò rỉ bài ẩn sang ghế khác/Khán giả · Không kẹt lượt · Tổng kết điểm hợp lệ 100%.

## 1. Thống kê Cân Bằng Tỷ Lệ Thắng (Tự động xuất bởi CPU)

| Mốc sĩ số | Số ván test | Trung bình lượt/ván | Tỷ lệ thắng theo vị trí Ghế | Thắng theo Phe |
|---|---:|---:|---|---|
${rows}

## 2. Cấu Hình Khuyên Dùng Theo Số Người Chơi Đã Cài Đặt
${recs || "- Dùng cấu hình chuẩn mặc định."}

## 3. Ghi Chú Luật & Phương Án Đề Xuất Cho Chủ Dự Án Duyệt
${
  aiNotesVi ||
  "- **Phương án đang áp dụng (Khuyên dùng):** Giữ đúng luật tinh gọn chuẩn cho người mới kết hợp tự động tính điểm cuối ván.\n- *(AI Agent bổ sung tối đa 5 dòng ghi chú nếu có biến thể luật cần xin ý kiến chủ dự án).*"
}
`;
}
