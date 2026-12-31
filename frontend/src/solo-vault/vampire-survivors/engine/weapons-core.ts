import { blades } from "../data/catalog-arcanas";
import { VS_WEAPONS } from "../data/catalog-weapons";

import type { VsSimProjectile, VsSimState, VsWeaponSlot } from "./sim-types";

export function findNearestEnemy(state: VsSimState, maxDist = 560) {
  const { items, ids, size } = state.pools.enemies;
  let bestIdx = -1;
  let bestSq = maxDist * maxDist;
  const px = state.player.x;
  const py = state.player.y;
  for (let i = 0; i < size; i++) {
    const e = items[ids[i]!]!;
    if (!e.active) continue;
    const dx = e.x - px;
    const dy = e.y - py;
    const sq = dx * dx + dy * dy;
    if (sq < bestSq) {
      bestSq = sq;
      bestIdx = ids[i]!;
    }
  }
  return bestIdx >= 0 ? items[bestIdx]! : null;
}

export function spawnProj(state: VsSimState, slot: VsWeaponSlot): VsSimProjectile | null {
  const id = state.pools.projectiles.acquire();
  if (id < 0) return null;
  const p = state.pools.projectiles.items[id]!;
  const def = VS_WEAPONS[slot.key]!;
  const spec = def.levels[Math.min(slot.level - 1, def.levels.length - 1)]!;
  p.id = id;
  p.owner = state.player.id;
  p.active = true;
  p.kind = slot.key;
  p.weaponKey = slot.key;
  p.x = state.player.x;
  p.y = state.player.y;
  p.vx = 0;
  p.vy = 0;
  p.angle = 0;
  p.radius = 16 * spec.area * state.stats.area;
  p.age = 0;
  p.landingX = p.landingY = p.damageUntil = undefined;
  p.duration = spec.duration * state.stats.duration;
  p.facingX = state.player.facingX;
  p.ownerX = state.player.x;
  p.ownerY = state.player.y;
  p.damage = spec.damage * state.stats.might;
  p.pierce = spec.pierce;
  p.critChance = def.critChance ?? (state.stats.luck - 1) * 0.1;
  p.critMult = def.critMult ?? 1.5;
  p.healOnHit = def.healOnHit ?? 0;
  p.orbitAngle = 0;
  p.orbitRadius = 0;
  p.orbitSpeed = 0;
  p.gravity = 0;
  p.boomerang = false;
  p.bounces =
    (state.arcanas.includes(7) && /knife|thousand_edge|axe|death_spiral|carrello/.test(slot.key)) ||
    (state.arcanas.includes(11) && /wand|cross|heaven_sword/.test(slot.key));
  p.beam = 0;
  p.pulse = false;
  p.launched = false;
  const a = state.arcanas;
  if (a.includes(16) && blades.has(slot.key)) {
    p.critChance = Math.max(0.3, p.critChance);
    p.critMult *= 2;
  }
  if (a.includes(9)) p.damage += state.stats.armor * 3 + (state.stats.maxHp - state.player.hp) * 0.1;
  if (a.includes(17)) p.duration *= oscillation(state);
  p.damage *= 1 + (slot.bonus?.might ?? 0);
  p.radius *= areaBonus(state, slot);
  p.tickCd = 0;
  p.lastHitEnemy = -1;
  return p;
}

export function oscillation(s: VsSimState) {
  return 1 + 0.5 * Math.sin((s.runTime * Math.PI) / 5) + s.level * 0.01;
}
export function areaBonus(s: VsSimState, w: VsWeaponSlot) {
  return (1 + (w.bonus?.area ?? 0)) * (s.arcanas.includes(18) ? oscillation(s) : 1);
}
