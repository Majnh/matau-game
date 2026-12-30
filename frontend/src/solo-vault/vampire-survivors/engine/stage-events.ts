import { coffinHeroes, mainStages } from "../../../contracts/catalog-vs-progress";
import { VS_STAGE_MAP, dairyWalls } from "../data/catalog-stages";
import type { VsSimState } from "./sim-types";
import { spawnEnemyAroundCamera } from "./sim-waves";

export function clampWalls(p: { x: number; y: number }) {
  for (const wall of dairyWalls) {
    const dx = p.x - wall.x - wall.w / 2,
      dy = p.y - wall.y - wall.h / 2;
    const ox = wall.w / 2 + 11 - Math.abs(dx),
      oy = wall.h / 2 + 11 - Math.abs(dy);
    if (ox <= 0 || oy <= 0) continue;
    if (ox < oy) p.x += ox * Math.sign(dx || 1);
    else p.y += oy * Math.sign(dy || 1);
  }
}

export function stepMap(s: VsSimState) {
  const coffin = VS_STAGE_MAP[s.stageKey]?.coffinPos;
  if (!coffin || s.openedCoffins.length) return;
  const distance = Math.hypot(s.player.x - coffin.x, s.player.y - coffin.y);
  if (distance > 240) return;
  const pool = s.pools.enemies;
  if (!s.coffinActive) {
    s.coffinActive = true;
    for (let i = 0; i < 12; i++) {
      spawnEnemyAroundCamera(s, "guardian", "enemy_knight", 40 + 4 * s.level, 48, 12, 4, 17);
      const e = pool.items[pool.ids[pool.size - 1]!]!;
      e.guardian = true;
      e.x = coffin.x + 145 * Math.cos((i * Math.PI) / 6);
      e.y = coffin.y + 145 * Math.sin((i * Math.PI) / 6);
    }
    return;
  }
  for (let i = 0; i < pool.size; i++) if (pool.items[pool.ids[i]!]!.guardian) return;
  s.openedCoffins.push(coffinHeroes[mainStages.indexOf(s.stageKey)]!);
  const marker = s.markers.findIndex((m) => m.kind === "coffin");
  if (marker >= 0) s.markers.splice(marker, 1);
  const pk = s.pools.pickups;
  for (let i = 0; i < pk.size; i++) {
    const p = pk.items[pk.ids[i]!]!;
    if (p.kind === "coffin") {
      p.active = false;
      pk.release(p.id);
      break;
    }
  }
  s.events.onLevelUp?.();
}
