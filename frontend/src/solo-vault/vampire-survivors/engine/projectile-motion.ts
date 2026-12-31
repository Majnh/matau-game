import type { VsSimState, VsSimProjectile } from "./sim-types";
import { advanceFlight, FLIGHT_SECONDS } from "./flight";
import { blast } from "./combat";

export function touches(p: VsSimProjectile, x: number, y: number, r: number) {
  const dx = x - p.x,
    dy = y - p.y;
  if (!p.beam) return dx * dx + dy * dy <= (r + p.radius) ** 2;
  if (p.kind === "mannajja" || p.kind === "song_of_mana")
    return Math.abs(dx) <= p.radius + r && Math.abs(dy) <= p.beam / 2 + r;
  const u = Math.cos(p.angle),
    v = Math.sin(p.angle);
  const t = dx * u + dy * v;
  return t >= -r && t <= p.beam && Math.abs(dx * v - dy * u) <= r + p.radius;
}
function feed(s: VsSimState, p: VsSimProjectile) {
  const pool = s.pools.pickups;
  for (let i = pool.size - 1; i >= 0; i--) {
    const pick = pool.items[pool.ids[i]!]!;
    if (!touches(p, pick.x, pick.y, 4)) continue;
    if (p.kind === "vicious_hunger" && pick.kind.startsWith("gem_")) {
      pick.kind = "coin_gold";
      pick.goldValue = Math.ceil(s.stats.greed);
    } else if (p.kind === "gatti_amari" && pick.kind === "pickup_chicken") {
      pick.active = false;
      pool.release(pick.id);
      s.catPower += 3;
      p.damage += 3;
    }
  }
}
function bounce(s: VsSimState, p: VsSimProjectile) {
  const dx = p.x - s.camX,
    dy = p.y - s.camY;
  const x = Math.abs(dx) >= s.viewW / 2,
    y = Math.abs(dy) >= s.viewH / 2;
  if (x) {
    p.x = s.camX + (Math.sign(dx) * s.viewW) / 2;
    p.vx = -Math.sign(dx) * Math.abs(p.vx);
  }
  if (y) {
    p.y = s.camY + (Math.sign(dy) * s.viewH) / 2;
    p.vy = -Math.sign(dy) * Math.abs(p.vy);
  }
  if ((x || y) && p.kind === "no_future") {
    blast(
      s,
      p.x,
      p.y,
      85,
      p.damage,
      s.weapons.find((w) => w.key === p.weaponKey),
    );
    p.tickCd = 0.18;
    p.pulse = true;
  }
}
export function stepProjectiles(state: VsSimState, dt: number): void {
  const pool = state.pools.projectiles;

  for (let i = pool.size - 1; i >= 0; i--) {
    const id = pool.ids[i]!;
    const p = pool.items[id]!;
    state.player = state.players[p.owner]!;
    if (p.landingX !== undefined && p.age < -FLIGHT_SECONDS) {
      p.ownerX = state.player.x;
      p.ownerY = state.player.y;
      p.facingX = state.player.facingX;
    }
    p.age += dt;
    if (p.landingX !== undefined) advanceFlight(p);
    if (p.age < 0) continue;
    if (p.tickCd > 0) {
      p.tickCd -= dt;
      if (p.tickCd <= 0) p.pulse = false;
    }
    if (p.age >= p.duration || p.pierce <= 0) {
      if (
        p.kind === "cherry_bomb" ||
        (state.arcanas.includes(2) && /bone|peachone|ebony_wings|vandalier|bible|vespers/.test(p.kind)) ||
        (state.arcanas.includes(19) && /fire_wand|hellfire/.test(p.kind))
      ) {
        blast(
          state,
          p.x,
          p.y,
          90,
          p.damage * 2,
          state.weapons.find((w) => w.key === p.weaponKey),
        );
      }
      p.active = false;
      pool.release(id);
      continue;
    }
    if (p.beam || p.kind === "sole_solution") {
      p.x = state.player.x;
      p.y = state.player.y;
      p.angle += p.orbitSpeed * dt;
      continue;
    }
    if (p.kind === "gatti_amari" || p.kind === "vicious_hunger") feed(state, p);
    if (p.kind === "la_borra") {
      const dx = state.player.x - p.x,
        dy = state.player.y - p.y;
      const rate = Math.min(1, (p.orbitSpeed * dt) / (Math.hypot(dx, dy) || 1));
      p.x += dx * rate;
      p.y += dy * rate;
      p.radius += dt * 12;
    }
    if (
      (p.kind === "shadow_pinion" || p.kind === "valkyrie_turner") &&
      !p.launched &&
      !state.player.vx &&
      !state.player.vy
    ) {
      p.launched = true;
      p.vx = state.player.facingX * p.orbitSpeed;
      p.age = 0;
    }
    if (p.orbitRadius > 0) {
      p.orbitAngle += p.orbitSpeed * dt;
      const reach = p.orbitRadius * (1 - Math.max(0, 1 - p.age / 0.22) ** 3);
      p.x = state.player.x + Math.cos(p.orbitAngle) * reach;
      p.y = state.player.y + Math.sin(p.orbitAngle) * reach;
      continue;
    }
    if (p.kind === "garlic" || p.kind === "soul_eater") {
      p.x = state.player.x;
      p.y = state.player.y;
      continue;
    }
    if (p.gravity !== 0) p.vy += p.gravity * dt;
    if (p.boomerang && p.age > 0.35) {
      p.vx -= p.vx * dt * 2.2;
      p.vy -= p.vy * dt * 2.2;
      if (p.age > 0.65) {
        const dx = state.player.x - p.x;
        const dy = state.player.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        p.vx += (dx / len) * 620 * dt;
        p.vy += (dy / len) * 620 * dt;
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += dt * 14;
    if (p.bounces) bounce(state, p);
  }
}
