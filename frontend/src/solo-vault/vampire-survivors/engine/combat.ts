import { spawnDamagePopup, spawnPickup } from "./sim-waves";
import type { VsSimState as State, VsSimEnemy, VsWeaponSlot } from "./sim-types";
import { earn } from "./upgrades";

export function visible(s: State, e: { x: number; y: number }) {
  return Math.abs(e.x - s.camX) <= s.viewW / 2 && Math.abs(e.y - s.camY) <= s.viewH / 2;
}
export function kill(s: State, e: VsSimEnemy, drop = true, gold = false) {
  if (!e.active) return;
  e.active = false;
  s.pools.enemies.release(e.id);
  s.kills++;
  s.enemyKills[e.kind] = (s.enemyKills[e.kind] ?? 0) + 1;
  if (e.isRedDeath) {
    s.defeatedRedDeath = true;
    s.modal = "VICTORY";
    return;
  }
  if (s.fever > 0) {
    earn(s, Math.ceil(s.stats.greed));
    s.fever = Math.min(15, s.fever + 0.1);
  }
  if (e.isBoss) spawnPickup(s, "chest", e.x, e.y);
  else if (gold) spawnPickup(s, "coin_gold", e.x, e.y, 0, Math.ceil(s.stats.greed));
  else if (drop) spawnPickup(s, e.xpValue >= 10 ? "gem_green" : "gem_blue", e.x, e.y, e.xpValue);
}
export function blast(s: State, x: number, y: number, r: number, damage: number, slot?: VsWeaponSlot, retaliate = false) {
  const pool = s.pools.enemies;
  for (let i = pool.size - 1; i >= 0; i--) {
    const e = pool.items[pool.ids[i]!]!;
    if (Math.hypot(e.x - x, e.y - y) > r + e.radius) continue;
    e.hp -= damage;
    e.flashTimer = 0.1;
    if (slot) slot.totalDamage += damage;
    spawnDamagePopup(s, e.x, e.y, Math.round(damage), "normal");
    if (e.hp <= 0) {
      kill(s, e);
      if (retaliate) {
        s.bloodHp += 0.5;
        s.stats.maxHp += 0.5;
        s.player.maxHp += 0.5;
      }
    }
  }
}
export function sweep(s: State, w: VsWeaponSlot) {
  const moon = w.key === "gorgeous_moon";
  const keep = moon || s.gameplayRng() < (0.65 * (w.level - 1)) / 7;
  const pool = s.pools.enemies,
    pk = s.pools.pickups;
  for (let i = pool.size - 1; i >= 0; i--) {
    const e = pool.items[pool.ids[i]!]!;
    if (!visible(s, e) || e.isBoss || e.isRedDeath) continue;
    w.totalDamage += e.hp;
    kill(s, e, keep);
  }
  for (let i = pk.size - 1; i >= 0; i--) {
    const p = pk.items[pk.ids[i]!]!;
    if (moon && p.kind.startsWith("gem_")) p.magnetized = true;
    if (!keep && visible(s, p) && p.kind !== "coffin" && p.kind !== "floor_item" && p.kind !== "chest") {
      p.active = false;
      pk.release(p.id);
    }
  }
  s.rosaryFlashTimer = 0.3;
}
export function halve(s: State, w: VsWeaponSlot) {
  const pool = s.pools.enemies;
  for (let i = 0; i < pool.size; i++) {
    const e = pool.items[pool.ids[i]!]!;
    if (!visible(s, e)) continue;
    e.hp *= 0.5;
    w.totalDamage += e.hp;
    e.flashTimer = 0.15;
  }
  s.revivalWaveTimer = 0.6;
  s.revivalWaveX = s.camX;
  s.revivalWaveY = s.camY;
}
