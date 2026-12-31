import { FLIGHT_SECONDS, inFlight } from "../engine/flight";
import type { VsRenderProjectile as Shot } from "./types";

type Pen = CanvasRenderingContext2D;
const turn = Math.PI * 2;
const unit = (v: number) => Math.min(1, Math.max(0, v));

function disk(c: Pen, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, turn);
  c.fill();
}

export function drawFlight(c: Pen, p: Shot, x: number, y: number) {
  if (!inFlight(p)) return;
  const t = 1 + p.age / FLIGHT_SECONDS;
  const lift = (1 - t) * (9 + 220 * t);
  const bottle = p.kind === "santa_water" || p.kind === "la_borra";
  c.save();
  c.translate(x, y);
  c.fillStyle = "#100f2566";
  c.beginPath();
  c.ellipse(0, 4, 8 - lift * .06, 3, 0, 0, turn);
  c.fill();
  c.translate(0, -lift);
  const color = bottle ? "#75eaff" : p.kind === "ebony_wings" ? "#b99aff" : "#fff5af";
  for (let i = 1; i <= 4; i++) {
    c.globalAlpha = 1 - i / 5;
    c.fillStyle = i % 2 ? color : "#fff";
    c.fillRect(Math.sin(t * 16 - i) * 5, (1 - 2 * t) * i * 6, 3, 3);
  }
  c.globalAlpha = 1;
  if (bottle) {
    c.rotate(t * turn * (p.facingX ?? 1) - .45);
    c.fillStyle = "#142353";
    c.fillRect(-4, -13, 8, 12);
    c.fillStyle = "#ffbf67";
    c.fillRect(-3, -13, 6, 4);
    c.fillStyle = "#d9fcff";
    c.fillRect(-2, -9, 4, 6);
    disk(c, 0, 1, 8, "#142353");
    disk(c, 0, 1, 6.5, "#d9fcff");
    disk(c, 0, 2, 5, "#227cfa");
    c.fillStyle = color;
    c.fillRect(-4, 1, 8, 3);
    c.fillStyle = "#fff";
    c.fillRect(-4, -3, 3, 3);
  } else {
    disk(c, 0, 0, 9, color);
    disk(c, 0, 0, 5, "#fff");
  }
  c.restore();
}

function drawPool(c: Pen, p: Shot) {
  const t = unit(p.age / .32), fade = unit((p.duration - p.age) / .35);
  const r = p.radius * (.23 + .77 * (1 - (1 - t) ** 3)) * (.8 + .2 * fade);
  const evolved = p.kind === "la_borra";
  c.globalAlpha = fade;
  disk(c, 0, 0, r, evolved ? "#3678f56e" : "#30bafb64");
  const count = Math.min(64, 12 + Math.floor(r * .55));
  const phase = (p.id ?? 0) * 2.4;
  for (let i = 0; i < count; i++) {
    const a = phase + i * 2.4 + p.age * .27;
    const u = (p.age * 1.95 + i * .618) % 1;
    const d = r * Math.sqrt(i / count);
    const x = Math.round(Math.cos(a) * d + 3 * Math.sin(u * turn + i));
    const y = Math.round(Math.sin(a) * d - u * 12);
    const size = Math.min(10, r * .19) * (1 - u * .5);
    c.globalAlpha = fade * Math.sin(u * Math.PI) * .86;
    c.fillStyle = evolved ? "#468dff" : "#3bcbff";
    c.fillRect(x - size, y - size, size * 2, size * 2);
    c.fillStyle = "#96efff";
    c.fillRect(x - size / 2, y - size * 1.75, size, size * 2);
    c.fillStyle = "#efffff";
    c.fillRect(x, y - size * 2, size * .48, size * .85);
  }
  if (t >= 1) return;
  c.globalAlpha = (1 - t) * .95;
  c.strokeStyle = "#d2ffff";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, r * 1.12, 0, turn);
  c.stroke();
  c.fillStyle = "#aefaff";
  for (let i = 0; i < 10; i++) {
    const a = i * turn / 10;
    c.fillRect(Math.cos(a) * r * 1.2, Math.sin(a) * r - 100 * t * (1 - t), 4, 6);
  }
}

export function drawGroundWeaponAura(c: Pen, p: Shot, minX: number, minY: number, time: number) {
  if (p.age < 0) return;
  c.save();
  c.translate(p.x - minX, p.y - minY);
  if (p.kind === "garlic" || p.kind === "soul_eater") {
    const soul = p.kind === "soul_eater";
    const pulse = Math.exp(-p.age * 7);
    const radius = p.radius * (1 - .12 * pulse);
    const opacity = unit((p.duration - p.age) * 9) * unit(p.age * 21);
    c.globalAlpha = opacity;
    disk(c, 0, 0, radius, soul ? "#100e2399" : "#e1ffa411");
    c.strokeStyle = soul ? "#9addb8" : "#eeffd3";
    for (let i = 0; i < 5; i++) {
      const u = (time * .76 + i / 5) % 1;
      c.globalAlpha = opacity * (.16 + .38 * pulse) * Math.sin(Math.PI * u);
      c.lineWidth = 1.5 + 2 * u;
      c.beginPath();
      c.arc(0, 0, radius * (.24 + .76 * u), 0, turn);
      c.stroke();
    }
  } else drawPool(c, p);
  c.restore();
}

export function drawFireball(c: Pen, x: number, y: number, p: Shot, evolved: boolean) {
  const r = Math.max(9, p.radius * .82);
  const tail = Math.min(3.6 * r, Math.hypot(p.vx, p.vy) * p.age);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(p.vy, p.vx));
  c.globalAlpha = unit(p.age * 22);
  for (let i = 12; i > 0; i--) {
    const u = i / 12, size = r * (1 - u * .87);
    const wave = Math.sin(p.age * 23 - u * 7) * u * r * .6;
    const px = -tail * u;
    disk(c, px, wave, size, evolved ? "#ff2915be" : "#f64915ba");
    disk(c, px, wave, size * .62, i % 3 ? "#ff991e" : "#ffe25a");
    const spark = (p.age * 2.9 + i * .417) % 1;
    c.fillStyle = spark < .5 ? "#fff1a1" : "#ff761d";
    c.fillRect(-tail * spark, (i % 2 ? 1 : -1) * (r * .6 + spark * 9) + wave, 3, 3);
  }
  disk(c, 0, 0, r, "#ff4817");
  disk(c, 0, 0, r * .83, "#ffba23");
  disk(c, r * .07, 0, r * .63, evolved ? "#8e251a" : "#fff8ba");
  c.rotate(p.age * 10);
  c.fillStyle = "#fff5b0";
  c.fillRect(-3, -r * .87, 7, 3);
  c.fillRect(-2, r * .71, 5, 3);
  c.restore();
}
