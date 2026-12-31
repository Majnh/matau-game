/**
 * [AUTO-SYNCED CONTRACT FILE — DO NOT EDIT DIRECTLY IN FRONTEND]
 * Source of truth: backend/src/contracts/
 * Run `npm run sync` from the repository root after modifying contracts.
 */

export type VsPowerUpKey =
  | "might" | "armor" | "maxHp" | "recovery" | "cooldown" | "area" | "speed"
  | "duration" | "amount" | "moveSpeed" | "magnet" | "luck" | "growth"
  | "greed" | "curse" | "revival" | "reroll" | "skip" | "banish" | "seal";

export type VsCoopCameraMode = "tether" | "free";
export function vsSlotCap(count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 4) throw new RangeError("Invalid party size");
  return count === 1 ? 6 : 6 - count;
}

export interface VsStageModifiers {
  hyper: boolean;
  hurry: boolean;
  arcanas: boolean;
  inverse: boolean;
  endless: boolean;
  limitBreak: boolean;
}

export interface VsPrefs {
  bgmVolume: number;      // 0..100
  sfxVolume: number;      // 0..100
  damageNumbers: boolean;
  screenShake: boolean;
  showJoystick: boolean;
  language: "vi" | "en";
}

export interface VsProfile {
  schema: 1;
  gold: number;
  powerUps: Record<VsPowerUpKey, number>;
  powerUpSpentGold: number;
  unlockedChars: string[];
  purchasedChars: string[];
  unlockedStages: string[];
  unlockedModifiers: (keyof VsStageModifiers)[];
  unlockedArcanas: number[];
  collection: string[];
  sealedItems: string[];
  bestiaryKills: Record<string, number>;
  bestiaryDeaths: Record<string, number>;
  hyperStages?: string[];
  stageRecords?: Record<string, { bestSeconds: number; clears: number }>;
  stageKills?: Record<string, number>;
  totalKills: number;
  totalRuns: number;
  totalHealed: number;
  beginnersLuckChests: number;
  unlockAll?: boolean;
  prefs: VsPrefs;
}

export interface VsWeaponSummary {
  key: string;
  level: number;
  totalDamage: number;
  dps: number;
  heldSeconds: number;
}

export interface VsRunSummary {
  stageKey: string;
  charKey: string;
  mode: "solo" | "coop";
  victory: boolean;
  survivedSeconds: number;
  levelReached: number;
  goldEarned: number;
  kills: number;
  healed: number;
  weapons: VsWeaponSummary[];
  enemyKills: Record<string, number>;
  killedBy?: string;
  discoveredItems: string[];
  openedCoffins: string[];
  evolved?: boolean;
  curse?: number;
  defeatedRedDeath?: boolean;
  modifiers: VsStageModifiers;
}

export type VsSaveCommand =
  | { type: "buyPowerUp"; key: VsPowerUpKey }
  | { type: "refundPowerUps" }
  | { type: "buyCharacter"; charKey: string }
  | { type: "toggleSeal"; itemKey: string }
  | { type: "updatePrefs"; prefs: Partial<VsPrefs> }
  | { type: "submitRun"; summary: VsRunSummary }
  | { type: "masterUnlock"; enabled: boolean };

export interface VsSaveSnapshot {
  revision: number;
  profile: VsProfile;
  hasAlternateSave: boolean;
}

export interface VsCoopMember {
  slot: number; // 0..3
  userId: string;
  username: string;
  isHost: boolean;
  charKey: string;
  ready: boolean;
  connected: boolean;
}

export interface VsCoopLobbyState {
  code: string;
  phase: "LOBBY" | "PLAYING" | "ENDED";
  stageKey: string;
  modifiers: VsStageModifiers;
  cameraMode: VsCoopCameraMode;
  seed: string;
  maxWeaponsPerPlayer: number; // 2P->4, 3P->3, 4P->2
  members: VsCoopMember[];
}

export type VsCoopClientPacket =
  | { type: "lobby_update"; charKey?: string; ready?: boolean; stageKey?: string; modifiers?: Partial<VsStageModifiers>; cameraMode?: VsCoopCameraMode }
  | { type: "start_match" }
  | { type: "input"; seq: number; dx: number; dy: number }
  | { type: "pick_upgrade"; choiceIndex: number; action?: "pick" | "reroll" | "skip" | "banish" }
  | { type: "claim_chest" }
  | { type: "host_snapshot"; tick: number; payload: VsCoopHostSnapshot }
  | { type: "host_checkpoint"; tick: number; rawStateJson: string };

export interface VsCoopPlayerNet {
  result?: VsRunSummary;
  slot: number;
  x: number;
  y: number;
  facingX: number;
  hp: number;
  maxHp: number;
  coffinProgress: number; // 0 = alive, >0..1 = reviving in coffin
  weapons: [string, number][];
  passives: [string, number][];
}

// Commands applied before the next simulation tick. Guests retain only the checkpoint interval.
export type VsCoopChange = [tick:number, slot:number, dx:number, dy:number]
  | [tick:number, slot:number, action:"pick"|"reroll"|"skip"|"banish"|"claim", index:number];
export interface VsCoopHostSnapshot {
  changes?: VsCoopChange[];
  runTime: number;
  teamLevel: number;
  teamXp: number;
  nextXp: number;
  gold: number;
  kills: number;
  camX: number;
  camY: number;
  modal: "NONE" | "LEVEL_UP" | "CHEST" | "ARCANA" | "LIMIT" | "PAUSE" | "GAME_OVER" | "VICTORY";
  arcanas?: number[];
  chestTier?: 1 | 3 | 5;
  // Optional sparse entity updates between full frames. Removed ids have sprite index -1.
  delta?: boolean;
  // [x,y,value,kind] damage events and [x,y] active torches
  hits?: number[];
  lights?: number[];
  effects?: number[];
  activePickerSlot: number;
  pickerTimeoutSec: number;
  modalChoices?: { kind: "weapon" | "passive" | "evo" | "amulet" | "gold" | "chicken"; key: string; nextLevel: number }[];
  players: VsCoopPlayerNet[];
  // Compact flat numeric tuples for zero-bloat 20Hz Cloudflare DO relay:
  // enemies: [id, spriteIdx, x, y, hpRatio0to100, flagsBitmask]
  enemies: number[];
  // projectiles: [id, kindIdx, x, y, angleDeg, radius]
  projectiles: number[];
  // [id, ageMs, durationMs, facingX, beamLength] on spawn and full frames
  projectileFx?: number[];
  // pickups: [id, kindIdx, x, y]
  pickups: number[];
}

export type VsCoopServerPacket =
  | { type: "lobby"; state: VsCoopLobbyState; selfSlot: number }
  | { type: "guest_input"; slot: number; seq: number; dx: number; dy: number }
  | { type: "guest_pick"; slot: number; choiceIndex: number; action?: "pick" | "reroll" | "skip" | "banish" }
  | { type: "guest_claim_chest"; slot: number }
  | { type: "host_snapshot"; tick: number; payload: VsCoopHostSnapshot }
  | { type: "promote_host"; newHostSlot: number; lastCheckpointJson?: string }
  | { type: "error"; message: string };
