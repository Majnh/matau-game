import { VS_EVOLUTION_RECIPES, VS_PASSIVES, VS_WEAPONS, type VsEvolutionRecipe } from "../data/catalog-weapons";
import type { VsHudSlotItem } from "../engine/sim-types";
import type { VsLang } from "./vs-i18n";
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

export function VsLoadoutBar({
  weapons,
  passives,
  maxSlots = 6,
  lang,
}: {
  weapons: readonly VsHudSlotItem[];
  passives: readonly VsHudSlotItem[];
  maxSlots?: number;
  lang: VsLang;
}) {
  const vi = lang === "vi";
  return (
    <div className="vs-loadout-bar">
      <div className="vs-loadout-row">
        <span className="vs-loadout-lbl">
          {vi ? "Vũ khí" : "Weapons"} ({weapons.length}/{maxSlots})
        </span>
        <div className="vs-loadout-chips">
          {weapons.map((w) => {
            const name = VS_WEAPONS[w.key]?.name ?? w.key;
            const paired = !w.evolved && hasOwnedEvoPair(w.key, weapons, passives);
            return (
              <span
                key={w.key}
                className={w.evolved ? "vs-loadout-chip vs-loadout-chip--evo" : paired ? "vs-loadout-chip vs-loadout-chip--pair" : "vs-loadout-chip"}
                title={name}
              >
                <VsSpriteIcon spriteKey={`item_${w.key}`} size={18} />
                <span className="vs-loadout-name">{name}</span>
                <span className="vs-loadout-lv">{w.evolved ? "EVO" : `Lv${w.level}/${w.maxLevel ?? 8}`}</span>
                {paired && <span className="vs-loadout-spark" title={vi ? "Đã có đồ ghép tiến hóa!" : "Evolution pair owned!"}>⚡</span>}
              </span>
            );
          })}
          {weapons.length === 0 && <span className="vs-loadout-empty">{vi ? "Chưa có" : "None"}</span>}
        </div>
      </div>

      <div className="vs-loadout-row">
        <span className="vs-loadout-lbl">
          {vi ? "Bị động" : "Passives"} ({passives.length}/{maxSlots})
        </span>
        <div className="vs-loadout-chips">
          {passives.map((p) => {
            const name = VS_PASSIVES[p.key]?.name ?? p.key;
            const paired = hasOwnedEvoPair(p.key, weapons, passives);
            return (
              <span
                key={p.key}
                className={paired ? "vs-loadout-chip vs-loadout-chip--pair" : "vs-loadout-chip"}
                title={name}
              >
                <VsSpriteIcon spriteKey={`item_${p.key}`} size={18} />
                <span className="vs-loadout-name">{name}</span>
                <span className="vs-loadout-lv">Lv{p.level}/{p.maxLevel ?? 5}</span>
                {paired && <span className="vs-loadout-spark">⚡</span>}
              </span>
            );
          })}
          {passives.length === 0 && <span className="vs-loadout-empty">{vi ? "Chưa có bị động" : "No passives yet"}</span>}
        </div>
      </div>
    </div>
  );
}
