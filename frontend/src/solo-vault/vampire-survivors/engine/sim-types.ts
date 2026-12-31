import type { VsPowerUpKey, VsStageModifiers } from "../../../contracts/vampire-survivors";
import type { VsHeroStats } from "../data/catalog-characters";
import type {
  VsPickupKind,
  VsRenderDamageNumber,
  VsRenderEnemy,
  VsRenderLightSource,
  VsRenderMarker,
  VsRenderPickup,
  VsRenderPlayer,
  VsRenderProjectile,
  VsStageKey,
  VsWeaponEffectKind,
} from "../render/types";
import type { Pool } from "./pool";
import type { SpatialGrid } from "./spatial-grid";
import type { ClockState } from "./step";

export type VsModalState = "ARCANA" | "LIMIT" | "NONE" | "LEVEL_UP" | "CHEST" | "PAUSE" | "GAME_OVER" | "VICTORY";

export interface VsWeaponSlot {
  key: VsWeaponEffectKind;
  level: number;
  cooldownTimer: number;
  evolved: boolean;
  totalDamage: number;
  bonus?: Partial<Record<keyof typeof import("../data/catalog-arcanas").limits, number>>;
  hand?: number;
  acquiredAt: number;
}

export interface VsPassiveSlot {
  key: string;
  level: number;
}

export interface VsLevelUpOption {
  kind: "amulet" | "weapon" | "passive" | "gold" | "chicken";
  key: string;
  nextLevel: number;
  isNew: boolean;
  evoPairKey?: string;
  evoResultKey?: VsWeaponEffectKind;
  evoReady?: boolean;
}

export interface VsChestRewardItem {
  kind: "amulet" | "evo" | "weapon" | "passive" | "gold";
  key: string;
  newLevel: number;
  goldValue?: number;
}

export interface VsPendingChest {
  tier: 1 | 3 | 5;
  bonusGold: number;
  items: VsChestRewardItem[];
}

export interface VsSimEnemy extends VsRenderEnemy {
  id: number;
  kind: string;
  speed: number;
  damage: number;
  xpValue: number;
  knockX: number;
  knockY: number;
  frozen?: number;
  slow?: number;
  guardian?: boolean;
  hitCd: number;
}

export interface VsSimProjectile extends VsRenderProjectile {
  owner: number;
  id: number;
  weaponKey: VsWeaponEffectKind;
  damage: number;
  pierce: number;
  critChance: number;
  critMult: number;
  healOnHit: number;
  orbitAngle: number;
  orbitRadius: number;
  orbitSpeed: number;
  gravity: number;
  boomerang: boolean;
  bounces: boolean;
  launched?: boolean;
  tickCd: number;
  lastHitEnemy: number;
  landingX?: number;
  landingY?: number;
  damageUntil?: number;
}

export interface VsSimPickup extends VsRenderPickup {
  id: number;
  xpValue: number;
  goldValue: number;
  itemKey?: string;
  magnetized: boolean;
  hopTimer: number;
}

export interface VsSimLightSource extends VsRenderLightSource {
  hp: number;
}

export interface VsSimEvents {
  onDamage?: (x:number,y:number,value:number,kind:"normal"|"crit"|"heal")=>void;
  onGem?: () => void;
  onCoin?: () => void;
  onHit?: (crit: boolean) => void;
  onHurt?: () => void;
  onTorch?: () => void;
  onLevelUp?: () => void;
  onChest?: (tier: 1 | 3 | 5) => void;
  onRevival?: () => void;
  onRosary?: () => void;
  onOrologion?: () => void;
  onTrauma?: (amount: number) => void;
}

export interface PlayerState extends VsRenderPlayer {
  status: "ALIVE" | "COFFIN";
  coffinTicks: number;
  downs: number;
  charKey: string;
  stats: VsHeroStats;
  weapons: VsWeaponSlot[];
  passives: VsPassiveSlot[];
  shield: number;
  revivalsUsed: number;
  bloodHp: number;
  healingPulse: number;
  catPower: number;
  banishedItems: string[];
  rerollsLeft: number;
  skipsLeft: number;
  banishesLeft: number;
}

export interface VsSimState extends ClockState {
  players: PlayerState[];
  cameraMode: "free" | "tether";
  maxSlots: number;
  activePickerSlot: number;
  lastPicker: number;
  pickerTicks: number;
  rngState: () => [number, number];
  modal: VsModalState;
  stageKey: VsStageKey;
  charKey: string;
  modifiers: VsStageModifiers;
  powerUps: Record<VsPowerUpKey, number>;
  sealedItems: string[];
  banishedItems: string[];
  rerollsLeft: number;
  skipsLeft: number;
  banishesLeft: number;
  arcanas: number[];
  nextGroove: number;
  season: number;
  shield: number;
  fever: number;
  bloodHp: number;
  healingPulse: number;
  catPower: number;
  coffinActive: boolean;
  revivalsUsed: number;

  player: PlayerState;
  stats: VsHeroStats;
  weapons: VsWeaponSlot[];
  passives: VsPassiveSlot[];
  level: number;
  xp: number;
  nextXp: number;
  pendingLevelUps: number;
  xpFullFlash: number;
  gold: number;
  kills: number;
  healed: number;
  enemyKills: Record<string, number>;
  killedBy?: string;
  discoveredItems: string[];
  openedCoffins: string[];
  defeatedRedDeath: boolean;
  redDeathSpawned: boolean;

  camX: number;
  camY: number;
  centerX: number;
  centerY: number;
  viewW: number;
  viewH: number;
  freezeTimer: number;
  rosaryFlashTimer: number;
  revivalWaveTimer: number;
  revivalWaveX: number;
  revivalWaveY: number;

  spawnTimer: number;
  torchTimer: number;
  bossIndex: number;
  endlessCycle: number;
  levelUpChoices: VsLevelUpOption[];
  pendingChest: VsPendingChest | null;

  pools: {
    enemies: Pool<VsSimEnemy>;
    projectiles: Pool<VsSimProjectile>;
    pickups: Pool<VsSimPickup>;
    damageEvents: Pool<VsRenderDamageNumber>;
  };
  lightSources: VsSimLightSource[];
  markers: VsRenderMarker[];
  grid: SpatialGrid;
  queryBuf: Int32Array;
  gameplayRng: () => number;
  cosmeticRng: () => number;
  events: VsSimEvents;
}

export interface VsStepInput {
  dx: number;
  dy: number;
}

export interface VsHudSlotItem {
  key: string;
  level: number;
  maxLevel?: number;
  evolved?: boolean;
  icon?: string;
}

export interface VsHudSnapshot {
  level: number;
  xp: number;
  nextXp: number;
  xpFullFlash?: boolean;
  runTimeSec: number;
  kills: number;
  gold: number;
  fever?: number;
  shield?: number;
  maxSlots?: number; // 6 in solo, 4/3/2 in 2P/3P/4P co-op
  weapons: readonly VsHudSlotItem[];
  passives: readonly VsHudSlotItem[];
}
