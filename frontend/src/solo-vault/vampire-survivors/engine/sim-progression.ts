import { grantAmulet, canGrantAmulet } from "./drops";
import { applyBonuses, earn, heal, ready } from "./upgrades";
import type { VsRunSummary } from "../../../contracts/vampire-survivors";
import { computeHeroStats } from "../data/catalog-characters";
import {
  VS_BASE_WEAPON_KEYS,
  VS_EVOLUTION_RECIPES,
  VS_PASSIVE_KEYS,
  VS_PASSIVES,
  VS_WEAPONS,
} from "../data/catalog-weapons";
import type { VsWeaponEffectKind } from "../render/types";
import type { VsChestRewardItem, VsLevelUpOption, VsSimState } from "./sim-types";
import { evolutionEligible } from "./stats";

export function recomputeStats(state: VsSimState): void {
  const prevMax = state.stats.maxHp;
  state.stats = computeHeroStats(state.charKey, state.level, state.powerUps, state.passives, state.modifiers.hyper);
  applyBonuses(state);
  state.player.maxHp = state.stats.maxHp;
  if (state.player.status==="ALIVE" && state.stats.maxHp > prevMax) {
    state.player.hp = Math.min(state.stats.maxHp, state.player.hp + (state.stats.maxHp - prevMax));
  }
}

function recordDiscovery(state: VsSimState, key: string): void {
  if (!state.discoveredItems.includes(key)) state.discoveredItems.push(key);
}

export function buildLevelUpChoices(state: VsSimState): VsLevelUpOption[] {
  const pool: VsLevelUpOption[] = [];
  const blocked = new Set([...state.sealedItems, ...state.banishedItems]);
  const ownedWeapons = new Map(state.weapons.map((w) => [w.key, w]));
  const ownedPassives = new Map(state.passives.map((p) => [p.key, p]));

  for (const wKey of VS_BASE_WEAPON_KEYS) {
    const def = VS_WEAPONS[wKey]!;
    const evolved = def.evolvesInto && ownedWeapons.has(def.evolvesInto);
    if ((wKey === "victory_sword" && state.charKey !== "sigma") || evolved || blocked.has(wKey)) continue;
    if (wKey === "whip" && ownedWeapons.has("fuwalafuwaloo")) continue;
    const slot = ownedWeapons.get(wKey);
    if (slot) {
      if (slot.level < def.levels.length) {
        const hasPair = VS_EVOLUTION_RECIPES.some(
          (r) => (r.baseWeapon === wKey || r.partner === wKey) && ready(state, r, wKey),
        );
        pool.push({
          kind: "weapon",
          key: wKey,
          nextLevel: slot.level + 1,
          isNew: false,
          evoPairKey: def.evolvesWith,
          evoResultKey: def.evolvesInto,
          evoReady: hasPair && slot.level + 1 >= def.levels.length,
        });
      }
    } else if (state.weapons.length < state.maxSlots) {
      pool.push({
        kind: "weapon",
        key: wKey,
        nextLevel: 1,
        isNew: true,
        evoPairKey: def.evolvesWith,
        evoResultKey: def.evolvesInto,
        evoReady: false,
      });
    }
  }

  for (const pKey of VS_PASSIVE_KEYS) {
    if (blocked.has(pKey)) continue;
    const def = VS_PASSIVES[pKey]!;
    const slot = ownedPassives.get(pKey);
    const pairWeapon = def.evolvesWeapon;
    const pairDef = pairWeapon ? VS_WEAPONS[pairWeapon] : undefined;
    const pairReady = VS_EVOLUTION_RECIPES.some(
      (r) => (r.passive === pKey || r.second === pKey) && ready(state, r, pKey),
    );
    if (slot) {
      if (slot.level < def.maxLevel) {
        pool.push({
          kind: "passive",
          key: pKey,
          nextLevel: slot.level + 1,
          isNew: false,
          evoPairKey: pairWeapon,
          evoResultKey: pairDef?.evolvesInto,
          evoReady: pairReady,
        });
      }
    } else if (state.passives.length < state.maxSlots && !["gold_ring", "silver_ring", "metaglio_l", "metaglio_r"].includes(pKey)) {
      pool.push({
        kind: "passive",
        key: pKey,
        nextLevel: 1,
        isNew: true,
        evoPairKey: pairWeapon,
        evoResultKey: pairDef?.evolvesInto,
        evoReady: pairReady,
      });
    }
  }

  if(canGrantAmulet(state) && !blocked.has("friendship_amulet"))
    pool.push({kind:"amulet",key:"friendship_amulet",nextLevel:1,isNew:false});
  const targetCount = state.gameplayRng() < Math.min(0.65, (state.stats.luck - 1) * 0.5) ? 4 : 3;
  const picked: VsLevelUpOption[] = [];
  while (picked.length < targetCount && pool.length > 0) {
    const idx = Math.floor(state.gameplayRng() * pool.length);
    picked.push(pool.splice(idx, 1)[0]!);
  }
  if (picked.length === 0) {
    picked.push(
      { kind: "gold", key: "gold_bag", nextLevel: 1, isNew: false },
      ...(state.stageKey === "bone_zone"
        ? []
        : [{ kind: "chicken" as const, key: "floor_chicken", nextLevel: 1, isNew: false }]),
    );
  }
  return picked;
}

export function applyLevelUpOption(state: VsSimState, opt: VsLevelUpOption): void {
  if (opt.kind==="amulet") grantAmulet(state);
  else if (opt.kind === "weapon") {
    const key = opt.key as VsWeaponEffectKind;
    const existing = state.weapons.find((w) => w.key === key);
    if (existing) {
      existing.level = Math.min(VS_WEAPONS[key]!.levels.length, existing.level + 1);
      existing.cooldownTimer = 0; // Authentic VS quirk: upgrade resets CD immediately!
    } else {
      if(state.weapons.length>=state.maxSlots)return;
      state.weapons.push({
        key,
        level: 1,
        cooldownTimer: 0,
        evolved: false,
        totalDamage: 0,
        acquiredAt: state.runTime,
      });
    }
    recordDiscovery(state, key);
    recomputeStats(state);
  } else if (opt.kind === "passive") {
    const existing = state.passives.find((p) => p.key === opt.key);
    if (existing) existing.level = Math.min(existing.level + 1, VS_PASSIVES[opt.key]!.maxLevel);
    else if(state.passives.length<state.maxSlots) state.passives.push({key:opt.key,level:1});
    else return;
    recordDiscovery(state, opt.key);
    recomputeStats(state);
  } else if (opt.kind === "gold") {
    earn(state, Math.round(25 * state.stats.greed), true);
  } else if (opt.kind === "chicken") {
    heal(state, 30);
  }
}

export function rollTreasureChest(state: VsSimState): void {
  const luck = state.stats.luck;
  const roll = state.gameplayRng();
  const tier: 1 | 3 | 5 = roll < 0.01 * luck ? 5 : roll < 0.13 * luck || state.arcanas.includes(0) ? 3 : 1;
  const items: VsChestRewardItem[] = [];
  let bonusGold = Math.round((tier === 5 ? 120 : tier === 3 ? 65 : 30) * state.stats.greed);

  const canEvolve = evolutionEligible(state.runTime);
  for (let i = 0; i < tier; i++) {
    // 1. Evolution priority when >= 10:00 + Lv8 weapon + matching passive
    if (canEvolve) {
      const recipe = VS_EVOLUTION_RECIPES.find((r) => ready(state, r));
      if (recipe) {
        const slot = state.weapons.find((w) => w.key === recipe.baseWeapon)!;
        if (recipe.partner) {
          const [partner] = state.weapons.splice(
            state.weapons.findIndex((w) => w.key === recipe.partner),
            1,
          );
          slot.totalDamage += partner!.totalDamage;
        }
        slot.key = recipe.evolvedWeapon;
        recomputeStats(state);
        slot.evolved = true;
        slot.level = 1;
        slot.cooldownTimer = 0;
        recordDiscovery(state, recipe.evolvedWeapon);
        items.push({ kind: "evo", key: recipe.evolvedWeapon, newLevel: 1 });
        continue;
      }
    }
    // 2. Otherwise upgrade an existing non-max weapon or passive
    const upgradeWeapons = state.weapons.filter((w) => !w.evolved && w.level < VS_WEAPONS[w.key]!.levels.length);
    const upgradePassives = state.passives.filter((p) => p.level < VS_PASSIVES[p.key]!.maxLevel);
    if (canGrantAmulet(state) && state.gameplayRng() < 1/(1+upgradeWeapons.length+upgradePassives.length)) {
      grantAmulet(state);
      items.push({kind:"amulet",key:"friendship_amulet",newLevel:1});
    } else if (upgradeWeapons.length > 0) {
      const pick = upgradeWeapons[Math.floor(state.gameplayRng() * upgradeWeapons.length)]!;
      pick.level++;
      pick.cooldownTimer = 0;
      items.push({ kind: "weapon", key: pick.key, newLevel: pick.level });
    } else if (upgradePassives.length > 0) {
      const pick = upgradePassives[Math.floor(state.gameplayRng() * upgradePassives.length)]!;
      pick.level++;
      recomputeStats(state);
      items.push({ kind: "passive", key: pick.key, newLevel: pick.level });
    } else {
      const extra = Math.round(50 * state.stats.greed);
      bonusGold += extra;
      items.push({ kind: "gold", key: "gold_bag", newLevel: 1, goldValue: extra });
    }
  }

  earn(state, bonusGold);
  state.pendingChest = { tier, bonusGold, items };
  state.activePickerSlot=state.player.id;state.pickerTicks=0;
  state.modal = "CHEST";
  state.events.onChest?.(tier);
  state.events.onTrauma?.(tier === 5 ? 0.85 : tier === 3 ? 0.5 : 0.25);
}

export function buildRunSummary(state: VsSimState, victory: boolean, player = state.player): VsRunSummary {
  const survived = Math.max(0, Math.floor(state.runTime * 10) / 10);
  return {
    stageKey: state.stageKey,
    charKey: player.charKey,
    mode: state.players.length>1?"coop":"solo",
    victory,
    survivedSeconds: survived,
    levelReached: Math.max(1, state.level),
    goldEarned: Math.max(0, Math.floor(state.gold)),
    kills: Math.max(0, Math.floor(state.kills)),
    healed: Math.max(0, Math.round(state.healed * 10) / 10),
    weapons: player.weapons.map((w) => {
      const held = Math.max(1, Math.round((state.runTime - w.acquiredAt) * 10) / 10);
      const dmg = Math.round(w.totalDamage);
      return {
        key: w.key,
        level: Math.max(1, w.level),
        totalDamage: dmg,
        dps: Math.round((dmg / held) * 10) / 10,
        heldSeconds: held,
      };
    }),
    enemyKills: { ...state.enemyKills },
    killedBy: state.killedBy,
    curse: player.stats.curse,
    evolved: player.weapons.some((w) => w.evolved),
    discoveredItems: [...state.discoveredItems],
    openedCoffins: [...state.openedCoffins],
    defeatedRedDeath: state.defeatedRedDeath || undefined,
    modifiers: { ...state.modifiers },
  };
}
