import { collectionGoal } from "../../contracts/catalog-vs-progress";
import type { VsRunSummary, VsProfile } from "../../contracts/vampire-survivors";

const level = (key: string, min: number) => (s: VsRunSummary) =>
  s.weapons.some(
    (w) =>
      (w.key === key && w.level >= min) ||
      (
        {
          fire_wand: "hellfire",
          lightning_ring: "thunder_loop",
          garlic: "soul_eater",
          pentagram: "gorgeous_moon",
        } as Record<string, string>
      )[key] === w.key,
  );
export const characters: Record<
  string,
  { baseCost: number; unlock?: (s: VsRunSummary, kills: number, p: VsProfile) => boolean }
> = {
  antonio: { baseCost: 0 },
  imelda: { baseCost: 10 },
  pasqualina: { baseCost: 10 },
  gennaro: { baseCost: 10 },
  arca: { baseCost: 500, unlock: level("fire_wand", 4) },
  porta: { baseCost: 500, unlock: level("lightning_ring", 4) },
  poe: { baseCost: 500, unlock: level("garlic", 7) },
  krochi: { baseCost: 500, unlock: (_, kills) => kills >= 10000 },
  lama: { baseCost: 500, unlock: (s) => s.survivedSeconds >= 1200 && (s.curse ?? 1) >= 1.1 },
  clerici: { baseCost: 500, unlock: (_, __, p) => p.totalHealed >= 1000 },
  dommario: { baseCost: 500, unlock: (s) => s.goldEarned >= 5000 },
  christine: { baseCost: 500, unlock: level("pentagram", 7) },
  pugnala: { baseCost: 1000, unlock: (s) => s.openedCoffins.includes("pugnala") },
  giovanna: { baseCost: 1000, unlock: (s) => s.openedCoffins.includes("giovanna") },
  poppea: { baseCost: 1000, unlock: (s) => s.openedCoffins.includes("poppea") },
  concetta: { baseCost: 1000, unlock: (s) => s.openedCoffins.includes("concetta") },
  mortaccio: { baseCost: 500, unlock: (_, __, p) => (p.bestiaryKills.skeleton ?? 0) >= 3000 },
  cavallo: { baseCost: 500, unlock: (_, __, p) => (p.bestiaryKills.lion ?? 0) + (p.bestiaryKills.mummy ?? 0) >= 3000 },
  ramba: { baseCost: 500, unlock: (_, __, p) => (p.stageKills?.dairy_plant ?? 0) >= 3000 },
  osole: { baseCost: 500, unlock: (_, __, p) => (p.stageKills?.gallo_tower ?? 0) >= 3000 },
  zi_assunta: { baseCost: 5000, unlock: (s) => s.openedCoffins.includes("zi_assunta") },
  sigma: { baseCost: 0, unlock: (_, __, p) => collectionGoal.every((k) => p.collection.includes(k)) },
  red_death: { baseCost: 666, unlock: (s) => !!s.defeatedRedDeath && s.survivedSeconds >= 1800 },
};
export function characterPrice(baseCost: number, ownedPurchasedCount: number) {
  return Math.floor(baseCost * (1 + ownedPurchasedCount * 0.1));
}
