import { useState } from "react";
import type { ScoreStepEvent, SoloCommand, SoloProfile, SoloRunView } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { BalatroConsumableCard } from "../cards/BalatroConsumableCard";
import { BalatroJokerCard } from "../cards/BalatroJokerCard";
import { CardTooltip, type AttachedTabAction } from "../cards/CardTooltip";
import { canUseConsumableWithSelection, getConsumableTargetRule } from "../i18n/joker-descriptions";
import { TAG_DESCRIPTIONS, pickText, type SoloLocale } from "../i18n/solo-i18n";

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
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [dragJokerId, setDragJokerId] = useState<number | null>(null);
  const [hoverTagIdx, setHoverTagIdx] = useState<number | null>(null);
  const vi = lang === "vi";
  const canInteract = ["BLIND_SELECT", "PLAYING_ROUND", "SHOP", "PACK_OPEN"].includes(run.phase);

  const swapJoker = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= run.jokers.length) return;
    const ids = run.jokers.map((j) => j.id);
    [ids[idx], ids[nextIdx]] = [ids[nextIdx]!, ids[idx]!];
    void onDispatch({ type: "reorderJokers", ids });
  };

  return (
    <>
      <div className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_112px] sm:flex sm:flex-wrap items-start justify-between gap-2 sm:gap-4 px-0.5 sm:px-2">
        <div className="min-w-0 sm:flex-[2.4] sm:min-w-[300px]">
          <div className="solo-tray flex min-h-[68px] sm:min-h-[136px] lg:min-h-[166px] flex-wrap items-center justify-center gap-1.5 sm:gap-3 px-2 py-1.5 sm:px-4 sm:py-2.5">
            {run.jokers.map((j, idx) => {
              const key = `j-${j.id}`;
              const isSel = selectedKey === key;
              const isHit = activeStep?.sourceType === "joker" && (activeStep.sourceId === j.id || activeStep.copiedByJokerId === j.id);
              const actions: AttachedTabAction[] = [];
              if (isSel && canInteract) {
                if (idx > 0 && !run.jokers[idx-1]?.pinned) actions.push({ label: "◀", color: "slate", disabled: busy, onClick: () => swapJoker(idx, -1) });
                if (!j.pinned && idx < run.jokers.length - 1) actions.push({ label: "▶", color: "slate", disabled: busy, onClick: () => swapJoker(idx, 1) });
                if (!j.eternal) {
                  actions.push({
                    label: `Sell $${j.sellValue}`,
                    color: "red",
                    disabled: busy,
                    onClick: () => { setSelectedKey(null); void onDispatch({ type: "sellJoker", id: j.id }); },
                  });
                }
              }

              return (
                <BalatroJokerCard
                  key={j.id}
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
                  onClick={() => { balatroSfx.playCardSnap(!isSel); setSelectedKey(isSel ? null : key); }}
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
              );
            })}
          </div>
          <div className="mt-1 pl-1 text-xs font-bold text-white/80">
            {run.jokers.filter((j) => j.edition !== "negative").length}/{run.jokerSlotLimit}
          </div>
        </div>

        <div className="min-w-0 sm:flex-1 sm:min-w-[210px] sm:max-w-[300px]">
          <div className="solo-tray flex min-h-[68px] sm:min-h-[136px] lg:min-h-[166px] flex-wrap items-center justify-center gap-1.5 sm:gap-3 px-2 py-1.5 sm:px-3 sm:py-2.5">
            {run.consumables.map((c) => {
              const key = `c-${c.id}`;
              const isSel = selectedKey === key;
              const isHit = activeStep?.sourceType === "consumable" && activeStep.sourceId === c.id;
              const rule = getConsumableTargetRule(c);
              const targetOk = rule.max === 0 || (run.hand.length > 0 && canUseConsumableWithSelection(c, selectedHandIds.length));
              const actions: AttachedTabAction[] = isSel && canInteract
                ? [
                    {
                      label: rule.max > 0 && !targetOk ? (vi ? `Chọn ${rule.min}-${rule.max}` : `Pick ${rule.min}-${rule.max}`) : "Use",
                      color: targetOk ? "red" : "slate",
                      disabled: busy || !targetOk,
                      onClick: () => { setSelectedKey(null); void onDispatch({ type: "useConsumable", id: c.id, targetCardIds: rule.max > 0 ? selectedHandIds : undefined }); },
                    },
                    {
                      label: `Sell $${c.sellValue}`,
                      color: "green",
                      disabled: busy,
                      onClick: () => { setSelectedKey(null); void onDispatch({ type: "sellConsumable", id: c.id }); },
                    },
                  ]
                : [];

              return (
                <BalatroConsumableCard
                  key={c.id}
                  item={c}
                  lang={lang}
                  selected={isSel}
                  scoringHit={isHit}
                  notDiscovered={!profile.discovered.includes(c.key)}
                  popBadge={isHit && activeStep ? { text: activeStep.badgeText, color: STEP_COLORS[activeStep.badgeKind] } : null}
                  actions={actions}
                  actionSide="bottom"
                  tooltipPlacement="bottom"
                  onClick={() => { balatroSfx.playCardSnap(!isSel); setSelectedKey(isSel ? null : key); }}
                />
              );
            })}
          </div>
          <div className="mt-1 pr-1 text-right text-xs font-bold text-white/80">
            {run.consumables.filter((c) => !c.negative).length}/{run.consumableSlotLimit}
          </div>
        </div>
      </div>

      {run.queuedTags.length > 0 && (
        <div className="fixed right-2.5 top-1/2 z-40 flex -translate-y-1/2 flex-col gap-2">
          {run.queuedTags.map((tag, idx) => (
            <div
              key={`${tag}-${idx}`}
              onMouseEnter={() => setHoverTagIdx(idx)}
              onMouseLeave={() => setHoverTagIdx(null)}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white/60 bg-[#e9f0f2] text-xs font-black text-[#1c2528] shadow-xl cursor-help"
            >
              <span>{tag.slice(0, 2).toUpperCase()}</span>
              {hoverTagIdx === idx && (
                <div className="absolute right-12 top-1/2 -translate-y-1/2">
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
            </div>
          ))}
        </div>
      )}
    </>
  );
}
