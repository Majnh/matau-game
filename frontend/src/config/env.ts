export const ENV = {
  BRAND_NAME: import.meta.env.VITE_APP_BRAND || "MaTau Game",
  API_URL: (import.meta.env.VITE_API_URL || "http://localhost:8787").replace(/\/$/, ""),
  WS_URL: (import.meta.env.VITE_WS_URL || "ws://localhost:8787").replace(/\/$/, ""),
  TURNSTILE_SITE_KEY: import.meta.env.VITE_TURNSTILE_SITE_KEY || "1x00000000000000000000AA",
  SOLO_ENABLED: import.meta.env.VITE_SOLO_ENABLED !== "false",
  SOLO_SPRITES: import.meta.env.VITE_SOLO_SPRITES !== "false",
  IS_DEV: import.meta.env.DEV,
} as const;
