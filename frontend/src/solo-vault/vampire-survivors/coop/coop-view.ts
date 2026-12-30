import type { VsCoopLobbyState, VsRunSummary } from "../../../contracts/vampire-survivors";
import { vsAudio } from "../audio/vs-audio";
import { VS_CHARACTER_MAP } from "../data/catalog-characters";
import { VS_STAGE_MAP } from "../data/catalog-stages";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import type { VsSimEvents } from "../engine/sim-types";
import type { VsCanvasRenderer } from "../render/canvas-renderer";
import type { VsCoopHudSnapshot } from "../ui/VsCoopHud";
import type { VsCoopOverlayView } from "../ui/VsCoopOverlays";
import type { CoopClient } from "./coop-client";

export function makeCoopAudioEvents(renderer: VsCanvasRenderer): VsSimEvents {
  return {
    onGem: () => vsAudio.playGemPickup(),
    onCoin: () => vsAudio.playCoinPickup(),
    onHit: (crit) => vsAudio.playHitTick(crit),
    onHurt: () => vsAudio.playPlayerHurt(),
    onTorch: () => vsAudio.playTorchBreak(),
    onLevelUp: () => vsAudio.playLevelUp(),
    onChest: (tier) => vsAudio.playChestFanfare(tier),
    onRevival: () => vsAudio.playRevival(),
    onRosary: () => vsAudio.playRosary(),
    onOrologion: () => vsAudio.playOrologion(),
    onTrauma: (amt) => renderer.addTrauma(amt),
  };
}

export function buildGuestSummary(
  lobby: VsCoopLobbyState,
  slot: number,
  snap: NonNullable<CoopClient["guest"]>["latest"],
): VsRunSummary {
  const me = snap!.players.find((p) => p.slot === slot);
  const member = lobby.members.find((m) => m.slot === slot);
  if (me?.result && me.result.charKey === member?.charKey && me.result.stageKey === lobby.stageKey) return me.result;
  const stage = VS_STAGE_MAP[lobby.stageKey];
  const kills = Math.max(0, Math.floor(snap!.kills));
  const fallbackEnemy = stage?.waves[0]?.enemyKind ?? "bat";
  const survived = Math.max(0, Math.round(snap!.runTime * 10) / 10);
  const weapons = (me?.weapons ?? []).map(([key, level]) => ({
    key,
    level: Math.max(1, level),
    totalDamage: 0,
    dps: 0,
    heldSeconds: Math.max(1, survived),
  }));
  const discovered = [...new Set([...(me?.weapons ?? []).map(([k]) => k), ...(me?.passives ?? []).map(([k]) => k)])];
  return {
    stageKey: lobby.stageKey,
    charKey: member?.charKey || "antonio",
    mode: "coop",
    victory: snap!.modal === "VICTORY",
    survivedSeconds: survived,
    levelReached: Math.max(1, snap!.teamLevel),
    goldEarned: Math.max(0, Math.floor(snap!.gold)),
    kills,
    healed: 0,
    weapons,
    enemyKills: kills > 0 ? { [fallbackEnemy]: kills } : {},
    discoveredItems: discovered,
    openedCoffins: [],
    evolved: (me?.weapons ?? []).some(([k]) => Boolean(VS_WEAPONS[k]?.evolved)),
    modifiers: { ...lobby.modifiers },
  };
}

export function readCoopView(client: CoopClient): { hud: VsCoopHudSnapshot; overlay: VsCoopOverlayView } | null {
  const lobby = client.lobby;
  if (!lobby) return null;
  if (client.host) {
    const s = client.host.state;
    const me = s.players[client.slot] ?? s.players[0]!;
    return {
      hud: {
        level: s.level, xp: s.xp, nextXp: s.nextXp, runTimeSec: s.runTime, kills: s.kills, gold: Math.floor(s.gold),
        maxSlots: s.maxSlots, cameraMode: lobby.cameraMode,
        weapons: me.weapons.map((w) => ({
          key: w.key, level: w.level, maxLevel: w.evolved ? 1 : VS_WEAPONS[w.key]?.levels.length ?? 8,
          evolved: w.evolved, icon: VS_WEAPONS[w.key]?.icon,
        })),
        passives: me.passives.map((p) => ({
          key: p.key, level: p.level, maxLevel: VS_PASSIVES[p.key]?.maxLevel ?? 5, icon: VS_PASSIVES[p.key]?.icon,
        })),
        mates: s.players.map((p) => {
          const m = lobby.members.find((x) => x.slot === p.id);
          return {
            slot: p.id, name: m?.username ?? `P${p.id + 1}`,
            spriteKey: p.spriteKey,
            hp: p.hp, maxHp: p.maxHp, coffinProgress: p.coffinProgress,
            connected: m?.connected ?? true, isSelf: p.id === client.slot,
            weapons: p.weapons.map((w) => ({
              key: w.key, level: w.level, maxLevel: w.evolved ? 1 : VS_WEAPONS[w.key]?.levels.length ?? 8,
              evolved: w.evolved, icon: VS_WEAPONS[w.key]?.icon,
            })),
            passives: p.passives.map((pa) => ({
              key: pa.key, level: pa.level, maxLevel: VS_PASSIVES[pa.key]?.maxLevel ?? 5, icon: VS_PASSIVES[pa.key]?.icon,
            })),
          };
        }),
      },
      overlay: {
        modal: s.modal, level: s.level, activePickerSlot: s.activePickerSlot,
        pickerTimeoutSec: s.modal === "NONE" ? 0 : Math.max(0, 20 - s.pickerTicks / 60),
        choices: s.pendingChest
          ? s.pendingChest.items.map(({ kind, key, newLevel }) => ({ kind, key, nextLevel: newLevel }))
          : s.levelUpChoices.map(({ kind, key, nextLevel }) => ({ kind, key, nextLevel })),
        richChoices: s.levelUpChoices, chestTier: s.pendingChest?.tier, pendingChest: s.pendingChest,
        arcanas: s.arcanas.slice(), myWeapons: me.weapons.map((w) => [w.key, w.level]),
        myPassives: me.passives.map((p) => [p.key, p.level]), maxSlots: s.maxSlots,
      },
    };
  }
  const snap = client.guest?.latest;
  if (!snap) return null;
  const me = snap.players.find((p) => p.slot === client.slot);
  return {
    hud: {
      level: snap.teamLevel, xp: snap.teamXp, nextXp: snap.nextXp, runTimeSec: snap.runTime, kills: snap.kills,
      gold: Math.floor(snap.gold), maxSlots: lobby.maxWeaponsPerPlayer, cameraMode: lobby.cameraMode,
      weapons: (me?.weapons ?? []).map(([k, lv]) => ({
        key: k, level: lv, maxLevel: VS_WEAPONS[k]?.evolved ? 1 : VS_WEAPONS[k]?.levels.length ?? 8,
        evolved: VS_WEAPONS[k]?.evolved, icon: VS_WEAPONS[k]?.icon,
      })),
      passives: (me?.passives ?? []).map(([k, lv]) => ({
        key: k, level: lv, maxLevel: VS_PASSIVES[k]?.maxLevel ?? 5, icon: VS_PASSIVES[k]?.icon,
      })),
      mates: snap.players.map((p) => {
        const m = lobby.members.find((x) => x.slot === p.slot);
        return {
          slot: p.slot, name: m?.username ?? `P${p.slot + 1}`,
          spriteKey: VS_CHARACTER_MAP[m?.charKey ?? "antonio"]?.spriteKey ?? "hero_antonio",
          hp: p.hp, maxHp: p.maxHp, coffinProgress: p.coffinProgress,
          connected: m?.connected ?? true, isSelf: p.slot === client.slot,
          weapons: p.weapons.map(([k, lv]) => ({
            key: k, level: lv, maxLevel: VS_WEAPONS[k]?.evolved ? 1 : VS_WEAPONS[k]?.levels.length ?? 8,
            evolved: VS_WEAPONS[k]?.evolved, icon: VS_WEAPONS[k]?.icon,
          })),
          passives: p.passives.map(([k, lv]) => ({
            key: k, level: lv, maxLevel: VS_PASSIVES[k]?.maxLevel ?? 5, icon: VS_PASSIVES[k]?.icon,
          })),
        };
      }),
    },
    overlay: {
      modal: snap.modal, level: snap.teamLevel, activePickerSlot: snap.activePickerSlot,
      pickerTimeoutSec: snap.pickerTimeoutSec, choices: snap.modalChoices ?? [],
      chestTier: snap.chestTier, arcanas: snap.arcanas ?? [], myWeapons: me?.weapons ?? [],
      myPassives: me?.passives ?? [], maxSlots: lobby.maxWeaponsPerPlayer,
    },
  };
}
