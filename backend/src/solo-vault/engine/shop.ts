import type {Edition,ShopCard} from "../../contracts/solo";
import {jokers} from "./catalog-jokers";
import {allowed} from "./catalog-challenges";
import {unlocked} from "./progress";
import {available,premium,acquire,newJoker,pay,pickConsumableKey,planetPool,price,discoverItem} from "./items";
import {addCard,has,consumable,legal,owns,space,type Run,active} from "./state";
import {pick,roll} from "./rng";
import {use} from "./consumables";
import {randomPack,standard} from "./packs";
import {vouchers} from "./catalog-vouchers";
import {planets} from "./catalog-planets";
import {spectrals} from "./catalog-spectrals";
import {tarots} from "./catalog-tarots";

export function takeTag(r:Run,key:string){
  const i=r.queuedTags.indexOf(key);
  if(i<0)return false;
  r.queuedTags.splice(i,1);return true;
}
function offer(r:Run):ShopCard{
  const tier=takeTag(r,"Rare")?3:takeTag(r,"Uncommon")?2:undefined;
  const weight=(k:string)=>owns(r,k+" Tycoon")?320:owns(r,k+" Merchant")?96:40;
  const t=weight("Tarot"),p=weight("Planet"),s=r.deckKey==="ghost"?20:0;
  const start=r.challengeId===19||r.challengeId===12?200:0;
  const n=start+roll(r,"shop",200-start+t+p+s+(owns(r,"Magic Trick")?40:0));
  const used=r.shopCards.flatMap(c=>"key" in c?[c.key]:[]);
  if(!start&&(tier||n<200)){
    const j=newJoker(r,tier,true,used);
    const tags:Record<string,Edition>={Negative:"negative",Foil:"foil",Holographic:"holo",Polychrome:"polychrome"};
    const tag=r.queuedTags.find(k=>tags[k]);
    if(tier)j.cost=0;
    if(tag&&!j.edition){takeTag(r,tag);j.edition=tags[tag];j.cost=0}
    return j;
  }
  if(n>=200+t+p+s){
    const c=standard(r,true);
    return {...c,cost:price(r,1+premium(c.edition))};
  }
  const set=n<200+t?"tarot":n<200+t+p?"planet":"spectral";
  const list=set==="tarot"?tarots:set==="planet"?planetPool(r,planets):spectrals.slice(0,-2);
  const item=consumable(r,set,pickConsumableKey(r,"shop",set,list.filter(k=>available(r,k,used))));
  item.cost=set==="planet"&&has(r,143)?0:price(r,item.cost);
  return item;
}
function stock(r:Run){
  r.shopCards=[];
  const size=2+Number(owns(r,"Overstock"))+Number(owns(r,"Overstock Plus"));
  while(r.shopCards.length<size)r.shopCards.push(offer(r));
}
export function reroll(r:Run){
  pay(r,r.rerollCost);
  if(r.freeRolls)r.freeRolls--;else r.paidRoll++;
  r.rerollCost=r.freeRolls?0:r.paidRoll;
  r.runStats.timesRerolled++;
  for(const j of active(r,96))j.state.mult+=2;
  stock(r);
}
export function enterShop(r:Run){
  r.phase="SHOP";
  r.hand=[];r.pile=r.fullDeck.map(c=>c.id);
  r.freeRolls=active(r,30).length;
  r.paidRoll=takeTag(r,"D6")?0:owns(r,"Reroll Glut")?1:owns(r,"Reroll Surplus")?3:5;
  r.rerollCost=r.freeRolls?0:r.paidRoll;
  stock(r);
  r.shopPacks=[randomPack(r),randomPack(r)];
  if(r.round===1&&r.challengeId!==19)r.shopPacks[0]={id:++r.serial,packType:"buffoon",size:"normal",cost:price(r,4)};
  r.couponIds=[];
  if(takeTag(r,"Coupon"))for(const c of [...r.shopCards,...r.shopPacks]){c.cost=0;r.couponIds.push(c.id)}
  const pool=()=>vouchers.filter(v=>allowed(r,v.key)&&unlocked(r,v.key)&&!owns(r,v.key)&&(!v.requires||owns(r,v.requires))&&
    !r.extraVouchers.includes(v.key)&&r.shopVoucher?.key!==v.key);
  if(!r.shopVoucher&&!r.voucherBought)r.shopVoucher={key:pool().length?pick(r,"voucher",pool()).key:"Blank",cost:price(r,10)};
  while(takeTag(r,"Voucher")&&pool().length)r.extraVouchers.push(pick(r,"voucher",pool()).key);
  if(!r.shopVoucher&&r.extraVouchers.length)r.shopVoucher={key:r.extraVouchers.shift()!,cost:price(r,10)};
}
export function buy(r:Run,id:number,instant=false,ids?:number[]){
  const c=r.shopCards.find(x=>x.id===id);legal(c);
  pay(r,c.cost);
  if("set" in c){
    if(instant)use(r,c,ids);
    else {legal(space(r)||c.negative);r.consumables.push(c)}
  }else{
    legal(!instant);
    if("rank" in c){addCard(r,c);r.pile.push(c.id)}else acquire(r,c);
  }
  if("key" in c)discoverItem(r,c);
  r.shopCards=r.shopCards.filter(x=>x!==c);r.runStats.cardsPurchased++;
}
export function buyVoucher(r:Run){
  legal(r.shopVoucher);
  const {key,cost}=r.shopVoucher;
  pay(r,cost);r.vouchers.push(key);discoverItem(r,{key});
  if(key==="Overstock"||key==="Overstock Plus")while(r.shopCards.length<2+Number(owns(r,"Overstock"))+Number(owns(r,"Overstock Plus")))r.shopCards.push(offer(r));
  if(key==="Antimatter")r.jokerSlotLimit++;
  if(key==="Crystal Ball")r.consumableSlotLimit++;
  if(key==="Palette"||key==="Paint Brush"){r.baseSize++;r.handSize++}
  if(key==="Hieroglyph"||key==="Petroglyph")r.ante--;
  if(key==="Reroll Surplus"||key==="Reroll Glut"){
    r.paidRoll=Math.max(0,r.paidRoll-2);if(!r.freeRolls)r.rerollCost=r.paidRoll;
  }
  r.voucherBought=true;
  r.shopVoucher=r.extraVouchers.length?{key:r.extraVouchers.shift()!,cost:price(r,10)}:null;
}

export function updatePrices(r:Run){
  const jokerBase=(order:number)=>jokers[order-1]!.cost;
  for(const j of r.jokers){
    j.cost=j.rental?1:price(r,jokerBase(j.order)+premium(j.edition));
    j.sellValue=Math.max(1,Math.floor(j.cost/2))+j.extraSellValue;
  }
  for(const c of r.consumables){
    c.cost=price(r,(c.set==="spectral"?4:3)+(c.negative?5:0));
    c.sellValue=Math.max(1,Math.floor(c.cost/2))+(c.extraSellValue??0);
  }
  if(r.shopVoucher)r.shopVoucher.cost=price(r,10);
  for(const p of r.shopPacks)if(!r.couponIds?.includes(p.id))p.cost=p.packType==="celestial"&&has(r,143)?0:price(r,p.size==="normal"?4:p.size==="jumbo"?6:8);
  for(const c of r.shopCards){
    if(!c.cost&&(!("set" in c)||c.set!=="planet"||r.couponIds?.includes(c.id)))continue;
    if("set" in c)c.cost=c.set==="planet"&&has(r,143)?0:price(r,c.set==="spectral"?4:3);
    else if("order" in c)c.cost=c.rental?1:price(r,jokerBase(c.order)+premium(c.edition));
    else c.cost=price(r,1+premium(c.edition));
    if("sellValue" in c)c.sellValue=Math.max(1,Math.floor(c.cost/2))+(c.extraSellValue??0);
  }
}
