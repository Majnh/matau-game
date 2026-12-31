import { drawFireball, drawFlight } from "./element-effects";
export { drawGroundWeaponAura } from "./element-effects";
import { drawAtlasSpriteRotated, type VsSpriteAtlas } from "./atlas";
import { drawSpecial } from "./special-effects";
import type { VsRenderProjectile, VsRenderState } from "./types";

/** Razor-sharp Vampire Survivors Whip crescent swipe (solid crisp white / crimson Bloody Tear) */
function drawWhipArc(ctx: CanvasRenderingContext2D, sx: number, sy: number, p: VsRenderProjectile, bloody: boolean): void {
  const t = Math.min(1, p.age / Math.max(0.05, p.duration));
  const snap = 1 - Math.max(0, 1 - t * 2.6) ** 3;
  const r = Math.max(54, p.radius) * (0.72 + 0.34 * snap);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale((p.facingX ?? 1) >= 0 ? 1 : -1, 1);
  ctx.rotate(.25 * (snap - 1) + .08 * t);
  ctx.scale(.38 + .62 * snap, .45 + .55 * Math.sin(Math.PI * t));
  ctx.globalAlpha = t > 0.65 ? Math.max(0, (1 - t) / 0.35) : 1;
  ctx.fillStyle = bloody ? "#ff1838" : "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, -r * 0.08);
  ctx.quadraticCurveTo(r * 0.42, -r * 0.32, r * 1.24, -r * 0.04);
  ctx.quadraticCurveTo(r * 0.48, r * 0.22, -r * 0.38, r * 0.08);
  ctx.quadraticCurveTo(r * 0.32, r * 0.04, r * 0.88, -r * 0.03);
  ctx.quadraticCurveTo(r * 0.3, -r * 0.14, -r * 0.42, -r * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = bloody ? "#ffd0da" : "#d8f2ff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (bloody) {
    ctx.fillStyle = "#ff4d6d";
    for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(r * (0.18 + i * 0.24)), Math.round(Math.sin(t * 10 + i * 2) * r * 0.14), 4, 4);
  }
  ctx.restore();
}

function drawMagicBolt(ctx: CanvasRenderingContext2D, sx: number, sy: number, p: VsRenderProjectile, ev: boolean): void {
  const r = Math.max(7, p.radius * 0.62);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.atan2(p.vy, p.vx));
  ctx.scale(.32 + .68 * Math.min(1, p.age * 9), .92 + .08 * Math.sin(p.age * 31));
  const grad = ctx.createLinearGradient(-r * 4.8, 0, r * 1.2, 0);
  grad.addColorStop(0, "rgba(74, 185, 255, 0)");
  grad.addColorStop(0.55, ev ? "rgba(116, 245, 255, 0.92)" : "rgba(86, 198, 255, 0.86)");
  grad.addColorStop(1, "#ffffff");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(-r * 1.6, 0, r * 3.2, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ev ? "#d6ffff" : "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  // Crisp stardust pixel trail sparks
  ctx.fillStyle = "#ffffff";
  for (let i = 1; i <= 3; i++) {
    ctx.fillRect(Math.round(-r * (1.2 * i)), Math.round(Math.sin(p.age * 24 + i * 2) * 3), 2, 2);
  }
  ctx.restore();
}

function drawSpriteWeapon(
  ctx: CanvasRenderingContext2D, atlas: VsSpriteAtlas | null, sx: number, sy: number,
  p: VsRenderProjectile, key: string, scale: number, angle: number, halo?: string, ring?: string,
): void {
  const entry = 1 - Math.max(0, 1 - p.age * 12) ** 2;
  scale *= .62 + .38 * entry;
  if (halo) {
    const r = Math.max(15, p.radius * 0.95);
    ctx.save(); ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  }
  if (!drawAtlasSpriteRotated(ctx, atlas, key, sx, sy, scale, angle)) {
    ctx.fillStyle = ring ?? "#dce4f0"; ctx.fillRect(sx - 8, sy - 8, 16, 16);
  }
}

export function drawActiveProjectile(
  ctx: CanvasRenderingContext2D,
  p: VsRenderProjectile,
  minWorldX: number,
  minWorldY: number,
  atlas: VsSpriteAtlas | null = null,
  trail?: readonly number[],
): void {
  const sx = p.x - minWorldX, sy = p.y - minWorldY;
  if (p.age < 0) return drawFlight(ctx, p, sx, sy);
  const ang = Math.atan2(p.vy, p.vx);
  switch (p.kind) {
    case "whip": drawWhipArc(ctx, sx, sy, p, false); break;
    case "bloody_tear": drawWhipArc(ctx, sx, sy, p, true); break;
    case "magic_wand": drawMagicBolt(ctx, sx, sy, p, false); break;
    case "holy_wand": drawMagicBolt(ctx, sx, sy, p, true); break;
    case "knife":
    case "thousand_edge": {
      const ev = p.kind === "thousand_edge", len = Math.max(16, p.radius * 1.3);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
      ctx.fillStyle = ev ? "rgba(128, 224, 255, 0.55)" : "rgba(235, 245, 255, 0.38)";
      const reach = Math.min(len * 1.8, p.age * Math.hypot(p.vx, p.vy));
      ctx.beginPath(); ctx.moveTo(-reach, 0); ctx.lineTo(0, -3); ctx.lineTo(0, 3); ctx.fill(); ctx.restore();
      drawSpriteWeapon(ctx, atlas, sx, sy, p, ev ? "item_thousand_edge" : "item_knife", ev ? 0.95 : 0.85, ang + Math.PI * 0.25);
      break;
    }
    case "axe":
    case "death_spiral": {
      const ev = p.kind === "death_spiral";
      const spin = (p.angle || p.age * 14) * (p.vx < 0 ? -1 : 1);
      ctx.save(); ctx.strokeStyle = ev ? "rgba(255, 58, 92, 0.45)" : "rgba(220, 232, 248, 0.35)";
      ctx.lineWidth = ev ? 4 : 3; ctx.beginPath(); ctx.arc(sx, sy, Math.max(14, p.radius * 0.84), spin + (p.vx < 0 ? 1.5 : -1.5), spin, p.vx < 0); ctx.stroke(); ctx.restore();
      drawSpriteWeapon(ctx, atlas, sx, sy, p, ev ? "item_death_spiral" : "item_axe", Math.max(0.95, (p.radius / 18) * (ev ? 1.25 : 1)), spin);
      break;
    }
    case "cross":
    case "heaven_sword": {
      const ev = p.kind === "heaven_sword";
      const spin = p.angle || p.age * 14;
      const reach = Math.min(.06, p.age);
      ctx.save();
      ctx.strokeStyle = ev ? "#9beeff" : "#ffdf80";
      ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i++) {
        const delay = reach * i / 3;
        ctx.globalAlpha = .48 - .12 * i;
        ctx.beginPath();
        ctx.arc(sx - p.vx * delay, sy - p.vy * delay, p.radius * .7, spin - 14 * delay, spin + 1 - 14 * delay);
        ctx.stroke();
      }
      ctx.restore();
      drawSpriteWeapon(ctx, atlas, sx, sy, p, ev ? "item_heaven_sword" : "item_cross", Math.max(0.95, (p.radius / 17) * (ev ? 1.2 : 1)), spin, ev ? "rgba(120, 235, 255, 0.34)" : "rgba(255, 224, 96, 0.32)");
      break;
    }
    case "king_bible":
    case "unholy_vespers": {
      const ev = p.kind === "unholy_vespers";
      drawSpriteWeapon(ctx, atlas, sx, sy, p, ev ? "item_unholy_vespers" : "item_king_bible", Math.max(0.95, p.radius / 18), Math.sin(p.age * 7) * 0.16, ev ? "rgba(198, 48, 255, 0.34)" : "rgba(255, 218, 92, 0.34)", ev ? "#ff6896" : "#ffe066");
      break;
    }
    case "fire_wand": drawFireball(ctx, sx, sy, p, false); break;
    case "hellfire": drawFireball(ctx, sx, sy, p, true); break;
    case "runetracer":
    case "no_future": {
      const nf = p.kind === "no_future";
      ctx.save();
      // Authentic Vampire Survivors long zig-zag glowing bounce trail!
      if (trail && trail.length >= 4) {
        ctx.strokeStyle = nf ? "rgba(255, 118, 232, 0.72)" : "rgba(120, 235, 255, 0.72)";
        ctx.lineWidth = nf ? 6 : 4.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(Math.round(trail[0]! - minWorldX), Math.round(trail[1]! - minWorldY));
        for (let i = 2; i < trail.length; i += 2) ctx.lineTo(Math.round(trail[i]! - minWorldX), Math.round(trail[i + 1]! - minWorldY));
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.translate(sx, sy);
      if (p.pulse) { ctx.fillStyle = "rgba(255, 92, 224, 0.22)"; ctx.strokeStyle = "#ff76df"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      ctx.rotate(ang);
      ctx.fillStyle = nf ? "#ff7ae5" : "#9af4ff";
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(0, -6); ctx.lineTo(-12, 0); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(-5, -2, 11, 4);
      ctx.restore();
      break;
    }
    case "lightning_ring":
    case "thunder_loop": {
      const tl = p.kind === "thunder_loop";
      const t = Math.min(1, p.age / Math.max(.08, p.duration));
      const jitter = 6 * Math.sin(p.age * 54 + p.x) * (1 - t);
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p.age / Math.max(0.08, p.duration));
      ctx.strokeStyle = tl ? "#ffe066" : "#8ce9ff"; ctx.lineWidth = tl ? 6 : 4;
      ctx.beginPath(); ctx.moveTo(sx, sy - 240); ctx.lineTo(sx - 12 + jitter, sy - 165); ctx.lineTo(sx + 14 - jitter, sy - 95); ctx.lineTo(sx - 8 + jitter, sy - 42); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = tl ? "rgba(255, 224, 102, 0.85)" : "rgba(140, 233, 255, 0.8)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(sx, sy + 4, Math.max(18, p.radius * (.4 + .65 * t)), Math.max(8, p.radius * (.2 + .3 * t)), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      break;
    }
    default: drawSpecial(ctx, p, sx, sy, atlas); break;
  }
}

export function drawScreenFxOverlays(
  ctx: CanvasRenderingContext2D, state: VsRenderState, minWorldX: number, minWorldY: number, viewW: number, viewH: number, reduceFlashing = false,
): void {
  if (state.freezeTimer > 0) {
    const fade = Math.min(1, state.freezeTimer / 1.2);
    ctx.fillStyle = `rgba(116, 205, 255, ${(0.18 * fade).toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.strokeStyle = `rgba(195, 240, 255, ${(0.55 * fade).toFixed(3)})`;
    ctx.lineWidth = 10; ctx.strokeRect(5, 5, viewW - 10, viewH - 10);
  }
  if (state.revivalWaveTimer > 0) {
    const prog = 1 - Math.min(1, state.revivalWaveTimer / 0.6);
    ctx.save(); ctx.strokeStyle = `rgba(255, 224, 102, ${(1 - prog).toFixed(3)})`; ctx.lineWidth = 8 * (1 - prog * 0.6);
    ctx.beginPath(); ctx.arc(Math.round((state.revivalWaveX ?? state.camX) - minWorldX), Math.round((state.revivalWaveY ?? state.camY) - minWorldY), 28 + prog * 240, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  if (state.rosaryFlashTimer > 0) {
    const t = Math.min(1, state.rosaryFlashTimer / 0.35);
    ctx.fillStyle = `rgba(255, 255, 255, ${(t * (reduceFlashing ? 0.32 : 0.85)).toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}
