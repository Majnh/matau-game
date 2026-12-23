// Test scenarios for effects that need something other than the MIT score model.
import {expect} from "vitest";
import {initial,joker,consumable,active,type Run} from "./state";
import {create,transition} from "./run-controller";
import {scoreHand} from "./scoring";
import {selectBlind} from "./blinds";
import {play,leaveShop} from "./round";
import {openPack} from "./packs";
import {choose} from "./packs";
import {enterShop,reroll,updatePrices} from "./shop";
import {available,pay} from "./items";
import type {Rank,Suit} from "../../contracts/solo";

const start=(...orders:number[])=>{
  const r=create({type:"startRun",seed:"events"},initial());
  r.jokers=orders.map(n=>joker(r,n));
  return r;
};
const find=(r:Run,n:number)=>active(r,n)[0]!;
const card=(r:Run,rank:Rank,suit:Suit=0)=>r.fullDeck.find(c=>c.rank===rank&&c.suit===suit)!;
const runHand=(r:Run,...ranks:Rank[])=>scoreHand(r,ranks.map((v,i)=>card(r,v,i%4 as Suit)));
const sell=(r:Run,n:number)=>transition(r,initial(),{type:"sellJoker",id:find(r,n).id}).run!;
const win=(r:Run)=>{
  selectBlind(r);r.blindTarget=1;
  play(r,[r.hand[0]!.id],false);
  expect(r.phase).toBe("CASH_OUT");
  return Object.fromEntries(r.cashOutLines.map(l=>[l.labelKey,l.amount]));
};
type Scenario=[orders:number[],check:(r:Run)=>void];
export const events:Scenario[]=[
  [[54],r=>{
    runHand(r,6);expect(r.fullDeck).toHaveLength(51);expect(r.consumables[0]?.set).toBe("spectral");
    scoreHand(r,[card(r,6,1)]);expect(r.consumables).toHaveLength(1);
  }],
  [[57,83,95,130,144,148],r=>{
    selectBlind(r);
    const jack=card(r,11);
    r.hand=[jack];find(r,83).state.targetRank=11;
    play(r,[jack.id],true);
    expect(r.fullDeck).not.toContain(jack);
    expect(r.money).toBe(12);expect(r.handLevels[11]?.level).toBe(2);
    expect(find(r,130).state.xMult).toBe(1.5);
    r.hand=[card(r,12),card(r,13),card(r,13,1)];
    play(r,r.hand.map(c=>c.id),true);
    expect(r.money).toBe(17);expect(find(r,148).state.counter).toBe(4);
    expect(r.handLevels[10]?.level).toBe(1);
  }],
  [[59,60,66],r=>{
    find(r,60).state.targetHand=3;
    scoreHand(r,[card(r,14),card(r,2),card(r,3),card(r,4),card(r,5)]);
    expect(r.money).toBe(8);expect(r.consumables.map(c=>c.set)).toEqual(["tarot","spectral"]);
  }],
  [[64,1],r=>{
    selectBlind(r);expect(r.jokers.map(j=>j.order)).toEqual([64]);expect(find(r,64).state.xMult).toBe(1.5);
    r.blindSlot="BOSS";r.bossKey="wall";selectBlind(r);expect(find(r,64).state.xMult).toBe(1.5);
  }],
  [[63,96],r=>{
    r.money=20;enterShop(r);reroll(r);expect(find(r,96).state.mult).toBe(2);
    openPack(r,{packType:"standard",size:"normal",cost:0,id:++r.serial});choose(r);
    expect(find(r,63).state.mult).toBe(3);
  }],
  [[55,86,139],r=>{
    const use=(state:Run,set:"tarot"|"planet",key:string)=>{
      const item=consumable(state,set,key);state.consumables.push(item);
      return transition(state,initial(),{type:"useConsumable",id:item.id}).run!;
    };
    const after=use(use(use(r,"planet","Earth"),"planet","Earth"),"tarot","The Hermit");
    expect(after.runStats.planetsUsed).toEqual(["Earth"]);expect(after.runStats.tarotsUsed).toBe(1);
    expect(find(after,55).state.xMult).toBe(1.2);
  }],
  [[100,103,148],r=>{
    selectBlind(r);r.hand=[card(r,2),card(r,4)];find(r,103).state.targetSuit=0;
    find(r,148).state.counter=21;
    play(r,r.hand.map(c=>c.id),true);
    expect(find(r,103).state.chips).toBe(6);expect(find(r,100).state.xMult).toBe(1.98);
    expect(find(r,148).state.xMult).toBe(2);
  }],
  [[67,142],r=>{
    selectBlind(r);
    expect(r.jokers.map(j=>j.rarity).slice(2)).toEqual([1,1]);
    expect(r.consumables[0]?.set).toBe("tarot");
  }],
  [[71],r=>{
    runHand(r,5);expect(r.consumables[0]?.set).toBe("tarot");
    r.money=5;runHand(r,5);expect(r.consumables).toHaveLength(1);
  }],
  [[73,74,79,84,90,139],r=>{
    r.money=10;r.blindSlot="BOSS";r.bossKey="wall";
    r.runStats.planetsUsed=["Earth","Mars"];
    r.consumables.push(consumable(r,"planet","Earth"));
    const price=r.jokers[0]!.sellValue;
    expect(win(r)).toMatchObject({"Cloud 9":4,Rocket:3,interest:4,"Golden Joker":4,Satellite:2});
    updatePrices(r);expect(r.jokers[0]?.sellValue).toBe(price+1);
    expect(r.consumables[0]?.sellValue).toBe(2);
  }],
  [[77],r=>{
    r.blindSlot="BOSS";r.bossKey="wall";selectBlind(r);
    expect(sell(r,77)).toMatchObject({bossDisabled:true,blindTarget:600});
  }],
  [[80,87,88,111,125,136],r=>{
    selectBlind(r);
    expect(r).toMatchObject({handSize:13,discardsLeft:8,handsLeft:3});
    r.blindTarget=1;play(r,[r.hand[0]!.id],false);
    expect(find(r,80).state.counter).toBe(4);
  }],
  [[82,116,126],r=>{
    r.hand=[card(r,11)];scoreHand(r,[card(r,10,2)]);
    expect(r.money).toBe(6);
  }],
  [[85,126],r=>{
    openPack(r,{packType:"standard",size:"normal",cost:0,id:++r.serial});
    expect(r.consumables[0]?.set).toBe("tarot");
  }],
  [[94,105],r=>{
    const next=sell(r,94);
    expect(next.queuedTags).toEqual(["Double"]);expect(next.jokers[0]?.state.xMult).toBe(1.25);
  }],
  [[107],r=>{
    selectBlind(r);r.roundScore=75;r.handsLeft=1;play(r,[r.hand[0]!.id],false);
    expect(r.phase).toBe("CASH_OUT");expect(r.jokers).toHaveLength(0);
  }],
  [[112,70],r=>{
    selectBlind(r);expect(r.hand.some(c=>c.seal)).toBe(true);
    expect(r.fullDeck).toHaveLength(53);expect(find(r,70).state.xMult).toBe(1.25);
  }],
  [[121],r=>{
    expect(available(r,"Earth",["Earth"])).toBe(true);
    r.jokers=[];expect(available(r,"Earth",["Earth"])).toBe(false);
  }],
  [[129],r=>{
    r.blindSlot="BOSS";r.bossKey="psychic";
    expect(runHand(r,6)).toBe(0);expect(r.money).toBe(12);
  }],
  [[137,1],r=>{
    find(r,1).edition="negative";
    win(r);win(r);r.phase="SHOP";
    const copy=sell(r,137).jokers;
    expect(copy.map(j=>j.order)).toEqual([1,1]);
    expect(copy[1]?.edition).toBeUndefined();expect(copy[1]?.id).not.toBe(copy[0]?.id);
  }],
  [[143],r=>{
    enterShop(r);r.shopCards=[consumable(r,"planet","Earth")];
    r.shopPacks=[{id:++r.serial,packType:"celestial",size:"mega",cost:8}];
    updatePrices(r);expect(r.shopCards[0]?.cost).toBe(0);expect(r.shopPacks[0]?.cost).toBe(0);
  }],
  [[149],r=>{
    r.blindSlot="BOSS";r.bossKey="water";selectBlind(r);
    expect(r.bossDisabled).toBe(true);expect(r.discardsLeft).toBe(4);
  }],
  [[150],r=>{
    enterShop(r);r.consumables=[consumable(r,"planet","Earth")];leaveShop(r);
    expect(r.consumables[1]).toMatchObject({negative:true,key:"Earth"});
  }],
  [[1],r=>{expect(runHand(r,5)).toBe(50)}],
  [[18],r=>{runHand(r,2,3,4,5);expect(r.handLevels[7]?.playedCount).toBe(1)}],
  [[19],r=>{r.hand=[card(r,3)];r.hand[0]!.enhancement="steel";expect(runHand(r,3)).toBe(18)}],
  [[20],r=>{pay(r,24);expect(r.money).toBe(-20)}],
  [[21,1],r=>{selectBlind(r);expect(r.jokers).toHaveLength(1);expect(find(r,21).state.mult).toBe(2)}],
  [[24],r=>{selectBlind(r);expect(r.fullDeck.at(-1)?.enhancement).toBe("stone")}],
  [[26,45,126,126],r=>{runHand(r,8);expect(r.consumables).toHaveLength(1);expect(r.handLevels[11]?.level).toBe(2)}],
  [[30],r=>{enterShop(r);expect(r.rerollCost).toBe(0)}],
  [[35,46],r=>{const value=find(r,46).sellValue;expect(win(r)["Delayed Gratification"]).toBe(8);expect(find(r,46).sellValue).toBe(value+3)}],
  [[37,42,126],r=>{runHand(r,5);expect(r.money).toBe(6)}],
  [[47],r=>{selectBlind(r);expect(r.handsLeft).toBe(7);expect(r.discardsLeft).toBe(0)}],
];

export function verifyEvents(){
  const checked=new Set<number>();
  for(const [orders,check] of events){
    check(start(...orders));
    orders.forEach(n=>checked.add(n));
  }
  return checked;
}
