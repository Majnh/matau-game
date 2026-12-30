import { drawAtlasSprite, type VsSpriteAtlas } from "./atlas";
import type { VsRenderPlayer } from "./types";

export const COOP_PLAYER_COLORS = ["#3b82f6", "#ef4444", "#facc15", "#22c55e"] as const;

export function getCoopPlayerColor(slot: number): string {
  return COOP_PLAYER_COLORS[Math.abs(slot) % COOP_PLAYER_COLORS.length]!;
}

export function drawCoopFootRing(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  slot: number,
  runTime: number,
): void {
  const color = getCoopPlayerColor(slot);
  const pulse = 0.88 + 0.12 * Math.sin(runTime * 5 + slot * 1.4);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.ellipse(Math.round(sx), Math.round(sy + 15), 16 * pulse, 6.8 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.globalAlpha = 0.18;
  ctx.fill();
  ctx.restore();
}

export function drawCoopNameTag(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  slot: number,
  label: string,
  suffix = "",
): void {
  const text = `${label.slice(0, 12)}${suffix}`;
  const x = Math.round(sx);
  const y = Math.round(sy);
  ctx.save();
  ctx.font = "900 11px ui-monospace, Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.lineWidth = 3.5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(7, 9, 15, 0.92)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = getCoopPlayerColor(slot);
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawCoopCoffin(
  ctx: CanvasRenderingContext2D,
  atlas: VsSpriteAtlas | null,
  pl: VsRenderPlayer,
  sx: number,
  sy: number,
  runTime: number,
  showCoopMeta: boolean,
): void {
  const color = showCoopMeta ? getCoopPlayerColor(pl.id) : "#c084fc";
  const prog = Math.max(0, Math.min(1, pl.coffinProgress));
  const pulse = 0.85 + 0.15 * Math.sin(runTime * 7 + pl.id);

  ctx.save();
  // Outer glowing aura
  const grad = ctx.createRadialGradient(sx, sy, 4, sx, sy, 34 * pulse);
  grad.addColorStop(0, "rgba(216, 180, 254, 0.45)");
  grad.addColorStop(0.65, "rgba(147, 51, 234, 0.22)");
  grad.addColorStop(1, "rgba(147, 51, 234, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, 34 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Revival circular ring around coffin
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "rgba(15, 18, 30, 0.78)";
  ctx.beginPath();
  ctx.arc(sx, sy + 2, 24, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(sx, sy + 2, 24, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * prog);
  ctx.stroke();
  ctx.restore();

  if (!drawAtlasSprite(ctx, atlas, "coffin", sx, sy, 1.3)) {
    ctx.fillStyle = "#5b21b6";
    ctx.fillRect(Math.round(sx - 10), Math.round(sy - 14), 20, 28);
    ctx.strokeStyle = "#e9d5ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(Math.round(sx - 10), Math.round(sy - 14), 20, 28);
  }

  // Linear progress bar beneath coffin
  const bx = Math.round(sx - 19);
  const by = Math.round(sy + 23);
  ctx.fillStyle = "#08090d";
  ctx.fillRect(bx - 1, by - 1, 40, 7);
  ctx.fillStyle = "#2b163d";
  ctx.fillRect(bx, by, 38, 5);
  ctx.fillStyle = "#c084fc";
  ctx.fillRect(bx, by, Math.round(38 * prog), 5);

  if (showCoopMeta && pl.label) {
    drawCoopNameTag(ctx, sx, sy - 24, pl.id, pl.label, ` ${Math.round(prog * 100)}%`);
  }
}
