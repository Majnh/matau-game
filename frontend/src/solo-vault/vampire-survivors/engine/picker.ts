import { applyLevelUpOption, buildLevelUpChoices, recomputeStats } from "./sim-progression";
import { addArcana, breakLimit, limitAvailable } from "./upgrades";
import { arcanas } from "../data/catalog-arcanas";
import type { VsSimState } from "./sim-types";

export function openPicker(s:VsSimState) {
  s.pendingLevelUps--;
  s.activePickerSlot=s.lastPicker=(s.lastPicker+1)%s.players.length;
  s.player=s.players[s.activePickerSlot]!;
  s.pickerTicks=0;
  if (limitAvailable(s)) {
    s.levelUpChoices=[];
    s.modal="LIMIT";
    return;
  }
  s.levelUpChoices=buildLevelUpChoices(s);
  s.modal="LEVEL_UP";
  s.events.onLevelUp?.();
}

export type PickAction="pick"|"reroll"|"skip"|"banish";
export function pick(s:VsSimState,slot:number,index:number,action:PickAction="pick") {
  if (slot!==s.activePickerSlot || !Number.isInteger(index) || index<0) return false;
  s.player=s.players[slot]!;
  if (s.modal==="LEVEL_UP") {
    const choice=s.levelUpChoices[index];
    if(action==="reroll" && s.rerollsLeft>0){
      s.rerollsLeft--;
      s.levelUpChoices=buildLevelUpChoices(s);
      return true;
    }
    if (action==="skip" && s.skipsLeft>0) s.skipsLeft--;
    else if (choice && action==="banish" && s.banishesLeft>0) {
      s.banishesLeft--;
      s.banishedItems.push(choice.key);
    } else if (choice && action==="pick") applyLevelUpOption(s,choice);
    else return false;
  } else if (s.modal==="LIMIT" && s.weapons[index]) breakLimit(s,s.weapons[index]);
  else if (s.modal==="ARCANA" && addArcana(s,index)) {
    for(const player of s.players){s.player=player;recomputeStats(s)}
  } else return false;
  s.levelUpChoices=[];
  s.pickerTicks=0;
  s.modal="NONE";
  if(s.pendingLevelUps) openPicker(s);
  return true;
}

export function claimChest(s:VsSimState,slot:number) {
  if(s.modal!=="CHEST" || slot!==s.activePickerSlot) return false;
  s.modal="NONE";
  s.pendingChest=null;
  s.pickerTicks=0;
  return true;
}

export function tickPicker(s:VsSimState) {
  if (s.players.length===1 || (s.modal!=="LEVEL_UP" && s.modal!=="CHEST" && s.modal!=="ARCANA" && s.modal!=="LIMIT")) return;
  if (++s.pickerTicks<1200) return;
  if (s.modal==="CHEST") claimChest(s,s.activePickerSlot);
  else {
    const index=s.modal==="ARCANA"?Object.keys(arcanas).map(Number).find(id=>!s.arcanas.includes(id)):0;
    pick(s,s.activePickerSlot,index??0);
  }
}
