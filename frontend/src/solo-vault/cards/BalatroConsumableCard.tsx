import type { ConsumableInstance } from "../../contracts/solo";
import { describeConsumable } from "../i18n/joker-descriptions";
import {
  TAROT_INFO,
  type SoloLocale,
} from "../i18n/solo-i18n";
import { useSoloStore } from "../store/soloStore";
import { CardActionTabs, CardTooltip, type AttachedTabAction } from "./CardTooltip";
import { ConsumablePixelArt } from "./ConsumablePixelArt";
import { enhancerSliceStyle } from "./sprites";
import { useHoverTilt } from "./useHoverTilt";

export { BalatroPackOrVoucherCard } from "./BalatroPackOrVoucherCard";

interface ConsumableCardProps {
  item: ConsumableInstance;
  lang: SoloLocale;
  selected?: boolean;
  scoringHit?: boolean;
  notDiscovered?: boolean;
  priceTag?: number;
  popBadge?: { text: string; color: string } | null;
  actions?: AttachedTabAction[];
  actionSide?: "bottom" | "left" | "right";
  tooltipPlacement?: "top" | "bottom";
  onClick?: () => void;
}

export function BalatroConsumableCard({
  item,
  lang,
  selected = false,
  scoringHit = false,
  notDiscovered = false,
  priceTag,
  popBadge = null,
  actions,
  actionSide = "bottom",
  tooltipPlacement = "bottom",
  onClick,
}: ConsumableCardProps) {
  const { elRef, hovered, selectedOnTouch, onPointerEnter, onPointerMove, onPointerLeave, buildTiltStyle } = useHoverTilt(5.4, selected);
  const run = useSoloStore((s) => s.snapshot?.run);

  const isTarot = item.set === "tarot";
  const isPlanet = item.set === "planet";
  const tarot = isTarot ? TAROT_INFO[item.key] : undefined;
  const desc = describeConsumable(item, lang, run, priceTag !== undefined);

  const badgeColor = isTarot ? "#8867a5" : isPlanet ? "#00a7ca" : "#2e76fd";
  const badgeText = isTarot ? "Tarot" : isPlanet ? "Planet" : "Spectral";

  return (
    <div
      ref={elRef}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={(e) => {
        if (selected) e.currentTarget.blur();
        onClick?.();
      }}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={{
        ...buildTiltStyle(selected ? -10 : 0),
        animationDelay: `${-(item.id % 7) * 0.35}s`,
      }}
      className={`solo-idle-float solo-card-snap solo-card-consumable relative h-[102px] w-[76px] sm:h-[120px] sm:w-[90px] lg:h-[138px] lg:w-[103px] select-none outline-none focus-visible:ring-2 focus-visible:ring-[#009dff] ${
        selected ? "solo-card-selected" : ""
      } ${hovered || selected ? "z-[70]" : "z-10"} ${scoringHit ? "solo-score-hit z-50" : ""} ${onClick ? "cursor-pointer" : ""}`}
    >
      {priceTag !== undefined && (
        <div className="solo-price-tag absolute -top-6 left-1/2 -translate-x-1/2 rounded border border-[#f3b958] bg-[#182022] px-2 py-0.2 text-xs font-bold text-[#f3b958] shadow">
          ${priceTag}
        </div>
      )}
      {popBadge && (
        <div
          style={{ backgroundColor: popBadge.color }}
          className="absolute -bottom-7 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/50 px-2 py-0.5 text-sm font-bold text-white shadow-xl"
        >
          {popBadge.text}
        </div>
      )}

      <div
        className={`solo-cons-inner relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[6px] border-2 p-1.5 ${
          item.negative ? "invert hue-rotate-180" : ""
        } ${
          isTarot
            ? "border-[#cbb07a] bg-gradient-to-b from-[#e8d7b4] via-[#d2ba89] to-[#b3955e] text-[#2c2111]"
            : isPlanet
            ? "border-[#7ec8e3] bg-gradient-to-b from-[#17364d] via-[#102536] to-[#0a1824] text-[#dff6ff]"
            : "border-[#7aa7ff] bg-gradient-to-b from-[#1e2d66] via-[#141f4d] to-[#0c1130] text-[#e0ecff]"
        } ${
          selected
            ? "ring-2 ring-[#f3b958] shadow-[0_14px_20px_rgba(0,0,0,0.72)]"
            : "shadow-[3px_8px_12px_rgba(0,0,0,0.62)]"
        }`}
      >
        <div className="solo-cons-head truncate rounded bg-black/25 px-1 py-0.2 text-center text-[10px] font-bold uppercase tracking-wider">
          {isTarot ? tarot?.numeral ?? "TAROT" : isPlanet ? "PLANET" : "SPECTRAL"}
        </div>
        <div className="solo-cons-art relative my-0.5 flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded border border-black/25 bg-black/20">
          {item.key === "The Soul" ? (
            <div className="h-14 w-11 solo-pixel" style={enhancerSliceStyle([0, 1])} />
          ) : (
            <ConsumablePixelArt set={item.set} itemKey={item.key} />
          )}
        </div>
        <div className="solo-cons-name truncate text-center text-[11px] leading-tight font-bold">
          {item.key.replace(/^The /, "")}
        </div>
      </div>

      {(hovered || selectedOnTouch) && (
        <CardTooltip lang={lang}
          title={item.key}
          body={desc}
          placement={tooltipPlacement}
          offsetBottomActions={Boolean(actions && actions.length > 0 && actionSide === "bottom")}
          notDiscovered={notDiscovered}
          edition={item.negative ? "negative" : undefined}
          badgeText={badgeText}
          badgeColor={badgeColor}
        />
      )}
      {actions && actions.length > 0 && <CardActionTabs actions={actions} side={actionSide} />}
    </div>
  );
}
