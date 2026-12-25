import { useState } from "react";
import type { ScoreStepEvent, SoloCommand, SoloProfile, SoloRunView } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { BalatroConsumableCard } from "../cards/BalatroConsumableCard";
import { BalatroJokerCard } from "../cards/BalatroJokerCard";
import { CardTooltip, type AttachedTabAction } from "../cards/CardTooltip";
import { useCardInspect } from "../cards/useCardInspect";
import { useTouchReorder } from "../cards/useTouchReorder";
import { canUseConsumableWithSelection, getConsumableTargetRule } from "../i18n/joker-descriptions";
import { TAG_DESCRIPTIONS, pickText, type SoloLocale } from "../i18n/solo-i18n";
import { useMobileViewport } from "../modals/MobileRotatePrompt";

const STEP_COLORS: Record<ScoreStepEvent["badgeKind"], string> = {
  chips: "#009dff", mult: "#FE5F55", xmult: "#FE5F55", money: "#d99b1e",
  retrigger: "#ff9a00", level: "#8867a5", shatter: "#38bdf8",
  debuff: "#FE5F55", blocked: "#FE5F55", balance: "#8867a5",
};

interface TopJokerConsumableBarProps {
  run: SoloRunView;
  profile: SoloProfile;
  lang: SoloLocale;
  busy: boolean;
  selectedHandIds: number[];
  activeStep?: ScoreStepEvent;
  onDispatch: (cmd: SoloCommand) => Promise<boolean>;
}

export function TopJokerConsumableBar({
  run,
  profile,
  lang,
  busy,
  selectedHandIds,
  activeStep,
  onDispatch,
}: TopJokerConsumableBarProps) {
  const activeKey = useCardInspect((s) => s.activeKey);
  const toggleInspect = useCardInspect((s) => s.toggle);
  const clearInspect = useCardInspect((s) => s.clear);
  const [dragJokerId, setDragJokerId] = useState<number | null>(null);
  const [hoverTagIdx, setHoverTagIdx] = useState<number | null>(null);
  const vi = lang === "vi";
  const canInteract = ["BLIND_SELECT", "PLAYING_ROUND", "SHOP", "PACK_OPEN"].includes(run.phase);
  const { isMobileLandscape } = useMobileViewport();
  const jokerTouch = useTouchReorder(
    "jokers",
    run.jokers.map((j) => j.id),
    (ids) => void onDispatch({ type: "reorderJokers", ids }),
    busy || !canInteract
  );
  const jokerOverlap = isMobileLandscape && run.jokers.length > 5 ? -14 : 0;
  const consOverlap = isMobileLandscape && run.consumables.length > 2 ? -12 : 0;

  const swapJoker = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= run.jokers.length) return;
    const ids = run.jokers.map((j) => j.id);
    [ids[idx], ids[nextIdx]] = [ids[nextIdx]!, ids[idx]!];
    void onDispatch({ type: "reorderJokers", ids });
  };

  return (
    <>
      <div className="solo-top-bar mx-auto grid w-full max-w-6xl grid-cols-[1fr_112px] sm:flex sm:flex-wrap items-start justify-between gap-2 sm:gap-4 px-0.5 sm:px-2">
        <div className="min-w-0 sm:flex-[2.4] sm:min-w-[300px]">
          <div className="solo-tray solo-top-tray flex min-h-[68px] sm:min-h-[136px] lg:min-h-[166px] flex-wrap items-center justify-center gap-1.5 sm:gap-3 px-2 py-1.5 sm:px-4 sm:py-2.5">
            {run.jokers.map((j, idx) => {
              const key = `top-j-${j.id}`;
              const isSel = activeKey === key;
              const isHit = activeStep?.sourceType === "joker" && (activeStep.sourceId === j.id || activeStep.copiedByJokerId === j.id);
              const dragBind = jokerTouch.bindItem(j.id, j.pinned);
              const actions: AttachedTabAction[] = [];
              if (isSel && canInteract) {
                if (idx > 0 && !run.jokers[idx-1]?.pinned) actions.push({ label: "◀", color: "slate", disabled: busy, onClick: () => swapJoker(idx, -1) });
                if (!j.pinned && idx < run.jokers.length - 1) actions.push({ label: "▶", color: "slate", disabled: busy, onClick: () => swapJoker(idx, 1) });
                if (!j.eternal) {
                  actions.push({
                    label: `Sell $${j.sellValue}`,
                    color: "red",
                    disabled: busy,
                    onClick: () => { clearInspect(); void onDispatch({ type: "sellJoker", id: j.id }); },
                  });
                }
              }

              return (
                <div
                  key={j.id}
                  data-solo-inspect-keep="1"
                  {...dragBind.handlers}
                  style={{ marginLeft: idx === 0 ? 0 : jokerOverlap, touchAction: "none", ...dragBind.style }}
                  className={isSel ? "relative z-40" : "relative"}
                >
                  <BalatroJokerCard
                    joker={j}
                    lang={lang}
                    selected={isSel}
                    scoringHit={isHit}
                    notDiscovered={!profile.discovered.includes(j.key)}
                    popBadge={isHit && activeStep ? { text: activeStep.badgeText, color: STEP_COLORS[activeStep.badgeKind] } : null}
                    actions={actions}
                    actionSide="bottom"
                    tooltipPlacement="bottom"
                    draggable={canInteract && !j.pinned}
                    onClick={() => { if (!jokerTouch.shouldSuppressClick()) { balatroSfx.playCardSnap(!isSel); toggleInspect(key); } }}
                    onDragStart={() => setDragJokerId(j.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (j.pinned || dragJokerId === null || dragJokerId === j.id) return;
                      const ids = run.jokers.map((x) => x.id);
                      const from = ids.indexOf(dragJokerId);
                      const to = ids.indexOf(j.id);
                      if (from >= 0 && to >= 0) {
                        ids.splice(from, 1);
                        ids.splice(to, 0, dragJokerId);
                        void onDispatch({ type: "reorderJokers", ids });
                      }
                      setDragJokerId(null);
                    }}
                  />
                </div>
              );
            })}
          </div>
          <div className="solo-top-count mt-1 pl-1 text-xs font-bold text-white/80">
            {run.jokers.filter((j) => j.edition !== "negative").length}/{run.jokerSlotLimit}
          </div>
        </div>

        <div className="min-w-0 sm:flex-1 sm:min-w-[210px] sm:max-w-[300px]">
          <div className="solo-tray solo-top-tray flex min-h-[68px] sm:min-h-[136px] lg:min-h-[166px] flex-wrap items-center justify-center gap-1.5 sm:gap-3 px-2 py-1.5 sm:px-3 sm:py-2.5">
            {run.consumables.map((c, idx) => {
              const key = `top-c-${c.id}`;
              const isSel = activeKey === key;
              const isHit = activeStep?.sourceType === "consumable" && activeStep.sourceId === c.id;
              const rule = getConsumableTargetRule(c);
              const targetOk = rule.max === 0 || (run.hand.length > 0 && canUseConsumableWithSelection(c, selectedHandIds.length));
              const actions: AttachedTabAction[] = isSel && canInteract
                ? [
                    {
                      label: rule.max > 0 && !targetOk ? (vi ? `Chọn ${rule.min}-${rule.max}` : `Pick ${rule.min}-${rule.max}`) : "Use",
                      color: targetOk ? "red" : "slate",
                      disabled: busy || !targetOk,
                      onClick: () => { clearInspect(); void onDispatch({ type: "useConsumable", id: c.id, targetCardIds: rule.max > 0 ? selectedHandIds : undefined }); },
                    },
                    {
                      label: `Sell $${c.sellValue}`,
                      color: "green",
                      disabled: busy,
                      onClick: () => { clearInspect(); void onDispatch({ type: "sellConsumable", id: c.id }); },
                    },
                  ]
                : [];

              return (
                <div key={c.id} data-solo-inspect-keep="1" style={{ marginLeft: idx === 0 ? 0 : consOverlap }} className={isSel ? "relative z-40" : "relative"}>
                  <BalatroConsumableCard
                    item={c}
                    lang={lang}
                    selected={isSel}
                    scoringHit={isHit}
                    notDiscovered={!profile.discovered.includes(c.key)}
                    popBadge={isHit && activeStep ? { text: activeStep.badgeText, color: STEP_COLORS[activeStep.badgeKind] } : null}
                    actions={actions}
                    actionSide="bottom"
                    tooltipPlacement="bottom"
                    onClick={() => { balatroSfx.playCardSnap(!isSel); toggleInspect(key); }}
                  />
                </div>
              );
            })}
          </div>
          <div className="solo-top-count mt-1 pr-1 text-right text-xs font-bold text-white/80">
            {run.consumables.filter((c) => !c.negative).length}/{run.consumableSlotLimit}
          </div>
        </div>
      </div>

      {run.queuedTags.length > 0 && (
        <div className="fixed right-2 top-1/2 z-40 flex -translate-y-1/2 flex-col gap-1.5">
          {run.queuedTags.map((tag, idx) => {
            const tagKey = `qtag-${idx}`;
            const tagOpen = activeKey === tagKey || hoverTagIdx === idx;
            return (
              <button
                key={`${tag}-${idx}`}
                type="button"
                data-solo-inspect-keep="1"
                onClick={() => { balatroSfx.playCardSnap(activeKey !== tagKey); toggleInspect(tagKey); }}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setHoverTagIdx(idx); }}
                onPointerLeave={() => setHoverTagIdx(null)}
                className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border-2 border-white/60 bg-[#e9f0f2] text-xs font-black text-[#1c2528] shadow-xl cursor-pointer"
              >
                <span>{tag.slice(0, 2).toUpperCase()}</span>
                {tagOpen && (
                  <div className="absolute right-11 top-1/2 -translate-y-1/2">
                    <CardTooltip
                      lang={lang}
                      title={`${tag} Tag`}
                      body={TAG_DESCRIPTIONS[tag] ? pickText(TAG_DESCRIPTIONS[tag]!, lang) : tag}
                      placement="top"
                      badgeText={vi ? "Tag Đang Chờ" : "Queued Tag"}
                      badgeColor="#4BC292"
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
