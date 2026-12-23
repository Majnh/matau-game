import {signedVnd} from "../../contracts/playing";
import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { ChevronDown, ChevronUp, Copy, Crown, RefreshCw, ShieldCheck, Shuffle, Trophy, X } from "lucide-react";
import type { SettlementReport } from "../../contracts";
import { soundEngine } from "../../audio/sound-engine";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";
import { RivetedPanel } from "../balatro-ui/RivetedPanel";

interface SettlementModalProps {
  book?: React.ReactNode;
  report: SettlementReport | null;
  isHost: boolean;
  onNewMatch: () => void;
  onSwitchGame: () => void;
  onClose: () => void;
}

export function SettlementModal({
  report, book,
  isHost,
  onNewMatch,
  onSwitchGame,
  onClose,
}: SettlementModalProps) {
  const { t, pick, locale } = useI18n();
  const lowMotion = useUiPrefs((s) => s.lowMotion);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedSeed, setCopiedSeed] = useState(false);

  useEffect(() => {
    if (!report) return;
    soundEngine.playAlert(true);
    setExpandedId(report.entries.find(e=>e.isWinner)?.playerId ?? null);
    if (!lowMotion) {
      void confetti({
        particleCount: 70,
        spread: 68,
        origin: { y: 0.6 },
      });
    }
  }, [report?.matchId, lowMotion]);

  if (!report) return null;

  const copySeedInfo = () => {
    const payload = `Match: ${report.matchId}\nSHA-256: ${report.publicSeedHash}\nRevealed Seed: ${report.revealedSeed}`;
    void navigator.clipboard?.writeText(payload);
    setCopiedSeed(true);
    setTimeout(() => setCopiedSeed(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settlement-headline"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 overscroll-contain backdrop-blur-xs"
    >
      <RivetedPanel accentHex="#FFD600" className="w-full max-w-2xl max-h-[94dvh] overflow-y-auto p-3 space-y-3 sm:p-6 sm:space-y-5">
        {/* Victory Banner */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD600] px-2.5 py-0.5 font-display text-xs font-bold text-[#1A1200]">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              {t("phaseSettlement")}
            </span>
            <h2 id="settlement-headline" className="font-display text-2xl font-bold text-white text-balance">
              {pick(report.headline)}
            </h2>
            <p className="text-xs text-[#F5F2E8]/80">{pick(report.subheadline)}</p>
          </div>
          <button
            type="button"
            aria-label={t("close")}
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {book}
        {/* Ranked Player Entries with Expandable Fate & Point Breakdown */}
        <div className="space-y-2.5">
          {report.entries.slice().sort((a,b)=>a.rank-b.rank).map((entry) => {
            const expanded = expandedId === entry.playerId;
            return (
              <div
                key={entry.playerId}
                className={`rounded-xl border-2 transition-colors ${
                  entry.isWinner
                    ? "border-[#FFD600]/80 bg-gradient-to-r from-[#3B2A06]/70 to-[#141D3D]/90"
                    : "border-white/12 bg-[#0D132A]/90"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : entry.playerId)}
                  aria-expanded={expanded}
                  className="flex w-full flex-col gap-2 p-2.5 text-left cursor-pointer sm:flex-row sm:items-center sm:justify-between sm:p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold ${
                        entry.isWinner ? "bg-[#FFD600] text-[#1A1200]" : "bg-white/10 text-white"
                      }`}
                    >
                      #{entry.rank}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate font-display text-sm font-bold text-white">
                          {entry.displayName}
                        </span>
                        {entry.isWinner ? (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#FFD600]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFD600]">
                            <Crown className="h-3 w-3" aria-hidden="true" />
                            {t("winnerTag")}
                          </span>
                        ) : null}
                        {entry.faction ? (
                          <span className="rounded bg-[#00C2FF]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#00C2FF]">
                            {pick(entry.faction)}
                          </span>
                        ) : null}
                        {entry.awardBadge ? (
                          <span className="rounded bg-[#9333EA]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#E9D5FF]">
                            {pick(entry.awardBadge)}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-pretty text-xs text-[#F5F2E8]/75">
                        {pick(entry.fateSummary)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 shrink-0 sm:gap-3">
                    <div className="flex flex-wrap items-center gap-x-2 text-right font-mono-num sm:block">
                      {report.mode==="TABLE_POINTS" ?
                        <p className={entry.totalMatchPoints<0?"text-rose-300 font-bold":"text-emerald-300 font-bold"}>
                          {signedVnd(entry.totalMatchPoints)}
                        </p> : <>
                      <p className="text-base font-bold text-[#FFD600]">{entry.totalMatchPoints} {report.mode==="LOWEST_PENALTY" ? (locale==="vi"?"phạt":"penalty") : (locale==="vi"?"điểm":"pts")}</p>
                      <p className={`text-[11px] font-bold ${entry.sessionScoreDelta >= 0 ? "text-[#10B981]" : "text-[#FF4747]"}`}>
                        {entry.sessionScoreDelta >= 0 ? `+${entry.sessionScoreDelta}` : entry.sessionScoreDelta} {t("sessionScoreLabel")}
                      </p></>}
                    </div>
                    {expanded ? <ChevronUp className="h-4 w-4 text-white/60" /> : <ChevronDown className="h-4 w-4 text-white/60" />}
                  </div>
                </button>

                {expanded ? (
                  <div className="border-t border-white/10 px-4 py-3 space-y-2 text-xs">
                    {entry.revealedHiddenRoles && entry.revealedHiddenRoles.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {entry.revealedHiddenRoles.map((role, rIdx) => (
                          <span key={rIdx} className="rounded-md border border-[#FFD600]/40 bg-black/40 px-2 py-0.5 font-semibold text-[#FFD600]">
                            🎭 {pick(role)}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <div className="space-y-1">
                      {entry.pointBreakdown.map((item, bIdx) => (
                        <div key={bIdx} className="flex items-center justify-between text-[#F5F2E8]/85">
                          <span>{pick(item.label)}</span>
                          <span className="font-mono-num font-bold text-white">
                            {report.mode==="TABLE_POINTS"?signedVnd(item.points):item.points >= 0 ? `+${item.points}` : item.points}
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
        <RivetedPanel inset className="p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-[#10B981]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {t("fairSeedTitle")}
            </span>
            <button
              type="button"
              onClick={copySeedInfo}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/15 cursor-pointer"
            >
              <Copy className="h-3 w-3" aria-hidden="true" />
              {copiedSeed ? t("copied") : t("copyCode")}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-1 text-[11px] font-mono-num text-white/75">
            <p className="truncate">
              <strong className="text-white/95">{t("publicHashLabel")}:</strong> {report.publicSeedHash}
            </p>
            <p className="truncate">
              <strong className="text-[#FFD600]">{t("revealedSeedLabel")}:</strong> {report.revealedSeed}
            </p>
          </div>
        </RivetedPanel>

        {/* Post-Match Actions: Ván Mới OR Đổi Game Khác */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-1 max-sm:[&>button]:w-full">
          {isHost ? (
            <>
              <ArcadeButton
                variant="orange"
                size="md"
                icon={<Shuffle className="h-4 w-4" aria-hidden="true" />}
                onClick={onSwitchGame}
              >
                {t("switchAnotherGame")}
              </ArcadeButton>
              <ArcadeButton
                variant="cyan"
                size="lg"
                icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
                onClick={onNewMatch}
              >
                {t("newMatchSameGame")}
              </ArcadeButton>
            </>
          ) : (
            <ArcadeButton variant="slate" size="md" onClick={onClose}>
              {t("close")}
            </ArcadeButton>
          )}
        </div>
      </RivetedPanel>
    </div>
  );
}
