/**
 * [AUTO-SYNCED CONTRACT FILE — DO NOT EDIT DIRECTLY IN FRONTEND]
 * Source of truth: backend/src/contracts/
 * Run `npm run sync` from the repository root after modifying contracts.
 */

import type { BilingualText } from "./index";

export const BUY_IN_AMOUNTS = [50, 100, 200, 250, 500] as const;
export type BuyInAmount = (typeof BUY_IN_AMOUNTS)[number];

export type CardMove = { type: string; turn: number; cards?: string[]; amount?: number };
export type Option = { type: string; label: BilingualText; min?: number; max?: number };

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
    detail: string;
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
