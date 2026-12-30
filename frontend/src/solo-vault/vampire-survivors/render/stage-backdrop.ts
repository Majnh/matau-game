import { VS_PASSIVES } from "../data/catalog-weapons";
import { drawAtlasSprite, drawAtlasTile, type VsSpriteAtlas } from "./atlas";
import { getCoopPlayerColor } from "./coop-visuals";
import type { VsRenderMarker, VsRenderPickup, VsRenderPlayer, VsStageKey } from "./types";

interface StageBackdropStyle {
  tileKey: string;
  baseColor: string;
  accentColor: string;
  wallFill: string;
  wallTrim: string;
}

const STAGE_STYLES: Record<VsStageKey, StageBackdropStyle> = {
  mad_forest: { tileKey: "tile_mad_forest", baseColor: "#2d5524", accentColor: "#4b4030", wallFill: "#1a2815", wallTrim: "#3c5e2c" },
  inlaid_library: { tileKey: "tile_library", baseColor: "#36251f", accentColor: "#543b2c", wallFill: "#1c120f", wallTrim: "#875c36" },
  dairy_plant: { tileKey: "tile_dairy", baseColor: "#384148", accentColor: "#4e5b64", wallFill: "#1d2228", wallTrim: "#758594" },
  gallo_tower: { tileKey: "tile_tower", baseColor: "#282236", accentColor: "#3f3354", wallFill: "#15111f", wallTrim: "#7b6399" },
  cappella_magna: { tileKey: "tile_cappella", baseColor: "#2b2530", accentColor: "#573640", wallFill: "#17111a", wallTrim: "#a47a47" },
  moongolow: { tileKey:"tile_moon",baseColor:"#153454",accentColor:"#254e72",wallFill:"#121734",wallTrim:"#80eaff" },
  bone_zone: { tileKey: "tile_bone_zone", baseColor: "#2a2722", accentColor: "#4b453a", wallFill: "#14120f", wallTrim: "#7a705c" },
};

const TILE_DRAW_SIZE = 64;
const LIBRARY_HALF_Y = 280;
const TOWER_HALF_X = 320;

function tileHash(tx: number, ty: number): number {
  let h = (Math.imul(tx, 374761393) ^ Math.imul(ty, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function drawStageBackdrop(
  ctx: CanvasRenderingContext2D,
  atlas: VsSpriteAtlas | null,
  stageKey: VsStageKey,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
): void {
  const style = STAGE_STYLES[stageKey] ?? STAGE_STYLES.mad_forest;
  ctx.fillStyle = style.baseColor;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.imageSmoothingEnabled = false;

  const halfW = viewW * 0.5;
  const halfH = viewH * 0.5;
  const minWorldX = camX - halfW;
  const minWorldY = camY - halfH;
  const startTx = Math.floor(minWorldX / TILE_DRAW_SIZE) - 1;
  const endTx = Math.floor((camX + halfW) / TILE_DRAW_SIZE) + 1;
  const startTy = Math.floor(minWorldY / TILE_DRAW_SIZE) - 1;
  const endTy = Math.floor((camY + halfH) / TILE_DRAW_SIZE) + 1;

  for (let ty = startTy; ty <= endTy; ty++) {
    const sy = Math.round(ty * TILE_DRAW_SIZE - minWorldY);
    for (let tx = startTx; tx <= endTx; tx++) {
      const sx = Math.round(tx * TILE_DRAW_SIZE - minWorldX);
      const isForestRoad = stageKey === "mad_forest" && (((tx % 18) + 18) % 18 === 0);
      const key = isForestRoad ? "tile_mad_forest_road" : style.tileKey;
      if (!drawAtlasTile(ctx, atlas, key, sx, sy, TILE_DRAW_SIZE + 1)) {
        ctx.fillStyle = (tx + ty) & 1 ? style.baseColor : style.accentColor;
        ctx.fillRect(sx, sy, TILE_DRAW_SIZE + 1, TILE_DRAW_SIZE + 1);
      }
      const h = tileHash(tx, ty);
      if (stageKey === "mad_forest" && !isForestRoad) {
        const roll = h & 63;
        if (roll === 1) drawAtlasSprite(ctx, atlas, "prop_tree", sx + 32, sy + 24, 1.65);
        else if (roll === 5) drawAtlasSprite(ctx, atlas, "prop_log", sx + 32, sy + 36, 1.35);
        else if (roll === 9) drawAtlasSprite(ctx, atlas, "prop_skull_post", sx + 32, sy + 28, 1.3);
        else if (roll === 14 || roll === 31) drawAtlasSprite(ctx, atlas, "prop_fern", sx + 32, sy + 34, 1.15);
        else if (roll === 22 || roll === 47) drawAtlasSprite(ctx, atlas, "prop_flowers", sx + 32, sy + 36, 1.1);
      } else if ((h & 15) === 0) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
        ctx.fillRect(sx + (h & 31) + 8, sy + ((h >>> 5) & 31) + 8, 8, 6);
      }
    }
  }

  // Stage geometry boundaries: Inlaid Library (bookshelf corridor) & Gallo Tower (vertical shaft)
  if (stageKey === "inlaid_library") {
    const topWallBottom = Math.round(-LIBRARY_HALF_Y - minWorldY);
    const botWallTop = Math.round(LIBRARY_HALF_Y - minWorldY);
    if (topWallBottom > 0) {
      ctx.fillStyle = style.wallFill;
      ctx.fillRect(0, 0, viewW, topWallBottom);
      const offset = ((-Math.floor(minWorldX) % 64) + 64) % 64;
      for (let x = offset - 64; x < viewW + 64; x += 64) {
        drawAtlasTile(ctx, atlas, "prop_bookshelf", x, topWallBottom - 64, 64);
      }
      ctx.fillStyle = style.wallTrim;
      ctx.fillRect(0, topWallBottom - 6, viewW, 6);
    }
    if (botWallTop < viewH) {
      ctx.fillStyle = style.wallFill;
      ctx.fillRect(0, botWallTop, viewW, viewH - botWallTop);
      ctx.fillStyle = style.wallTrim;
      ctx.fillRect(0, botWallTop, viewW, 12);
    }
  } else if (stageKey === "gallo_tower") {
    const leftWallRight = Math.round(-TOWER_HALF_X - minWorldX);
    const rightWallLeft = Math.round(TOWER_HALF_X - minWorldX);
    if (leftWallRight > 0) {
      ctx.fillStyle = style.wallFill;
      ctx.fillRect(0, 0, leftWallRight, viewH);
      ctx.fillStyle = style.wallTrim;
      ctx.fillRect(leftWallRight - 14, 0, 14, viewH);
    }
    if (rightWallLeft < viewW) {
      ctx.fillStyle = style.wallFill;
      ctx.fillRect(rightWallLeft, 0, viewW - rightWallLeft, viewH);
      ctx.fillStyle = style.wallTrim;
      ctx.fillRect(rightWallLeft, 0, 14, viewH);
    }
  }
}

function drawEdgeArrow(
  ctx: CanvasRenderingContext2D,
  atlas: VsSpriteAtlas | null,
  worldX: number,
  worldY: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  color: string,
  spriteKey: string | null,
  badge: string,
  pulse: number,
): void {
  const halfW = viewW * 0.5;
  const halfH = viewH * 0.5;
  const dx = worldX - camX;
  const dy = worldY - camY;
  if (Math.abs(dx) <= halfW - 24 && Math.abs(dy) <= halfH - 24) return;

  const angle = Math.atan2(dy, dx);
  const padX = Math.max(28, halfW - 34);
  const padY = Math.max(44, halfH - 68);
  const scale = Math.min(
    Math.abs(dx) > 0.001 ? padX / Math.abs(dx) : 9999,
    Math.abs(dy) > 0.001 ? padY / Math.abs(dy) : 9999,
  );
  const sx = Math.round(halfW + dx * scale);
  const sy = Math.round(halfH + dy * scale);
  const s = 1 + pulse * 0.14;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.save();
  ctx.rotate(angle);
  ctx.scale(s, s);
  ctx.fillStyle = "#090a10";
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(-9, -11);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-9, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-7, -8);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (spriteKey && drawAtlasSprite(ctx, atlas, spriteKey, 0, 20, 0.72)) {
    ctx.restore();
    return;
  }
  ctx.font = "bold 10px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#090a10";
  ctx.fillText(badge, 1, 17);
  ctx.fillStyle = color;
  ctx.fillText(badge, 0, 16);
  ctx.restore();
}

export function drawOffscreenMarkers(
  ctx: CanvasRenderingContext2D,
  atlas: VsSpriteAtlas | null,
  pickups: readonly VsRenderPickup[],
  pickupIds: Int32Array | undefined,
  pickupCount: number | undefined,
  markers: readonly VsRenderMarker[] | undefined,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  runTime: number,
  players?: readonly VsRenderPlayer[],
): void {
  const pulse = 0.5 + 0.5 * Math.sin(runTime * 6.2);
  if (players && players.length > 1) {
    for (let i = 0; i < players.length; i++) {
      const pl = players[i];
      if (!pl) continue;
      const color = getCoopPlayerColor(pl.id);
      const shortName = (pl.label ?? `P${pl.id + 1}`).slice(0, 8);
      const badge = pl.coffinProgress > 0 ? `⚰ ${shortName}` : `P${pl.id + 1} ${shortName}`;
      drawEdgeArrow(ctx, atlas, pl.x, pl.y, camX, camY, viewW, viewH, pl.coffinProgress > 0 ? "#d8b4fe" : color, pl.coffinProgress > 0 ? "coffin" : null, badge, pulse);
    }
  }
  const count = pickupIds ? (pickupCount ?? 0) : pickups.length;
  for (let i = 0; i < count; i++) {
    const p = pickupIds ? pickups[pickupIds[i]!] : pickups[i];
    if (!p?.active) continue;
    if (p.kind === "chest") {
      drawEdgeArrow(ctx, atlas, p.x, p.y, camX, camY, viewW, viewH, "#ffd54f", "chest", "🎁", pulse);
    } else if (!markers?.length && p.kind === "coffin") {
      drawEdgeArrow(ctx, atlas, p.x, p.y, camX, camY, viewW, viewH, "#d6a3ff", "coffin", "⚰", pulse);
    } else if (!markers?.length && p.kind === "floor_item") {
      drawEdgeArrow(ctx, atlas, p.x, p.y, camX, camY, viewW, viewH, "#5df2b5", p.itemKey ? `item_${p.itemKey}` : null, "✦", pulse);
    }
  }
  if (!markers) return;
  for (let i = 0; i < markers.length; i++) {
    const m = markers[i];
    if (!m) continue;
    const color = m.kind === "chest" ? "#ffd54f" : m.kind === "coffin" ? "#d6a3ff" : "#5df2b5";
    const spriteKey = m.kind === "floor_item" && m.label ? `item_${m.label}` : m.kind === "chest" ? "chest" : "coffin";
    const badge = m.kind === "floor_item" ? VS_PASSIVES[m.label ?? ""]?.icon ?? "✦" : m.kind === "chest" ? "🎁" : "⚰";
    drawEdgeArrow(ctx, atlas, m.x, m.y, camX, camY, viewW, viewH, color, spriteKey, badge, pulse);
  }
}
