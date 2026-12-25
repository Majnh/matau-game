import type { DragEvent } from "react";
import type { Edition, JokerDefinition, JokerInstance } from "../../contracts/solo";
import { ENV } from "../../config/env";
import { useSoloStore } from "../store/soloStore";
import { describeJoker } from "../i18n/joker-descriptions";
import type { SoloLocale } from "../i18n/solo-i18n";
import { CardActionTabs, CardTooltip, type AttachedTabAction } from "./CardTooltip";
import { EDITION_COL, editionSliceStyle, jokerSliceStyle } from "./sprites";
import { useHoverTilt } from "./useHoverTilt";

const RARITY_META: Record<1 | 2 | 3 | 4, { label: string; color: string }> = {
  1: { label: "Common", color: "#009dff" },
  2: { label: "Uncommon", color: "#4BC292" },
  3: { label: "Rare", color: "#FE5F55" },
  4: { label: "Legendary", color: "#8867a5" },
};

interface BalatroJokerCardProps {
  joker: JokerDefinition | JokerInstance;
  lang?: SoloLocale;
  size?: "sm" | "md" | "lg";
  selected?: boolean;
  scoringHit?: boolean;
  notDiscovered?: boolean;
  locked?: boolean;
  priceTag?: number;
  popBadge?: { text: string; color: string } | null;
  actions?: AttachedTabAction[];
  actionSide?: "bottom" | "right" | "left";
  tooltipPlacement?: "top" | "bottom";
  draggable?: boolean;
  onClick?: () => void;
  onDragStart?: (e: DragEvent<HTMLDivElement>) => void;
  onDragOver?: (e: DragEvent<HTMLDivElement>) => void;
  onDrop?: (e: DragEvent<HTMLDivElement>) => void;
}

const SIZE_MAP = {
  sm: "w-[58px] h-[78px]",
  md: "w-[71px] h-[95px]",
  lg: "solo-card-joker-lg w-[76px] h-[102px] sm:w-[90px] sm:h-[120px] lg:w-[106px] lg:h-[142px] xl:w-[116px] xl:h-[155px]",
};

export function BalatroJokerCard({
  joker,
  lang = "en",
  size = "lg",
  selected = false,
  scoringHit = false,
  notDiscovered = false,
  locked = false,
  priceTag,
  popBadge = null,
  actions,
  actionSide = "right",
  tooltipPlacement = "bottom",
  draggable,
  onClick,
  onDragStart,
  onDragOver,
  onDrop,
}: BalatroJokerCardProps) {
  const { elRef, hovered, onPointerEnter, onPointerMove, onPointerLeave, buildTiltStyle } = useHoverTilt(5.4, selected);

  const run = useSoloStore(s => s.snapshot?.run);
  const isInstance = "id" in joker;
  const edition: Edition | undefined = isInstance ? joker.edition : undefined;
  const disabled = isInstance ? joker.disabled : false;
  const faceDown = isInstance ? Boolean(joker.faceDown) : false;
  const eternal = isInstance ? joker.eternal : false;
  const rental = isInstance ? joker.rental : false;
  const perishable = isInstance ? joker.perishableRoundsLeft : undefined;
  const isWee = joker.order === 124;

  const spritePos: [number, number] = locked
    ? [8, 9]
    : faceDown
    ? [9, 9]
    : joker.pos;

  const rarity = RARITY_META[joker.rarity];
  const subPills: { label: string; color: string }[] = [];
  if (eternal) subPills.push({ label: "Eternal", color: "#c75985" });
  if (perishable !== undefined)
    subPills.push({ label: `Perishable (${perishable}/5)`, color: "#646eb7" });
  if (rental) subPills.push({ label: "Rental (-$3/rd)", color: "#d99b1e" });

  return (
    <div
      ref={elRef}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onClick={(e) => {
        if (selected) e.currentTarget.blur();
        onClick?.();
      }}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={{
        ...buildTiltStyle(selected ? -8 : 0),
        animationDelay: `${-((isInstance ? joker.id : joker.order) % 9) * 0.33}s`,
      }}
      className={`solo-idle-float solo-card-snap relative flex items-center justify-center select-none outline-none focus-visible:ring-2 focus-visible:ring-[#009dff] ${
        SIZE_MAP[size]
      } ${selected ? "solo-card-selected" : ""} ${hovered || selected ? "z-[70]" : "z-10"} ${
        scoringHit ? "solo-score-hit z-50" : ""
      } ${onClick ? "cursor-pointer" : ""}`}
    >
      {/* Shop Price Tag */}
      {priceTag !== undefined && (
        <div className="solo-price-tag absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-[#f3b958] bg-[#182022] px-2 py-0.2 text-xs font-bold text-[#f3b958] shadow">
          ${priceTag}
        </div>
      )}

      {/* Floating Score Step Badge (+4 Mult, X3, +$4, Again!) */}
      {popBadge && (
        <div
          style={{ backgroundColor: popBadge.color }}
          className="absolute -bottom-7 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/50 px-2 py-0.5 text-sm font-bold text-white shadow-xl"
        >
          {popBadge.text}
        </div>
      )}

      {/* Sprite Card Surface (Wee Joker renders at mini 68% scale!) */}
      <div
        className={`relative overflow-hidden rounded-[6px] ${
          isWee ? "h-[70%] w-[70%]" : "h-full w-full"
        } ${
          selected
            ? "ring-2 ring-[#f3b958] shadow-[0_14px_20px_rgba(0,0,0,0.72)]"
            : "shadow-[3px_8px_12px_rgba(0,0,0,0.62)]"
        } ${edition === "negative" ? "solo-negative-surface" : ""}`}
      >
        {/* Base Joker Sprite from Jokers.png */}
        <div className="absolute inset-0 solo-pixel" style={jokerSliceStyle(spritePos)} />
        {!ENV.SOLO_SPRITES && (
          <div className="absolute inset-[7%] flex flex-col items-center justify-center gap-1 rounded border border-white/35 px-1 text-center text-white">
            <span aria-hidden="true" className="text-xl leading-none">✦</span>
            <span className="line-clamp-3 break-words text-[clamp(8px,1.2vw,12px)] font-bold leading-tight">
              {locked || faceDown ? "?" : joker.name}
            </span>
          </div>
        )}

        {/* Floating 3D Parallax Soul Layer (y=9) for Hologram & 5 Legendary Jokers */}
        {ENV.SOLO_SPRITES && !locked && !faceDown && joker.soulPos && (
          <div
            className="solo-soul-layer solo-pixel pointer-events-none absolute inset-0"
            style={jokerSliceStyle(joker.soulPos)}
          />
        )}

        {/* Edition Layer (Foil / Holo / Polychrome) + Dynamic Tilt Iridescent Glare */}
        {edition && edition !== "negative" && (
          <>
            <div
              className={`solo-pixel pointer-events-none absolute inset-0 mix-blend-color-dodge opacity-85 ${
                edition === "polychrome" ? "solo-poly-anim" : ""
              }`}
              style={editionSliceStyle(EDITION_COL[edition])}
            />
            <div
              className={`pointer-events-none absolute inset-0 solo-edition-${edition} ${
                edition === "polychrome" ? "solo-poly-anim" : ""
              }`}
            />
          </>
        )}

        {/* Stake Stickers (Eternal / Perishable / Rental) */}
        {eternal && (
          <span
            title="Eternal"
            className="absolute left-1 top-1 rounded-full bg-[#c75985] px-1 text-[9px] font-black text-white shadow"
          >
            ∞
          </span>
        )}
        {rental && (
          <span
            title="Rental"
            className="absolute right-1 top-1 rounded bg-[#f3b958] px-1 text-[9px] font-black text-black shadow"
          >
            $$
          </span>
        )}
        {perishable !== undefined && (
          <span className="absolute bottom-1 right-1 rounded bg-[#646eb7] px-1 text-[9px] font-black text-white shadow">
            ⏳{perishable}
          </span>
        )}

        {/* Giant Red X when Joker is Disabled / Debuffed (Crimson Heart / Perished) */}
        {disabled && (
          <>
            <div
              className="pointer-events-none absolute inset-0 opacity-95"
              style={editionSliceStyle(EDITION_COL.debuff)}
            />
            <svg viewBox="0 0 71 95" className="pointer-events-none absolute inset-0 h-full w-full">
              <path
                d="M7 8 L64 87 M64 8 L7 87"
                stroke="#FE5F55"
                strokeWidth="9"
                strokeLinecap="square"
              />
            </svg>
          </>
        )}
      </div>

      {/* Authentic White Tooltip (hover on desktop, tap-select on touch) */}
      {(hovered || selected) && (
        <CardTooltip
          lang={lang}
          title={locked ? lang==="vi" ? "Joker bị khóa" : "Locked Joker" : faceDown ? "???" : joker.name}
          body={
            locked
              ? lang === "vi"
                ? "Chơi ván thường để mở khóa thẻ Joker này"
                : "Meet unlock condition in an unseeded run"
              : faceDown
              ? lang==="vi" ? "Bị Amber Acorn úp xuống" : "Flipped by Amber Acorn"
              : describeJoker(joker, lang, run)
          }
          placement={tooltipPlacement}
          offsetBottomActions={Boolean(actions && actions.length > 0 && actionSide === "bottom")}
          notDiscovered={notDiscovered}
          debuffed={disabled}
          edition={edition}
          badgeText={!locked && !faceDown ? rarity.label : undefined}
          badgeColor={rarity.color}
          subPills={subPills}
        />
      )}

      {/* Attached Action Tabs (Sell $X, Buy $X, <- ->) */}
      {actions && actions.length > 0 && (
        <CardActionTabs actions={actions} side={actionSide} />
      )}
    </div>
  );
}
