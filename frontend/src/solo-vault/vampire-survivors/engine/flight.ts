import type { VsRenderProjectile } from "../render/types";
import type { VsSimProjectile } from "./sim-types";

// Negative age is wind-up time. The normal damage window starts on landing.
export const FLIGHT_SECONDS = 0.4;

export function launch(p: VsSimProjectile, x: number, y: number, index: number) {
  p.landingX = x;
  p.landingY = y;
  p.age = -FLIGHT_SECONDS - Math.min(index, 10) * 0.055;
}

export function inFlight(p: VsRenderProjectile) {
  return p.age < 0 && p.age >= -FLIGHT_SECONDS && (
    p.kind === "santa_water" || p.kind === "la_borra" ||
    p.kind === "peachone" || p.kind === "ebony_wings" || p.kind === "vandalier"
  );
}

export function advanceFlight(p: VsSimProjectile) {
  if (p.landingX === undefined || p.landingY === undefined) return;
  const t = Math.min(1, Math.max(0, 1 + p.age / FLIGHT_SECONDS));
  const x = p.ownerX ?? p.x, y = p.ownerY ?? p.y;
  p.x = x + (p.landingX - x) * t;
  p.y = y + (p.landingY - y) * t;
  if (t === 1) p.landingX = p.landingY = undefined;
}
