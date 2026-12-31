import { allStages, mainStages, stageTimeLimit } from "../../contracts/catalog-vs-progress";
import type { VsProfile, VsSaveCommand } from "../../contracts/vampire-survivors";
import { fail } from "../auth/security";
import { characters, characterPrice } from "./catalog-characters";
import { emptyRanks, powerUps, powerUpPrice } from "./catalog-powerups";

export function newProfile(): VsProfile {
  return {
    schema: 1,
    gold: 0,
    powerUps: emptyRanks(),
    powerUpSpentGold: 0,
    unlockedChars: Object.keys(characters).filter((k) => !characters[k]!.unlock),
    purchasedChars: ["antonio"],
    unlockedStages: ["mad_forest"],
    unlockedModifiers: [],
    unlockedArcanas: [],
    collection: [],
    sealedItems: [],
    bestiaryKills: {},
    bestiaryDeaths: {},
    totalKills: 0,
    totalRuns: 0,
    totalHealed: 0,
    beginnersLuckChests: 0,
    prefs: { bgmVolume: 80, sfxVolume: 80, damageNumbers: true, screenShake: true, showJoystick: true, language: "vi" },
  };
}

function add(items: string[], key: string) {
  if (!items.includes(key)) items.push(key);
}
function spend(p: VsProfile, cost: number) {
  if (p.gold < cost) fail(400, "Insufficient gold");
  p.gold -= cost;
}

export function applyCommand(p: VsProfile, a: Exclude<VsSaveCommand, { type: "masterUnlock" }>) {
  switch (a.type) {
    case "updatePrefs":
      Object.assign(p.prefs, a.prefs);
      break;
    case "buyPowerUp": {
      const { baseCost, maxRank } = powerUps[a.key],
        rank = p.powerUps[a.key];
      if (rank >= maxRank) fail(400, "Rank limit");
      const cost = powerUpPrice(
        baseCost,
        rank,
        Object.values(p.powerUps).reduce((n, r) => n + r, 0),
      );
      spend(p, cost);
      p.powerUpSpentGold += cost;
      p.powerUps[a.key]++;
      break;
    }
    case "refundPowerUps":
      p.gold += p.powerUpSpentGold;
      p.powerUpSpentGold = 0;
      p.powerUps = emptyRanks();
      p.sealedItems = [];
      break;
    case "buyCharacter": {
      const k = a.charKey;
      if (!characters[k] || !p.unlockedChars.includes(k) || p.purchasedChars.includes(k)) fail(400, "Unavailable");
      spend(p, characterPrice(characters[k].baseCost, p.purchasedChars.length - 1));
      p.purchasedChars.push(k);
      break;
    }
    case "toggleSeal": {
      const i = p.sealedItems.indexOf(a.itemKey);
      if (i >= 0) p.sealedItems.splice(i, 1);
      else {
        if (!p.collection.includes(a.itemKey) || p.sealedItems.length >= p.powerUps.seal) fail(400, "Seal unavailable");
        p.sealedItems.push(a.itemKey);
      }
      break;
    }
    case "submitRun": {
      const s = a.summary;
      if (!p.purchasedChars.includes(s.charKey) || !p.unlockedStages.includes(s.stageKey)) fail(400, "Unavailable");
      if (Object.entries(s.modifiers).some(([k, on]) => on && !p.unlockedModifiers.some((m) => m === k)))
        fail(400, "Locked modifier");
      p.totalRuns++;
      p.gold += s.goldEarned;
      p.totalKills += s.kills;
      p.totalHealed += s.healed;
      for (const [k, n] of Object.entries(s.enemyKills)) p.bestiaryKills[k] = (p.bestiaryKills[k] ?? 0) + n;
      if (s.killedBy) p.bestiaryDeaths[s.killedBy] = (p.bestiaryDeaths[s.killedBy] ?? 0) + 1;
      for (const k of s.discoveredItems) add(p.collection, k);
      for (const w of s.weapons) add(p.collection, w.key);
      const stages = (p.stageKills ??= {});
      stages[s.stageKey] = (stages[s.stageKey] ?? 0) + s.kills;
      const records = (p.stageRecords ??= {});
      const record = (records[s.stageKey] ??= { bestSeconds: 0, clears: 0 });
      record.bestSeconds = Math.max(record.bestSeconds, Math.floor(s.survivedSeconds));
      const cleared = s.survivedSeconds >= stageTimeLimit(s.stageKey);
      if (cleared) record.clears++;
      const index = mainStages.indexOf(s.stageKey);
      if (index >= 0 && index < mainStages.length - 1 && (cleared || s.levelReached >= 20 * (index + 1))) {
        add(p.unlockedStages, mainStages[index + 1]!);
      }
      if (mainStages.filter((k) => p.unlockedStages.includes(k)).length >= 4) add(p.unlockedStages, "moongolow");
      const hyper = (p.hyperStages ??= []);
      if (index >= 0 && s.enemyKills.elder_lich) add(hyper, s.stageKey);
      if (hyper.length >= 3) add(p.unlockedStages, "bone_zone");
      const mods = p.unlockedModifiers;
      if (hyper.length && !mods.includes("hyper")) mods.push("hyper");
      if (p.unlockedStages.includes("inlaid_library") && !mods.includes("hurry")) mods.push("hurry");
      if (p.unlockedStages.includes("gallo_tower") && !mods.includes("arcanas")) {
        mods.push("arcanas");
        p.unlockedArcanas = Array.from({ length: 22 }, (_, i) => i);
      }
      if (s.stageKey === "cappella_magna" && s.survivedSeconds >= 900 && !mods.includes("inverse")) mods.push("inverse");
      if (index >= 0 && s.survivedSeconds >= 1800 && !mods.includes("endless")) mods.push("endless");
      if (s.evolved && !mods.includes("limitBreak")) mods.push("limitBreak");
      for (const [k, c] of Object.entries(characters)) if (c.unlock?.(s, p.totalKills, p)) add(p.unlockedChars, k);
      break;
    }
  }
}
export function unlock(p: VsProfile) {
  if (!p.unlockAll) p.gold += 500_000;
  p.unlockAll = true;
  p.unlockedStages = [...allStages];
  p.unlockedArcanas = Array.from({ length: 22 }, (_, i) => i);
  p.unlockedChars = Object.keys(characters);
  p.purchasedChars = [...p.unlockedChars];
  p.unlockedModifiers = ["hyper", "hurry", "arcanas", "inverse", "endless", "limitBreak"];
}
