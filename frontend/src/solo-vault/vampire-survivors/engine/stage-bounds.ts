import { VS_STAGE_MAP, dairyWalls } from "../data/catalog-stages";
import type { VsSimState } from "./sim-types";

export function constrainToStage(stageKey: VsSimState["stageKey"], point: { x: number; y: number }, inset = 0) {
  const stage = VS_STAGE_MAP[stageKey];
  if (stage?.clampY) point.y = Math.max(inset - stage.clampY, Math.min(stage.clampY - inset, point.y));
  if (stage?.clampX) point.x = Math.max(inset - stage.clampX, Math.min(stage.clampX - inset, point.x));
  if (stageKey === "dairy_plant") clampWalls(point);
}

function clampWalls(p: { x: number; y: number }) {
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
