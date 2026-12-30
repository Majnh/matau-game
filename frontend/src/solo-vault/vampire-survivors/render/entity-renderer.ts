import { drawAtlasSprite, type VsSpriteAtlas } from "./atlas";
import { drawCoopCoffin, drawCoopFootRing, drawCoopNameTag } from "./coop-visuals";
import type { VsRenderEnemy, VsRenderPlayer, VsRenderState } from "./types";

export function drawEntityShadow(ctx: CanvasRenderingContext2D, sx: number, sy: number, rx: number, ry: number): void {
  ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
  ctx.beginPath();
  ctx.ellipse(Math.round(sx), Math.round(sy), rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawMicroBar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  ratio: number,
  color: string,
): void {
  const x = Math.round(cx - w * 0.5);
  const y = Math.round(cy);
  ctx.fillStyle = "#08090d";
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = "#2b1014";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.round(w * ratio), h);
}

export function drawEnemyEntity(
  ctx: CanvasRenderingContext2D,
  atlas: VsSpriteAtlas | null,
  e: VsRenderEnemy,
  sx: number,
  sy: number,
  runTime: number,
  frozen: boolean,
): void {
  const scale = e.isRedDeath ? 1.85 : e.isBoss ? 1.55 : 1.15;
  const bob = frozen ? 0 : Math.abs(Math.sin(runTime * 8 + (e.walkOffset ?? 0))) * 2.5;
  drawEntityShadow(ctx, sx, sy + 14 * scale, 11 * scale, 4.5 * scale);

  if (e.isBoss || e.isRedDeath) {
    const pulse = 0.8 + 0.2 * Math.sin(runTime * 7);
    ctx.save();
    ctx.strokeStyle = e.isRedDeath ? "#ff1f40" : "#ffd04d";
    ctx.lineWidth = e.isRedDeath ? 3 : 2;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(sx, sy - bob, 19 * scale * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const hitFlash = e.flashTimer > 0;
  const altFrame = !frozen && (Math.floor(runTime * 7 + (e.walkOffset ?? 0)) & 1) === 1;
  const frameKey = altFrame && atlas?.map.sprites[`${e.spriteKey}_f1`] ? `${e.spriteKey}_f1` : e.spriteKey;
  const drew = drawAtlasSprite(ctx, atlas, frameKey, sx, sy - bob, scale, e.facingX < 0, hitFlash);
  if (!drew) {
    ctx.fillStyle = hitFlash ? "#ffffff" : e.isRedDeath ? "#cc1122" : "#66bb6a";
    ctx.fillRect(Math.round(sx - 10 * scale), Math.round(sy - 14 * scale - bob), 20 * scale, 24 * scale);
  }
  if (frozen && !hitFlash) {
    ctx.fillStyle = "rgba(130, 222, 255, 0.34)";
    ctx.beginPath();
    ctx.arc(sx, sy - bob, 14 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPlayerEntity(
  ctx: CanvasRenderingContext2D,
  atlas: VsSpriteAtlas | null,
  pl: VsRenderPlayer,
  sx: number,
  sy: number,
  runTime: number,
  isCoop = false,
): void {
  drawEntityShadow(ctx, sx, sy + 16, 13, 5);
  if (pl.coffinProgress > 0) {
    drawCoopCoffin(ctx, atlas, pl, sx, sy, runTime, isCoop);
    return;
  }

  if (isCoop) drawCoopFootRing(ctx, sx, sy, pl.id, runTime);

  const moving = pl.vx * pl.vx + pl.vy * pl.vy > 1;
  const hop = moving ? Math.abs(Math.sin(pl.walkPhase || runTime * 13)) * 3 : 0;
  const strideAlt = moving && (Math.floor((pl.walkPhase || runTime * 11) * 0.65) & 1) === 1;
  const heroKey = strideAlt && atlas?.map.sprites[`${pl.spriteKey}_f1`] ? `${pl.spriteKey}_f1` : pl.spriteKey;
  const blinkSkip = pl.invulnTimer > 0 && Math.floor(pl.invulnTimer * 24) % 2 === 0;
  if (!blinkSkip) {
    if (pl.palette) {
      ctx.save();
      ctx.filter = pl.palette;
    }
    if (!drawAtlasSprite(ctx, atlas, heroKey, sx, sy - hop, 1.25, pl.facingX < 0, false)) {
      ctx.fillStyle = "#5cb3ff";
      ctx.fillRect(Math.round(sx - 12), Math.round(sy - 18 - hop), 24, 30);
    }
    if (pl.palette) ctx.restore();
  }
  if (isCoop && pl.label) drawCoopNameTag(ctx, sx, sy - 23 - hop, pl.id, pl.label);
  const ratio = pl.maxHp > 0 ? Math.max(0, Math.min(1, pl.hp / pl.maxHp)) : 0;
  drawMicroBar(ctx, sx, sy + 21, 32, 4, ratio, "#e02424");
}

export function drawFloatingDamageNumbers(
  ctx: CanvasRenderingContext2D,
  state: VsRenderState,
  minWorldX: number,
  minWorldY: number,
): void {
  const count = state.damageIds ? (state.damageCount ?? 0) : state.damageNumbers.length;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  for (let i = 0; i < count; i++) {
    const d = state.damageIds ? state.damageNumbers[state.damageIds[i]!] : state.damageNumbers[i];
    if (!d?.active) continue;
    const t = Math.min(1, d.age / Math.max(0.1, d.duration));
    const sx = Math.round(d.x - minWorldX);
    const sy = Math.round(d.y - minWorldY - t * 24);
    ctx.globalAlpha = t > 0.72 ? Math.max(0, (1 - t) / 0.28) : 1;

    const isCrit = d.kind === "crit";
    const isHeal = d.kind === "heal";
    ctx.font = isCrit ? '400 24px "VT323", "Cousine", monospace' : '400 18px "VT323", "Cousine", monospace';
    const text = isHeal ? `+${Math.round(d.value)}` : `${Math.round(d.value)}`;
    ctx.lineWidth = isCrit ? 4 : 3;
    ctx.strokeStyle = "#090a0f";
    ctx.strokeText(text, sx, sy);
    ctx.fillStyle = isCrit ? "#ffe14d" : isHeal ? "#57f287" : "#ffffff";
    ctx.fillText(text, sx, sy);
  }
  ctx.globalAlpha = 1;
}
