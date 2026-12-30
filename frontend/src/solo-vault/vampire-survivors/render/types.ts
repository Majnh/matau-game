export type VsStageKey =
  | "mad_forest"
  | "inlaid_library"
  | "dairy_plant"
  | "gallo_tower"
  | "cappella_magna"
  | "moongolow"
  | "bone_zone";

export type VsWeaponEffectKind =
  | "whip"
  | "bloody_tear"
  | "magic_wand"
  | "holy_wand"
  | "knife"
  | "thousand_edge"
  | "axe"
  | "death_spiral"
  | "cross"
  | "heaven_sword"
  | "king_bible"
  | "unholy_vespers"
  | "fire_wand"
  | "hellfire"
  | "garlic"
  | "soul_eater"
  | "runetracer"
  | "no_future"
  | "santa_water"
  | "la_borra"
  | "lightning_ring"
  | "thunder_loop"
  | "pentagram"
  | "gorgeous_moon"
  | "gatti_amari"
  | "vicious_hunger"
  | "song_of_mana"
  | "mannajja"
  | "shadow_pinion"
  | "valkyrie_turner"
  | "peachone"
  | "ebony_wings"
  | "vandalier"
  | "phiera"
  | "eight_sparrow"
  | "phieraggi"
  | "clock_lancet"
  | "infinite_corridor"
  | "laurel"
  | "crimson_shroud"
  | "bone"
  | "cherry_bomb"
  | "carrello"
  | "celestial_dusting"
  | "vento_sacro"
  | "fuwalafuwaloo"
  | "victory_sword"
  | "sole_solution";

export type VsPickupKind =
  | "gem_blue"
  | "gem_green"
  | "gem_red"
  | "coin_gold"
  | "chest"
  | "coffin"
  | "pickup_chicken"
  | "pickup_vacuum"
  | "pickup_rosary"
  | "pickup_clock"
  | "pickup_amulet"
  | "floor_item";

export interface VsRenderPlayer {
  palette?: string;
  id: number;
  spriteKey: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number; // -1 or 1
  hp: number;
  maxHp: number;
  invulnTimer: number;
  walkPhase: number;
  coffinProgress: number; // 0 = alive, >0..1 = reviving in coffin
  label?: string;
}

export interface VsRenderEnemy {
  active: boolean;
  spriteKey: string;
  x: number;
  y: number;
  facingX: number;
  radius: number;
  hp: number;
  maxHp: number;
  flashTimer: number; // >0 draws 0.1s white hit-flash
  isBoss?: boolean;
  isRedDeath?: boolean;
  walkOffset?: number;
}

export interface VsRenderProjectile {
  id?: number;
  active: boolean;
  kind: VsWeaponEffectKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  age: number;
  duration: number;
  facingX?: number;
  beam?: number;
  pulse?: boolean;
  ownerX?: number;
  ownerY?: number;
}

export interface VsRenderPickup {
  active: boolean;
  kind: VsPickupKind;
  x: number;
  y: number;
  itemKey?: string;
  value?: number;
  bobOffset?: number;
}

export interface VsRenderLightSource {
  active: boolean;
  x: number;
  y: number;
  spriteKey?: string;
  flickerOffset?: number;
}

export type VsDamageNumberKind = "normal" | "crit" | "heal";

export interface VsRenderDamageNumber {
  active: boolean;
  x: number;
  y: number;
  value: number;
  kind: VsDamageNumberKind;
  age: number;
  duration: number;
}

export interface VsRenderParticle {
  active: boolean;
  x: number;
  y: number;
  color: string;
  size: number;
  alpha: number;
}

export interface VsRenderMarker {
  kind: "chest" | "floor_item" | "coffin";
  x: number;
  y: number;
  label?: string;
}

export interface VsRenderOptions {
  showDamageNumbers: boolean;
  screenShake: boolean;
  reduceFlashing?: boolean;
}

export interface VsRenderState {
  inverse?: boolean;
  stageKey: VsStageKey;
  runTime: number;
  camX: number;
  camY: number;
  freezeTimer: number; // Orologion freeze (>0 draws icy tint)
  rosaryFlashTimer: number; // Rosary white flash (>0..0.35s)
  revivalWaveTimer: number; // Revival blast ring (>0..0.6s)
  revivalWaveX?: number;
  revivalWaveY?: number;
  players: readonly VsRenderPlayer[];
  enemies: readonly VsRenderEnemy[];
  enemyIds?: Int32Array;
  enemyCount?: number;
  projectiles: readonly VsRenderProjectile[];
  projectileIds?: Int32Array;
  projectileCount?: number;
  pickups: readonly VsRenderPickup[];
  pickupIds?: Int32Array;
  pickupCount?: number;
  lightSources: readonly VsRenderLightSource[];
  damageNumbers: readonly VsRenderDamageNumber[];
  damageIds?: Int32Array;
  damageCount?: number;
  particles?: readonly VsRenderParticle[];
  markers?: readonly VsRenderMarker[];
}
