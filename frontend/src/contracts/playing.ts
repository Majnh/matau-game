/**
 * [AUTO-SYNCED CONTRACT FILE — DO NOT EDIT DIRECTLY IN FRONTEND]
 * Source of truth: backend/src/contracts/
 * Run `npm run sync` from the repository root after modifying contracts.
 */

import type { BilingualText } from "./index";

export const BUY_IN_AMOUNTS = [50, 100, 200, 250, 500] as const;
export type BuyInAmount = (typeof BUY_IN_AMOUNTS)[number];

export type CardMove = { type: string; turn: number; cards?: string[]; amount?: number; targetPlayerId?: string };
export type Option = { type: string; label: BilingualText; min?: number; max?: number; targetPlayerId?: string };

export interface PotSlice {
  label: BilingualText;
  amount: number;
  eligibleIds: string[];
}

export type PlayingView = {
  turn: number;
  actor: string;
  stage: BilingualText;
  status: BilingualText;
  stock: number;
  hand: string[];
  board: string[];
  options: Option[];
  phase?: "players" | "dealer" | "finished";
  handBadge?: BilingualText;
  nextSeatLastCardWarning?: boolean;
  comboSuggestions?: { cards: string[]; label: BilingualText }[];
  quickRaises?: { amount: number; label: BilingualText }[];
  myHandStrength?: BilingualText;
  // Public trays keyed by player ID. Discards retain their history after a take.
  discardsBySeat?: Record<string, string[]>;
  eatenBySeat?: Record<string, string[]>;
  meldsBySeat?: Record<string, string[][]>;
  myPhomAnalysis?: {
    melds: string[][];
    waitingPairs: string[][];
    deadwood: string[];
    deadwoodPoints: number;
    lockedEatCards: string[];
    lockReason: BilingualText;
    sendableCards: {card: string; targetMeldLabel: string}[];
  };
  picks?: string[][];
  hint?: string[];
  totalPot?: number;
  pots?: PotSlice[];
  winningCards?: string[];
  showdownHeadline?: BilingualText;
  players: {
    id: string;
    count: number;
    balance?: number;
    bet?: number;
    detail: string | BilingualText;
    roleTag?: "D" | "SB" | "BB" | null;
    streetBet?: number;
    handBadge?: BilingualText;
    checked?: boolean;
    net?: number;
    out?: boolean;
    shown?: string[];
    handRank?: BilingualText;
    isWinner?: boolean;
  }[];
};

export type Account = {
  id: string;
  name: string;
  initial: number;
  borrowed: number;
  balance: number;
  net: number;
  played: number;
};

export type TableBook = {
  slug: string;
  unit: number;
  buyIn?: number;
  rounds: number;
  dealerOffset: number;
  accounts: Account[];
  closedAt?: number;
  log: { round: number; id: string; amount: number; kind: "loan" | "result" }[];
};

export const reactions = ["🍅", "💸", "😘", "🧱", "🌹", "👏", "😂", "🔥"] as const;
export type Reaction = { from: string; to: string; icon: string; at: number };

const numFmt = new Intl.NumberFormat("vi-VN");
/** Direct 1:1 table chip/money display — no confusing ×1000 ₫ conversion */
export const vnd = (points: number) => numFmt.format(points);
export const signedVnd = (points: number) => (points > 0 ? "+" : "") + vnd(points);
