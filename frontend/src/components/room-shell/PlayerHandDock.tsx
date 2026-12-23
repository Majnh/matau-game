import { useState } from "react";
import { BookOpen, Bot, Play, Sparkles, Trophy } from "lucide-react";
import type { GameManifest } from "../../contracts";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import { getSampleCards } from "../../themes/sample-cards";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";
import { HoloCard3D } from "../balatro-ui/HoloCard3D";

interface PlayerHandDockProps {
  manifest: GameManifest;
  seatCount: number;
  isWaiting: boolean;
  isHost: boolean;
  canStart: boolean;
  onAddBot: () => void;
  onStartMatch: () => void;
  onApplyRecommended: () => void;
  onOpenRules: () => void;
  onFinishDemoMatch?: () => void;
}

/**
 * Bottom Tactile Ivory `#F5F2E8` Fanned Hand (`HAND: 4/4` ... `CARDS LEFT: 32`)
 * paired with the iconic 3-Button Balatro Action Trio (`tone_balatro_vivid_table.jpg`).
 */
export function PlayerHandDock({
  manifest,
  seatCount,
  isWaiting,
  isHost,
  canStart,
  onAddBot,
  onStartMatch,
  onApplyRecommended,
  onOpenRules,
  onFinishDemoMatch,
}: PlayerHandDockProps) {
  const { t, pick } = useI18n();
  const lowMotion = useUiPrefs((s) => s.lowMotion);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  const sampleCards = getSampleCards(manifest.slug, manifest.family);
  const displayCount = Math.max(manifest.minPlayers, Math.min(manifest.maxPlayers, Math.max(3, seatCount)));

  return (
    <div className="w-full max-w-3xl space-y-3">
      <div className="flex items-center justify-between px-3">
        <span className="rounded-lg border border-white/15 bg-[#0A1128]/85 px-2.5 py-1 font-display text-xs font-extrabold text-white">
          HAND: {sampleCards.length}/{sampleCards.length}
        </span>
        <span className="hidden sm:inline font-display text-[11px] font-bold text-[#93C5FD]">
          {t("sampleHandLabel")}
        </span>
        <span className="rounded-lg border border-white/15 bg-[#0A1128]/85 px-2.5 py-1 font-display text-xs font-extrabold text-[#FFD600]">
          CARDS LEFT: {displayCount * 10 + 4}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-1">
        {sampleCards.map((card, i) => {
          const title = pick(card.title);
          const tilt = (i - (sampleCards.length - 1) / 2) * 4;
          const drop = Math.abs(i - (sampleCards.length - 1) / 2) * 5;
          return (
            <div
              key={card.id}
              style={{ transform: lowMotion ? undefined : `rotate(${tilt}deg) translateY(${drop}px)` }}
              className="sm:-mx-1 hover:z-30"
            >
              <HoloCard3D
                id={card.id}
                variant="ivory"
                size="md"
                polychrome
                lowMotion={lowMotion}
                selected={selectedCardId === card.id}
                accentHex={card.accentHex}
                cornerTag={card.cornerTag}
                footerTag={card.footerTag}
                title={title}
                subtitle={pick(card.subtitle)}
                tooltipTitle={`${card.cornerTag} · ${title}`}
                tooltipBody={pick(card.tooltip)}
                confirmLabel={t("confirmPlayCard")}
                artwork={<span className="text-3xl">{card.emoji}</span>}
                onPlay={(cid) => setSelectedCardId((cur) => (cur === cid ? null : cid))}
              />
            </div>
          );
        })}
      </div>

      {/* Iconic Balatro 3-Button Action Trio (Red Left | Glowing Cyan Center | Flame Orange Right) */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
        {isWaiting && isHost ? (
          <>
            <ArcadeButton
              variant="red"
              size="md"
              disabled={seatCount >= 8}
              icon={<Bot className="h-4 w-4" aria-hidden="true" />}
              onClick={onAddBot}
            >
              {t("addBotBtn")}
            </ArcadeButton>

            <ArcadeButton
              variant="cyan"
              size="lg"
              disabled={!canStart}
              icon={<Play className="h-5 w-5 fill-current" aria-hidden="true" />}
              onClick={onStartMatch}
            >
              {canStart ? t("startMatchBtn") : t("needMinPlayers", { min: Math.max(3, manifest.minPlayers) })}
            </ArcadeButton>

            <ArcadeButton
              variant="orange"
              size="md"
              icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
              onClick={onApplyRecommended}
            >
              {t("applyRecommendBtn", { n: displayCount })}
            </ArcadeButton>
          </>
        ) : (
          <>
            <ArcadeButton
              variant="orange"
              size="md"
              icon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
              onClick={onOpenRules}
            >
              {t("quickRulesBtn")}
            </ArcadeButton>

            {!isWaiting && isHost && onFinishDemoMatch ? (
              <ArcadeButton
                variant="cyan"
                size="lg"
                icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
                onClick={onFinishDemoMatch}
              >
                {t("simulateSettleBtn")}
              </ArcadeButton>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
