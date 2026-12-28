import type { SoloCommand, SoloProfile, SoloRunView } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { BalatroConsumableCard } from "../cards/BalatroConsumableCard";
import { BalatroJokerCard } from "../cards/BalatroJokerCard";
import { BalatroPlayingCard } from "../cards/BalatroPlayingCard";
import { useCardInspect } from "../cards/useCardInspect";
import { useTouchReorder } from "../cards/useTouchReorder";
import { canUseConsumableWithSelection, checkInstantConsumable, getConsumableTargetRule } from "../i18n/joker-descriptions";
import type { SoloLocale } from "../i18n/solo-i18n";
import { useMobileViewport } from "../modals/MobileRotatePrompt";

interface PackOpeningOverlayProps {
  run: SoloRunView;
  profile: SoloProfile;
  lang: SoloLocale;
  busy: boolean;
  selectedHandIds: number[];
  onToggleHandCard: (id: number) => void;
  onReorderHand: (ids: number[]) => void;
  onDispatch: (cmd: SoloCommand) => Promise<boolean>;
}

const PACK_LABELS: Record<string, string> = {
  arcana: "Arcana Pack",
  celestial: "Celestial Pack",
  standard: "Standard Pack",
  buffoon: "Buffoon Pack",
  spectral: "Spectral Pack",
};

/**
 * 1:1 Balatro Booster Pack Opening Stage:
 * Arcana/Spectral show Fanned Hand Cards above Pack Options; Celestial/Standard/Buffoon show Pack Options + Skip.
 */
export function PackOpeningOverlay({
  run,
  profile,
  lang,
  busy,
  selectedHandIds,
  onToggleHandCard,
  onReorderHand,
  onDispatch,
}: PackOpeningOverlayProps) {
  const activeKey = useCardInspect((s) => s.activeKey);
  const toggleInspect = useCardInspect((s) => s.toggle);
  const clearInspect = useCardInspect((s) => s.clear);
  const { isMobileLandscape } = useMobileViewport();
  const pointerReorder = useTouchReorder("pack-hand", run.hand.map((c) => c.id), onReorderHand, busy, onToggleHandCard);
  const overlapPx = isMobileLandscape ? (run.hand.length <= 7 ? -6 : -16) : 0;
  const pack = run.activePack!;
  const vi = lang === "vi";

  const packTitle = `${
    pack.size === "normal" ? "" : pack.size.charAt(0).toUpperCase() + pack.size.slice(1) + " "
  }${PACK_LABELS[pack.packType] ?? "Booster Pack"}`;

  const nonNegJokers = run.jokers.filter((j) => j.edition !== "negative").length;

  const isFreeSkipPack = pack.cost === 0 && run.shopCards.length + run.shopPacks.length === 0;

  return (
    <div className="solo-pack-pop solo-pack-stage flex flex-1 flex-col items-center justify-between gap-4 py-2">
      {isFreeSkipPack && (
        <div className="flex items-center gap-2 rounded-full border-2 border-white/50 bg-[#1e2628]/90 px-3.5 py-1 text-xs font-bold text-white shadow-lg">
          <span className="-rotate-6 rounded bg-[#FE5F55] px-2 py-0.5 font-black tracking-wider text-white">
            SKIPPED
          </span>
          <span className="text-[#f3b958]">
            {vi ? `Gói miễn phí: ${packTitle}` : `Free Tag Reward: ${packTitle}`}
          </span>
        </div>
      )}
      {/* UPPER HALF: Fanned Hand Cards for Arcana / Spectral Target Selection (Ref 11, 12, 13) */}
      {pack.showHandCardsForTarget && run.hand.length > 0 && (
        <div className="flex w-full flex-col items-center pt-1 sm:pt-4">
          <div className="solo-hand-fan flex flex-wrap items-end justify-center gap-1.5 sm:gap-2">
            {run.hand.map((card, idx) => {
              const mid = (run.hand.length - 1) / 2;
              const delta = idx - mid;
              const angle = delta * (isMobileLandscape ? 1.2 : 2.1);
              const archY = Math.abs(delta) * Math.abs(delta) * (isMobileLandscape ? 0.6 : 1.3);
              const isSelected = selectedHandIds.includes(card.id);
              const dragBind = pointerReorder.bindItem(card.id);
              return (
                <div
                  key={card.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  {...dragBind.handlers}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggleHandCard(card.id); } }}
                  style={{ marginLeft: idx === 0 ? 0 : overlapPx, touchAction: "none", ...dragBind.style }}
                  className={`cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#009dff] rounded-[6px] ${isSelected ? "relative z-30" : "relative"}`}
                >
                  <BalatroPlayingCard
                    card={card}
                    deckKey={run.deckKey}
                    lang={lang}
                    size="lg"
                    selected={isSelected}
                    fanAngleDeg={angle}
                    fanOffsetY={archY}
                    compactLift={isMobileLandscape}
                  />
                </div>
              );
            })}
          </div>
          <div className="solo-pack-hint mt-1 sm:mt-2 text-[10px] sm:text-xs text-white/80">
            {vi
              ? `Đã chọn ${selectedHandIds.length} lá mục tiêu (kéo thả để đổi thứ tự Trái ↔ Phải cho lá Death)`
              : `${selectedHandIds.length} target card(s) selected (drag to reorder Left ↔ Right for Death)`}
          </div>
        </div>
      )}

      {/* LOWER HALF: Pack Cards Row */}
      <div className="my-auto flex flex-wrap items-center justify-center gap-3 sm:gap-6 py-2 sm:py-4">
        {pack.options.map((opt) => {
          const optKey = `pack-opt-${opt.id}`;
          const isFocused = activeKey === optKey;
          const toggle = () => {
            balatroSfx.playCardSnap(!isFocused);
            toggleInspect(optKey);
          };

          if ("order" in opt) {
            const hasRoom = opt.edition === "negative" || nonNegJokers < run.jokerSlotLimit;
            return (
              <div key={opt.id} data-solo-inspect-keep="1">
                <BalatroJokerCard
                  joker={opt}
                  lang={lang}
                  selected={isFocused}
                  notDiscovered={!profile.discovered.includes(opt.key)}
                  tooltipPlacement="top"
                  onClick={toggle}
                  actionSide="bottom"
                  actions={isFocused ? [{
                    label: vi ? "Chọn" : "Select",
                    color: "green",
                    disabled: busy || !hasRoom,
                    onClick: () => { clearInspect(); void onDispatch({ type: "pickPackOption", id: opt.id }); },
                  }] : undefined}
                />
              </div>
            );
          }

          if ("set" in opt) {
            const rule = getConsumableTargetRule(opt);
            const instant = rule.max === 0 ? checkInstantConsumable(opt, run, true, lang) : { ok: true };
            const targetOk = rule.max === 0 ? instant.ok : canUseConsumableWithSelection(opt, selectedHandIds.length);
            const hintLabel = rule.max > 0 && !targetOk
              ? vi ? `Chọn ${rule.min === rule.max ? rule.min : `${rule.min}-${rule.max}`} lá!` : `Pick ${rule.min === rule.max ? rule.min : `${rule.min}-${rule.max}`} card(s)!`
              : !instant.ok
              ? instant.reason ?? (vi ? "Chưa dùng được" : "Cannot use")
              : vi ? "Dùng ngay" : "Use";
            return (
              <div key={opt.id} data-solo-inspect-keep="1">
                <BalatroConsumableCard
                  item={opt}
                  lang={lang}
                  selected={isFocused}
                  notDiscovered={!profile.discovered.includes(opt.key)}
                  tooltipPlacement="top"
                  onClick={toggle}
                  actionSide="bottom"
                  actions={isFocused ? [{
                    label: hintLabel,
                    color: targetOk ? "red" : "slate",
                    disabled: busy || !targetOk,
                    onClick: () => {
                      clearInspect();
                      void onDispatch({ type: "pickPackOption", id: opt.id, targetCardIds: rule.max > 0 ? selectedHandIds : undefined });
                    },
                  }] : undefined}
                />
              </div>
            );
          }

          return (
            <div key={opt.id} data-solo-inspect-keep="1">
              <BalatroPlayingCard
                card={opt}
                deckKey={run.deckKey}
                lang={lang}
                size="lg"
                selected={isFocused}
                showTooltipOnSelect
                onClick={toggle}
                actions={isFocused ? [{
                  label: vi ? "Thêm vào bộ" : "Select",
                  color: "green",
                  disabled: busy,
                  onClick: () => { clearInspect(); void onDispatch({ type: "pickPackOption", id: opt.id }); },
                }] : undefined}
              />
            </div>
          );
        })}
      </div>

      {/* Bottom Banner: [Arcana Pack / Choose 1] + [Skip] (Ref 11, 12, 13) */}
      <div className="solo-pack-footer flex items-center justify-center gap-3 pb-1">
        <div className="solo-panel solo-pack-banner px-6 py-2 text-center">
          <div className="solo-pack-title text-xl font-bold text-white">{packTitle}</div>
          <div className="solo-pack-sub text-sm font-bold text-slate-300">
            {vi ? `Chọn ${pack.choicesLeft}` : `Choose ${pack.choicesLeft}`}
          </div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            balatroSfx.playButtonThock();
            void onDispatch({ type: "skipPack" });
          }}
          className="solo-btn solo-btn-slate solo-pack-skip px-5 py-2.5 text-base"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
