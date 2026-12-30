import { arcanas, arcanaTimes, limits } from "../data/catalog-arcanas";
import { VS_WEAPONS, VS_PASSIVES, type VsEvolutionRecipe } from "../data/catalog-weapons";
import type { VsSimState as State, VsWeaponSlot } from "./sim-types";

export function ready(s: State, r: VsEvolutionRecipe, upgrade?: string) {
  for (const key of [r.baseWeapon, r.partner]) {
    if (!key) continue;
    const slot = s.weapons.find((w) => w.key === key);
    if (!slot || slot.level + Number(key === upgrade) < VS_WEAPONS[key]!.levels.length) return false;
  }
  for (const key of [r.passive, r.second]) {
    if (!key) continue;
    const p = s.passives.find((v) => v.key === key);
    if ((p?.level ?? 0) + Number(key === upgrade) < (r.max ? VS_PASSIVES[key]!.maxLevel : 1)) return false;
  }
  return true;
}
export function limitAvailable(s: State) {
  return (
    s.modifiers.limitBreak && s.weapons.length > 0 && s.weapons.every((w) => w.level >= VS_WEAPONS[w.key]!.levels.length)
  );
}
export function breakLimit(s: State, weapon?: VsWeaponSlot, stat?: keyof typeof limits) {
  if (!limitAvailable(s)) return;
  const w = weapon ?? s.weapons[Math.floor(s.gameplayRng() * s.weapons.length)]!;
  const keys = Object.keys(limits) as (keyof typeof limits)[];
  const k = stat ?? keys[Math.floor(s.gameplayRng() * keys.length)]!;
  const bonus = (w.bonus ??= {});
  bonus[k] = (bonus[k] ?? 0) + limits[k][2];
  w.cooldownTimer = 0;
}
export function arcanaDue(s: State) {
  return s.modifiers.arcanas && s.runTime >= (arcanaTimes[s.arcanas.length] ?? Infinity);
}
export function addArcana(s: State, id: number) {
  if (!arcanaDue(s) || !arcanas[id] || s.arcanas.includes(id)) return false;
  s.arcanas.push(id);
  if (id === 20) {
    s.rerollsLeft += 3;
    s.skipsLeft += 3;
    s.banishesLeft += 3;
  }
  if (id === 8) pullLoot(s);
  return true;
}
export function pullLoot(s: State) {
  const pool = s.pools.pickups;
  for (let i = 0; i < pool.size; i++) {
    const p = pool.items[pool.ids[i]!]!;
    if (p.kind === "coffin") continue;
    const a = i * 2.39996;
    p.x = s.camX + Math.cos(a) * 95;
    p.y = s.camY + Math.sin(a) * 95;
    if (p.kind === "floor_item") {
      const m = s.markers.find((v) => v.label === p.itemKey);
      if (m) {
        m.x = p.x;
        m.y = p.y;
      }
    }
  }
  s.nextGroove = (Math.floor(s.runTime / 120) + 1) * 120;
}
export function applyBonuses(s: State) {
  const a = s.arcanas,
    t = s.stats;
  if (s.stageKey === "bone_zone") t.greed += 0.5;
  if (s.modifiers.inverse) {
    t.greed += 2;
    t.luck += 0.2;
  }
  if (a.includes(4)) {
    const n = s.revivalsUsed;
    t.revival += 3;
    t.armor += n;
    t.maxHp *= 1 + n * 0.1;
    t.might += n * 0.05;
    t.area += n * 0.05;
    t.speed += n * 0.05;
    t.duration += n * 0.05;
  }
  t.maxHp = Math.round(t.maxHp + s.bloodHp);
  if (a.includes(13)) {
    s.season = Math.floor(s.runTime / 10) % 4;
    const keys = ["growth", "luck", "greed", "curse"] as const;
    for (const key of keys) t[key] += 0.01 * Math.floor(s.level / 2);
    t[keys[s.season]!] *= 2;
  }
  if (a.includes(20)) {
    const free = Math.max(0, s.maxSlots - s.weapons.length);
    t.might += free * 0.2;
    t.cooldown = Math.min(0.9, t.cooldown + free * 0.08);
  }
}
export function heal(s: State, value: number) {
  if (s.player.status==="COFFIN") return;
  const echo = s.arcanas.includes(6);
  const gain = Math.max(0, Math.min(s.player.maxHp - s.player.hp, value * (echo ? 2 : 1)));
  s.player.hp += gain;
  s.healed += gain;
  if (echo) s.healingPulse += gain;
}
export function earn(s: State, gold: number, bag = false) {
  s.gold += gold;
  if (s.arcanas.includes(15)) {
    if (bag) s.fever = 10;
    heal(s, gold);
  }
}
