import type {SoloRunView,SoloProfile,SoloCatalog,JokerInstance,PlayingCard,ConsumableInstance,Pack} from "../../contracts/solo";
import {decks} from "./catalog-decks";
import {stakes} from "./catalog-stakes";
import {challenges} from "./catalog-challenges";
import {bosses,blinds} from "./catalog-bosses";
import {jokers} from "./catalog-jokers";
import {tarots} from "./catalog-tarots";
import {planets,levelStats} from "./catalog-planets";
import {spectrals} from "./catalog-spectrals";
import {vouchers} from "./catalog-vouchers";
import {tags} from "./catalog-tags";

export const catalog:SoloCatalog={decks,stakes,challenges,blinds,bosses,jokers,tarots,planets,spectrals,vouchers,tags};
export type Run=Omit<SoloRunView,"drawPileCount"|"remainingDeck"> & {
  couponIds?:number[];peakJokers?:number;firstHandWins?:number;progress:Record<string,number>;blindsSeen:string[];known:string[];debuffIds:number[];playedHearts:number[];schema:2;serial:number;streams:Record<string,number>;pile:number[];played:number[];bossHistory:Record<string,number>;
  mouth?:number;ox?:string;bossRerolled:boolean;extinct:boolean;skips:number;unused:number;endless:boolean;
  baseSize:number;freeRolls:number;paidRoll:number;ectoplasm:number;lastUsed?:ConsumableInstance;
  packReturn?:"SHOP"|"BLIND_SELECT";pendingPacks:Pack[];seen:string[];discardStart:number;voucherBought:boolean;extraVouchers:string[];
};
export function initial():SoloProfile{
  return {language:"vi",tutorialSkipped:false,decks:[0],wins:decks.map(()=>[]),challenges:[],discovered:[],discoveryPercent:0,highScore:0};
}
export function discoveryPercent(p:SoloProfile){
  return Math.floor(100*p.discovered.length/(decks.length+jokers.length+tarots.length+spectrals.length+planets.length+vouchers.length));
}
export function legal(ok:unknown):asserts ok{if(!ok)throw new RangeError("Invalid move")}
export const active=(r:Run,order:number)=>r.jokers.filter(j=>!j.disabled&&j.order===order);
export const has=(r:Run,order:number)=>active(r,order).length>0;
export const boss=(r:Run,key:string)=>r.blindSlot==="BOSS"&&!r.bossDisabled&&r.bossKey===key;
export const face=(r:Run,c:PlayingCard)=>has(r,37)||(c.enhancement!=="stone"&&c.rank>=11&&c.rank<=13);
export const owns=(r:Run,key:string)=>r.vouchers.includes(key);
export function level(r:Run,i:number,delta=1){
  const h=r.handLevels[i]!;
  Object.assign(h,levelStats(i,Math.max(1,h.level+delta)));
}
export function syncHand(r:Run){
  const byId=new Map(r.fullDeck.map(c=>[c.id,c]));
  r.hand=r.hand.map(c=>byId.get(c.id)!);
}
export function destroy(r:Run,c:PlayingCard){
  r.fullDeck=r.fullDeck.filter(x=>x.id!==c.id);
  r.hand=r.hand.filter(x=>x.id!==c.id);
  r.pile=r.pile.filter(id=>id!==c.id);
  if(face(r,c))for(const j of active(r,146))j.state.xMult++;
  if(c.enhancement==="glass")for(const j of active(r,120))j.state.xMult+=.75;
}
export function addCard(r:Run,c:PlayingCard){
  r.fullDeck.push(c);
  for(const j of active(r,70))j.state.xMult+=.25;
}
export function copyCard(r:Run,c:PlayingCard){
  const copy={...c,id:++r.serial};
  addCard(r,copy);r.hand.push(copy);
  return copy;
}
export function joker(r:Run,order:number):JokerInstance{
  const d=jokers[order-1]!;
  return {...d,id:++r.serial,eternal:false,rental:false,disabled:false,extraSellValue:0,sellValue:Math.max(1,Math.floor(d.cost/2)),
    state:{chips:order===50?100:0,mult:order===97?20:0,xMult:order===100?2:1,counter:order===25||order===80?5:order===102?10:0}};
}
export const room=(r:Run)=>r.jokers.filter(j=>j.edition!=="negative").length<r.jokerSlotLimit;
export const space=(r:Run)=>r.consumables.filter(c=>!c.negative).length<r.consumableSlotLimit;
export function consumable(r:Run,set:ConsumableInstance["set"],key:string):ConsumableInstance{
  const cost=set==="spectral"?4:3;
  return {id:++r.serial,key,set,cost,sellValue:Math.floor(cost/2)};
}
export function give(r:Run,set:ConsumableInstance["set"],key:string){
  if(!space(r))return;
  const item=consumable(r,set,key);
  r.consumables.push(item);
  return item;
}
export function rack(r:Run){
  return r.jokers.map((slot,i)=>{
    let j:JokerInstance|undefined=slot;
    const visited=new Set<number>();
    while(j&&!j.disabled&&(j.order===123||j.order===138)){
      if(visited.has(i))return {slot,effect:undefined};
      visited.add(i);i=j.order===123?i+1:0;j=r.jokers[i];
    }
    return {slot,effect:j&&!j.disabled&&(j===slot||j.blueprint_compat)?j:undefined};
  });
}
export type Slot=ReturnType<typeof rack>[number];


