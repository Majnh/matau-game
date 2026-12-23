import {expect,it} from "vitest";
import {create,transition} from "./run-controller";
import {initial,joker} from "./state";
import {selectBlind} from "./blinds";
import {enterShop} from "./shop";
import {play} from "./round";
import {challengeRules,allowed} from "./catalog-challenges";
import {generate} from "./joker-events";

const start=(order:number)=>create({type:"startRun",challengeId:order-1,master:true},initial(),true,"challenge-"+order);
it("checks all starting racks, stickers, vouchers, consumables, limits and decks",()=>{
  const racks=["46 46 46 46 46","44E 69E","","21E","","37EN 42E","","","24E","","","20","68E",
    "126EN 126EN","75E 24EN","55E 74E","62 1","20","",""];
  for(const [id,rule] of challengeRules.entries()){
    const r=start(rule.order);
    const rack=r.jokers.map(j=>j.order+(j.eternal?"E":"")+(j.edition==="negative"?"N":"")).join(" ");
    expect(rack,rule.name).toBe(racks[id]);
    expect(r.vouchers).toEqual(id===2?["Seed Money","Money Tree"]:id===12?["Magic Trick","Illusion"]:
      id===15?["Planet Merchant","Planet Tycoon"]:[]);
    expect(r.consumables.map(c=>c.key)).toEqual(id===12?["The Emperor","The Empress"]:[]);
    expect(r.fullDeck).toHaveLength(id===5?32:52);
    expect(new Set(r.fullDeck.map(c=>c.id)).size).toBe(r.fullDeck.length);
    expect(r.jokerSlotLimit).toBe([4,7,5,3,0][id-15]??5);
    expect(r.money).toBe(id===2?100:id===17?10:4);
    if(id===1){
      expect(r.fullDeck.every(c=>c.rank>=4&&c.rank<=13)).toBe(true);
      expect(r.fullDeck.filter(c=>c.rank>=11)).toHaveLength(24);
    }
    if(id===5)expect(r.fullDeck.every(c=>c.rank<=9)).toBe(true);
    if(id===8)expect(r.fullDeck.filter(c=>c.enhancement==="stone")).toHaveLength(12);
    if(id===9)expect(r.fullDeck.every(c=>c.seal==="red")).toBe(true);
    if(id===13)expect(r.fullDeck.every(c=>c.enhancement==="glass")).toBe(true);
    selectBlind(r);
    expect(r.handsLeft).toBe(id===15?2:id===17?1:4);
    expect(r.discardsLeft).toBe(id===15?2:id===16||id===17?6:3);
    expect(r.handSize).toBe(id===6?10:id===16?5:8);
  }
});
it("keeps banned cards out of generated items, shops, tags, packs and boss selection",()=>{
  for(const rule of challengeRules){
    const r=start(rule.order);
    expect(r.upcomingTags.every(k=>allowed(r,k))).toBe(true);
    for(const key of rule.bannedBlinds)expect(()=>create({type:"startRun",master:true,
      challengeId:rule.order-1,bossKey:key},initial(),true)).toThrow();
    for(const set of ["tarot","spectral"] as const){
      const c=generate(r,set);if(c)expect(rule.bannedCards).not.toContain(c.key);
    }
    enterShop(r);
    for(const c of r.shopCards){
      if("key" in c)expect(rule.bannedCards).not.toContain(c.key);
      if("order" in c){
        expect([13,20]).not.toContain(rule.order);
        if(rule.order===8)expect(c.eternal).toBe(true);
      }
    }
    expect(rule.bannedVouchers).not.toContain(r.shopVoucher?.key);
    for(const p of r.shopPacks)expect(rule.bannedPacks).not.toContain(p.packType);
  }
  expect(challengeRules[19]?.bannedBlinds).toEqual(["crimson_heart","verdant_leaf","amber_acorn"]);
});
it("applies persistent challenge changes through real moves",()=>{
  const knife=start(4);
  knife.jokers.push(joker(knife,1));
  expect(()=>transition(knife,initial(),{type:"reorderJokers",ids:knife.jokers.map(j=>j.id).reverse()})).toThrow();
  const doubled=start(10);selectBlind(doubled);
  const c=doubled.hand[0]!;
  play(doubled,[c.id],false);expect(c.debuffed).toBe(true);
  const typed=start(11);typed.ante=4;typed.blindSlot="BOSS";typed.bossKey="wall";
  typed.jokers.push(joker(typed,1));selectBlind(typed);typed.blindTarget=1;
  play(typed,[typed.hand[0]!.id],false);
  expect(typed.jokers[0]?.eternal).toBe(true);expect(typed.jokerSlotLimit).toBe(0);
  const fragile=start(14);selectBlind(fragile);
  play(fragile,[fragile.hand[0]!.id],false);expect(fragile.fullDeck).toHaveLength(51);
  const needle=start(18);selectBlind(needle);
  play(needle,[needle.hand[0]!.id],true);expect(needle.money).toBe(9);
});
