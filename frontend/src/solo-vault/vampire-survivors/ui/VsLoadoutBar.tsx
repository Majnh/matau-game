import { VS_EVOLUTION_RECIPES, VS_PASSIVES, VS_WEAPONS, type VsEvolutionRecipe } from "../data/catalog-weapons";
import type { VsHudSlotItem } from "../engine/sim-types";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface EvoMatchInfo {
  recipe: VsEvolutionRecipe;
  ingredients: { key: string; name: string; owned: boolean; isSelf: boolean }[];
  evolvedKey: string;
  evolvedName: string;
  partnerOwned: boolean;
  readyNow: boolean;
}

export function findEvoMatch(
  itemKind: string,
  itemKey: string,
  nextLevel: number,
  ownedWeapons: readonly VsHudSlotItem[],
  ownedPassives: readonly VsHudSlotItem[],
): EvoMatchInfo | null {
  if (itemKind !== "weapon" && itemKind !== "passive") return null;
  const wMap = new Map(ownedWeapons.map((w) => [w.key, w]));
  const pMap = new Map(ownedPassives.map((p) => [p.key, p]));

  const matches = VS_EVOLUTION_RECIPES.filter(
    (r) =>
      !wMap.has(r.evolvedWeapon) &&
      (r.baseWeapon === itemKey || r.partner === itemKey || r.passive === itemKey || r.second === itemKey),
  );
  if (matches.length === 0) return null;

  const evalRecipe = (r: VsEvolutionRecipe): EvoMatchInfo => {
    const keys = [r.baseWeapon, r.partner, r.passive, r.second].filter((k): k is string => Boolean(k));
    const ingredients = keys.map((k) => {
      const def = VS_WEAPONS[k] ?? VS_PASSIVES[k];
      return { key: k, name: def?.name ?? k, owned: wMap.has(k) || pMap.has(k), isSelf: k === itemKey };
    });
    const others = ingredients.filter((x) => !x.isSelf);
    const partnerOwned = others.length > 0 && others.some((x) => x.owned);
    const allPresent = others.every((x) => x.owned);
    const baseLv = r.baseWeapon === itemKey ? nextLevel : (wMap.get(r.baseWeapon)?.level ?? 0);
    const baseMax = VS_WEAPONS[r.baseWeapon]?.levels.length ?? 8;
    const readyNow = allPresent && baseLv >= baseMax;
    const evoDef = VS_WEAPONS[r.evolvedWeapon];
    return {
      recipe: r,
      ingredients,
      evolvedKey: r.evolvedWeapon,
      evolvedName: evoDef?.name ?? r.evolvedWeapon,
      partnerOwned,
      readyNow,
    };
  };

  const evaluated = matches.map(evalRecipe);
  evaluated.sort((a, b) => Number(b.readyNow) - Number(a.readyNow) || Number(b.partnerOwned) - Number(a.partnerOwned));
  return evaluated[0]!;
}

export function hasOwnedEvoPair(
  key: string,
  weapons: readonly VsHudSlotItem[],
  passives: readonly VsHudSlotItem[],
): boolean {
  const owned = new Set([...weapons.map((w) => w.key), ...passives.map((p) => p.key)]);
  return VS_EVOLUTION_RECIPES.some((r) => {
    if (owned.has(r.evolvedWeapon)) return false;
    const keys = [r.baseWeapon, r.partner, r.passive, r.second].filter((k): k is string => Boolean(k));
    return keys.includes(key) && keys.every((k) => owned.has(k));
  });
}

function LoadoutRow({ items, defaultMax }: { items: readonly VsHudSlotItem[]; defaultMax: number }) {
  if (items.length === 0) return <div className="vs-hl-row vs-hl-row--empty">—</div>;
  return (
    <div className="vs-hl-row">
      {items.map((it) => {
        const total = it.evolved ? 1 : Math.min(8, Math.max(1, it.maxLevel ?? defaultMax));
        const name = (VS_WEAPONS[it.key] ?? VS_PASSIVES[it.key])?.name ?? it.key;
        return (
          <div key={it.key} className="vs-hl-item" title={`${name} Lv.${it.level}/${total}`}>
            <VsSpriteIcon spriteKey={`item_${it.key}`} size={26} />
            <div className="vs-pip-grid">
              {Array.from({ length: total }, (_, idx) => {
                const filled = it.evolved || idx < it.level;
                return (
                  <span
                    key={idx}
                    className={it.evolved ? "vs-pip vs-pip--evo" : filled ? "vs-pip vs-pip--on" : "vs-pip"}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Exact Image-4 Top-Left Grey Box: Hero Sprite + Owned Weapons & Passives with Checked Level Boxes */
export function VsHeroLoadoutCard({
  lang,
  heroSpriteKey,
  heroName,
  level,
  weapons,
  passives,
  compact = false,
}: {
  heroSpriteKey?: string;
  heroName?: string;
  lang: "vi" | "en";
  level: number;
  weapons: readonly VsHudSlotItem[];
  passives: readonly VsHudSlotItem[];
  compact?: boolean;
}) {
  return (
    <div className={compact ? "vs-hl-card vs-hl-card--compact" : "vs-hl-card"}>
      {heroSpriteKey && (
        <div className="vs-hl-hero">
          <VsSpriteIcon spriteKey={heroSpriteKey} size={compact ? 42 : 56} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 13.5, color: "#ffffff", textShadow: "1px 1px 0 #14151c" }}>
              {heroName ?? "Hero"}
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#ffef62", textShadow: "1px 1px 0 #14151c" }}>
              {lang === "vi" ? "Cấp" : "LV"} {level}
            </div>
          </div>
        </div>
      )}
      <LoadoutRow items={weapons} defaultMax={8} />
      <LoadoutRow items={passives} defaultMax={5} />
    </div>
  );
}
