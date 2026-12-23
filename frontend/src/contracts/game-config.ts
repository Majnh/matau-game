/**
 * [AUTO-SYNCED CONTRACT FILE — DO NOT EDIT DIRECTLY IN FRONTEND]
 * Source of truth: backend/src/contracts/
 * Run `npm run sync` from the repository root after modifying contracts.
 */

import type { GameManifest, MaTauGamePlugin, PlayerCountRecommendation, RoomPublicState } from "./index";

export type Setup = Parameters<MaTauGamePlugin["setupMatch"]>[0];
type Settings = RoomPublicState["activeGameSettings"];
export const text = (vi: string, en: string) => ({ vi, en });
export const seconds = (value: number) => ({ value, label: text(value + " giây", value + " seconds") });

export function recommendations<T extends Settings>(config: (count: number) => T,
  describe: (settings: T, count: number) => PlayerCountRecommendation["summary"]): PlayerCountRecommendation[] {
  return Array.from({ length: 6 }, (_, i) => {
    const playerCount = i + 3;
    const recommendedSettings = config(playerCount);
    return { playerCount, recommendedSettings, summary: describe(recommendedSettings, playerCount),
      badge: text("Khuyên dùng cho " + playerCount + " người", "Recommended for " + playerCount + " players") };
  });
}

export function settingsFor(manifest: GameManifest, count: number, custom: Settings = {}, adapt = false) {
  const recommendation = manifest.recommendationsByPlayerCount.find(r => r.playerCount === count);
  const defaults = Object.fromEntries(manifest.settingsSchema.map(f => [f.key, f.defaultValue]));
  const base = { ...defaults, ...recommendation?.recommendedSettings };
  const settings: Settings = { ...base, ...custom };
  if (Object.keys(settings).some(key => !Object.hasOwn(defaults, key))) throw Error("Unknown setting");
  for (const field of manifest.settingsSchema) {
    const v = settings[field.key];
    const option = field.options?.find(o => o.value === v);
    const valid = field.type === "boolean" ? typeof v === "boolean"
      : field.type === "select" ? !!option
      : typeof v === "number" && Number.isFinite(v) &&
        v >= (field.min ?? -Infinity) && v <= (field.max ?? Infinity) &&
        (field.step === undefined || (field.step > 0 && Number.isInteger((v - (field.min ?? 0)) / field.step)));
    if (!valid) throw Error("Invalid setting");
    if ((v === true && count < (field.minPlayersToEnable ?? 0)) || count < (option?.minPlayers ?? 0)) {
      if (!adapt || !Object.hasOwn(custom, field.key)) throw Error("Insufficient players");
      settings[field.key] = base[field.key]!;
    }
  }
  return { settings, recommendation: recommendation ?? null };
}

export function matchSettings(manifest: GameManifest, input: Setup) {
  const n = input.players.length;
  if (n < manifest.minPlayers || n > manifest.maxPlayers || !input.seed ||
    new Set(input.players.map(p => p.playerId)).size !== n) throw Error("Invalid match setup");
  return settingsFor(manifest, n, input.settings).settings;
}