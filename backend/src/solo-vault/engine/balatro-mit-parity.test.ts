import {existsSync,readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {it,expect} from "vitest";
import type {PlayingCard as Card,Rank,Suit} from "../../contracts/solo";
import {initial,joker,consumable,type Run} from "./state";
import {create,transition} from "./run-controller";
import {scoreHand} from "./scoring";
import {evaluate} from "./hand-eval";
import {refresh} from "./blinds";
import {anteBase} from "./catalog-stakes";
import {batch1} from "./catalog-jokers-batch1";

const ref=(file:string)=>new URL("../../../../docs/references/balatro-calculator-mit/"+file+".js",import.meta.url);
const blindTable=new URL("../../../../docs/references/balatro-wiki-data/Blinds_and_Antes.md",import.meta.url);
type Reference=new (input:object)=>{compileAll():void;simulateWorstHand():[number,number];earnedMoney:number;typeOfHand:number};
const calculatorFiles=[ref("balatro-sim"),ref("breakdown")];
const calculators=calculatorFiles.every(file=>existsSync(file))
  ? calculatorFiles.map(file=>runInNewContext(readFileSync(file,"utf8")+"\nHand") as Reference)
  : [];
const make=()=>create({type:"startRun",seed:"PARITY"},initial());
const card=(rank:Rank,id=1,suit:Suit=0,extra:Partial<Card>={}):Card=>({
  id,rank,suit,debuffed:false,faceDown:false,extraChips:0,...extra
});
const encode=(c:Card)=>[c.rank-2,c.suit,["","foil","holo","polychrome","negative"].indexOf(c.edition??""),
  ["","bonus","mult","wild","glass","steel","stone","gold","lucky"].indexOf(c.enhancement??""),
  ["","gold","red","blue","purple"].indexOf(c.seal??""),c.extraChips,Number(c.debuffed),c.id,0];
function parity(r:Run,cards:Card[],orders:number[]){
  r.jokers=orders.map(n=>joker(r,n));
  const before=r.money;
  const refs=calculators.map(Hand=>{
    const model=new Hand({
      cards:cards.map(encode),cardsInHand:r.hand.map(encode),breakdown:false,
      // Simulator switch IDs for Scholar and Wee differ from the sprite coordinates in cards.js.
      jokers:r.jokers.map(j=>[j.order===41?63:j.order===124?40:j.pos[1]*10+j.pos[0],0,0,0,j.sellValue]),
      TheFlint:r.bossKey==="flint"&&r.blindSlot==="BOSS",PlasmaDeck:r.deckKey==="plasma"
    });
    model.compileAll();
    const [m,e]=model.simulateWorstHand();
    return {score:Math.floor(Number(m+"e"+e)),index:model.typeOfHand,cash:model.earnedMoney};
  });
  const index=evaluate(cards,r.jokers).index;
  const score=scoreHand(r,cards);
  for(const result of refs)expect({score,index,cash:r.money-before}).toEqual(result);
  return score;
}
it.skipIf(!existsSync(ref("cards")))("imports every first-batch definition from the original Lua table in cards.js",()=>{
  const source=readFileSync(ref("cards"),"utf8").split(/\r?\n/);
  for(const j of batch1){
    const row=source.find(x=>x.startsWith(j.key+"="))!.replace(/\s/g,"");
    for(const k of ["order","cost","rarity","blueprint_compat","eternal_compat","perishable_compat"] as const)
      expect(row).toContain(k+"="+j[k]+",");
    expect(row).toContain("pos={x="+j.pos[0]+",y="+j.pos[1]+"}");
    expect(row).toContain(j.name.replace(/\s/g,""));
  }
});
it("orders additive and multiplicative effects left to right",()=>{
  const pair=[card(7),card(7,2,1)];
  expect(Number(parity(make(),pair,[1,131]))).toBeGreaterThan(Number(parity(make(),pair,[131,1])));
});
it("Full House activates pair, two pair and trips",()=>{
  const cards=[card(6),card(6,2,1),card(6,3,2),card(11,4),card(11,5,1)];
  expect(evaluate(cards)).toMatchObject({index:5,hasPair:true,hasTwoPair:true,hasThreeOfAKind:true});
  parity(make(),cards,[6,7,8,11,12,13]);
});
it("scores Glass four times with Red Seal and Hanging Chad",()=>{
  const r=make();parity(r,[card(9,1,0,{enhancement:"glass",seal:"red"})],[115]);
  expect(r.lastScoreSteps.filter(e=>e.badgeKind==="retrigger")).toHaveLength(3);
});
it.skipIf(!calculators.length)("scores Steel, Baron and Mime left to right",()=>{
  const r=make();r.hand=[card(13,2,1,{enhancement:"steel"})];parity(r,[card(10)],[72,19]);
});
it("resolves Blueprint into Brainstorm and terminates a cycle",()=>{
  const r=make();parity(r,[card(10)],[1,123,138]);
  expect(r.lastScoreSteps.filter(e=>e.copiedByJokerId)).toHaveLength(2);
  parity(make(),[card(10)],[123,138]);
});
it("removes enhancements for Vampire and awards Midas Mask + Golden Ticket",()=>{
  const c=card(12,1,0,{enhancement:"bonus"});
  parity(make(),[c],[68]);expect(c.enhancement).toBeUndefined();
  const r=make();parity(r,[c],[76,106]);expect(c.enhancement).toBe("gold");expect(r.money).toBe(8);
});
it.skipIf(!calculators.length)("matches Plasma balance and The Flint including half base points",()=>{
  const plasma=make();plasma.deckKey="plasma";parity(plasma,[card(9)],[1]);
  const r=make();r.blindSlot="BOSS";r.bossKey="flint";parity(r,[card(9)],[]);
});
it("blocks repeated hands for The Eye and short plays for The Psychic",()=>{
  const r=make();r.blindSlot="BOSS";r.bossKey="eye";
  expect(scoreHand(r,[card(4)])).toBe(9);expect(scoreHand(r,[card(5)])).toBe(0);
  r.bossKey="psychic";expect(scoreHand(r,[card(6)])).toBe(0);expect(r.handsLeft).toBe(1);
  expect(r.lastScoreSteps[0]?.badgeKind).toBe("blocked");
});
it("marks only prior plays for The Pillar and Diamonds for The Window",()=>{
  const r=make();r.phase="PLAYING_ROUND";r.blindSlot="BOSS";r.bossKey="pillar";r.played=[1,5];
  refresh(r);expect(r.fullDeck.filter(c=>c.debuffed).map(c=>c.id)).toEqual([1,5]);
  r.bossKey="window";refresh(r);expect(r.fullDeck.filter(c=>c.debuffed)).toEqual(r.fullDeck.filter(c=>c.suit===2));
  parity(r,[r.fullDeck.find(c=>c.debuffed)!],[]);
});
it("Charm opens a Mega Arcana Pack immediately and Death copies right onto left",()=>{
  const p=initial(),r=make();r.upcomingTags[0]="Charm";
  const pack=transition(r,p,{type:"skipBlind"}).run!;
  expect(pack.phase).toBe("PACK_OPEN");
  expect(pack.activePack).toMatchObject({packType:"arcana",size:"mega",choicesLeft:2,showHandCardsForTarget:true});
  const item=consumable(pack,"tarot","Death");pack.consumables=[item];
  const left=pack.hand[0]!,right=pack.hand[1]!;
  left.enhancement="glass";right.seal="purple";
  const next=transition(pack,p,{type:"useConsumable",id:item.id,targetCardIds:[right.id,left.id]}).run!;
  expect(next.hand[0]).toEqual({...right,id:left.id});
  expect(transition(next,p,{type:"skipPack"}).run).toMatchObject({phase:"BLIND_SELECT",blindSlot:"BIG"});
});
it.skipIf(!existsSync(blindTable))("matches all 120 published ante targets, including overflow",()=>{
  const table=readFileSync(blindTable,"utf8")
    .split(/\r?\n/).filter(x=>/^\| [0-9]/.test(x)).slice(0,40);
  expect(table).toHaveLength(40);
  table.forEach((row,ante)=>{
    const values=row.replaceAll(",","").split("|").slice(2,5).map(x=>parseFloat(x));
    for(const [i,k] of ["white","green","purple"].entries()){
      const amount=anteBase(k,ante);
      if(ante===39)expect(amount).toBe(Infinity);
      else expect(amount/values[i]!).toBeCloseTo(1,12);
    }
  });
});
it("matches all hand types, including secret hands and the scoring subset",()=>{
  const ranks:Rank[][]=[[7,7,7,7,7],[7,7,7,9,9],[7,7,7,7,7],[14,2,3,4,5],[4,4,4,4,9],[9,9,9,3,3],
    [2,3,6,7,8],[10,11,12,13,14],[5,6,7,7,7],[6,6,7,7,9],[10,11,11,12,13],[14,3,8,10,12]];
  ranks.forEach((rs,i)=>{
    const cards=rs.map((v,k)=>card(v,k+1,[0,1,3,6].includes(i)?0:k%4 as Suit));
    expect(evaluate(cards).index).toBe(i);
    parity(make(),cards,[]);
  });
});
it.skipIf(!calculators.length)("checks Four Fingers, Shortcut, Splash, Wild, Stone, Pareidolia, Smeared Joker and Scholar",()=>{
  parity(make(),[card(3),card(4,2),card(5,3),card(6,4,1),card(10,5)],[18]);
  parity(make(),[card(3),card(5,2),card(7,3),card(9,4,1),card(11,5)],[69]);
  parity(make(),[card(2),card(6,2),card(14,3)],[52,37,33,41]);
  parity(make(),[card(5,1,0,{enhancement:"stone"})],[]);
  parity(make(),[card(2),card(2,2,2),card(8,3),card(10,4,2),card(14,5,1,{enhancement:"wild"})],[113,3]);
});
it("applies Joker editions around their effect, then Baseball Card and Observatory",()=>{
  const r=make();
  r.jokers=[joker(r,1),joker(r,19),joker(r,92)];
  r.jokers[0]!.edition="polychrome";
  r.jokers[1]!.edition="holo";
  r.vouchers.push("Observatory");
  r.consumables=[consumable(r,"planet","Pluto")];
  expect(scoreHand(r,[card(9)])).toBe(Math.floor(14*((1+4)*1.5+10)*1.5*1.5));
  expect(r.lastScoreSteps.map(x=>x.phase)).toEqual([0,1,3,3,3,3,4,5]);
});
