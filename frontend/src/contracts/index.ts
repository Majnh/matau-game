/**
 * [AUTO-SYNCED CONTRACT FILE — DO NOT EDIT DIRECTLY IN FRONTEND]
 * Source of truth: backend/src/contracts/
 * Run `npm run sync` from the repository root after modifying contracts.
 */

export type LocaleCode = "vi" | "en";

export type GameFamily =
  | "bluff-hidden-role"
  | "simultaneous-card"
  | "map-sabotage"
  | "press-your-luck"
  | "dice-engine-combo";

export interface BilingualText {
  vi: string;
  en: string;
}

export interface GameVisualTheme {
  id: string;
  tablePrimaryHex: string;
  tableSecondaryHex: string;
  accentGlowHex: string;
  cardBackAccentHex: string;
  ambientParticle: "sparks" | "gold-dust" | "neon-orbs" | "lantern-embers" | "confetti";
  surfaceStyle: "royal-velvet" | "cyber-vortex" | "stone-mine" | "feast-wood" | "arcane-felt";
}

export interface GameSettingField {
  key: string;
  label: BilingualText;
  description: BilingualText;
  type: "boolean" | "number" | "select";
  defaultValue: boolean | number | string;
  minPlayersToEnable?: number;
  step?: number;
  min?: number;
  max?: number;
  options?: Array<{ value: string | number; label: BilingualText; minPlayers?: number }>;
}

export interface PlayerCountRecommendation {
  playerCount: number;
  badge: BilingualText;
  summary: BilingualText;
  recommendedSettings: Record<string, boolean | number | string>;
}

export interface GameManifest {
  slug: string;
  pointTable?: boolean;
  family: GameFamily;
  title: BilingualText;
  tagline: BilingualText;
  quickRules?: BilingualText[];
  cardGuide?: Record<string, { name: BilingualText; effect: BilingualText }>;
  minPlayers: number;
  maxPlayers: number;
  estimatedMinutes: [number, number];
  difficulty: 1 | 2 | 3;
  theme: GameVisualTheme;
  settingsSchema: GameSettingField[];
  recommendationsByPlayerCount: PlayerCountRecommendation[];
}

export type SeatStatus = "CONNECTED" | "DISCONNECTED_GRACE" | "AFK_BOT_CONTROLLED" | "BOT";

export interface RoomPlayerSeat {
  seatIndex: number;
  playerId: string;
  displayName: string;
  avatarId: string;
  isHost: boolean;
  isReady: boolean;
  status: SeatStatus;
  sessionScore: number;
  consecutiveTimeouts: number;
}

export interface PendingRejoinRequest {
  requestId: string;
  previousPlayerId: string;
  requestedName: string;
  previousSeatIndex: number;
  requestedAt: number;
}

export type RoomPhase = "WAITING" | "IN_MATCH" | "SETTLEMENT";

export interface RoomPublicState<TPlayerGameView = unknown> {
  roomCode: string;
  reaction?: import("./playing").Reaction;
  book?: import("./playing").TableBook;
  isLocked: boolean;
  isPublicListed: boolean;
  phase: RoomPhase;
  selectedGameSlug: string;
  manifest?: GameManifest | null;
  recommendation?: PlayerCountRecommendation | null;
  activeGameSettings: Record<string, boolean | number | string>;
  seats: RoomPlayerSeat[];
  spectatorCount: number;
  pendingRejoinRequests: PendingRejoinRequest[];
  turnDeadlineEpochMs: number | null;
  matchId: string | null;
  publicSeedHash: string | null;
  gameView: TPlayerGameView | null;
  settlement: SettlementReport | null;
}

export interface PlayerSettlementEntry {
  playerId: string;
  displayName: string;
  rank: number;
  isWinner: boolean;
  faction?: BilingualText;
  revealedHiddenRoles?: BilingualText[];
  totalMatchPoints: number;
  sessionScoreDelta: number;
  fateSummary: BilingualText;
  pointBreakdown: Array<{ label: BilingualText; points: number }>;
  awardBadge?: BilingualText;
}

export type MatchResult = Pick<SettlementReport, "mode" | "headline" | "subheadline" | "entries">;

export interface SettlementReport {
  matchId: string;
  gameSlug: string;
  mode: "LAST_STANDING" | "LOWEST_PENALTY" | "HIGHEST_COMBO" | "FACTION_VICTORY" | "TABLE_POINTS";
  headline: BilingualText;
  subheadline: BilingualText;
  publicSeedHash: string;
  revealedSeed: string;
  entries: PlayerSettlementEntry[];
  finishedAtEpochMs: number;
}

/**
 * Standard pure-TypeScript plugin interface every game on MaTau Game implements.
 * Enables the Zero-Token CPU Audit Harness to simulate 600 matches automatically.
 */
export interface MaTauGamePlugin<TState = unknown, TAction = unknown, TView = unknown> {
  manifest: GameManifest;
  getRecommendedSettings(playerCount: number): Record<string, boolean | number | string>;
  setupMatch(params: {
    /** Server-only. Never send to a viewer before settlement. */
    seed: string;
    matchId: string;
    stacks?: Record<string,number>;
    dealerIndex?: number;
    players: Array<{ playerId: string; displayName: string; seatIndex: number }>;
    settings: Record<string, boolean | number | string>;
  }): TState;
  isMatchOver(state: TState): boolean;
  getPendingActorIds(state: TState): string[];
  applyAction(state: TState, playerId: string, action: TAction): TState;
  getBotAction(state: TState, botPlayerId: string): TAction;
  getPlayerView(state: TState, viewerPlayerId: string): TView;
  getSpectatorView(state: TState): TView;
  /** Secret tokens/card IDs that MUST NEVER appear in another player's view or spectator view */
  getForbiddenTokensForViewer?(state: TState, viewerPlayerId: string | null): string[];
  /** Optional invariant check (e.g. total physical cards conserved === initial deck size) */
  checkInvariant?(state: TState): string | null;
  settleMatch(state: TState): MatchResult;
}

export type RoomProfile = { displayName: string; avatarId: string };
export type RoomCommand =
  | ({ type: "join"; guestToken: string; spectator?: boolean } & RoomProfile)
  | ({ type: "rename" } & RoomProfile)
  | { type: "select"; slug: string }
  | { type: "settings"; patch: RoomPublicState["activeGameSettings"] }
  | { type: "lock"; locked: boolean }
  | { type: "kick" | "ban"; playerId: string }
  | { type: "review"; requestId: string; decision: "seat" | "spectator" | "reject" }
  | { type:"react";to:string;icon:string }
  | { type: "ready"; ready?: boolean }
  | { type: "refill"; amount?: number }
  | { type: "action"; matchId: string; action: unknown }
  | { type: "closeBook" | "addBot" | "recommend" | "start" | "leave" | "waiting" };

export type RoomEvent =
  | { type: "state"; playerId: string; state: RoomPublicState }
  | { type: "pending" | "error" | "removed" };
