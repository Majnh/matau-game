import { samLoc } from "../games/press-your-luck/sam-loc";
import { phom } from "../games/press-your-luck/phom";
import { poker } from "../games/press-your-luck/poker";
import { xiRach } from "../games/press-your-luck/xi-rach";
import type { MaTauGamePlugin } from "../contracts";
import { settingsFor } from "../contracts/game-config";
import { latMat } from "../games/bluff-hidden-role/lat-mat";
import { xepSo } from "../games/simultaneous-card/xep-so";
import { banTiecCombo } from "../games/simultaneous-card/ban-tiec-combo";

export { settingsFor };

export type Registry = ReadonlyMap<string, MaTauGamePlugin>;
export function createGameRegistry(plugins: readonly MaTauGamePlugin[]): Registry {
  const entries = new Map<string, MaTauGamePlugin>();
  for (const plugin of plugins) {
    const manifest = plugin.manifest;
    const { slug, minPlayers, maxPlayers } = manifest;
    if (!slug || entries.has(slug) || minPlayers < 3 || maxPlayers > 8 || maxPlayers < minPlayers ||
        !Number.isInteger(minPlayers) || !Number.isInteger(maxPlayers)) throw Error("Invalid manifest");
    for (let count = minPlayers; count <= maxPlayers; count++) {
      const { recommendation } = settingsFor(manifest, count);
      if (!recommendation) throw Error("Missing recommendation for " + slug + "/" + count);
    }
    entries.set(slug, plugin);
  }
  return entries;
}

export const gameRegistry = createGameRegistry([latMat, xepSo, banTiecCombo, samLoc, phom, poker, xiRach]);
