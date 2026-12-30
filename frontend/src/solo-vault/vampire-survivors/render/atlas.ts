export interface AtlasSpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
  col: number;
  row: number;
}

export interface AtlasMapJson {
  tileSize: number;
  cols: number;
  rows: number;
  sprites: Record<string, AtlasSpriteRect>;
}

export interface VsSpriteAtlas {
  image: HTMLImageElement;
  whiteCanvas: HTMLCanvasElement | null;
  map: AtlasMapJson;
  tileSize: number;
  ready: boolean;
}

const ATLAS_IMAGE_URL = "/games/vampire-survivors/atlas.png";
const ATLAS_MAP_URL = "/games/vampire-survivors/atlas-map.json";

let cachedPromise: Promise<VsSpriteAtlas> | null = null;
let cachedAtlas: VsSpriteAtlas | null = null;

function buildWhiteFlashSheet(image: HTMLImageElement): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const w = image.naturalWidth || image.width;
  const h = image.naturalHeight || image.height;
  if (w <= 0 || h <= 0) return null;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
  return canvas;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load sprite atlas: ${url}`));
    img.src = url;
  });
}

export function getLoadedVsAtlas(): VsSpriteAtlas | null {
  return cachedAtlas;
}

export function loadVsAtlas(): Promise<VsSpriteAtlas> {
  if (cachedAtlas?.ready) return Promise.resolve(cachedAtlas);
  if (cachedPromise) return cachedPromise;
  cachedPromise = Promise.all([
    loadImage(ATLAS_IMAGE_URL),
    fetch(ATLAS_MAP_URL).then((res) => {
      if (!res.ok) throw new Error(`Failed to load atlas-map.json (${res.status})`);
      return res.json() as Promise<AtlasMapJson>;
    }),
  ])
    .then(([image, map]) => {
      const atlas: VsSpriteAtlas = {
        image,
        whiteCanvas: buildWhiteFlashSheet(image),
        map,
        tileSize: map.tileSize || 32,
        ready: true,
      };
      cachedAtlas = atlas;
      return atlas;
    })
    .catch((err) => {
      cachedPromise = null;
      throw err;
    });
  return cachedPromise;
}

export function getSpriteRect(atlas: VsSpriteAtlas | null, key: string): AtlasSpriteRect | null {
  if (!atlas?.ready) return null;
  return atlas.map.sprites[key] ?? null;
}

/**
 * Draws a crisp pixel sprite centered at (cx, cy).
 * Uses pre-baked whiteCanvas for zero-allocation 0.1s enemy hit-flash.
 */
export function drawAtlasSprite(
  ctx: CanvasRenderingContext2D,
  atlas: VsSpriteAtlas | null,
  key: string,
  cx: number,
  cy: number,
  scale = 1,
  flipX = false,
  whiteFlash = false,
): boolean {
  const rect = getSpriteRect(atlas, key);
  if (!atlas || !rect) return false;
  const source: CanvasImageSource = whiteFlash && atlas.whiteCanvas ? atlas.whiteCanvas : atlas.image;
  const dw = Math.round(rect.w * scale);
  const dh = Math.round(rect.h * scale);
  const rx = Math.round(cx);
  const ry = Math.round(cy);

  ctx.imageSmoothingEnabled = false;
  if (flipX) {
    ctx.save();
    ctx.translate(rx, ry);
    ctx.scale(-1, 1);
    ctx.drawImage(source, rect.x, rect.y, rect.w, rect.h, -(dw >> 1), -(dh >> 1), dw, dh);
    ctx.restore();
  } else {
    ctx.drawImage(source, rect.x, rect.y, rect.w, rect.h, rx - (dw >> 1), ry - (dh >> 1), dw, dh);
  }
  return true;
}

export function drawAtlasTile(
  ctx: CanvasRenderingContext2D,
  atlas: VsSpriteAtlas | null,
  key: string,
  x: number,
  y: number,
  size: number,
): boolean {
  const rect = getSpriteRect(atlas, key);
  if (!atlas || !rect) return false;
  ctx.drawImage(atlas.image, rect.x, rect.y, rect.w, rect.h, x, y, size, size);
  return true;
}

/**
 * Draws a crisp pixel sprite centered at (cx, cy) rotated by angleRad.
 */
export function drawAtlasSpriteRotated(
  ctx: CanvasRenderingContext2D,
  atlas: VsSpriteAtlas | null,
  key: string,
  cx: number,
  cy: number,
  scale = 1,
  angleRad = 0,
): boolean {
  const rect = getSpriteRect(atlas, key);
  if (!atlas || !rect) return false;
  const dw = Math.round(rect.w * scale);
  const dh = Math.round(rect.h * scale);
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  if (angleRad !== 0) ctx.rotate(angleRad);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(atlas.image, rect.x, rect.y, rect.w, rect.h, -(dw >> 1), -(dh >> 1), dw, dh);
  ctx.restore();
  return true;
}
