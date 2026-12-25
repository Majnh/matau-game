import type { DragEvent } from "react";
import type { PlayingCard } from "../../contracts/solo";
import type { SoloLocale } from "../i18n/solo-i18n";
import { useSoloStore } from "../store/soloStore";
import { CardActionTabs, CardTooltip, type AttachedTabAction } from "./CardTooltip";
import { PlayingCardFace } from "./PlayingCardFace";
import { DECK_BACK_POS, EDITION_COL, editionSliceStyle, ENHANCEMENT_POS, enhancerSliceStyle, SEAL_POS } from "./sprites";
import { useHoverTilt } from "./useHoverTilt";

const SUIT_NAMES_EN = ["Hearts", "Clubs", "Diamonds", "Spades"] as const;
const SUIT_NAMES_VI = ["Cơ ♥", "Chuồn ♣", "Rô ♦", "Bích ♠"] as const;
const RANK_NAMES_EN: Record<number, string> = {
  2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9", 10: "10",
  11: "Jack", 12: "Queen", 13: "King", 14: "Ace",
};

const SEAL_LABELS: Record<NonNullable<PlayingCard["seal"]>, { vi: string; en: string; color: string }> = {
  gold: { vi: "Gold Seal (+$3)", en: "Gold Seal (+$3)", color: "#d99b1e" },
  red: { vi: "Red Seal (Kích lại)", en: "Red Seal (Retrigger)", color: "#fe5f55" },
  blue: { vi: "Blue Seal (Hành tinh)", en: "Blue Seal (Planet)", color: "#009dff" },
  purple: { vi: "Purple Seal (Tarot)", en: "Purple Seal (Tarot)", color: "#8867a5" },
};

const ENHANCE_DESC: Record<NonNullable<PlayingCard["enhancement"]>, { vi: string; en: string }> = {
  bonus: { vi: "+30 Chips cộng thêm", en: "+30 extra Chips" },
  mult: { vi: "+4 Mult", en: "+4 Mult" },
  wild: { vi: "Tính như mọi chất bài", en: "Can be used as any suit" },
  glass: { vi: "X2 Mult · Xác suất 1/4 vỡ lá", en: "X2 Mult · 1 in 4 chance to destroy card" },
  steel: { vi: "X1.5 Mult khi giữ trên tay", en: "X1.5 Mult while this card stays in hand" },
  stone: { vi: "+50 Chips · Không hạng, không chất", en: "+50 Chips · No rank or suit" },
  gold: { vi: "+$3 nếu giữ trên tay cuối vòng", en: "$3 if this card is held in hand at end of round" },
  lucky: { vi: "1/5 cơ hội +20 Mult · 1/15 nhận $20", en: "1 in 5 chance for +20 Mult · 1 in 15 chance to win $20" },
};

export interface BalatroPlayingCardProps {
  card: PlayingCard;
  deckKey?: string;
  lang?: SoloLocale;
  size?: "xs" | "sm" | "md" | "lg";
  selected?: boolean;
  forced?: boolean;
  scoringHit?: boolean;
  shattered?: boolean;
  fanAngleDeg?: number;
  fanOffsetY?: number;
  compactLift?: boolean;
  priceTag?: number;
  popBadge?: { text: string; color: string } | null;
  actions?: AttachedTabAction[];
  tooltipPlacement?: "top" | "bottom";
  showTooltipOnSelect?: boolean;
  draggable?: boolean;
  onClick?: () => void;
  onDragStart?: (e: DragEvent<HTMLDivElement>) => void;
  onDragOver?: (e: DragEvent<HTMLDivElement>) => void;
  onDrop?: (e: DragEvent<HTMLDivElement>) => void;
}

const SIZE_CLASSES = {
  xs: "w-[44px] h-[59px]",
  sm: "w-[58px] h-[78px]",
  md: "solo-card-playing-md w-[71px] h-[95px] lg:w-[86px] lg:h-[115px]",
  lg: "solo-card-playing-lg w-[80px] h-[107px] sm:w-[94px] sm:h-[126px] lg:w-[112px] lg:h-[150px] xl:w-[126px] xl:h-[168px]",
};

export function BalatroPlayingCard({
  card,
  deckKey = "red",
  lang = "en",
  size = "lg",
  selected = false,
  forced = false,
  scoringHit = false,
  shattered = false,
  fanAngleDeg = 0,
  fanOffsetY = 0,
  compactLift = false,
  priceTag,
  popBadge = null,
  actions,
  tooltipPlacement = "top",
  showTooltipOnSelect = false,
  draggable,
  onClick,
  onDragStart,
  onDragOver,
  onDrop,
}: BalatroPlayingCardProps) {
  const highContrast = useSoloStore((s) => s.prefs.highContrastCards);
  const { elRef, hovered, onPointerEnter, onPointerMove, onPointerLeave, buildTiltStyle } = useHoverTilt(5.4, selected);

  const isStone = card.enhancement === "stone";
  const isNegative = card.edition === "negative";
  const baseChipVal = isStone ? 50 : card.rank === 14 ? 11 : card.rank >= 10 ? 10 : card.rank;
  const totalChips = baseChipVal + (card.extraChips || 0);

  const backPos = DECK_BACK_POS[deckKey] ?? DECK_BACK_POS.red!;
  const surfacePos = card.faceDown
    ? backPos
    : ENHANCEMENT_POS[card.enhancement ?? "base"];

  const title = card.faceDown
    ? lang === "vi" ? "Lá bài úp" : "Face-down Card"
    : isStone
    ? lang === "vi" ? "Lá Đá (Stone)" : "Stone Card"
    : lang === "vi"
    ? `${RANK_NAMES_EN[card.rank]} ${SUIT_NAMES_VI[card.suit]}`
    : `${RANK_NAMES_EN[card.rank]} of ${SUIT_NAMES_EN[card.suit]}`;

  const bodyParts = [`+${totalChips} Chips`];
  if (card.enhancement && !isStone) bodyParts.push(ENHANCE_DESC[card.enhancement][lang]);
  const subPills = card.seal
    ? [{ label: SEAL_LABELS[card.seal][lang], color: SEAL_LABELS[card.seal].color }]
    : undefined;

  const liftY = (selected ? (compactLift ? -13 : -22) : 0) + fanOffsetY;

  return (
    <div
      ref={elRef}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-pressed={onClick ? selected : undefined}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onClick={(e) => {
        if (selected && showTooltipOnSelect) e.currentTarget.blur();
        onClick?.();
      }}
      onKeyDown={(e) => { if (onClick && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); } }}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={{ ...buildTiltStyle(liftY, fanAngleDeg), animationDelay: `${-(card.id % 11) * 0.27}s` }}
      className={`solo-idle-float solo-card-snap relative select-none rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-[#009dff] ${
        SIZE_CLASSES[size]
      } ${hovered || (showTooltipOnSelect && selected) ? "z-[70]" : selected ? "z-30" : "z-10"} ${
        selected ? "solo-card-selected ring-2 ring-[#f3b958]" : ""
      } ${forced ? "ring-2 ring-[#FE5F55]" : ""} ${
        scoringHit ? "solo-score-hit z-40" : ""
      } ${shattered ? "solo-card-shatter" : ""} ${onClick ? "cursor-pointer" : ""}`}
    >
      {/* Shop Price Tag */}
      {priceTag !== undefined && (
        <div className="solo-price-tag absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-[#182022] border border-[#f3b958] px-1.5 py-0.2 text-xs font-bold text-[#f3b958] shadow">
          ${priceTag}
        </div>
      )}

      {/* Floating Score Step Pop Badge (+10, +4 Mult, Again!, Debuffed!) */}
      {popBadge && (
        <div
          style={{ backgroundColor: popBadge.color }}
          className="absolute -top-9 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/50 px-2 py-0.5 text-sm font-bold text-white shadow-xl"
        >
          {popBadge.text}
        </div>
      )}

      {/* Card Drop Shadow onto Felt */}
      <div
        className={`relative h-full w-full overflow-hidden rounded-[6px] ${
          selected
            ? "shadow-[0_16px_18px_rgba(0,0,0,0.68)]"
            : "shadow-[3px_7px_10px_rgba(0,0,0,0.55)]"
        } ${isNegative ? "solo-negative-surface" : ""}`}
      >
        {/* Layer 1: Card Base / Enhancement / Deck Back from Enhancers.png */}
        <div className="absolute inset-0 solo-pixel" style={enhancerSliceStyle(surfacePos)} />

        {/* Layer 2: 8-Bit Rank & Suit Face (Crisp contrast even on Glass/Steel/Gold) */}
        {!card.faceDown && !isStone && (
          <PlayingCardFace rank={card.rank} suit={card.suit} highContrast={highContrast}
            className={
              card.enhancement === "glass" || card.enhancement === "steel"
                ? "contrast-125 brightness-[0.97] drop-shadow-[0_0_1px_rgba(255,255,255,0.9)]"
                : ""
            }
          />
        )}

        {/* Layer 3: Foil / Holo / Polychrome Edition Overlay + Dynamic Tilt Glare */}
        {card.edition && card.edition !== "negative" && (
          <>
            <div
              className={`solo-pixel pointer-events-none absolute inset-0 mix-blend-color-dodge opacity-85 ${
                card.edition === "polychrome" ? "solo-poly-anim" : ""
              }`}
              style={editionSliceStyle(EDITION_COL[card.edition])}
            />
            <div
              className={`pointer-events-none absolute inset-0 solo-edition-${card.edition} ${
                card.edition === "polychrome" ? "solo-poly-anim" : ""
              }`}
            />
          </>
        )}

        {/* Layer 4: Wax Seal Stamp from Enhancers.png */}
        {!card.faceDown && card.seal && (
          <div
            className="pointer-events-none absolute inset-0"
            style={enhancerSliceStyle(SEAL_POS[card.seal])}
          />
        )}

        {/* Layer 5: Authentic Giant Red X when Debuffed by Boss Blind (Ref 11) */}
        {card.debuffed && (
          <>
            <div
              className="pointer-events-none absolute inset-0 opacity-95"
              style={editionSliceStyle(EDITION_COL.debuff)}
            />
            <svg
              viewBox="0 0 71 95"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <path
                d="M7 8 L64 87 M64 8 L7 87"
                stroke="#FE5F55"
                strokeWidth="9"
                strokeLinecap="square"
                opacity="0.92"
              />
            </svg>
          </>
        )}
      </div>

      {/* Hover White Tooltip directly ABOVE card (also on tap-select for shop/pack cards) */}
      {(hovered || (showTooltipOnSelect && selected)) && size !== "xs" && (
        <CardTooltip
          lang={lang}
          title={title}
          body={card.faceDown ? "?" : bodyParts.join(" · ")}
          placement={tooltipPlacement}
          debuffed={card.debuffed}
          edition={card.edition}
          badgeText={
            !card.faceDown && card.enhancement
              ? `${card.enhancement.toUpperCase()} Card`
              : undefined
          }
          badgeColor="#646eb7"
          subPills={subPills}
        />
      )}

      {/* Attached Action Tabs (Buy, Use, etc.) */}
      {actions && actions.length > 0 && <CardActionTabs actions={actions} side="bottom" />}
    </div>
  );
}
