import type {
  GameManifest,
  PlayerSettlementEntry,
  RoomPublicState,
  SettlementReport,
} from "../../contracts";
import { generateHexSeed } from "../../utils/crypto-id";

export function computeSettingsForManifest(
  manifest: GameManifest,
  playerCount: number,
  overrides: Record<string, boolean | number | string> = {}
) {
  const clamped = Math.max(manifest.minPlayers, Math.min(manifest.maxPlayers, Math.max(3, playerCount)));
  const recommendation =
    manifest.recommendationsByPlayerCount.find((r) => r.playerCount === clamped) ??
    manifest.recommendationsByPlayerCount[0] ??
    null;
  const defaults = Object.fromEntries(manifest.settingsSchema.map((f) => [f.key, f.defaultValue]));
  const settings: Record<string, boolean | number | string> = {
    ...defaults,
    ...(recommendation?.recommendedSettings ?? {}),
    ...overrides,
  };
  return { settings, recommendation };
}

export function createDemoSettlement(
  room: RoomPublicState,
  manifest: GameManifest
): SettlementReport {
  const seed = generateHexSeed(32);
  const hash = room.publicSeedHash ?? generateHexSeed(32);
  const entries: PlayerSettlementEntry[] = room.seats.map((seat, idx) => {
    const isWinner = idx === 0;
    const basePts = isWinner ? 28 : Math.max(6, 22 - idx * 5);
    const delta = isWinner ? 15 : idx === 1 ? 6 : -3;
    seat.sessionScore += delta;
    return {
      playerId: seat.playerId,
      displayName: seat.displayName,
      rank: idx + 1,
      isWinner,
      faction:
        manifest.family === "map-sabotage"
          ? idx % 3 === 2
            ? { vi: "Phe Phá Hoại", en: "Saboteur Faction" }
            : { vi: "Phe Thợ Mỏ", en: "Loyal Miners" }
          : { vi: "Đấu Thủ Độc Lập", en: "Solo Contender" },
      revealedHiddenRoles: [
        idx === 0
          ? { vi: "Công Tước Hoàng Kim", en: "Grand Duke" }
          : { vi: "Thuyền Trưởng Đêm", en: "Night Captain" },
      ],
      totalMatchPoints: basePts,
      sessionScoreDelta: delta,
      fateSummary: isWinner
        ? { vi: "Đọc vị chuẩn xác, giữ trọn lá chủ lực tới vòng cuối!", en: "Read every bluff and held the winning combo to the end!" }
        : { vi: "Thiếu 1 nhịp combo ở vòng áp chót.", en: "Fell one combo trigger short in the final round." },
      pointBreakdown: [
        { label: { vi: "Điểm thẻ bài trên bàn", en: "Table Card Points" }, points: basePts - (isWinner ? 8 : 2) },
        { label: { vi: "Thưởng Combo / Bắt bài", en: "Combo & Bluff Bonus" }, points: isWinner ? 8 : 2 },
      ],
      awardBadge: isWinner
        ? { vi: "👑 MVP Bàn Đấu", en: "👑 Table MVP" }
        : idx === 1
          ? { vi: "⚡ Sát Nút", en: "⚡ Close Runner-Up" }
          : undefined,
    };
  });

  return {
    matchId: room.matchId ?? `m_${generateHexSeed(6)}`,
    gameSlug: manifest.slug,
    mode: manifest.family === "map-sabotage" ? "FACTION_VICTORY" : "HIGHEST_COMBO",
    headline: {
      vi: `${entries[0]?.displayName ?? "Nhà vô địch"} thống trị bàn ${manifest.title.vi}!`,
      en: `${entries[0]?.displayName ?? "Champion"} conquers ${manifest.title.en}!`,
    },
    subheadline: {
      vi: "Toàn bộ bộ bài hữu hạn đã đối chiếu khớp 100% với mã Fair Seed.",
      en: "Finite deck conserved 100% against the pre-committed Fair Seed.",
    },
    publicSeedHash: hash,
    revealedSeed: seed,
    entries,
    finishedAtEpochMs: Date.now(),
  };
}
