import type {ActivePack,Pack,PlayingCard,ShopCard} from "../../contracts/solo";
import {allowed} from "./catalog-challenges";
import {card,acquire,enhancements,edition,newJoker,discoverItem,pickConsumableKey,planetPool,price} from "./items";
import {generate,handBonus} from "./joker-events";
import {available} from "./items";
import {active,addCard,has,rack,consumable,legal,owns,type Run} from "./state";
import {chance,deal,pick,roll} from "./rng";
import {use} from "./consumables";
import {tarots} from "./catalog-tarots";
import {spectrals} from "./catalog-spectrals";
import {planets} from "./catalog-planets";

export function randomPack(r:Run):Pack{
  let p=roll(r,"packs",2242);
  for(const type of ["arcana","celestial","standard","buffoon","spectral"] as const){
    const weights=type==="buffoon"?[120,60,15]:type==="spectral"?[60,30,7]:[400,200,50];
    for(const [i,size] of (["normal","jumbo","mega"] as const).entries()){
      p-=weights[i]!;
      if(p<0&&!allowed(r,type))return randomPack(r);
      if(p<0)return {packType:type,id:++r.serial,size,cost:type==="celestial"&&has(r,143)?0:price(r,4+i*2)};
    }
  }
  throw new RangeError();
}
export function standard(r:Run,shop=false){
  const c=card(r);
  if(!shop||owns(r,"Illusion")){
    const edRate=shop?20:8*(owns(r,"Glow Up")?4:owns(r,"Hone")?2:1);
    if(roll(r,"enhanced",10)<4)c.enhancement=pick(r,"enhanced",enhancements);
    if(roll(r,"packEdition",100)<edRate)c.edition=edition(r);
    if(!shop&&roll(r,"seal",5)===0)c.seal=pick(r,"seal",["gold","red","blue","purple"] as const);
  }
  return c;
}
function option(r:Run,p:Pack,seen:string[]):PlayingCard|ShopCard{
  const type=p.packType;
  if(type==="buffoon")return newJoker(r,undefined,true,seen);
  if(type==="standard")return standard(r);
  if(type==="celestial"&&!seen.length&&owns(r,"Telescope")){
    const i=r.handLevels.findIndex(h=>h.name===r.runStats.mostPlayedHand);
    if(i>=0)return consumable(r,"planet",planets[i]!);
  }
  const rare=(k:string)=>available(r,k,seen)&&roll(r,"packRare",1000)<3;
  if(type!=="celestial"&&rare("The Soul"))return consumable(r,"spectral","The Soul");
  if(type!=="arcana"&&rare("Black Hole"))return consumable(r,"spectral","Black Hole");
  const set=type==="celestial"?"planet":type==="spectral"||owns(r,"Omen Globe")&&roll(r,"omen",5)===0?"spectral":"tarot";
  const list=set==="planet"?planetPool(r,planets):set==="spectral"?spectrals.slice(0,-2):tarots;
  return consumable(r,set,pickConsumableKey(r,"pack",set,list.filter(k=>available(r,k,seen))));
}
export function openPack(r:Run,p:Pack){
  legal(r.phase==="SHOP"||r.phase==="BLIND_SELECT");
  r.packReturn=r.phase;r.phase="PACK_OPEN";
  const show=p.packType==="arcana"||p.packType==="spectral";
  const n=(p.size==="normal"?3:5)-Number(p.packType==="buffoon"||p.packType==="spectral");
  const options:ActivePack["options"]=[],seen:string[]=[];
  for(let i=0;i<n;i++){
    const c=option(r,p,seen);options.push(c);
    if("key" in c)seen.push(c.key);
  }
  r.activePack={...p,choicesLeft:p.size==="mega"?2:1,options,showHandCardsForTarget:show};
  for(const s of rack(r))if(s.effect?.order===85&&chance(r,"hallucination",2))generate(r);
  if(show){
    deal(r);
    while(r.hand.length<r.baseSize+handBonus(r)&&r.pile.length){
      const id=r.pile.pop();r.hand.push(r.fullDeck.find(c=>c.id===id)!);
    }
  }
}
export function choose(r:Run,id?:number,ids?:number[]){
  const p=r.activePack;legal(p&&r.packReturn);
  if(id===undefined)for(const j of active(r,63))j.state.mult+=3;
  if(id!==undefined){
    const c=p.options.find(x=>x.id===id);legal(c);
    if("rank" in c)addCard(r,c);
    else if("set" in c)use(r,c,ids);
    else {acquire(r,c);discoverItem(r,c)}
    p.options=p.options.filter(x=>x!==c);
    if(--p.choicesLeft>0)return;
  }
  r.hand=[];r.pile=r.fullDeck.map(c=>c.id);
  r.phase=r.packReturn;r.activePack=null;delete r.packReturn;
  const next=r.pendingPacks.shift();
  if(next)openPack(r,next);
}
