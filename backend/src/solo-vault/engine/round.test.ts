import {expect,it} from "vitest";
import {create,transition} from "./run-controller";
import {consumable,initial,joker,type Run} from "./state";
import {enterShop} from "./shop";
import {selectBlind} from "./blinds";
import type {SoloCommand} from "../../contracts/solo";

const make=()=>create({type:"startRun"},initial(),false,"round-test");
const step=(r:Run,a:SoloCommand)=>transition(r,initial(),a).run!;

it("settles Ante 8 exactly once, awards unlocks and continues through the first endless shop",()=>{
  const r=make();
  r.ante=8;r.blindSlot="BOSS";r.bossKey="violet_vessel";
  selectBlind(r);
  expect(r.blindTarget).toBe(300000);
  r.roundScore=299999;
  r.hand[1]!.seal="blue";
  const won=step(r,{type:"playHand",ids:[r.hand[0]!.id]});
  expect(won.phase).toBe("CASH_OUT");
  expect(won.consumables[0]?.key).toBe("Pluto");
  const {run,profile}=transition(won,initial(),{type:"cashOut"});
  expect(run?.phase).toBe("VICTORY");
  expect(profile.decks).toContain(5);
  expect(profile.wins[0]).toEqual([0]);
  expect(()=>step(run!,{type:"cashOut"})).toThrow();
  const shop=step(run!,{type:"continueEndless"});
  expect(shop.phase).toBe("SHOP");
  expect(shop.money).toBe(run!.money);
  const next=step(shop,{type:"leaveShop"});
  expect(next).toMatchObject({ante:9,blindSlot:"SMALL",blindTarget:110000,phase:"BLIND_SELECT"});
  expect(next.shopVoucher).toEqual(shop.shopVoucher);
});
it("chains Double and Charm, returns to the correct blind, and consumes a Planet inside a pack",()=>{
  const r=make();r.queuedTags=["Double"];r.upcomingTags[0]="Charm";
  const planet=consumable(r,"planet","Mercury");r.consumables=[planet];
  const a=step(r,{type:"skipBlind"});
  const b=step(a,{type:"useConsumable",id:planet.id});
  expect(b.handLevels[10]!.level).toBe(2);
  const c=step(b,{type:"skipPack"});
  expect(c.activePack?.id).not.toBe(a.activePack?.id);
  expect(step(c,{type:"skipPack"})).toMatchObject({phase:"BLIND_SELECT",blindSlot:"BIG",hand:[]});
});
it("uses, sells and buys with a full consumable rack",()=>{
  const r=make();r.round=1;r.money=30;
  r.consumables=[consumable(r,"planet","Earth"),consumable(r,"tarot","The Hermit")];
  enterShop(r);
  expect(r.shopPacks[0]).toMatchObject({packType:"buffoon",size:"normal",cost:4});
  const item=consumable(r,"planet","Mars");r.shopCards=[item];
  expect(()=>step(r,{type:"buyShopItem",id:item.id})).toThrow();
  const a=step(r,{type:"buyShopItem",id:item.id,buyAndUse:true});
  expect(a.handLevels[4]?.level).toBe(2);
  expect(a.money).toBe(27);
  const b=step(a,{type:"sellConsumable",id:a.consumables[0]!.id});
  expect(b.money).toBe(28);
  const c=step(b,{type:"leaveShop"});
  expect(step(c,{type:"useConsumable",id:c.consumables[0]!.id}).money).toBe(48);
});
it("resolves Dagger, Marble, Burglar, Egg and Ice Cream in their own phases",()=>{
  const r=make();r.jokers=[21,1,24,47,46,50].map(n=>joker(r,n));
  selectBlind(r);
  expect(r.jokers[0]?.state.mult).toBe(2);
  expect(r.fullDeck).toHaveLength(53);expect(r.handsLeft).toBe(7);expect(r.discardsLeft).toBe(0);
  r.blindTarget=1;
  const w=step(r,{type:"playHand",ids:[r.hand[0]!.id]});
  expect(w.jokers.find(j=>j.order===46)?.extraSellValue).toBe(3);
  expect(w.jokers.find(j=>j.order===50)?.state.chips).toBe(95);
});
it("restores references after storage and updates persistent enhancements by physical ID",()=>{
  const r=make();selectBlind(r);
  const c=r.hand[0]!,item=consumable(r,"tarot","Justice");r.consumables=[item];
  const next=step(JSON.parse(JSON.stringify(r)),{type:"useConsumable",id:item.id,targetCardIds:[c.id]});
  expect(next.fullDeck.find(x=>x.id===c.id)?.enhancement).toBe("glass");
  expect(next.hand[0]?.enhancement).toBe("glass");
});
it("enforces Credit Card, applies discounts and expires a perishable on its final round",()=>{
  const r=make();r.money=0;r.jokers=[joker(r,20),joker(r,1)];r.jokers[1]!.perishableRoundsLeft=1;
  enterShop(r);r.shopVoucher={key:"Clearance Sale",cost:10};
  const s=step(r,{type:"buyVoucher"});
  expect(s.money).toBe(-10);expect(s.shopPacks[0]?.cost).toBeLessThan(8);
  selectBlind(s);s.blindTarget=1;
  expect(step(s,{type:"playHand",ids:[s.hand[0]!.id]}).jokers[1]?.disabled).toBe(true);
});

it("ends a round when a consumable removes the last playable card",()=>{
  const r=make();selectBlind(r);r.hand=r.hand.slice(0,1);r.fullDeck=r.hand.slice();r.pile=[];
  const item=consumable(r,"tarot","The Hanged Man");r.consumables.push(item);
  const after=step(r,{type:"useConsumable",id:item.id,targetCardIds:[r.hand[0]!.id]});
  expect(after.phase).toBe("GAME_OVER");expect(after.fullDeck).toHaveLength(0);
});
it("retains the physical card ID and Hiker bonus across retriggers",()=>{
  const r=make();selectBlind(r);r.jokers=[joker(r,56),joker(r,115)];
  const id=r.hand[0]!.id;
  const after=step(r,{type:"playHand",ids:[id]});
  expect(after.fullDeck.find(c=>c.id===id)?.extraChips).toBe(15);
  expect(after.pile).not.toContain(id);
});
it("allows a negative Joker when the rack is full and prevents selling eternal cards",()=>{
  const r=make();r.jokerSlotLimit=1;r.jokers=[joker(r,1)];r.money=100;
  enterShop(r);
  const item=joker(r,2);item.edition="negative";item.eternal=true;r.shopCards=[item];
  const after=step(r,{type:"buyShopItem",id:item.id});
  expect(after.jokers).toHaveLength(2);
  expect(()=>step(after,{type:"sellJoker",id:item.id})).toThrow();
});

