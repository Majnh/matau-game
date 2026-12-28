import type { ScoreStepEvent, SoloCommand, SoloRunView } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { BalatroPlayingCard } from "../cards/BalatroPlayingCard";
import { DECK_BACK_POS, enhancerSliceStyle } from "../cards/sprites";
import { useTouchReorder } from "../cards/useTouchReorder";
import type { SoloLocale } from "../i18n/solo-i18n";
import { useMobileViewport } from "../modals/MobileRotatePrompt";

const BADGE_COLORS: Record<ScoreStepEvent["badgeKind"], string> = {
  chips: "#009dff", mult: "#FE5F55", xmult: "#FE5F55", money: "#d99b1e",
  retrigger: "#ff9a00", level: "#8867a5", shatter: "#38bdf8",
  debuff: "#FE5F55", blocked: "#FE5F55", balance: "#8867a5",
};

interface HandBottomDockProps {
  run: SoloRunView;
  lang: SoloLocale;
  busy: boolean;
  showHand?: boolean;
  selectedIds: number[];
  scoringIds?: number[];
  activeStep?: ScoreStepEvent;
  onToggleHandCard: (id: number) => void;
  onClearSelection?: () => void;
  onSendCommand: (cmd: SoloCommand) => Promise<boolean>;
  onOpenDeckPeek: () => void;
}

/**
 * Bottom Hand Fan + [Play Hand] [Sort Hand: Rank | Suit] [Discard] + Bottom-Right Deck Pile 44/52
 * Matches docs/references/solo-balatro/10_yt_gameplay_sort_sell_hud.jpg 1:1.
 */
export function HandBottomDock({
  run,
  lang,
  busy,
  showHand = run.phase === "PLAYING_ROUND",
  selectedIds,
  scoringIds,
  activeStep,
  onToggleHandCard,
  onClearSelection,
  onSendCommand,
  onOpenDeckPeek,
}: HandBottomDockProps) {
  const { isMobileLandscape } = useMobileViewport();
  const handIds = run.hand.map((c) => c.id);
  const pointerReorder = useTouchReorder(
    "hand",
    handIds,
    (ids) => void onSendCommand({ type: "reorderHand", ids }),
    busy,
    onToggleHandCard
  );
  const overlapPx = isMobileLandscape
    ? run.hand.length <= 7 ? -4 : run.hand.length <= 9 ? -12 : -20
    : 0;

  const deckPileButton = (
    <button
      type="button"
      title={lang === "vi" ? "Soi nọc bài (Còn lại / Cả bộ)" : "Peek Deck (Remaining / Full Deck)"}
      onClick={() => { balatroSfx.playCardSnap(true); onOpenDeckPeek(); }}
      className="solo-deck-pile group absolute bottom-3 right-2.5 sm:bottom-4 sm:right-4 lg:bottom-5 lg:right-5 z-20 flex flex-col items-center cursor-pointer"
    >
      <div className="solo-deck-pile-card relative h-[60px] w-[45px] sm:h-[98px] sm:w-[73px] lg:h-[132px] lg:w-[98px] transition-transform group-hover:-translate-y-1.5">
        <div className="absolute left-1 top-1 h-full w-full rounded-[5px] opacity-65" style={enhancerSliceStyle(DECK_BACK_POS[run.deckKey] ?? [0, 0])} />
        <div className="relative h-full w-full rounded-[5px] shadow-[0_8px_16px_rgba(0,0,0,0.75)] ring-1 ring-white/25" style={enhancerSliceStyle(DECK_BACK_POS[run.deckKey] ?? [0, 0])} />
      </div>
      <span className="solo-deck-pile-count mt-1 text-xs font-bold text-white/90">
        {run.drawPileCount}/{run.fullDeck.length}
      </span>
    </button>
  );

  if (!showHand) {
    return deckPileButton;
  }

  return (
    <>
      <footer className="solo-hand-dock relative flex flex-col items-center justify-end pt-1 sm:pt-2 sm:pr-24 lg:pr-28 xl:pr-32">
        {run.phase === "PLAYING_ROUND" && (
          <>
            <div className="solo-hand-fan flex flex-wrap items-end justify-center gap-0.5 sm:gap-1.5 lg:gap-2 pt-3 sm:pt-5">
              {run.hand.map((card, idx) => {
                const mid = (run.hand.length - 1) / 2;
                const delta = idx - mid;
                const angle = delta * (isMobileLandscape ? 1.25 : 1.9);
                const archY = Math.abs(delta) * Math.abs(delta) * (isMobileLandscape ? 0.65 : 1.15);
                const isSel = selectedIds.includes(card.id);
                const isUnscoredKicker = isSel && selectedIds.length > 1 && scoringIds !== undefined && scoringIds.length > 0 && !scoringIds.includes(card.id);
                const isHeldHit = activeStep?.sourceType === "held_card" && activeStep.sourceId === card.id;
                const dragBind = pointerReorder.bindItem(card.id);

                return (
                  <div
                    key={card.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSel}
                    {...dragBind.handlers}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggleHandCard(card.id); } }}
                    style={{
                      marginLeft: idx === 0 ? 0 : overlapPx,
                      touchAction: "none",
                      ...dragBind.style,
                    }}
                    className={`cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#009dff] rounded-[6px] transition-opacity ${
                      isSel ? "relative z-30" : "relative"
                    } ${isUnscoredKicker ? "opacity-75 saturate-75" : ""}`}
                  >
                    <BalatroPlayingCard
                      card={card}
                      deckKey={run.deckKey}
                      lang={lang}
                      size="lg"
                      selected={isSel}
                      forced={run.forcedCardId === card.id}
                      scoringHit={isHeldHit}
                      fanAngleDeg={angle}
                      fanOffsetY={archY}
                      compactLift={isMobileLandscape}
                      popBadge={isHeldHit && activeStep ? { text: activeStep.badgeText, color: BADGE_COLORS[activeStep.badgeKind] } : null}
                    />
                  </div>
                );
              })}
            </div>

            <div className="solo-top-count mt-1.5 text-xs font-bold text-white/85">
              {run.hand.length}/{run.handSize}
            </div>

            <div className="solo-hand-controls mt-2.5 flex w-full sm:w-auto flex-wrap items-stretch justify-center gap-1.5 sm:gap-3 pr-14 sm:pr-0">
              <button
                type="button"
                disabled={busy || selectedIds.length === 0 || run.handsLeft <= 0}
                onClick={() => void onSendCommand({ type: "playHand", ids: selectedIds })}
                className="solo-btn solo-btn-blue solo-hand-play-btn min-w-22 sm:min-w-36 lg:min-w-44 px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-lg lg:text-xl"
              >
                Play Hand
              </button>

              <div className="solo-panel solo-hand-sort-box flex flex-col items-center justify-center px-2 py-1 sm:px-3.5 sm:py-2">
                <span className="mb-0.5 sm:mb-1 text-[10px] sm:text-xs leading-none font-bold text-slate-200">Sort Hand</span>
                <div className="flex gap-1 sm:gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => { balatroSfx.playCardSnap(true); void onSendCommand({ type: "sortHand", by: "rank" }); }}
                    className="solo-btn solo-btn-orange px-2 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-sm"
                  >
                    Rank
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => { balatroSfx.playCardSnap(true); void onSendCommand({ type: "sortHand", by: "suit" }); }}
                    className="solo-btn solo-btn-orange px-2 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-sm"
                  >
                    Suit
                  </button>
                  {onClearSelection && selectedIds.length > 0 && (
                    <button
                      type="button"
                      title={lang === "vi" ? "Bỏ chọn tất cả" : "Clear selection"}
                      onClick={() => { balatroSfx.playCardSnap(false); onClearSelection(); }}
                      className="solo-btn solo-btn-slate px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-sm"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={busy || selectedIds.length === 0 || run.discardsLeft <= 0}
                onClick={() => void onSendCommand({ type: "discardHand", ids: selectedIds })}
                className="solo-btn solo-btn-red solo-hand-discard-btn min-w-20 sm:min-w-36 lg:min-w-44 px-3 sm:px-6 py-2 sm:py-3 text-sm sm:text-lg lg:text-xl"
              >
                Discard
              </button>
            </div>
          </>
        )}
      </footer>
      {deckPileButton}
    </>
  );
}
