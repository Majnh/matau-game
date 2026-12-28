import type {Edition,Enhancement,JokerDefinition,JokerInstance,PlayingCard,Rank,Suit,ConsumableInstance} from "../../contracts/solo";
import {allowed} from "./catalog-challenges";
import {active,has,joker,legal,owns,room,type Run} from "./state";
import {jokers} from "./catalog-jokers";
import {stakes} from "./catalog-stakes";
import {pick,roll} from "./rng";

export const enhancements:Enhancement[]=["bonus","mult","wild","glass","steel","gold","lucky","stone"];
export function edition(r:Run):Edition{
  const p=roll(r,"edition",100);
  return p<50?"foil":p<85?"holo":"polychrome";
}
export function card(r:Run,rank=(2+roll(r,"rank",13)) as Rank,suit=roll(r,"suit",4) as Suit):PlayingCard{
  return {id:++r.serial,rank,suit,extraChips:0,debuffed:false,faceDown:false};
}
export const premium=(e?:Edition)=>e?{foil:2,holo:3,negative:5,polychrome:5}[e]:0;
export function price(r:Run,base:number){
  const total=base+(r.challengeId===11?r.runStats.cardsPurchased:0);
  const factor=owns(r,"Liquidation")?0.5:owns(r,"Clearance Sale")?0.75:1;
  return Math.max(1,Math.ceil(total*factor-0.5));
}
export function initSpawnedTarget(r:Run,j:JokerInstance){
  const suited=r.fullDeck.filter(c=>c.enhancement!=="stone"),st=j.state;
  if(j.order===60)st.targetHand=pick(r,"todo",r.handLevels.flatMap((h,i)=>h.secretUnlocked?[i]:[]));
  if(j.order===99)st.targetSuit=pick(r,"ancient",[0,1,2,3] as const);
  if(j.order===83)st.targetRank=suited.length?pick(r,"mail",suited).rank:14;
  if(j.order===103)st.targetSuit=suited.length?pick(r,"castle",suited).suit:0;
  if(j.order===127){
    const target=suited.length?pick(r,"idol",suited):undefined;
    st.targetSuit=target?.suit??0;st.targetRank=target?.rank??14;
  }
}
export function pickConsumableKey(r:Run,domain:string,set:ConsumableInstance["set"],pool:readonly string[]){
  if(pool.length)return pick(r,domain,pool);
  return set==="planet"?"Pluto":set==="spectral"?"Incantation":"Strength";
}
export function jokerUnlocked(j:JokerDefinition,known:string[],progress:Record<string,number>,unrestricted:boolean){
  return unrestricted||j.unlocked||known.includes(j.key)||Boolean(progress["joker"+j.order]);
}
export function newJoker(r:Run,tier?:number,shop=false,exclude:string[]=[]){
  const p=roll(r,"rarity",100);
  const rarity=tier??(p<70?1:p<95?2:3);
  const duplicates=has(r,121);
  legal(r.challengeId!==19);
  const pool=jokers.filter(j=>(tier===4&&j.rarity===4||jokerUnlocked(j,r.known,r.progress,r.master||r.challengeId!==undefined))&&allowed(r,j.name)&&
    (!j.no_pool_flag||!r.extinct)&&(!j.yes_pool_flag||r.extinct)&&
    (!j.enhancement_gate||r.fullDeck.some(c=>"m_"+c.enhancement===j.enhancement_gate))&&
    (duplicates||!r.jokers.some(x=>x.key===j.key)&&!exclude.includes(j.key)));
  const matches=pool.filter(j=>j.rarity===rarity);
  const candidates=matches.length||tier?matches:pool.filter(j=>j.rarity<4);
  const d=candidates.length?pick(r,"joker",candidates):jokers[0]!;
  const j=joker(r,d.order);
  initSpawnedTarget(r,j);
  const rate=owns(r,"Glow Up")?4:owns(r,"Hone")?2:1,e=roll(r,"jokerEdition",1000);
  j.edition=e<3?"negative":e<6*rate?"polychrome":e<20*rate?"holo":e<40*rate?"foil":undefined;
  if(shop){
    const stake=stakes.find(x=>x.key===r.stakeKey)!,t=roll(r,"sticker",10);
    j.eternal=stake.eternal&&j.eternal_compat&&t>=7;
    if(stake.perishable&&j.perishable_compat&&t>=4&&t<7)j.perishableRoundsLeft=5;
    j.rental=stake.rental&&roll(r,"rental",10)<3;
  }
  if(r.challengeId===7)j.eternal=true;
  j.cost=j.rental?1:price(r,d.cost+premium(j.edition));
  j.sellValue=Math.max(1,Math.floor(j.cost/2));
  return j;
}
export function acquire(r:Run,j:ReturnType<typeof joker>){
  legal(room(r)||j.edition==="negative");
  r.jokers.push(j);
  if((r.phase==="SHOP"||r.packReturn==="SHOP")&&j.order===30){r.freeRolls++;r.rerollCost=0}
}
export function pay(r:Run,cost:number){
  legal(!cost||r.money-cost>=-20*active(r,20).length);
  r.money-=cost;
}
export const planetPool=(r:Run,planets:string[])=>planets.filter((_,i)=>r.handLevels[i]!.secretUnlocked);
export function discoverItem(r:Run,c:ConsumableInstance|{key:string}){
  if(!r.seen.includes(c.key))r.seen.push(c.key);
}

export function available(r:Run,key:string,seen:string[]=[]){
  return allowed(r,key)&&(has(r,121)||!seen.includes(key)&&!r.consumables.some(c=>c.key===key));
}
