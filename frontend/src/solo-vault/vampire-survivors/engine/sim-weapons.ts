import { areaBonus, findNearestEnemy, oscillation, spawnProj } from "./weapons-core";
import { fireSpecial } from "./weapons-evo";
import { twins, support } from "../data/catalog-arcanas";
import { blast } from "./combat";
import { VS_WEAPONS } from "../data/catalog-weapons";
import { cooldownMultiplier } from "./stats";
import type { VsSimProjectile, VsSimState, VsWeaponSlot } from "./sim-types";

function fireWeapon(state: VsSimState, slot: VsWeaponSlot, period: number): void {
  const def = VS_WEAPONS[slot.key];
  if (!def) return;
  const spec = def.levels[Math.min(slot.level - 1, def.levels.length - 1)]!;
  const a = state.arcanas;
  const starter = a.includes(10)
    ? slot === state.weapons[0]
      ? 3
      : /bone|cherry_bomb|carrello|celestial_dusting/.test(slot.key)
        ? 1
        : 0
    : 0;
  const totalAmt =
    Math.max(1, spec.amount + state.stats.amount + starter + (slot.bonus?.amount ?? 0)) *
    (a.includes(1) && twins.has(slot.key) ? 2 : 1);
  const scale = spec.area * state.stats.area * areaBonus(state, slot);
  if (a.includes(21) && support.has(slot.key))
    blast(state, state.camX, state.camY, 90 * state.stats.magnet, 10 * (1 + state.stats.amount), slot);
  const spd = spec.speed * state.stats.speed * (1 + (slot.bonus?.speed ?? 0)) * (a.includes(5) ? oscillation(state) : 1);
  const px = state.player.x;
  const py = state.player.y;

  switch (slot.key) {
    case "whip":
    case "bloody_tear": {
      for (let i = 0; i < totalAmt; i++) {
        const p = spawnProj(state, slot);
        if (!p) break;
        const dir = i % 2 === 0 ? state.player.facingX : -state.player.facingX;
        p.facingX = dir;
        p.radius = 58 * scale;
        p.x = px + dir * p.radius * 0.72;
        p.y = py - Math.floor(i / 2) * 20;
      }
      break;
    }
    case "magic_wand":
    case "holy_wand": {
      const target = findNearestEnemy(state, 540);
      const baseAngle = target ? Math.atan2(target.y - py, target.x - px) : state.player.facingX >= 0 ? 0 : Math.PI;
      for (let i = 0; i < totalAmt; i++) {
        const p = spawnProj(state, slot);
        if (!p) break;
        const spread = (i - (totalAmt - 1) * 0.5) * 0.14;
        p.vx = Math.cos(baseAngle + spread) * spd;
        p.vy = Math.sin(baseAngle + spread) * spd;
        p.radius = 12 * scale;
      }
      break;
    }
    case "knife":
    case "thousand_edge": {
      const mvSq = state.player.vx * state.player.vx + state.player.vy * state.player.vy;
      const baseAngle = mvSq > 4 ? Math.atan2(state.player.vy, state.player.vx) : state.player.facingX >= 0 ? 0 : Math.PI;
      for (let i = 0; i < totalAmt; i++) {
        const p = spawnProj(state, slot);
        if (!p) break;
        const offset = (i - (totalAmt - 1) * 0.5) * 8;
        p.x = px - Math.sin(baseAngle) * offset;
        p.y = py + Math.cos(baseAngle) * offset;
        p.vx = Math.cos(baseAngle) * spd;
        p.vy = Math.sin(baseAngle) * spd;
        p.radius = 11 * scale;
      }
      break;
    }
    case "axe":
    case "death_spiral": {
      for (let i = 0; i < totalAmt; i++) {
        const p = spawnProj(state, slot);
        if (!p) break;
        if (slot.key === "death_spiral") {
          const ang = (Math.PI * 2 * i) / totalAmt;
          p.vx = Math.cos(ang) * spd;
          p.vy = Math.sin(ang) * spd;
        } else {
          const spread = (i - (totalAmt - 1) * 0.5) * 62 + state.player.facingX * 55;
          p.vx = spread;
          p.vy = -spd * 1.15;
          p.gravity = 720;
        }
        p.radius = 22 * scale;
      }
      break;
    }
    case "cross":
    case "heaven_sword": {
      const target = findNearestEnemy(state, 520);
      const baseAngle = target ? Math.atan2(target.y - py, target.x - px) : state.player.facingX >= 0 ? 0 : Math.PI;
      for (let i = 0; i < totalAmt; i++) {
        const p = spawnProj(state, slot);
        if (!p) break;
        const ang = baseAngle + (i - (totalAmt - 1) * 0.5) * 0.3;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd;
        p.boomerang = true;
        p.radius = 19 * scale;
      }
      break;
    }
    case "king_bible":
    case "unholy_vespers": {
      // Skip respawning unholy_vespers if already orbiting
      if (slot.key === "unholy_vespers") {
        const { items, ids, size } = state.pools.projectiles;
        let existing = 0;
        for (let i = 0; i < size; i++) {
          if (items[ids[i]!]?.kind === "unholy_vespers") existing++;
        }
        if (existing >= totalAmt) return;
      }
      for (let i = 0; i < totalAmt; i++) {
        const p = spawnProj(state, slot);
        if (!p) break;
        p.orbitAngle = (Math.PI * 2 * i) / totalAmt;
        p.orbitRadius = 78 * scale;
        p.orbitSpeed = spd;
        p.radius = 18 * scale;
      }
      break;
    }
    case "fire_wand":
    case "hellfire": {
      const { items, ids, size } = state.pools.enemies;
      const baseAngle =
        size > 0
          ? (() => {
              const pick = items[ids[Math.floor(state.gameplayRng() * size)]!]!;
              return Math.atan2(pick.y - py, pick.x - px);
            })()
          : state.gameplayRng() * Math.PI * 2;
      for (let i = 0; i < totalAmt; i++) {
        const p = spawnProj(state, slot);
        if (!p) break;
        const spread = (i - (totalAmt - 1) * 0.5) * 0.22;
        p.vx = Math.cos(baseAngle + spread) * spd;
        p.vy = Math.sin(baseAngle + spread) * spd;
        p.radius = (slot.key === "hellfire" ? 26 : 16) * scale;
      }
      break;
    }
    case "garlic":
    case "soul_eater": {
      const p = spawnProj(state, slot);
      if (!p) return;
      p.radius = 58 * scale;
      // Keep the faint ring between pulses without granting extra hits.
      p.damageUntil = p.duration;
      p.duration = Math.max(p.duration, period);
      break;
    }
    case "runetracer":
    case "no_future": {
      for (let i = 0; i < totalAmt; i++) {
        const p = spawnProj(state, slot);
        if (!p) break;
        const ang = state.gameplayRng() * Math.PI * 2;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd;
        p.bounces = true;
        p.radius = 15 * scale;
      }
      break;
    }
    default:
      fireSpecial(state, slot, totalAmt, spd);
  }
}

export function stepWeaponsFire(state: VsSimState, dt: number): void {
  if (state.healingPulse >= 1) {
    blast(state, state.camX, state.camY, 120 * state.stats.area, Math.floor(state.healingPulse));
    state.healingPulse %= 1;
  }
  for (let i = 0; i < state.weapons.length; i++) {
    const slot = state.weapons[i]!;
    const fast =
      state.arcanas.includes(3) &&
      (state.player.vx || state.player.vy) &&
      /water|borra|lightning|thunder|garlic|soul_eater/.test(slot.key);
    slot.cooldownTimer -= dt * (fast ? 2 : 1);
    if (slot.cooldownTimer <= 0) {
      const def = VS_WEAPONS[slot.key]!;
      const spec = def.levels[Math.min(slot.level - 1, def.levels.length - 1)]!;
      slot.cooldownTimer = spec.cooldown * cooldownMultiplier(state.stats.cooldown + (slot.bonus?.cooldown ?? 0));
      fireWeapon(state, slot, slot.cooldownTimer / (fast ? 2 : 1));
    }
  }
}
