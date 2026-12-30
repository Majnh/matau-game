import { drawDairy } from "./special-effects";
import { drawAtlasSprite, type VsSpriteAtlas } from "./atlas";
import { drawActiveProjectile, drawGroundWeaponAura, drawScreenFxOverlays } from "./effects-renderer";
import { drawEnemyEntity, drawEntityShadow, drawFloatingDamageNumbers, drawPlayerEntity } from "./entity-renderer";
import { drawOffscreenMarkers, drawStageBackdrop } from "./stage-backdrop";
import type { VsRenderOptions, VsRenderPickup, VsRenderState } from "./types";

const PICKUP_GLOW: Partial<Record<VsRenderPickup["kind"], string>> = {
  gem_blue: "rgba(64, 175, 255, 0.34)",
  gem_green: "rgba(72, 240, 128, 0.36)",
  gem_red: "rgba(255, 72, 92, 0.44)",
  chest: "rgba(255, 214, 72, 0.52)",
  pickup_vacuum: "rgba(92, 224, 255, 0.38)",
  pickup_rosary: "rgba(255, 250, 200, 0.4)",
  pickup_clock: "rgba(130, 215, 255, 0.38)",
};

interface Spark {
  active: boolean; x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string;
}

/**
 * Single Canvas 2D 60 FPS renderer with trauma screen shake, Runetracer bounce trails,
 * and zero-GC pre-allocated cosmetic death/hit particle ring buffer.
 */
export class VsCanvasRenderer {
  private trauma = 0;
  private shakeClock = 0;
  private readonly sparks: Spark[] = Array.from({ length: 180 }, () => ({
    active: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 0.3, size: 3, color: "#fff",
  }));
  private sparkCursor = 0;
  private readonly trails = new Map<number, number[]>();
  private readonly trailSeen = new Set<number>();

  addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + Math.max(0, amount));
  }

  resetFeedback(): void {
    this.trauma = 0;
    this.shakeClock = 0;
    this.trails.clear();
    for (let i = 0; i < this.sparks.length; i++) this.sparks[i]!.active = false;
  }

  private emitSpark(x: number, y: number, color: string, size: number, speed: number, angle: number): void {
    const s = this.sparks[this.sparkCursor]!;
    this.sparkCursor = (this.sparkCursor + 1) % this.sparks.length;
    s.active = true; s.x = x; s.y = y;
    s.vx = Math.cos(angle) * speed; s.vy = Math.sin(angle) * speed;
    s.age = 0; s.life = 0.24; s.size = size; s.color = color;
  }

  render(
    ctx: CanvasRenderingContext2D,
    atlas: VsSpriteAtlas | null,
    state: VsRenderState,
    viewW: number,
    viewH: number,
    dtReal: number,
    options: VsRenderOptions,
  ): void {
    let shakeX = 0, shakeY = 0;
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - 1.6 * Math.max(0, dtReal));
      this.shakeClock += dtReal * 32;
      if (options.screenShake && this.trauma > 0) {
        const mag = this.trauma * this.trauma * 10;
        shakeX = Math.sin(this.shakeClock * 1.7) * mag;
        shakeY = Math.sin(this.shakeClock * 2.3) * mag;
      }
    }

    const camX = state.camX + shakeX, camY = state.camY + shakeY;
    const minWorldX = camX - viewW * 0.5, minWorldY = camY - viewH * 0.5;
    const cullPad = 64;

    ctx.imageSmoothingEnabled = false;
    drawStageBackdrop(ctx, atlas, state.stageKey, camX, camY, viewW, viewH);
    if (state.stageKey === "dairy_plant") drawDairy(ctx, minWorldX, minWorldY, state.runTime);
    if (state.inverse) { ctx.fillStyle = "rgba(110,24,113,.26)"; ctx.fillRect(0, 0, viewW, viewH); }

    // 1. Ground-level persistent weapon auras (Garlic, Soul Eater, Santa Water, La Borra)
    const projCount = state.projectileIds ? (state.projectileCount ?? 0) : state.projectiles.length;
    for (let i = 0; i < projCount; i++) {
      const p = state.projectileIds ? state.projectiles[state.projectileIds[i]!] : state.projectiles[i];
      if (!p?.active) continue;
      if (p.kind === "garlic" || p.kind === "soul_eater" || p.kind === "santa_water" || p.kind === "la_borra") {
        drawGroundWeaponAura(ctx, p, minWorldX, minWorldY, state.runTime);
      }
    }

    // 2. Light Sources (flickering torches)
    for (let i = 0; i < state.lightSources.length; i++) {
      const l = state.lightSources[i];
      if (!l?.active) continue;
      const sx = l.x - minWorldX, sy = l.y - minWorldY;
      if (sx < -cullPad || sx > viewW + cullPad || sy < -cullPad || sy > viewH + cullPad) continue;
      const flick = 0.85 + 0.15 * Math.sin(state.runTime * 15 + (l.flickerOffset ?? i));
      drawEntityShadow(ctx, sx, sy + 14, 12, 5);
      ctx.fillStyle = `rgba(255, 166, 62, ${(0.22 * flick).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx, sy - 4, 24 * flick, 0, Math.PI * 2); ctx.fill();
      const torchKey = ((Math.floor(state.runTime * 6 + i) & 1) === 1 && !l.spriteKey) ? "torch_f1" : (l.spriteKey ?? "torch");
      if (!drawAtlasSprite(ctx, atlas, torchKey, sx, sy, 1.15)) {
        ctx.fillStyle = "#ff9d2e"; ctx.fillRect(Math.round(sx - 5), Math.round(sy - 12), 10, 22);
      }
    }

    // 3. Pickups (XP gems, true floor item sprites, boss chests)
    const pickupCount = state.pickupIds ? (state.pickupCount ?? 0) : state.pickups.length;
    for (let i = 0; i < pickupCount; i++) {
      const p = state.pickupIds ? state.pickups[state.pickupIds[i]!] : state.pickups[i];
      if (!p?.active) continue;
      const sx = p.x - minWorldX, sy = p.y - minWorldY;
      if (sx < -cullPad || sx > viewW + cullPad || sy < -cullPad || sy > viewH + cullPad) continue;
      const bob = Math.sin(state.runTime * 5 + (p.bobOffset ?? i)) * 2.2;
      drawEntityShadow(ctx, sx, sy + 10, p.kind === "chest" ? 15 : 8, 4);
      const glow = PICKUP_GLOW[p.kind];
      if (glow) {
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy + bob, p.kind === "chest" ? 20 : 11, 0, Math.PI * 2); ctx.fill();
      }
      const key = p.kind === "floor_item" ? (p.itemKey ? `item_${p.itemKey}` : "pickup_amulet") : p.kind;
      const scale = p.kind === "chest" ? 1.25 : p.kind.startsWith("gem_") ? 0.85 : 1.05;
      if (!drawAtlasSprite(ctx, atlas, key, sx, sy + bob, scale)) {
        ctx.fillStyle = p.kind === "chest" ? "#ffd54f" : "#56b8ff";
        ctx.fillRect(Math.round(sx - 6), Math.round(sy - 6 + bob), 12, 12);
      }
      if (p.kind === "chest") {
        const spark = Math.abs(Math.sin(state.runTime * 7 + i));
        ctx.fillStyle = `rgba(255, 250, 180, ${spark.toFixed(2)})`;
        ctx.fillRect(Math.round(sx + 8), Math.round(sy - 12 + bob), 4, 4);
        ctx.fillRect(Math.round(sx - 11), Math.round(sy - 6 + bob), 3, 3);
      }
    }

    // 4. Enemies (flipped left/right, 0.1s solid white hit-flash + hit sparks, Boss & Red Death halo)
    const enemyCount = state.enemyIds ? (state.enemyCount ?? 0) : state.enemies.length;
    for (let i = 0; i < enemyCount; i++) {
      const e = state.enemyIds ? state.enemies[state.enemyIds[i]!] : state.enemies[i];
      if (!e?.active) continue;
      if (e.flashTimer > 0.082) {
        const base = (i * 1.7 + state.runTime * 9) % 6.28;
        this.emitSpark(e.x, e.y, e.hp <= e.maxHp * 0.25 ? "#ff5268" : "#ffffff", 3, 75, base);
        this.emitSpark(e.x, e.y, "#ffe26a", 2, 55, base + 2.1);
      }
      const sx = e.x - minWorldX, sy = e.y - minWorldY;
      if (sx < -cullPad || sx > viewW + cullPad || sy < -cullPad || sy > viewH + cullPad) continue;
      drawEnemyEntity(ctx, atlas, e, sx, sy, state.runTime, state.freezeTimer > 0);
    }

    // 5. Heroes
    const isCoop = state.players.length > 1;
    for (let i = 0; i < state.players.length; i++) {
      const pl = state.players[i];
      if (pl) drawPlayerEntity(ctx, atlas, pl, pl.x - minWorldX, pl.y - minWorldY, state.runTime, isCoop);
    }

    // 6. Active weapon slashes, Runetracer bounce trails & cosmetic hit sparks
    this.trailSeen.clear();
    for (let i = 0; i < projCount; i++) {
      const p = state.projectileIds ? state.projectiles[state.projectileIds[i]!] : state.projectiles[i];
      if (!p?.active) continue;
      let trail: number[] | undefined;
      if (p.kind === "runetracer" || p.kind === "no_future") {
        const tid = p.id ?? i;
        this.trailSeen.add(tid);
        trail = this.trails.get(tid);
        if (!trail) { trail = []; this.trails.set(tid, trail); }
        const n = trail.length;
        if (n < 2 || Math.hypot(p.x - trail[n - 2]!, p.y - trail[n - 1]!) > 14) {
          trail.push(p.x, p.y);
          if (trail.length > 36) trail.splice(0, 2);
        }
      }
      drawActiveProjectile(ctx, p, minWorldX, minWorldY, atlas, trail);
    }
    if (this.trails.size > this.trailSeen.size) {
      for (const id of this.trails.keys()) if (!this.trailSeen.has(id)) this.trails.delete(id);
    }

    for (let i = 0; i < this.sparks.length; i++) {
      const sp = this.sparks[i]!;
      if (!sp.active) continue;
      sp.age += dtReal;
      if (sp.age >= sp.life) { sp.active = false; continue; }
      sp.x += sp.vx * dtReal; sp.y += sp.vy * dtReal;
      ctx.globalAlpha = Math.max(0, 1 - sp.age / sp.life);
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.round(sp.x - minWorldX), Math.round(sp.y - minWorldY), sp.size, sp.size);
    }
    ctx.globalAlpha = 1;

    if (state.particles) {
      for (let i = 0; i < state.particles.length; i++) {
        const pt = state.particles[i];
        if (!pt?.active) continue;
        ctx.globalAlpha = pt.alpha; ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - minWorldX), Math.round(pt.y - minWorldY), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
    }

    // 7. Floating Damage Numbers directly on Canvas
    if (options.showDamageNumbers) drawFloatingDamageNumbers(ctx, state, minWorldX, minWorldY);

    // 8. Screen FX & Off-screen Edge Arrows with true pixel sprites
    drawScreenFxOverlays(ctx, state, minWorldX, minWorldY, viewW, viewH, options.reduceFlashing);
    drawOffscreenMarkers(ctx, atlas, state.pickups, state.pickupIds, state.pickupCount, state.markers, camX, camY, viewW, viewH, state.runTime, state.players);
  }
}
