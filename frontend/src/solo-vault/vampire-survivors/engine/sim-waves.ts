import { constrainToStage } from "./stage-bounds";
import { VS_STAGE_MAP, type VsWaveDef } from "../data/catalog-stages";
import type { VsPickupKind } from "../render/types";
import type { VsSimState } from "./sim-types";

export function spawnPickup(
  state: VsSimState,
  kind: VsPickupKind,
  x: number,
  y: number,
  xpValue = 0,
  goldValue = 0,
  itemKey?: string,
): void {
  const id = state.pools.pickups.acquire();
  if (id < 0) return;
  const pk = state.pools.pickups.items[id]!;
  pk.id = id;
  pk.active = true;
  pk.kind = kind;
  pk.x = x;
  pk.y = y;
  constrainToStage(state.stageKey, pk, 18);
  pk.xpValue = xpValue;
  pk.goldValue = goldValue;
  pk.itemKey = itemKey;
  pk.magnetized = false;
  pk.hopTimer = 0;
  pk.bobOffset = state.cosmeticRng() * 6.28;
}

export function spawnDamagePopup(
  state: VsSimState,
  x: number,
  y: number,
  value: number,
  kind: "normal" | "crit" | "heal",
): void {
  const id = state.pools.damageEvents.acquire();
  if (id < 0) return;
  const d = state.pools.damageEvents.items[id]!;
  d.active = true;
  d.x = x + (state.cosmeticRng() - 0.5) * 14;
  d.y = y - 10;
  d.value = value;
  d.kind = kind;
  state.events.onDamage?.(d.x,d.y,value,kind);
  d.age = 0;
  d.duration = kind === "crit" ? 0.65 : 0.48;
}

export function spawnStageFloorItems(state: VsSimState): void {
  const stage = VS_STAGE_MAP[state.stageKey];
  if (!stage) return;
  state.markers.length = 0;
  for (const fi of stage.floorItems) {
    spawnPickup(state, "floor_item", fi.x, fi.y, 0, 0, fi.itemKey);
    state.markers.push({ kind: "floor_item", x: fi.x, y: fi.y, label: fi.itemKey });
  }
  if (stage.coffinPos) {
    spawnPickup(state, "coffin", stage.coffinPos.x, stage.coffinPos.y);
    state.markers.push({
      kind: "coffin",
      x: stage.coffinPos.x,
      y: stage.coffinPos.y,
      label: stage.coffinPos.heroName,
    });
  }
}

function getCurrentWave(waves: readonly VsWaveDef[], runTime: number): VsWaveDef {
  let chosen = waves[0]!;
  for (let i = 0; i < waves.length; i++) {
    if (runTime >= waves[i]!.fromSec) chosen = waves[i]!;
  }
  return chosen;
}

export function spawnEnemyAroundCamera(
  state: VsSimState,
  kind: string,
  spriteKey: string,
  hp: number,
  speed: number,
  damage: number,
  xpValue: number,
  radius: number,
  isBoss = false,
  isRedDeath = false,
): void {
  const id = state.pools.enemies.acquire();
  if (id < 0) return;
  const e = state.pools.enemies.items[id]!;
  const angle = state.gameplayRng() * Math.PI * 2;
  const dist = Math.hypot(state.viewW * 0.56, state.viewH * 0.56) + 48;
  const curse = state.stats.curse;
  const hyperSpd = state.modifiers.hyper ? 1.45 : 1;
  const cycleMult = 1 + state.endlessCycle * 0.85;

  e.id = id;
  e.active = true;
  e.kind = kind;
  e.guardian = false;
  e.frozen = 0;
  e.slow = 0;
  state.enemyKills[kind] ??= 0;
  e.spriteKey = spriteKey;
  e.x = state.player.x + Math.cos(angle) * dist;
  e.y = state.player.y + Math.sin(angle) * dist;
  e.facingX = e.x < state.player.x ? 1 : -1;
  e.radius = radius;
  e.hp = isRedDeath ? hp * state.level : Math.round(hp * curse * cycleMult);
  if (state.modifiers.inverse && !isRedDeath) e.hp = Math.ceil(e.hp * (3 + 0.1 * Math.floor(state.runTime / 60)));
  e.maxHp = e.hp;
  e.speed = speed * (isRedDeath ? 1 : Math.min(1.8, curse) * hyperSpd);
  e.damage = damage;
  e.xpValue = xpValue;
  e.flashTimer = 0;
  e.knockX = 0;
  e.knockY = 0;
  e.hitCd = 0;
  e.isBoss = isBoss;
  e.isRedDeath = isRedDeath;
  e.walkOffset = state.cosmeticRng() * 6.28;
}

function maintainTorches(state: VsSimState, dt: number, narrow: boolean): void {
  state.torchTimer -= dt;
  if (state.torchTimer > 0) return;
  state.torchTimer = 2.6;
  let activeCount = 0;
  for (let i = 0; i < state.lightSources.length; i++) {
    const l = state.lightSources[i]!;
    if (!l.active) continue;
    const dist = Math.hypot(l.x - state.player.x, l.y - state.player.y);
    if (dist > 1100) l.active = false;
    else activeCount++;
  }
  if (activeCount >= 8) return;
  const slot = state.lightSources.find((l) => !l.active);
  if (!slot) return;
  const ang = state.gameplayRng() * Math.PI * 2;
  // Narrow stages need nearby targets on both sides of the corridor.
  const roll = state.gameplayRng();
  const dist = narrow ? 155 + roll * 155 : 360 + roll * 280;
  slot.active = true;
  slot.hp = 1;
  slot.x = state.player.x + Math.cos(ang) * dist;
  slot.y = state.player.y + Math.sin(ang) * dist;
  constrainToStage(state.stageKey, slot, 24);
  slot.spriteKey = "torch";
  slot.flickerOffset = state.cosmeticRng() * 6.28;
}

export function dropTorchLoot(state: VsSimState, x: number, y: number): void {
  state.events.onTorch?.();
  const roll = state.gameplayRng();
  const luckBonus = Math.max(0, state.stats.luck - 1) * 0.08;
  if (state.stageKey !== "bone_zone" && roll < 0.14 + luckBonus) spawnPickup(state, "pickup_chicken", x, y);
  else if (roll < 0.2 + luckBonus) spawnPickup(state, "pickup_vacuum", x, y);
  else if (roll < 0.24 + luckBonus * 0.5) spawnPickup(state, "pickup_clock", x, y);
  else if (roll < 0.27 + luckBonus * 0.4) spawnPickup(state, "pickup_rosary", x, y);
  else spawnPickup(state, "coin_gold", x, y, 0, Math.round(5 * state.stats.greed));
}

export function condenseRedGems(state: VsSimState): void {
  const pool = state.pools.pickups;
  let gemCount = 0;
  for (let i = 0; i < pool.size; i++) {
    const pk = pool.items[pool.ids[i]!]!;
    if (pk.kind === "gem_blue" || pk.kind === "gem_green" || pk.kind === "gem_red") gemCount++;
  }
  if (gemCount <= 250) return;

  let mergedXp = 0;
  let anchorX = state.player.x + 260;
  let anchorY = state.player.y;
  const halfW = state.viewW * 0.5;
  const halfH = state.viewH * 0.5;
  for (let i = pool.size - 1; i >= 0 && gemCount > 0; i--) {
    const id = pool.ids[i]!;
    const pk = pool.items[id]!;
    if (!pk.kind.startsWith("gem_")) continue;
    const offscreen = Math.abs(pk.x - state.camX) > halfW || Math.abs(pk.y - state.camY) > halfH;
    if (!offscreen && state.cameraMode==="tether") continue;
    if (state.cameraMode==="free") {
      let visible=false;
      for(const p of state.players)if(Math.abs(pk.x-p.x)<=halfW && Math.abs(pk.y-p.y)<=halfH){visible=true;break}
      if(visible)continue;
    }
    mergedXp += pk.xpValue;
    anchorX = pk.x;
    anchorY = pk.y;
    pk.active = false;
    pool.release(id);
    gemCount--;
  }
  if (mergedXp > 0) spawnPickup(state, "gem_red", anchorX, anchorY, mergedXp, 0);
}

export function stepWaves(state: VsSimState, dt: number): void {
  const stage = VS_STAGE_MAP[state.stageKey];
  if (!stage) return;

  // Endless cycle reset after 30:00 if endless modifier is enabled
  if (state.modifiers.endless && state.runTime >= stage.timeLimitSec * (state.endlessCycle + 1)) {
    state.endlessCycle++;
    state.bossIndex = 0;
  }

  const cycleTime = state.modifiers.endless ? state.runTime % stage.timeLimitSec : state.runTime;
  if (cycleTime >= stage.timeLimitSec && !state.modifiers.endless && state.stageKey === "moongolow") {
    state.modal = "VICTORY";
    return;
  }
  const wave = getCurrentWave(stage.waves, cycleTime);
  const maxCap = Math.min(1200, Math.round(wave.maxEnemies * state.stats.curse));

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.pools.enemies.size < maxCap) {
    const batch = cycleTime >= 600 ? 3 : cycleTime >= 180 ? 2 : 1;
    for (let i = 0; i < batch && state.pools.enemies.size < maxCap; i++) {
      spawnEnemyAroundCamera(
        state,
        wave.enemyKind,
        wave.spriteKey,
        wave.hp,
        wave.speed,
        wave.damage,
        wave.xpValue,
        wave.radius,
      );
    }
    state.spawnTimer = Math.max(0.08, wave.interval / Math.max(0.8, state.stats.curse));
  }

  // Scripted bosses & 30:00 Red Death
  while (state.bossIndex < stage.bosses.length) {
    const b = stage.bosses[state.bossIndex]!;
    if (cycleTime < b.atSec) break;
    state.bossIndex++;
    if (b.isRedDeath && state.modifiers.endless) continue;
    if (b.isRedDeath) state.redDeathSpawned = true;
    spawnEnemyAroundCamera(
      state,
      b.enemyKind,
      b.spriteKey,
      b.hp,
      b.speed,
      b.damage,
      b.isRedDeath ? 0 : 25,
      b.radius,
      !b.isRedDeath,
      Boolean(b.isRedDeath),
    );
  }

  maintainTorches(state, dt, Boolean(stage.clampX || stage.clampY));
}
