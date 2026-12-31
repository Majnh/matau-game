import { drawAtlasSpriteRotated, type VsSpriteAtlas } from "./atlas";
import type { VsRenderProjectile as Shot } from "./types";
import { dairyWalls, cartTracks } from "../data/catalog-stages";

function drawPentagramStar(c: CanvasRenderingContext2D, r: number, moon: boolean, t: number): void {
  const rad = Math.max(96, r * (0.7 + 0.5 * t));
  c.strokeStyle = moon ? "#ffe484" : "#ff4275";
  c.fillStyle = moon ? "rgba(130, 190, 255, 0.2)" : "rgba(165, 22, 68, 0.18)";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, rad, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.beginPath();
  for (let i = 0; i <= 5; i++) {
    const a = -Math.PI * 0.5 + (i * 4 * Math.PI) / 5;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.stroke();
}

export function drawSpecial(
  c: CanvasRenderingContext2D,
  p: Shot,
  x: number,
  y: number,
  atlas: VsSpriteAtlas | null = null,
): void {
  const k = p.kind;
  if (k === "garlic" || k === "soul_eater" || k === "santa_water" || k === "la_borra") return;
  const r = p.radius;
  const t = Math.min(1, p.age / Math.max(0.05, p.duration));
  c.save();
  c.translate(x, y);
  c.globalAlpha = Math.min(1, 4 * (1 - t), p.age * 24);
  const arrival = 1 - Math.max(0, 1 - p.age * 8) ** 3;
  if (!p.beam) c.scale(.55 + .45 * arrival, .55 + .45 * arrival);

  if (p.beam) {
    c.rotate(p.angle);
    c.scale(.1 + .9 * arrival, .6 + .4 * arrival);
    const column = k === "mannajja" || k === "song_of_mana";
    if (column) c.translate(-p.beam * 0.5, 0);
    const color = k === "phieraggi" ? "#ff425e" : k === "mannajja" ? "#bd7aff" : k === "infinite_corridor" ? "#ffe066" : "#47efff";
    c.fillStyle = color + "44";
    c.fillRect(0, -r, p.beam, 2 * r);
    c.fillStyle = color;
    c.fillRect(0, -4, p.beam, 8);
    c.fillStyle = "#fff7df";
    c.fillRect(0, -1.5, p.beam, 3);
    if (column) {
      c.strokeStyle = "#e7e1ff";
      c.lineWidth = 2;
      for (let i = (p.age * 180) % 60; i < p.beam; i += 60) {
        c.beginPath();
        c.ellipse(i, 0, 20, r, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
    if (k === "clock_lancet" || k === "infinite_corridor") {
      c.strokeStyle = k === "clock_lancet" ? "#c8f4ff" : "#ffcf68";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(0, 0, 64 + 120 * t, 0, Math.PI * 2);
      c.stroke();
      for (let i = 0; i < 12; i++) {
        c.fillRect(52, -2, i % 3 ? 6 : 12, 4);
        c.rotate(Math.PI / 6);
      }
    }
  } else if (k === "pentagram" || k === "gorgeous_moon") {
    drawPentagramStar(c, r, k === "gorgeous_moon", t);
  } else if (k === "laurel" || k === "crimson_shroud") {
    const cs = k === "crimson_shroud";
    c.fillStyle = cs ? "rgba(220, 36, 62, 0.22)" : "rgba(110, 224, 255, 0.2)";
    c.strokeStyle = cs ? "#ff4668" : "#8ce8ff";
    c.lineWidth = cs ? 4 : 3;
    c.beginPath();
    c.arc(0, 0, Math.max(28, r * (0.85 + 0.3 * t)), 0, Math.PI * 2);
    c.fill();
    c.stroke();
  } else if (k === "sole_solution") {
    c.rotate(p.age * 1.4);
    c.strokeStyle = "rgba(182, 128, 255, 0.72)";
    c.lineWidth = 5;
    for (let i = 1; i <= 14; i++) {
      c.rotate(0.28);
      c.beginPath();
      c.ellipse(0, 0, (r * i) / 14, (r * i) / 32, 0, 0, Math.PI * 2);
      c.stroke();
    }
  } else if (k === "phiera" || k === "eight_sparrow") {
    c.rotate(Math.atan2(p.vy, p.vx));
    c.fillStyle = k === "phiera" ? "#ff425e" : "#58caff";
    c.fillRect(-20, -5, 28, 10);
    c.fillStyle = "#ffffff";
    c.fillRect(-8, -2, 14, 4);
  } else if (k === "vento_sacro" || k === "fuwalafuwaloo") {
    const fw = k === "fuwalafuwaloo";
    const rad = Math.max(44, r);
    c.scale((p.facingX ?? 1) >= 0 ? 1 : -1, 1);
    c.fillStyle = fw ? "#ff4d94" : "#f5c2ff";
    c.beginPath();
    c.moveTo(-rad * 0.4, -rad * 0.14);
    c.quadraticCurveTo(rad * 0.45, -rad * 0.34, rad * 1.15, 0);
    c.quadraticCurveTo(rad * 0.45, rad * 0.24, -rad * 0.35, rad * 0.08);
    c.closePath();
    c.fill();
    c.strokeStyle = "#ffffff";
    c.lineWidth = 2;
    c.stroke();
  } else if (k === "victory_sword") {
    const rad = Math.max(36, r);
    c.strokeStyle = "#ffe582";
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, 0, rad * 0.85, p.angle - 1.1, p.angle + 1.1);
    c.stroke();
    c.restore();
    drawAtlasSpriteRotated(c, atlas, "item_victory_sword", x, y, 1.15, p.angle + t * 4);
    return;
  } else {
    const isBird = k === "peachone" || k === "ebony_wings" || k === "vandalier";
    const isBomb = isBird || k === "cherry_bomb";
    if (isBird) {
      c.strokeStyle = k === "ebony_wings" ? "#ae95ff" : k === "vandalier" ? "#ff95be" : "#b3faff";
      c.lineWidth = 2;
      c.rotate(p.age * 3);
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        c.beginPath();
        c.moveTo(r * t, 0);
        c.lineTo(r * (t + .38), 0);
        c.stroke();
      }
    }
    if (isBomb) {
      c.fillStyle = k === "ebony_wings" ? "rgba(148, 72, 255, 0.28)" : "rgba(255, 224, 118, 0.28)";
      c.strokeStyle = k === "ebony_wings" ? "#d69cff" : "#ffe89e";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, Math.max(22, r * (0.55 + 0.45 * t)), 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    const spin = k === "bone" || k === "cherry_bomb" ? p.age * 12 : k === "shadow_pinion" || k === "valkyrie_turner" ? Math.atan2(p.vy, p.vx) + Math.PI * 0.25 : 0;
    const scale = k === "vandalier" || k === "vicious_hunger" ? 1.25 : 1.0;
    drawAtlasSpriteRotated(c, atlas, `item_${k}`, 0, 0, scale, spin);
    c.restore();
    return;
  }
  c.restore();
}

export function drawDairy(c: CanvasRenderingContext2D, mx: number, my: number, time: number): void {
  c.save();
  c.translate(-mx, -my);
  for (const w of dairyWalls) {
    c.fillStyle = "#212534";
    c.fillRect(w.x, w.y, w.w, w.h);
    c.lineWidth = 4;
    c.strokeStyle = "#a6bbc1";
    c.strokeRect(w.x, w.y, w.w, w.h);
  }
  for (const y of cartTracks) {
    const x = ((time * 320) % 2400) - 1200;
    c.fillStyle = "#161821";
    c.fillRect(-1200, y - 7, 2400, 3);
    c.fillRect(-1200, y + 4, 2400, 3);
    c.fillStyle = "#ffbf47";
    c.fillRect(x - 26, y - 16, 52, 32);
    c.fillStyle = "#5b4130";
    c.fillRect(x - 20, y - 10, 40, 20);
  }
  c.restore();
}
