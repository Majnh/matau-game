import { drawAtlasSprite, type VsSpriteAtlas } from "./atlas";

interface Coin {
  x: number; y: number; vx: number; vy: number; spin: number; vspin: number; silver: boolean; size: number;
}

const REEL_KEYS = [
  "item_whip", "item_magic_wand", "item_knife", "item_axe", "item_cross",
  "item_king_bible", "item_fire_wand", "item_garlic", "item_santa_water",
  "item_runetracer", "item_lightning_ring", "item_spinach", "item_empty_tome",
  "item_clover", "item_crown", "coin_gold",
];

const BEAMS: Record<1 | 3 | 5, { angle: number; color: string }[]> = {
  1: [{ angle: 0, color: "#2844ff" }],
  3: [
    { angle: -0.34, color: "#e39c62" },
    { angle: 0, color: "#e84878" },
    { angle: 0.34, color: "#e39c62" },
  ],
  5: [
    { angle: -0.56, color: "#ecec54" },
    { angle: -0.29, color: "#e39c62" },
    { angle: 0, color: "#e84878" },
    { angle: 0.29, color: "#e39c62" },
    { angle: 0.56, color: "#ecec54" },
  ],
};

/**
 * 1:1 Original Vampire Survivors 60 FPS Treasure Chest Light Show:
 * - Full-screen golden sunshine disco wash & pulsing orbs
 * - Bright luminous sky-white central frame with solid 1/3/5 fanning colored beams
 * - Smooth 60 FPS scrolling item sprite reels inside each beam
 * - Twin parabolic white-gold firework light ribbons whipping from chest lid
 * - 75 spinning pixel gold & silver coins arcing across the ENTIRE screen
 */
export class VsChestCanvasFx {
  private coins: Coin[] = [];
  private time = 0;

  reset(cx: number, cy: number, tier: 1 | 3 | 5): void {
    this.time = 0;
    const count = tier === 5 ? 85 : tier === 3 ? 60 : 38;
    this.coins = Array.from({ length: count }, (_, i) => {
      const spread = ((i / count) - 0.5) * 2.2 + (Math.sin(i * 12.7) * 0.25);
      return {
        x: cx + (Math.sin(i * 5.3) * 18),
        y: cy - 10,
        vx: spread * (210 + (i % 7) * 34),
        vy: -(340 + (i % 9) * 52),
        spin: i * 0.7,
        vspin: 8 + (i % 5) * 2.5,
        silver: i % 3 === 0,
        size: i % 4 === 0 ? 11 : 9,
      };
    });
  }

  render(
    ctx: CanvasRenderingContext2D,
    atlas: VsSpriteAtlas | null,
    w: number,
    h: number,
    box: { x: number; y: number; w: number; h: number },
    tier: 1 | 3 | 5,
    phase: "opening" | "revealed",
    dt: number,
  ): void {
    this.time += dt;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    const t = this.time;
    const chestX = box.x + box.w * 0.5;
    const chestY = box.y + box.h - 118;

    // 1. Full-screen golden sunshine / disco flash behind chest frame (exact 04 & 07.jpg!)
    const strobe = 0.76 + 0.24 * Math.sin(t * (tier === 5 ? 14 : 8));
    if (tier === 5) {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, `rgba(255, 252, 118, ${(0.88 * strobe).toFixed(2)})`);
      grad.addColorStop(0.28, `rgba(255, 255, 196, ${(0.94 * strobe).toFixed(2)})`);
      grad.addColorStop(0.5, `rgba(255, 245, 128, ${(0.86 * strobe).toFixed(2)})`);
      grad.addColorStop(0.72, `rgba(255, 255, 196, ${(0.94 * strobe).toFixed(2)})`);
      grad.addColorStop(1, `rgba(255, 252, 118, ${(0.88 * strobe).toFixed(2)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (tier === 3) {
      ctx.fillStyle = `rgba(255, 232, 108, ${(0.72 * strobe).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = `rgba(224, 244, 134, ${(0.56 * strobe).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Pulsing glowing spotlight orbs across left & right sides (exact 07_coop_4_players.jpg!)
    const orbCount = tier === 5 ? 12 : 8;
    for (let i = 0; i < orbCount; i++) {
      const side = i % 2 === 0 ? 0.14 : 0.86;
      const ox = w * side + Math.sin(t * 2.4 + i * 1.9) * (w * 0.08);
      const oy = h * (0.14 + ((i * 0.17) % 0.72));
      const or = 34 + (i % 3) * 18 + Math.sin(t * 6 + i) * 8;
      ctx.fillStyle = "rgba(255, 255, 224, 0.52)";
      ctx.beginPath();
      ctx.arc(ox, oy, or, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Luminous sky-white chest box backdrop
    const sky = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
    sky.addColorStop(0, "#ffffff");
    sky.addColorStop(0.55, "#d8e4ff");
    sky.addColorStop(1, "#aabfff");
    ctx.fillStyle = sky;
    ctx.fillRect(box.x, box.y, box.w, box.h);

    // 2b. Full-screen 1 / 3 / 5 colored light beams piercing ALL THE WAY past the top of the frame!
    const beams = BEAMS[tier];
    const beamH = h + 260;
    const beamW = tier === 5 ? 54 : tier === 3 ? 64 : 72;
    for (let bi = 0; bi < beams.length; bi++) {
      const b = beams[bi]!;
      ctx.save();
      ctx.translate(chestX, chestY);
      ctx.rotate(b.angle);
      const bGrad = ctx.createLinearGradient(0, 0, 0, -beamH);
      bGrad.addColorStop(0, b.color);
      bGrad.addColorStop(0.62, b.color);
      bGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = bGrad;
      ctx.globalAlpha = phase === "opening" ? 0.9 : 0.72;
      ctx.fillRect(-beamW * 0.5, -beamH, beamW, beamH);
      // Bright inner core shaft for dramatic sky-piercing glow
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.fillRect(-beamW * 0.16, -beamH, beamW * 0.32, beamH);
      ctx.restore();
    }

    // 2c. Smooth 60 FPS slot-machine item reels scrolling inside the beams (clipped neatly inside box)
    if (phase === "opening") {
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.w, box.h);
      ctx.clip();
      for (let bi = 0; bi < beams.length; bi++) {
        const b = beams[bi]!;
        ctx.save();
        ctx.translate(chestX, chestY);
        ctx.rotate(b.angle);
        const spacing = 54;
        const speed = 520 + bi * 40;
        const offset = (t * speed) % (spacing * REEL_KEYS.length);
        for (let row = 0; row < 10; row++) {
          const idx = (Math.floor(offset / spacing) + row + bi * 3) % REEL_KEYS.length;
          const ry = -36 - row * spacing + (offset % spacing);
          if (ry < -(box.h + 80) || ry > -18) continue;
          drawAtlasSprite(ctx, atlas, REEL_KEYS[idx]!, 0, ry, 1.05);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // 3. Twin parabolic white-gold firework light ribbons whipping out of the chest (exact 04, 06, 07.jpg!)
    const ribbonProg = Math.min(1, t / 0.55);
    const sway = Math.sin(t * 7.5) * 16;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.lineCap = "round";
      const endX = chestX + dir * (box.w * 0.68) * ribbonProg;
      const endY = chestY - (box.h * 0.52) * ribbonProg + sway * dir * 0.35;
      const ctrlX = chestX + dir * (box.w * 0.34);
      const ctrlY = chestY + 26;
      ctx.strokeStyle = "rgba(255, 224, 92, 0.78)";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(chestX, chestY - 8);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Full-screen fountain of spinning pixel gold & silver coins!
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i]!;
      c.vy += 680 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.spin += c.vspin * dt;
      if (c.y > h + 30) {
        c.x = chestX + Math.sin(t * 11 + i) * 20;
        c.y = chestY - 12;
        c.vx = (Math.sin(i * 4.7 + t) * 1.1) * 260;
        c.vy = -(360 + (i % 8) * 48);
      }
      const rx = Math.max(2, Math.abs(Math.cos(c.spin)) * c.size);
      ctx.fillStyle = "#181008";
      ctx.beginPath();
      ctx.ellipse(Math.round(c.x), Math.round(c.y), rx + 2, c.size + 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.silver ? "#dbe4f0" : "#ffd83b";
      ctx.beginPath();
      ctx.ellipse(Math.round(c.x), Math.round(c.y), rx, c.size, 0, 0, Math.PI * 2);
      ctx.fill();
      if (rx > 3) {
        ctx.fillStyle = c.silver ? "#ffffff" : "#fff9b8";
        ctx.fillRect(Math.round(c.x - rx * 0.35), Math.round(c.y - c.size * 0.45), Math.max(2, rx * 0.45), Math.max(2, c.size * 0.5));
      }
    }

    // Initial white-gold opening flash burst
    if (t < 0.25) {
      ctx.fillStyle = `rgba(255, 255, 235, ${((1 - t / 0.25) * 0.75).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }
}
