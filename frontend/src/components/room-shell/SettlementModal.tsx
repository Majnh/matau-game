import { signedVnd } from "../../contracts/playing";
import { useEffect, useState, type ReactNode } from "react";
import confetti from "canvas-confetti";
import { ChevronDown, ChevronUp, Copy, Crown, Play, ShieldCheck, Shuffle, Trophy } from "lucide-react";
import type { SettlementReport } from "../../contracts";
import { soundEngine } from "../../audio/sound-engine";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import { AuroraDialog } from "../aurora/AuroraDialog";

interface SettlementModalProps {
  book?: ReactNode;
  report: SettlementReport | null;
  isHost: boolean;
  onNewMatch: () => void;
  onSwitchGame: () => void;
  onClose: () => void;
}

export function SettlementModal({
  report,
  book,
  isHost,
  onNewMatch,
  onSwitchGame,
  onClose,
}: SettlementModalProps) {
  const { t, pick, locale } = useI18n();
  const vi = locale === "vi";
  const lowMotion = useUiPrefs((s) => s.lowMotion);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedSeed, setCopiedSeed] = useState(false);

  useEffect(() => {
    if (!report) return;
    soundEngine.playAlert(true);
    setExpandedId(report.entries.find((e) => e.isWinner)?.playerId ?? null);
    if (!lowMotion) {
      void confetti({ particleCount: 70, spread: 68, origin: { y: 0.6 } });
    }
  }, [report?.matchId, lowMotion]);

  if (!report) return null;

  const copySeedInfo = () => {
    const payload = `Match: ${report.matchId}\nSHA-256: ${report.publicSeedHash}\nRevealed Seed: ${report.revealedSeed}`;
    void navigator.clipboard?.writeText(payload);
    setCopiedSeed(true);
    setTimeout(() => setCopiedSeed(false), 1800);
  };

  const ranked = report.entries.slice().sort((a, b) => a.rank - b.rank);

  return (
    <AuroraDialog
      title={`🏆 ${pick(report.headline)}`}
      className={`settlement-modal${book ? "" : " max-w-2xl"}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 -mt-1 border-b border-white/10 pb-3">
          <p className="text-xs text-[#B8C7D9]">{pick(report.subheadline)}</p>
          <span className="aurora-pill" data-mint="true">
            <Trophy className="h-3 w-3" aria-hidden="true" />
            {vi ? "Ván sạch · CSPRNG" : "Verified · CSPRNG"}
          </span>
        </div>

        <div className={book ? "grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_0.95fr] items-start" : "space-y-4"}>
          <div className="space-y-3">
            {/* Ranked Player Entries with Aurora Winner Spotlight */}
            <div className="space-y-2.5">
              {ranked.map((entry) => {
                const expanded = expandedId === entry.playerId;
                const positive = report.mode === "TABLE_POINTS" ? entry.totalMatchPoints >= 0 : entry.sessionScoreDelta >= 0;

                return (
                  <div
                    key={entry.playerId}
                    className={`rounded-2xl transition-colors ${entry.isWinner ? "settlement-winner" : "settlement-row"}`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : entry.playerId)}
                      aria-expanded={expanded}
                      className="flex w-full flex-col gap-2 p-3 text-left sm:flex-row sm:items-center sm:justify-between sm:p-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono-num text-sm font-extrabold ${
                            entry.isWinner
                              ? "bg-[#88F5CC]/25 text-[#88F5CC] border border-[#88F5CC]/50"
                              : "bg-white/10 text-[#F4F8FC] border border-white/15"
                          }`}
                        >
                          #{entry.rank}
                        </span>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {entry.isWinner ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#F6DC94]/45 bg-[#F6DC94]/16 px-2 py-0.5 text-[10px] font-extrabold text-[#F6DC94]">
                                <Crown className="h-3 w-3" aria-hidden="true" />
                                {t("winnerTag")}
                              </span>
                            ) : null}
                            <span className={`truncate font-extrabold text-[#F4F8FC] ${entry.isWinner ? "text-base" : "text-sm"}`}>
                              {entry.displayName}
                            </span>
                            {entry.faction ? (
                              <span className="rounded-full bg-[#88F5CC]/14 px-2 py-0.5 text-[10px] font-bold text-[#88F5CC]">
                                {pick(entry.faction)}
                              </span>
                            ) : null}
                            {entry.awardBadge ? (
                              <span className="rounded-full bg-[#9A7EFF]/25 px-2 py-0.5 text-[10px] font-bold text-[#E9D5FF]">
                                {pick(entry.awardBadge)}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-pretty text-xs text-[#B8C7D9]">
                            {pick(entry.fateSummary)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 shrink-0 sm:gap-3">
                        <div className="flex flex-wrap items-center gap-x-2 text-right font-mono-num sm:block">
                          {report.mode === "TABLE_POINTS" ? (
                            <p className={`text-lg font-extrabold ${entry.totalMatchPoints < 0 ? "text-[#FF8594]" : "text-[#88F5CC]"}`}>
                              {signedVnd(entry.totalMatchPoints)}
                            </p>
                          ) : (
                            <>
                              <p className="text-base font-extrabold text-[#F6DC94]">
                                {entry.totalMatchPoints}{" "}
                                {report.mode === "LOWEST_PENALTY" ? (vi ? "phạt" : "penalty") : (vi ? "điểm" : "pts")}
                              </p>
                              <p className={`text-[11px] font-bold ${positive ? "text-[#88F5CC]" : "text-[#FF8594]"}`}>
                                {entry.sessionScoreDelta >= 0 ? `+${entry.sessionScoreDelta}` : entry.sessionScoreDelta} {t("sessionScoreLabel")}
                              </p>
                            </>
                          )}
                        </div>
                        {expanded ? <ChevronUp className="h-4 w-4 text-[#B8C7D9]" /> : <ChevronDown className="h-4 w-4 text-[#B8C7D9]" />}
                      </div>
                    </button>

                    {expanded ? (
                      <div className="border-t border-white/10 px-4 py-3 space-y-2 text-xs">
                        {entry.revealedHiddenRoles && entry.revealedHiddenRoles.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {entry.revealedHiddenRoles.map((role, rIdx) => (
                              <span key={rIdx} className="rounded-full border border-[#F6DC94]/40 bg-[#F6DC94]/12 px-2.5 py-0.5 font-semibold text-[#F6DC94]">
                                🎭 {pick(role)}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        <div className="space-y-1">
                          {entry.pointBreakdown.map((item, bIdx) => (
                            <div key={bIdx} className="flex items-center justify-between text-[#F4F8FC]/85">
                              <span>{pick(item.label)}</span>
                              <span className={`font-mono-num font-bold ${item.points < 0 ? "text-[#FF8594]" : "text-[#88F5CC]"}`}>
                                {report.mode === "TABLE_POINTS"
                                  ? signedVnd(item.points)
                                  : item.points >= 0
                                    ? `+${item.points}`
                                    : item.points}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Cryptographic CSPRNG Fair Seed Box */}
            <div className="settlement-seed space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#88F5CC]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  {t("fairSeedTitle")}
                </span>
                <button type="button" onClick={copySeedInfo} className="glass-btn min-h-0 px-2.5 py-1 text-[11px]">
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  {copiedSeed ? t("copied") : t("copyCode")}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-0.5 text-[11px] font-mono-num text-[#B8C7D9]">
                <p className="truncate">
                  <strong className="text-[#F4F8FC]">{t("publicHashLabel")}:</strong> {report.publicSeedHash}
                </p>
                <p className="truncate">
                  <strong className="text-[#F6DC94]">{t("revealedSeedLabel")}:</strong> {report.revealedSeed}
                </p>
              </div>
            </div>
          </div>

          {book ? <div className="min-w-0">{book}</div> : null}
        </div>

        {/* Post-Match Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/10 pt-3 max-sm:[&>button]:w-full">
          {isHost ? (
            <>
              <button type="button" className="mint-cta flex-1 min-h-[44px]" onClick={onNewMatch}>
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                {vi ? "Chia ván mới" : t("newMatchSameGame")}
              </button>
              <button type="button" className="glass-btn min-h-[44px]" onClick={onSwitchGame}>
                <Shuffle className="h-4 w-4" aria-hidden="true" />
                {t("switchAnotherGame")}
              </button>
            </>
          ) : null}
          <button type="button" className="glass-btn min-h-[44px]" onClick={onClose}>
            {t("close")}
          </button>
        </div>
      </div>
    </AuroraDialog>
  );
}
