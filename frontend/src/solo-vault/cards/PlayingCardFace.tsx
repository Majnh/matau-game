import { ENV } from "../../config/env";
import { deckFaceSliceStyle } from "./sprites";

export const CARD_SUIT_SYMBOLS = ["♥", "♣", "♦", "♠"];
export const CARD_RANK_LABELS: Partial<Record<number, string>> = { 11: "J", 12: "Q", 13: "K", 14: "A" };

export function PlayingCardFace({ rank, suit, highContrast, className }: {
  rank: number;
  suit: number;
  highContrast: boolean;
  className?: string;
}) {
  if (ENV.SOLO_SPRITES) {
    return <div className={`absolute inset-0 solo-pixel ${className ?? ""}`} style={deckFaceSliceStyle(rank, suit, highContrast)} />;
  }

  const red = suit === 0 || suit === 2;
  const label = CARD_RANK_LABELS[rank] ?? rank;
  const symbol = CARD_SUIT_SYMBOLS[suit];
  return (
    <div aria-hidden="true" className={`absolute inset-0 font-sans font-black leading-none ${
      red ? (highContrast ? "text-[#8e0b31]" : "text-[#ac2447]") : "text-[#162137]"
    }`}>
      <div className="absolute left-[9%] top-[9%] text-sm">{label}</div>
      <div className="absolute inset-0 grid place-items-center text-[clamp(1.35rem,5vw,2.45rem)]">{symbol}</div>
      <div className="absolute bottom-[9%] right-[9%] rotate-180 text-sm">{label}</div>
    </div>
  );
}
