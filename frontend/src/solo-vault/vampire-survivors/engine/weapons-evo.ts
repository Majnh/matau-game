import type { VsSimState as State, VsWeaponSlot } from "./sim-types";
import { findNearestEnemy, spawnProj } from "./weapons-core";
import { launch } from "./flight";
import { halve, sweep, visible } from "./combat";

const tau = 2 * Math.PI;
function randomTarget(s: State) {
  const pool = s.pools.enemies;
  const start = Math.floor(s.gameplayRng() * pool.size);
  for (let i = 0; i < pool.size; i++) {
    const e = pool.items[pool.ids[(start + i) % pool.size]!]!;
    if (visible(s, e)) return e;
  }
}

export function fireSpecial(s: State, w: VsWeaponSlot, n: number, speed: number) {
  const k = w.key,
    player = s.player,
    dir = player.facingX;
  const moving = player.vx || player.vy;
  const length = Math.hypot(s.viewW, s.viewH);
  switch (k) {
    case "pentagram":
    case "gorgeous_moon":
      sweep(s, w);
      return;
    case "laurel":
    case "crimson_shroud":
      s.shield = Math.min(k === "crimson_shroud" ? 3 : 1 + Math.floor(w.level / 4), s.shield + 1);
      return;
    case "clock_lancet":
    case "infinite_corridor": {
      const p = spawnProj(s, w);
      if (!p) return;
      const hand = w.hand ?? 0;
      p.angle = (hand * tau) / 12 - Math.PI / 2;
      p.beam = length;
      w.hand = (hand + 1) % 12;
      if (k === "infinite_corridor" && w.hand === 0) halve(s, w);
      return;
    }
    case "lightning_ring":
    case "thunder_loop":
      for (let i = 0; i < n; i++) {
        const e = randomTarget(s);
        if (!e) return;
        for (let j = 0; j < (k === "thunder_loop" ? 2 : 1); j++) {
          const p = spawnProj(s, w);
          if (!p) return;
          p.x = e.x;
          p.y = e.y;
          p.radius *= 38 / 16;
          p.age = -j * 0.35;
        }
      }
      return;
    case "song_of_mana":
    case "mannajja":
    case "sole_solution":
      n = 1;
      break;
    case "phieraggi":
      n += Math.max(0, s.stats.revival - s.revivalsUsed);
      break;
    case "phiera":
    case "eight_sparrow":
      n *= 4;
      break;
    case "valkyrie_turner":
    case "shadow_pinion":
      if (!moving) return;
      break;
  }
  for (let i = 0; i < n; i++) {
    const p = spawnProj(s, w);
    if (!p) return;
    let angle = (i * tau) / n;
    switch (k) {
      case "santa_water":
      case "la_borra": {
        const target = randomTarget(s);
        launch(p, target?.x ?? player.x + 110 * Math.cos(angle + s.runTime),
          target?.y ?? player.y + 110 * Math.sin(angle + s.runTime), i);
        p.orbitSpeed = speed;
        break;
      }
      case "song_of_mana":
      case "mannajja":
        p.angle = Math.PI / 2;
        p.beam = s.viewH;
        break;
      case "phieraggi":
        p.angle = angle + s.runTime;
        p.orbitSpeed = speed;
        p.beam = length;
        break;
      case "sole_solution":
        p.radius = length / 2;
        player.invulnTimer = Math.max(player.invulnTimer, p.duration);
        break;
      case "phiera":
      case "eight_sparrow":
        angle = Math.PI / 4 + ((i % 4) * Math.PI) / 2;
        p.age = -Math.floor(i / 4) * 0.1 - (k === "phiera" ? 0 : 0.05);
        p.vx = speed * Math.cos(angle);
        p.vy = speed * Math.sin(angle);
        p.pierce = 2;
        break;
      case "shadow_pinion":
      case "valkyrie_turner":
        p.y += 18 * (i - (n - 1) / 2);
        p.orbitSpeed = speed;
        break;
      case "peachone":
      case "ebony_wings":
      case "vandalier": {
        angle = s.runTime * (k === "ebony_wings" || (k === "vandalier" && i % 2) ? -1 : 1) + i * 0.24;
        launch(p, p.x + Math.cos(angle) * 155, p.y + Math.sin(angle) * 155, i);
        break;
      }
      case "gatti_amari":
      case "vicious_hunger":
      case "cherry_bomb":
      case "bone":
        angle += s.gameplayRng() * tau;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed;
        p.bounces = true;
        if (k === "gatti_amari") p.damage += s.catPower;
        break;
      case "carrello":
        p.vx = dir * speed;
        p.y += i * 25;
        p.bounces = true;
        break;
      case "celestial_dusting":
        p.vx = -dir * speed;
        p.vy = Math.sin(angle) * speed;
        break;
      case "vento_sacro":
      case "fuwalafuwaloo":
        p.x += dir * (45 + i * 18);
        p.y += i * 10;
        if (moving) p.damage *= 1.5;
        if (k === "fuwalafuwaloo") p.healOnHit = 1;
        break;
      case "victory_sword": {
        const target = findNearestEnemy(s, length);
        if (target) {
          p.x = target.x;
          p.y = target.y;
        }
        p.age = -0.08 * i;
        break;
      }
    }
  }
}
