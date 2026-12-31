import { stageTimeLimit } from "../../contracts/catalog-vs-progress";
import { expect, it } from "vitest";
import { allStages, collectionGoal, floorLoot, coffinHeroes } from "../../contracts/catalog-vs-progress";
import { VS_STAGE_MAP, VS_STAGES } from "../../../../frontend/src/solo-vault/vampire-survivors/data/catalog-stages";
import { VS_CHARACTER_MAP } from "../../../../frontend/src/solo-vault/vampire-survivors/data/catalog-characters";
import {
  VS_WEAPONS,
  VS_PASSIVES,
  VS_EVOLUTION_RECIPES,
} from "../../../../frontend/src/solo-vault/vampire-survivors/data/catalog-weapons";
import { arcanas } from "../../../../frontend/src/solo-vault/vampire-survivors/data/catalog-arcanas";
import { createSoloSim, stepSoloSim } from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-core";
import { stepCollisions, stepProjectiles, stepProgress } from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-collide";
import {
  applyLevelUpOption,
  buildRunSummary,
  recomputeStats,
  rollTreasureChest,
} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-progression";
import { addArcana, breakLimit } from "../../../../frontend/src/solo-vault/vampire-survivors/engine/upgrades";
import {
  stepWaves,
  spawnPickup,
  dropTorchLoot,
} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-waves";
import { stepWeaponsFire } from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-weapons";
import { stepMap } from "../../../../frontend/src/solo-vault/vampire-survivors/engine/stage-events";
import { kill } from "../../../../frontend/src/solo-vault/vampire-survivors/engine/combat";
import type { VsStageKey, VsWeaponEffectKind } from "../../../../frontend/src/solo-vault/vampire-survivors/render/types";
import { characters } from "./catalog-characters";
import { applyCommand, newProfile } from "./saves";
import { action } from "./schema";

const mods = { hyper: false, hurry: false, arcanas: false, inverse: false, endless: false, limitBreak: false };
function start(stage: VsStageKey = "mad_forest", char = "antonio", options = mods) {
  return createSoloSim(newProfile(), char, stage, options, 9);
}
const dt = 1 / 60;
const idle = { dx: 0, dy: 0 };
it("keeps unlock, shop, collection and simulation catalogs consistent", () => {
  expect(Object.keys(VS_CHARACTER_MAP).sort()).toEqual(Object.keys(characters).sort());
  expect(VS_STAGES.map((s) => s.key)).toEqual(allStages);
  expect(arcanas).toHaveLength(22);
  expect(VS_EVOLUTION_RECIPES).toHaveLength(21);
  expect(new Set([...collectionGoal, "victory_sword", "sole_solution"])).toEqual(
    new Set([...Object.keys(VS_WEAPONS), ...Object.keys(VS_PASSIVES), ...Object.keys(floorLoot)]),
  );
  for (const [k, c] of Object.entries(characters)) {
    expect(VS_CHARACTER_MAP[k]!.baseCost).toBe(c.baseCost);
    const s = start("mad_forest", k);
    for (let i = 0; i < 20; i++) stepSoloSim(s, idle);
    expect(s.weapons.every((w) => VS_WEAPONS[w.key])).toBe(true);
    expect(Object.values(s.stats).every(Number.isFinite)).toBe(true);
    const summary = buildRunSummary(s, false);
    expect(action.parse({ revision: 1, command: { type: "submitRun", summary } })).toBeDefined();
  }
});
it("requires all ingredients and consumes only partner slots", () => {
  for (const r of VS_EVOLUTION_RECIPES) {
    const s = start();
    const slot = (key: VsWeaponEffectKind) => ({ ...s.weapons[0]!, key, level: VS_WEAPONS[key]!.levels.length });
    s.weapons = [slot(r.baseWeapon)];
    s.runTime = 600;
    s.gameplayRng = () => 0.99;
    rollTreasureChest(s);
    expect(s.weapons[0]!.key).toBe(r.baseWeapon);
    if (r.partner) s.weapons.push(slot(r.partner));
    for (const key of [r.passive, r.second]) if (key) s.passives.push({ key, level: VS_PASSIVES[key]!.maxLevel });
    if (r.max) {
      s.passives.at(-1)!.level--;
      rollTreasureChest(s);
      expect(s.weapons[0]!.key).toBe(r.baseWeapon);
    }
    rollTreasureChest(s);
    expect(s.weapons.map((w) => w.key)).toEqual([r.evolvedWeapon]);
    s.modal = "NONE";
    stepSoloSim(s, idle);
    expect(s.weapons[0]!.cooldownTimer).toBeGreaterThan(0);
  }
});
it("only unlocks a coffin hero after the final guard dies", () => {
  for (const [i, k] of coffinHeroes.entries()) {
    const stage = VS_STAGES[i]!,
      s = start(stage.key),
      c = stage.coffinPos!;
    s.player.x = c.x;
    s.player.y = c.y;
    stepMap(s);
    const guards = s.pools.enemies.items.filter((e) => e.active && e.guardian);
    expect(guards).toHaveLength(12);
    const last = guards.pop()!;
    for (const e of guards) kill(s, e);
    stepMap(s);
    expect(s.openedCoffins).toEqual([]);
    kill(s, last);
    stepMap(s);
    expect(s.openedCoffins).toEqual([k]);
    const profile = newProfile();
    profile.unlockedStages.push(stage.key);
    applyCommand(profile, { type: "submitRun", summary: buildRunSummary(s, false) });
    expect(profile.unlockedChars).toContain(k);
  }
});
it("limits bonus maps and maps progression to actual run summaries", () => {
  const moon = start("moongolow");
  expect(moon.markers).toHaveLength(16);
  moon.runTime = 900;
  stepWaves(moon, dt);
  expect(moon.modal).toBe("VICTORY");
  const bone = start("bone_zone");
  bone.gameplayRng = () => 0;
  dropTorchLoot(bone, 0, 0);
  expect(bone.stats.greed).toBe(1.5);
  expect(bone.pools.pickups.items.some((p) => p.active && p.kind === "pickup_chicken")).toBe(false);
  const profile = newProfile();
  for (let i = 0; i < 4; i++) {
    const s = start(VS_STAGES[i]!.key);
    s.level = 20 * (i + 1);
    s.enemyKills.elder_lich = 1;
    s.kills = 1;
    applyCommand(profile, { type: "submitRun", summary: buildRunSummary(s, false) });
  }
  expect(profile.unlockedStages.sort()).toEqual([...allStages].sort());
  expect(profile.unlockedArcanas).toHaveLength(22);
});
it("stops for three different cards and pulls floor items every two minutes", () => {
  const s = start("mad_forest", "antonio", { ...mods, arcanas: true });
  expect(s.modal).toBe("ARCANA");
  stepSoloSim(s, idle);
  expect(s.ticks).toBe(0);
  expect(addArcana(s, 8)).toBe(true);
  s.modal = "NONE";
  s.ticks = 7199;
  s.player.x = 1000;
  stepSoloSim(s, idle);
  expect(s.nextGroove).toBe(240);
  expect(s.markers.filter((m) => m.kind === "floor_item").every((m) => Math.abs(m.x - 1000) < 100)).toBe(true);
  for (const [time, card] of [
    [660, 4],
    [1260, 20],
  ] as const) {
    s.runTime = time;
    stepProgress(s, dt);
    expect(s.modal).toBe("ARCANA");
    expect(addArcana(s, 8)).toBe(false);
    expect(addArcana(s, card)).toBe(true);
    s.modal = "NONE";
    recomputeStats(s);
  }
  expect(s.stats.revival).toBe(3);
  expect(s.stats.might).toBeGreaterThanOrEqual(2);
  expect(addArcana(s, 1)).toBe(false);
});
it("keeps Limit Break bonuses local to a weapon, and Disco heals for gold", () => {
  const s = start("mad_forest", "antonio", { ...mods, limitBreak: true, inverse: true });
  expect(s.stats.greed).toBe(3);
  s.weapons[0]!.level = 8;
  s.xp = s.nextXp;
  stepProgress(s, dt);
  expect(s.modal).toBe("LIMIT");
  breakLimit(s, s.weapons[0], "amount");
  breakLimit(s, s.weapons[0], "amount");
  expect(s.weapons[0]!.bonus?.amount).toBe(2);
  applyLevelUpOption(s, { kind: "weapon", key: "knife", isNew: true, nextLevel: 1 });
  expect(s.weapons[1]!.bonus).toBeUndefined();
  s.modal = "NONE";
  s.arcanas = [15, 6];
  s.player.hp = 10;
  spawnPickup(s, "coin_gold", 0, 0, 0, 5);
  stepProgress(s, dt);
  expect(s.player.hp).toBe(20);
  expect(s.fever).toBe(10);
});

it("keeps the four max-rank relics obtainable and inside map boundaries", () => {
  for (const map of VS_STAGES.slice(0, 5)) {
    const s = start(map.key);
    for (const key of ["silver_ring", "gold_ring", "metaglio_l", "metaglio_r"]) {
      const pk = s.pools.pickups.items.find((p) => p.itemKey === key)!;
      expect(Math.abs(pk.y)).toBeLessThanOrEqual(map.clampY ?? Infinity);
      expect(Math.abs(pk.x)).toBeLessThanOrEqual(map.clampX ?? Infinity);
      s.player.x = pk.x;
      s.player.y = pk.y;
      stepProgress(s, dt);
      expect(s.passives.some((p) => p.key === key)).toBe(true);
    }
  }
});
it("records encountered enemies even without a kill and counts deaths at the time cap", () => {
  const s = start();
  s.runTime = 1800;
  stepWaves(s, dt);
  s.killedBy = "red_death";
  const profile = newProfile();
  applyCommand(profile, { type: "submitRun", summary: buildRunSummary(s, true) });
  expect(profile.bestiaryKills.red_death).toBe(0);
  expect(profile.bestiaryDeaths.red_death).toBe(1);
});
it("grants collection completion without requiring the reward character's gear", () => {
  const p = newProfile();
  const summary = buildRunSummary(start(), false);
  summary.discoveredItems = collectionGoal.filter((k) => k !== "gold_ring");
  applyCommand(p, { type: "submitRun", summary });
  expect(p.unlockedChars).not.toContain("sigma");
  summary.discoveredItems = ["gold_ring"];
  applyCommand(p, { type: "submitRun", summary });
  expect(p.unlockedChars).toContain("sigma");
});

it("keeps torches and dropped gold reachable on both sides of narrow stages", () => {
  for (const key of ["inlaid_library", "gallo_tower", "cappella_magna"] as const) {
    const map = VS_STAGE_MAP[key]!;
    for (const sign of [-1, 1]) {
      const s = start(key);
      s.player.x = sign * (map.clampX ?? 0);
      s.player.y = sign * (map.clampY ?? 0);
      s.gameplayRng = () => (map.clampX ? 0 : 0.25) + (sign < 0 ? 0.5 : 0);
      s.torchTimer = 0;
      stepWaves(s, dt);
      const torch = s.lightSources.find(l => l.active)!;
      expect(Math.abs(torch.x)).toBeLessThan(map.clampX ?? Infinity);
      expect(Math.abs(torch.y)).toBeLessThan(map.clampY ?? Infinity);
      s.gameplayRng = () => .99;
      dropTorchLoot(s, s.player.x * 3, s.player.y * 3);
      const coin = s.pools.pickups.items.find(p => p.active && p.kind === "coin_gold")!;
      expect(Math.hypot(coin.x - s.player.x, coin.y - s.player.y)).toBeLessThan(22);
      stepProgress(s, dt);
      expect(coin.active).toBe(false);
    }
  }
});

it("waits for landing before breaking a torch and keeps the full pool duration", () => {
  for (const key of ["santa_water", "la_borra"] as const) {
    const s = start();
    s.weapons[0]!.key = key;
    s.weapons[0]!.cooldownTimer = 0;
    stepWeaponsFire(s, dt);
    const p = s.pools.projectiles.items.find(v => v.active)!;
    const duration = p.duration;
    expect(p.x).toBe(s.player.x);
    stepProjectiles(s, .2);
    expect(p.x).toBeCloseTo(55);
    const torch = Object.assign(s.lightSources[0]!, { active: true, x: p.x, y: p.y });
    stepCollisions(s);
    expect(torch.active).toBe(true);
    torch.x = 110;
    stepProjectiles(s, .2);
    stepCollisions(s);
    expect(torch.active).toBe(false);
    expect(p.age).toBeCloseTo(0);
    expect(p.duration).toBe(duration);
  }
});

it("keeps garlic visible between pulses without hitting again", () => {
  const s = start();
  s.weapons[0]!.key = "garlic";
  s.weapons[0]!.cooldownTimer = 0;
  stepWeaponsFire(s, dt);
  const torch = Object.assign(s.lightSources[0]!, { active: true, x: 0, y: 0 });
  stepCollisions(s);
  expect(torch.active).toBe(false);
  torch.active = true;
  stepProjectiles(s, .4);
  stepCollisions(s);
  expect(torch.active).toBe(true);
  expect(s.pools.projectiles.size).toBe(1);
});

it("distinguishes a time clear from a level unlock and preserves each stage best", () => {
  for (const stage of VS_STAGES) {
    expect(stage.timeLimitSec).toBe(stageTimeLimit(stage.key));
    const profile = newProfile();
    if (!profile.unlockedStages.includes(stage.key)) profile.unlockedStages.push(stage.key);
    const sim = start(stage.key);
    const submit = (seconds: number) => {
      sim.runTime = seconds;
      applyCommand(profile, { type: "submitRun", summary: buildRunSummary(sim, false) });
    };
    submit(stage.timeLimitSec - dt);
    expect(profile.stageRecords?.[stage.key]?.clears).toBe(0);
    if (stage.key === "mad_forest") expect(profile.unlockedStages).not.toContain("inlaid_library");
    submit(stage.timeLimitSec + 47);
    submit(stage.timeLimitSec);
    submit(120);
    expect(profile.stageRecords?.[stage.key]).toEqual({ bestSeconds: stage.timeLimitSec + 47, clears: 2 });
  }
});
