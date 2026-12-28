/**
 * [AUTO-SYNCED CONTRACT FILE — DO NOT EDIT DIRECTLY IN FRONTEND]
 * Source of truth: backend/src/contracts/
 * Run `npm run sync` from the repository root after modifying contracts.
 */

import type {BilingualText} from "./index";
export type RoyalRole = "duke" | "assassin" | "captain" | "contessa" | "envoy" | "inquisitor";
export type RoyalAction = { turn: number } & (
  | { type: "income" }
  | { type: "unmask"; target: string }
  | { type: "claim"; role: RoyalRole; target?: string }
  | { type: "respond"; challenge: boolean }
  | { type: "lose" | "exchange"; card: string }
  | { type: "inspect"; replace: boolean }
);

export type RowAction = { turn: number } & (
  | { type: "pick"; card: string; cool?: boolean }
  | { type: "take"; row: number }
);
export type Dish = "wasabi" | "wagyu" | "dumpling" | "dessert" | "tea" | "chili" | "hotpot";
export type FeastAction = { type: "pick"; turn: number; card: string };
export type RoyalView = {
  copies: number;
  roleGuide: {role:RoyalRole; name:BilingualText; cost:number; reward:number; effect:BilingualText}[];
  guardEffect: BilingualText;
  phaseHint: BilingualText;
  lossesPending: string[];
  challenge: {
    actor:string; target:string|null; cost:number; reward:number; shielded:boolean;
    correct:BilingualText; wrong:BilingualText;
  } | null;
  phase: "act" | "respond" | "inspect" | "lose" | "exchange";
  turn: number; actor: string; pending: string[]; forced: boolean; price: number; roles: RoyalRole[];
  claim: { role: RoyalRole; target: string | null } | null;
  last: { cost:number; reward:number; shielded:boolean; actor: string; move: RoyalRole | "income" | "unmask"; target: string | null;
    challenger: string | null; truthful: boolean | null; lost: {id: string; role: RoyalRole}[] } | null;
  players: { id:string; coins:number; lives:number; exposed:number; caught:number; guard:boolean; lost:RoyalRole[] }[];
  hand: {id:string; role:RoyalRole}[]; inspected: RoyalRole | null;
};
export type RowPick = { id:string; card:string; cool:boolean };
export type RowMove = RowPick & { row:number; taken:string[]; saved:number };
export type RowView = {
  turn:number; round:number; rows:string[][]; limit:number; deckSize:number;
  moves:RowMove[]; revealed:RowPick[]; choosingRow:string|null;
  players:{ id:string; penalties:number; cards:number; ready:boolean; cooled:boolean }[];
  hand:string[]; selected:RowPick|null;
};
export type FeastView = {
  menu:"classic"|"spicy"|"banquet"; turn:number; course:number;
  players:{ id:string; plate:Dish[]; score:number; tea:number; sauces:number; ready:boolean; remaining:number }[];
  hand:{id:string; dish:Dish}[]; selected:string|null;
};