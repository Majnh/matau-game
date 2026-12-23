import type { ConsumableInstance, JokerDefinition, JokerInstance, SoloRunView } from "../../contracts/solo";
import { hands } from "./joker-hands-list";
import { SPECTRAL_INFO, TAROT_INFO, POKER_HAND_INFO, type SoloLocale } from "./solo-i18n";

import { jokerText } from "./joker-text";
export function describeJoker(j:JokerDefinition|JokerInstance,lang:SoloLocale="en",r?:SoloRunView|null){
  const vi=lang==="vi", n=j.order;
  const st="state" in j?j.state:undefined;
  const extras:string[]=[];
  const chips=(x:number)=>extras.push("+"+x+" Chips");
  const mult=(x:number)=>extras.push("+"+x+" Mult");
  const times=(x:number)=>extras.push("X"+Number(x.toFixed(2))+" Mult");
  const cash=(x:number)=>extras.push("$"+x);
  const counter=st?.counter??0;
  if([49,50,65,103,124].includes(n))chips(st?.chips??(n===50?100:0));
  if([21,44,58,63,96,97,98].includes(n))mult(st?.mult??(n===97?20:0));
  if([55,64,68,70,75,91,100,105,120,130,146,148].includes(n))times(st?.xMult??(n===100?2:1));
  if(st?.targetSuit!==undefined)extras.push((vi?["♥ Cơ","♣ Chuồn","♦ Rô","♠ Bích"]:["♥ Hearts","♣ Clubs","♦ Diamonds","♠ Spades"])[st.targetSuit]!);
  if(st?.targetRank!==undefined)extras.push(["J","Q","K","A"][st.targetRank-11]??String(st.targetRank));
  if(st?.targetHand!==undefined)extras.push(POKER_HAND_INFO[hands[st.targetHand]!]!.name[lang]);
  if(n===25||n===102){
    const left=st?.counter??(n===25?5:10);
    extras.push(vi?"còn "+left+" lượt":left+" hands left");
  }
  if(n===74)cash(1+counter);
  if(n===80)extras.push("+"+(st?.counter??5)+(vi?" lá trên tay":" hand size"));
  if(n===137)extras.push(counter+"/2");
  if(n===148)extras.push(counter%23+"/23");
  if(r)switch(n){
    case 17:times(Math.max(1,r.jokerSlotLimit-r.jokers.filter(x=>x.order!==17&&x.edition!=="negative").length));break;
    case 22:chips(30*r.discardsLeft);break;
    case 32:times(1+.2*r.fullDeck.filter(c=>c.enhancement==="steel").length);break;
    case 34:mult(3*r.jokers.length);break;
    case 46:if("sellValue" in j)cash(j.sellValue);break;
    case 53:chips(2*r.drawPileCount);break;
    case 73:cash(r.fullDeck.filter(c=>c.rank===9&&c.enhancement!=="stone").length);break;
    case 81:mult(4*Math.max(0,(r.deckKey==="abandoned"?40:r.challengeId===5?32:52)-r.fullDeck.length));break;
    case 86:mult(r.runStats.tarotsUsed??0);break;
    case 89:chips(25*r.fullDeck.filter(c=>c.enhancement==="stone").length);break;
    case 93:chips(2*Math.max(0,r.money));break;
    case 110:mult(r.jokers.reduce((sum,x)=>sum+("id" in j&&x.id===j.id?0:x.sellValue),0));break;
    case 114:times(1+.25*(r.runStats.blindsSkipped??0));break;
    case 139:cash(r.runStats.planetsUsed?.length??0);break;
    case 141:extras.push(r.fullDeck.filter(c=>c.enhancement).length+"/16");break;
    case 145:mult(2*Math.max(0,Math.floor(r.money/5)));break;
  }
  const odds=2**(r?.jokers.filter(x=>x.order===126&&!x.disabled).length??0);
  const base=jokerText[n]![lang].replace(/\b1( in |\/)(\d+)/g,(_,sep,d)=>odds+sep+d);
  return base+(extras.length?" ("+(vi?"Hiện tại ":"Currently ")+extras.join(" · ")+")":"");
}

export function getConsumableTargetRule(c: Pick<ConsumableInstance, "set" | "key">): {
  min: number;
  max: number;
} {
  if (c.set === "planet") return { min: 0, max: 0 };
  if (c.set === "tarot") {
    const info = TAROT_INFO[c.key];
    return { min: info?.minTargets ?? 0, max: info?.maxTargets ?? 0 };
  }
  const info = SPECTRAL_INFO[c.key];
  return { min: info?.minTargets ?? 0, max: info?.maxTargets ?? 0 };
}

export function canUseConsumableWithSelection(
  c: Pick<ConsumableInstance, "set" | "key">,
  selectedCount: number
): boolean {
  const { min, max } = getConsumableTargetRule(c);
  if (max === 0) return true;
  return selectedCount >= min && selectedCount <= max;
}
