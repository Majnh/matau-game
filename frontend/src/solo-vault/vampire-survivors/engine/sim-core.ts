import { recomputeStats } from "./sim-progression";
import { heal, pullLoot } from "./upgrades";
import { stepMap } from "./stage-events";
import { moveParty, nearest, revive, makePlayer, tether } from "./party";
import { tickPicker } from "./picker";
import { vsSlotCap, type VsProfile, type VsStageModifiers, type VsCoopCameraMode } from "../../../contracts/vampire-survivors";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import type { VsRenderState, VsStageKey } from "../render/types";
import type { VsHudSnapshot } from "./sim-types";
import { createPools } from "./pool";
import { createRng } from "./rng";
import { stepCollisions, stepProgress, stepProjectiles } from "./sim-collide";
import type {
  VsSimEnemy,
  VsSimEvents,
  VsSimLightSource,
  VsSimPickup,
  VsSimProjectile,
  VsSimState,
  VsStepInput,
} from "./sim-types";
import { spawnStageFloorItems, stepWaves } from "./sim-waves";
import { stepWeaponsFire } from "./sim-weapons";
import { SpatialGrid } from "./spatial-grid";
import { createStep } from "./step";
import { xpRequired } from "./stats";

export function createSoloSim(
  profile: VsProfile,
  charKey: string,
  stageKey: VsStageKey,
  modifiers: VsStageModifiers,
  seed: number,
  events: VsSimEvents = {},
): VsSimState {
  return createPartySim(profile,[charKey],stageKey,modifiers,seed,"tether",events);
}

export function createPartySim(profile:VsProfile, heroes:string[], stageKey:VsStageKey, modifiers:VsStageModifiers,
  seed:number, cameraMode:VsCoopCameraMode="tether",events:VsSimEvents={}):VsSimState {
  const maxSlots=vsSlotCap(heroes.length);
  const players=heroes.map((key,i)=>makePlayer(profile,key,i,modifiers.hyper));
  const rng=createRng(seed);
  const pools = createPools<VsSimEnemy, VsSimProjectile, VsSimPickup, {
    active: boolean; x: number; y: number; value: number; kind: "normal" | "crit" | "heal"; age: number; duration: number;
  }>(
    () => ({
      id: 0, active: false, kind: "bat", spriteKey: "enemy_bat", x: 0, y: 0, facingX: 1,
      radius: 14, hp: 10, maxHp: 10, flashTimer: 0, speed: 60, damage: 5, xpValue: 1,
      knockX: 0, knockY: 0, hitCd: 0,
    }),
    () => ({
      owner: 0, id: 0, active: false, kind: "whip", weaponKey: "whip", x: 0, y: 0, vx: 0, vy: 0,
      angle: 0, radius: 16, age: 0, duration: 1, damage: 10, pierce: 1, critChance: 0,
      critMult: 1.5, healOnHit: 0, orbitAngle: 0, orbitRadius: 0, orbitSpeed: 0,
      gravity: 0, boomerang: false, bounces: false, tickCd: 0, lastHitEnemy: -1,
    }),
    () => ({
      id: 0, active: false, kind: "gem_blue", x: 0, y: 0, xpValue: 1, goldValue: 0,
      magnetized: false, hopTimer: 0,
    }),
    () => ({ active: false, x: 0, y: 0, value: 0, kind: "normal", age: 0, duration: 0.5 }),
  );

  const lightSources: VsSimLightSource[] = Array.from({ length: 10 }, () => ({
    active: false, x: 0, y: 0, hp: 1, spriteKey: "torch",
  }));

  const state: VsSimState = {
    modal: "NONE", ticks: 0, runTime: 0, stageKey,
    players,player:players[0]!,maxSlots,cameraMode,activePickerSlot:0,lastPicker:-1,pickerTicks:0,
    // Existing weapon systems address the currently selected owner via these aliases.
    get charKey(){return this.player.charKey}, set charKey(v){this.player.charKey=v},
    get stats(){return this.player.stats}, set stats(v){this.player.stats=v},
    get weapons(){return this.player.weapons}, set weapons(v){this.player.weapons=v},
    get passives(){return this.player.passives}, set passives(v){this.player.passives=v},
    get shield(){return this.player.shield}, set shield(v){this.player.shield=v},
    get bloodHp(){return this.player.bloodHp}, set bloodHp(v){this.player.bloodHp=v},
    get healingPulse(){return this.player.healingPulse}, set healingPulse(v){this.player.healingPulse=v},
    get catPower(){return this.player.catPower}, set catPower(v){this.player.catPower=v},
    get revivalsUsed(){return this.player.revivalsUsed}, set revivalsUsed(v){this.player.revivalsUsed=v},
    get rerollsLeft(){return this.player.rerollsLeft}, set rerollsLeft(v){this.player.rerollsLeft=v},
    get skipsLeft(){return this.player.skipsLeft}, set skipsLeft(v){this.player.skipsLeft=v},
    get banishesLeft(){return this.player.banishesLeft}, set banishesLeft(v){this.player.banishesLeft=v},
    get banishedItems(){return this.player.banishedItems}, set banishedItems(v){this.player.banishedItems=v},
    modifiers: { ...modifiers }, powerUps: { ...profile.powerUps },
    sealedItems: [...profile.sealedItems], arcanas:[],nextGroove:0,season:0,fever:0,coffinActive:false,
    level: 1, xp: 0, nextXp: xpRequired(1), pendingLevelUps: 0, xpFullFlash: 0,
    gold: 0, kills: 0, healed: 0, enemyKills: {}, discoveredItems: players.flatMap(p=>p.weapons.map(w=>w.key)), openedCoffins: [],
    defeatedRedDeath: false, redDeathSpawned: false,
    get camX(){return this.cameraMode==="free"?this.player.x:this.centerX},
    get camY(){return this.cameraMode==="free"?this.player.y:this.centerY},
    set camX(x){this.centerX=x}, set camY(y){this.centerY=y},
    centerX:0,centerY:0,viewW:1280,viewH:720,
    freezeTimer: 0, rosaryFlashTimer: 0, revivalWaveTimer: 0, revivalWaveX: 0, revivalWaveY: 0,
    spawnTimer: 0.25, torchTimer: 1.5, bossIndex: 0, endlessCycle: 0,
    levelUpChoices: [], pendingChest: null,
    pools, lightSources, markers: [], grid: new SpatialGrid(96, 1500),
    queryBuf: new Int32Array(1500), ...rng, events,
  };
  if(heroes.includes("christine")){state.level=2;state.nextXp=xpRequired(2);state.pendingLevelUps=1}
  if(modifiers.arcanas)state.modal="ARCANA";
  for(const player of players){state.player=player;recomputeStats(state)}
  state.player=players[0]!;
  spawnStageFloorItems(state);
  return state;
}

export const step = createStep<VsSimState, VsStepInput | readonly VsStepInput[]>({
  ui: tickPicker,
  waves: (s, _i, dt) => {
    s.player=s.players[s.ticks%s.players.length]!;
    if (s.player.status==="COFFIN") s.player=nearest(s,s.camX,s.camY);
    stepWaves(s,dt);
  },
  move: moveParty,
  status: (s, _i, dt) => {
    if(s.arcanas.includes(8)&&s.runTime>=s.nextGroove)pullLoot(s);
    const season=s.arcanas.includes(13)&&Math.floor(s.runTime/10)%4!==s.season;
    s.fever=Math.max(0,s.fever-dt);
    if (s.freezeTimer > 0) s.freezeTimer = Math.max(0, s.freezeTimer - dt);
    if (s.rosaryFlashTimer > 0) s.rosaryFlashTimer = Math.max(0, s.rosaryFlashTimer - dt);
    if (s.revivalWaveTimer > 0) s.revivalWaveTimer = Math.max(0, s.revivalWaveTimer - dt);
    if (s.xpFullFlash > 0) s.xpFullFlash = Math.max(0, s.xpFullFlash - dt);
    for(const p of s.players){
      s.player=p;
      if(season)recomputeStats(s);
      if(p.status==="COFFIN"){revive(s,p);continue}
      stepMap(s);
      p.invulnTimer=Math.max(0,p.invulnTimer-dt);
      if(s.stats.recovery>0&&p.hp<p.maxHp)heal(s,s.stats.recovery*dt);
    }
    if(s.cameraMode==="tether" && s.players.length>1)tether(s);
    const dPool = s.pools.damageEvents;
    for (let i = dPool.size - 1; i >= 0; i--) {
      const id = dPool.ids[i]!;
      const d = dPool.items[id]!;
      d.age += dt;
      if (d.age >= d.duration) { d.active = false; dPool.release(id); }
    }
  },
  fire: (s, _i, dt) => {
    for(const p of s.players) if(p.status==="ALIVE"){
      s.player=p;
      stepWeaponsFire(s,dt);
      if(s.modal!=="NONE")break;
    }
  },
  projectiles: (s, _i, dt) => stepProjectiles(s, dt),
  steer: (s, _i, dt) => {
    const ePool = s.pools.enemies;
    s.grid.clear();
    const frozen = s.freezeTimer > 0;
    const far=2*Math.hypot(s.viewW,s.viewH)+200;
    for (let i = ePool.size-1; i >= 0; i--) {
      const id = ePool.ids[i]!;
      const e = ePool.items[id]!;
      const target=nearest(s,e.x,e.y);
      // Allow the current wave to replace ordinary mobs left behind by a moving player.
      if(!e.guardian&&!e.isRedDeath&&!e.isBoss&&Math.abs(e.x-target.x)+Math.abs(e.y-target.y)>far){
        e.active=false;ePool.release(id);continue;
      }
      if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);
      if (e.hitCd > 0) e.hitCd = Math.max(0, e.hitCd - dt);
      e.frozen=Math.max(0,(e.frozen??0)-dt);
      e.slow=Math.max(0,(e.slow??0)-dt);
      if ((!frozen||e.isRedDeath)&&!e.frozen) {
        const velocity=e.speed*(e.slow ? 0.45 : 1);
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.x += ((dx / dist) * velocity + e.knockX) * dt;
        e.y += ((dy / dist) * velocity + e.knockY) * dt;
        e.facingX = dx >= 0 ? 1 : -1;
      }
      e.knockX *= 0.85;
      e.knockY *= 0.85;
      s.grid.insert(id, e.x, e.y);
    }
  },
  collide: (s) => stepCollisions(s),
  progress: (s, _i, dt) => stepProgress(s, dt),
});

export const stepSoloSim=step;
export function toRenderState(s: VsSimState,slot=0): VsRenderState {
  const camera=s.cameraMode==="free"?s.players[slot]:undefined;
  return {
    inverse:s.modifiers.inverse, stageKey: s.stageKey, runTime: s.runTime, camX: camera?.x??s.camX, camY: camera?.y??s.camY,
    freezeTimer: s.freezeTimer, rosaryFlashTimer: s.rosaryFlashTimer,
    revivalWaveTimer: s.revivalWaveTimer, revivalWaveX: s.revivalWaveX, revivalWaveY: s.revivalWaveY,
    players: s.players, enemies: s.pools.enemies.items, enemyIds: s.pools.enemies.ids, enemyCount: s.pools.enemies.size,
    projectiles: s.pools.projectiles.items, projectileIds: s.pools.projectiles.ids, projectileCount: s.pools.projectiles.size,
    pickups: s.pools.pickups.items, pickupIds: s.pools.pickups.ids, pickupCount: s.pools.pickups.size,
    lightSources: s.lightSources, damageNumbers: s.pools.damageEvents.items,
    damageIds: s.pools.damageEvents.ids, damageCount: s.pools.damageEvents.size, markers: s.markers,
  };
}

export function toHudSnapshot(s: VsSimState,slot=0): VsHudSnapshot {
  const player=s.players[slot]!;
  return {
    level: s.level, xp: s.xp, nextXp: s.nextXp, xpFullFlash: s.xpFullFlash > 0,
    fever: Math.ceil(s.fever), shield:player.shield, runTimeSec: s.runTime, kills: s.kills, gold: Math.floor(s.gold), maxSlots: s.maxSlots,
    weapons: player.weapons.map((w) => ({
      key: w.key, level: w.level, maxLevel: w.evolved ? 1 : VS_WEAPONS[w.key]?.levels.length ?? 8,
      evolved: w.evolved, icon: VS_WEAPONS[w.key]?.icon,
    })),
    passives: player.passives.map((p) => ({
      key: p.key, level: p.level, maxLevel: VS_PASSIVES[p.key]?.maxLevel ?? 5, icon: VS_PASSIVES[p.key]?.icon,
    })),
  };
}
