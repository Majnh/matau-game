import { drawAtlasSpriteRotated, type VsSpriteAtlas } from "./atlas";
import { drawSpecial } from "./special-effects";
import type { VsRenderProjectile, VsRenderState } from "./types";

function drawWhipArc(ctx: CanvasRenderingContext2D, sx: number, sy: number, p: VsRenderProjectile, bloody: boolean): void {
  const t = Math.min(1, p.age / Math.max(0.05, p.duration));
  const r = Math.max(46, p.radius);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale((p.facingX ?? 1) >= 0 ? 1 : -1, 1);
  ctx.globalAlpha = Math.max(0, 1 - t * t);
  ctx.fillStyle = bloody ? "rgba(255, 24, 62, 0.34)" : "rgba(175, 224, 255, 0.28)";
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, -r * 0.22);
  ctx.quadraticCurveTo(r * 0.46, -r * 0.44, r * 1.24, -r * 0.02);
  ctx.quadraticCurveTo(r * 0.48, r * 0.36, -r * 0.52, r * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = bloody ? "#ff2244" : "#f8fbff";
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, -r * 0.14);
  ctx.quadraticCurveTo(r * 0.42, -r * 0.34, r * 1.18, -r * 0.02);
  ctx.quadraticCurveTo(r * 0.46, r * 0.24, -r * 0.45, r * 0.04);
  ctx.quadraticCurveTo(r * 0.26, r * 0.07, r * 0.84, -r * 0.02);
  ctx.quadraticCurveTo(r * 0.28, -r * 0.15, -r * 0.55, -r * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = bloody ? "#ffd6df" : "#bfe6ff";
  ctx.lineWidth = 2;
  ctx.stroke();
  if (bloody) {
    ctx.fillStyle = "#ff4d6d";
    for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(r * (0.2 + i * 0.24)), Math.round(Math.sin(t * 9 + i * 2) * r * 0.16), 4, 4);
  }
  ctx.restore();
}

function drawMagicBolt(ctx: CanvasRenderingContext2D, sx: number, sy: number, p: VsRenderProjectile, ev: boolean): void {
  const r = Math.max(7, p.radius * 0.62);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.atan2(p.vy, p.vx));
  const grad = ctx.createLinearGradient(-r * 4.5, 0, r * 1.2, 0);
  grad.addColorStop(0, "rgba(74, 185, 255, 0)");
  grad.addColorStop(0.55, ev ? "rgba(116, 245, 255, 0.9)" : "rgba(74, 185, 255, 0.82)");
  grad.addColorStop(1, "#ffffff");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(-r * 1.5, 0, r * 3.1, r * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ev ? "#d6ffff" : "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  if (ev) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-r, -1.5, r * 2.1, 3);
    ctx.fillRect(-1.5, -r, 3, r * 2);
  }
  ctx.restore();
}

function drawSpriteWeapon(
  ctx: CanvasRenderingContext2D,
  atlas: VsSpriteAtlas | null,
  sx: number,
  sy: number,
  p: VsRenderProjectile,
  key: string,
  scale: number,
  angle: number,
  halo?: string,
  ring?: string,
): void {
  if (halo) {
    const r = Math.max(15, p.radius * 0.95);
    ctx.save();
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    if (ring) {
      ctx.strokeStyle = ring;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
  if (!drawAtlasSpriteRotated(ctx, atlas, key, sx, sy, scale, angle)) {
    ctx.fillStyle = ring ?? "#dce4f0";
    ctx.fillRect(sx - 8, sy - 8, 16, 16);
  }
}

function drawFireball(ctx: CanvasRenderingContext2D, sx: number, sy: number, p: VsRenderProjectile, ev: boolean): void {
  const r = Math.max(11, p.radius * 0.8);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.atan2(p.vy, p.vx));
  for (let i = 1; i <= 4; i++) {
    ctx.fillStyle = i <= 2 ? (ev ? "rgba(255, 62, 32, 0.5)" : "rgba(255, 132, 36, 0.45)") : "rgba(56, 42, 46, 0.38)";
    ctx.beginPath();
    ctx.arc(-r * (0.95 * i), Math.sin(p.age * 20 + i * 1.6) * 3.5, r * (0.84 - i * 0.13), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = ev ? "#ff2222" : "#ff6b1a";
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff199";
  ctx.beginPath();
  ctx.arc(r * 0.18, 0, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGroundWeaponAura(
  ctx: CanvasRenderingContext2D,
  p: VsRenderProjectile,
  minWorldX: number,
  minWorldY: number,
  runTime: number,
): void {
  const sx = Math.round(p.x - minWorldX), sy = Math.round(p.y - minWorldY);
  ctx.save();
  if (p.kind === "garlic" || p.kind === "soul_eater") {
    const ev = p.kind === "soul_eater";
    const r = Math.max(38, p.radius) * (0.9 + 0.1 * Math.sin(runTime * 9));
    ctx.fillStyle = ev ? "rgba(176, 18, 56, 0.2)" : "rgba(235, 240, 255, 0.14)";
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ev ? "rgba(255, 68, 118, 0.8)" : "rgba(238, 246, 255, 0.65)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, r, runTime * 0.9, runTime * 0.9 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = ev ? "rgba(255, 160, 190, 0.35)" : "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.kind === "santa_water" || p.kind === "la_borra") {
    const lb = p.kind === "la_borra", r = Math.max(26, p.radius);
    ctx.fillStyle = lb ? "rgba(86, 214, 255, 0.36)" : "rgba(44, 146, 255, 0.3)";
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = lb ? "#d2f8ff" : "#80d4ff";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = runTime * 2.4 + (i * Math.PI) / 3;
      const fx = sx + Math.cos(a) * r * 0.56, fy = sy + Math.sin(a) * r * 0.56;
      const fh = 8 + Math.sin(runTime * 14 + i * 2) * 4;
      ctx.fillStyle = lb ? "rgba(182, 245, 255, 0.75)" : "rgba(116, 206, 255, 0.7)";
      ctx.beginPath();
      ctx.moveTo(fx - 4, fy + 3); ctx.lineTo(fx, fy - fh); ctx.lineTo(fx + 4, fy + 3); ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawActiveProjectile(
  ctx: CanvasRenderingContext2D,
  p: VsRenderProjectile,
  minWorldX: number,
  minWorldY: number,
  atlas: VsSpriteAtlas | null = null,
): void {
  const sx = Math.round(p.x - minWorldX), sy = Math.round(p.y - minWorldY);
  if (p.age < 0) return;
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
      ctx.fillStyle = ev ? "rgba(128, 224, 255, 0.5)" : "rgba(230, 240, 255, 0.34)";
      ctx.fillRect(-len * 1.65, -2.5, len * 1.2, 5); ctx.restore();
      drawSpriteWeapon(ctx, atlas, sx, sy, p, ev ? "item_thousand_edge" : "item_knife", ev ? 0.95 : 0.85, ang + Math.PI * 0.25);
      break;
    }
    case "axe":
    case "death_spiral": {
      const ev = p.kind === "death_spiral", spin = p.angle || p.age * (ev ? 15 : 13);
      ctx.save(); ctx.strokeStyle = ev ? "rgba(255, 58, 92, 0.42)" : "rgba(220, 232, 248, 0.32)";
      ctx.lineWidth = ev ? 4 : 3; ctx.beginPath(); ctx.arc(sx, sy, Math.max(14, p.radius * 0.82), spin - 1.4, spin); ctx.stroke(); ctx.restore();
      drawSpriteWeapon(ctx, atlas, sx, sy, p, ev ? "item_death_spiral" : "item_axe", Math.max(0.95, (p.radius / 18) * (ev ? 1.25 : 1)), spin);
      break;
    }
    case "cross":
    case "heaven_sword": {
      const ev = p.kind === "heaven_sword";
      drawSpriteWeapon(ctx, atlas, sx, sy, p, ev ? "item_heaven_sword" : "item_cross", Math.max(0.95, (p.radius / 17) * (ev ? 1.2 : 1)), p.angle || p.age * 14, ev ? "rgba(120, 235, 255, 0.34)" : "rgba(255, 224, 96, 0.3)");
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
      ctx.save(); ctx.translate(sx, sy);
      if (p.pulse) { ctx.fillStyle = "rgba(255, 92, 224, 0.22)"; ctx.strokeStyle = "#ff76df"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      ctx.rotate(ang); ctx.fillStyle = nf ? "rgba(255, 110, 232, 0.35)" : "rgba(110, 240, 255, 0.32)"; ctx.fillRect(-34, -5, 34, 10);
      ctx.fillStyle = nf ? "#ff7ae5" : "#7cf0ff"; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(0, -7); ctx.lineTo(-14, 0); ctx.lineTo(0, 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(-5, -2, 12, 4); ctx.restore();
      break;
    }
    case "lightning_ring":
    case "thunder_loop": {
      const tl = p.kind === "thunder_loop";
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p.age / Math.max(0.08, p.duration));
      ctx.strokeStyle = tl ? "#ffe066" : "#8ce9ff"; ctx.lineWidth = tl ? 6 : 4;
      ctx.beginPath(); ctx.moveTo(sx, sy - 240); ctx.lineTo(sx - 12, sy - 165); ctx.lineTo(sx + 14, sy - 95); ctx.lineTo(sx - 8, sy - 42); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = tl ? "rgba(255, 224, 102, 0.85)" : "rgba(140, 233, 255, 0.8)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(sx, sy + 4, Math.max(18, p.radius * 0.65), Math.max(8, p.radius * 0.28), 0, 0, Math.PI * 2); ctx.stroke();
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
