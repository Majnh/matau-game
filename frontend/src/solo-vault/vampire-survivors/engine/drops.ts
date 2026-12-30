import { VS_WEAPONS } from "../data/catalog-weapons";
import type { VsSimState, VsWeaponSlot } from "./sim-types";

const eligible=(w:VsWeaponSlot)=>!w.evolved && w.level<VS_WEAPONS[w.key]!.levels.length;
export function canGrantAmulet(s:VsSimState) {
  return s.players.length>1 && s.players.some(p=>p.weapons.some(eligible));
}

export function grantAmulet(s:VsSimState) {
  if (!canGrantAmulet(s)) return;
  for(const player of s.players) {
    const options=player.weapons.filter(eligible);
    if (!options.length) continue;
    const w=options[Math.floor(s.gameplayRng()*options.length)]!;
    w.level++;
    w.cooldownTimer=0;
  }
  if(!s.discoveredItems.includes("friendship_amulet")) s.discoveredItems.push("friendship_amulet");
}
