import type { CSSProperties } from "react";
import type { Edition, Enhancement, PlayingCard } from "../../contracts/solo";

/**
 * Exact 71x95px (and 29x29px chips) pixel grid coordinates for `/solo-assets/*.png`
 * Verified 1:1 against docs/references/balatro-calculator-mit/main.js & visual inspection.
 */

export const CARD_W = 71;
export const CARD_H = 95;

// Enhancers.png is 7 cols x 5 rows (497x475)
export const ENHANCEMENT_POS: Record<Enhancement | "base", [number, number]> = {
  base: [1, 0],
  stone: [5, 0],
  gold: [6, 0],
  bonus: [1, 1],
  mult: [2, 1],
  wild: [3, 1],
  lucky: [4, 1],
  glass: [5, 1],
  steel: [6, 1],
};

export const SEAL_POS: Record<NonNullable<PlayingCard["seal"]>, [number, number]> = {
  gold: [2, 0],
  purple: [4, 4],
  red: [5, 4],
  blue: [6, 4],
};

// All 15 Deck backs + Challenge & Locked deck back on Enhancers.png
export const DECK_BACK_POS: Record<string, [number, number]> = {
  red: [0, 0],
  blue: [0, 2],
  yellow: [1, 2],
  green: [2, 2],
  black: [3, 2],
  magic: [0, 4],
  nebula: [3, 0],
  ghost: [6, 2],
  abandoned: [3, 3],
  checkered: [1, 3],
  zodiac: [3, 4],
  painted: [4, 3],
  anaglyph: [2, 4],
  plasma: [4, 2],
  erratic: [2, 3],
  challenge: [1, 4],
  locked: [4, 0],
};

// Editions.png is 5 cols x 1 row (355x94): [0]=none, [1]=foil, [2]=holo, [3]=polychrome, [4]=debuff X
export const EDITION_COL: Record<Exclude<Edition, "negative"> | "debuff", number> = {
  foil: 1,
  holo: 2,
  polychrome: 3,
  debuff: 4,
};

// chips.png is 5 cols x 2 rows (145x58, 29x29 each)
export const STAKE_CHIP_POS: Record<string, [number, number]> = {
  white: [0, 0],
  red: [1, 0],
  green: [2, 0],
  black: [4, 0],
  blue: [3, 0],
  purple: [0, 1],
  orange: [1, 1],
  gold: [2, 1],
  amber: [3, 1],
  jimbo: [4, 1],
};

/** Percentage-based sprite slice so cards scale crisply to any width while keeping pixelated edges */
export function sheetSliceStyle(
  sheetUrl: string,
  cols: number,
  rows: number,
  col: number,
  row: number
): CSSProperties {
  const xPct = cols <= 1 ? 0 : (col / (cols - 1)) * 100;
  const yPct = rows <= 1 ? 0 : (row / (rows - 1)) * 100;
  return {
    backgroundImage: `url(${sheetUrl})`,
    backgroundSize: `${cols * 100}% ${rows * 100}%`,
    backgroundPosition: `${xPct}% ${yPct}%`,
    backgroundRepeat: "no-repeat",
    imageRendering: "pixelated",
  };
}

export function jokerSliceStyle(pos: [number, number]): CSSProperties {
  return sheetSliceStyle("/solo-assets/Jokers.png", 10, 16, pos[0], pos[1]);
}

export function enhancerSliceStyle(pos: [number, number]): CSSProperties {
  return sheetSliceStyle("/solo-assets/Enhancers.png", 7, 5, pos[0], pos[1]);
}

export function deckFaceSliceStyle(rank: number, suit: number, highContrast: boolean): CSSProperties {
  const url = highContrast ? "/solo-assets/8BitDeck_opt2.png" : "/solo-assets/8BitDeck.png";
  const col = Math.max(0, Math.min(12, rank - 2));
  const row = Math.max(0, Math.min(3, suit));
  return sheetSliceStyle(url, 13, 4, col, row);
}

export function editionSliceStyle(col: number): CSSProperties {
  return sheetSliceStyle("/solo-assets/Editions.png", 5, 1, col, 0);
}

export function chipSliceStyle(stakeKey: string): CSSProperties {
  const pos = STAKE_CHIP_POS[stakeKey] ?? STAKE_CHIP_POS.white!;
  return sheetSliceStyle("/solo-assets/chips.png", 5, 2, pos[0], pos[1]);
}
