import { useEffect, useState } from "react";
import { getLoadedVsAtlas, loadVsAtlas, type VsSpriteAtlas } from "../render/atlas";

export interface VsSpriteIconProps {
  spriteKey: string;
  palette?: string;
  size?: number;
  silhouette?: boolean;
  fallback?: string;
}

/**
 * Renders a crisp nearest-neighbor pixel sprite cropped directly from `/games/vampire-survivors/atlas.png`.
 */
export function VsSpriteIcon({
  spriteKey,
  palette,
  size = 48,
  silhouette = false,
  fallback = "✦",
}: VsSpriteIconProps) {
  const [atlas, setAtlas] = useState<VsSpriteAtlas | null>(() => getLoadedVsAtlas());

  useEffect(() => {
    if (atlas) return;
    let alive = true;
    void loadVsAtlas()
      .then((loaded) => {
        if (alive) setAtlas(loaded);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [atlas]);

  const rect = atlas?.map.sprites[spriteKey];
  if (!atlas || !rect) {
    return (
      <span
        style={{
          width: size,
          height: size,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: Math.round(size * 0.52),
          filter: silhouette ? "brightness(0)" : undefined,
        }}
        aria-hidden="true"
      >
        {fallback}
      </span>
    );
  }

  const sheetW = atlas.map.cols * atlas.tileSize;
  const sheetH = atlas.map.rows * atlas.tileSize;
  const scale = size / rect.w;

  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: size,
        height: size,
        backgroundImage: "url('/games/vampire-survivors/atlas.png')",
        backgroundRepeat: "no-repeat",
        backgroundSize: `${Math.round(sheetW * scale)}px ${Math.round(sheetH * scale)}px`,
        backgroundPosition: `-${Math.round(rect.x * scale)}px -${Math.round(rect.y * scale)}px`,
        imageRendering: "pixelated",
        filter: silhouette ? "brightness(0) contrast(1.4)" : palette,
        flexShrink: 0,
      }}
    />
  );
}
