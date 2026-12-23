import {verifyEvents} from "./joker-cases";
import {existsSync,readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {it,expect} from "vitest";
import type {Rank,Suit,PlayingCard} from "../../contracts/solo";
import {formatAuditMarkdown,runZeroTokenGameAudit} from "../../core/audit-harness";
import {audit} from "./audit";
import {catalog,initial,joker,destroy} from "./state";
import {create} from "./run-controller";
import {scoreHand} from "./scoring";
import {decks} from "./catalog-decks";
import {stakes} from "./catalog-stakes";
import {hands} from "./catalog-planets";

const reference=(path:string)=>new URL("../../../../docs/references/"+path,import.meta.url);
const mit=(name:string)=>reference("balatro-calculator-mit/"+name+".js");
it.skipIf(!existsSync(mit("cards")))("checks each source row including flags, unlock data and layered sprites",()=>{
  const rows=readFileSync(mit("cards"),"utf8").split(/\r?\n/).filter(s=>s.startsWith("j_"));
  expect(rows).toHaveLength(150);
  expect(new Set(catalog.jokers.map(j=>j.key)).size).toBe(150);
  for(const [i,j] of catalog.jokers.entries()){
    const row=rows.find(s=>s.startsWith(j.key+"="))!.replace(/\s/g,"");
    expect(j.order).toBe(i+1);
    for(const k of ["order","cost","rarity","unlocked","blueprint_compat","eternal_compat","perishable_compat"] as const)
      expect(row,j.name).toContain(k+"="+j[k]+",");
    expect(row).toContain(j.name.replace(/\s/g,""));
    expect(row).toContain("pos={x="+j.pos[0]+",y="+j.pos[1]+"}");
    expect(!!j.soulPos).toBe(row.includes("soul_pos="));
    if(j.soulPos)expect(row).toContain("soul_pos={x="+j.soulPos[0]+",y="+j.soulPos[1]+"}");
    for(const k of ["enhancement_gate","yes_pool_flag","no_pool_flag"] as const)
      expect(j[k]).toBe(row.match(new RegExp(k+"=['\"]([^'\"]+)"))?.[1]);
    expect(!!j.unlock_condition,j.name).toBe(row.includes("unlock_condition="));
    if(j.unlock_condition){
      const lua=JSON.stringify(j.unlock_condition).replace(/"(\w+)":/g,"$1=").replaceAll('"',"'").replace(/\s/g,"");
      expect(row).toContain("unlock_condition="+lua);
    }
  }
});

const challengeTable=reference("balatro-wiki-data/Challenges.md");
it.skipIf(!existsSync(challengeTable))("matches the challenge table",()=>{
  const wiki=readFileSync(challengeTable,"utf8");
  catalog.challenges.forEach((name,i)=>expect(wiki.includes("| "+(i+1)+" | "+name+" |")).toBe(true));
});

type Hand=new (input:object)=>{compileAll():void;simulateWorstHand():[number,number];earnedMoney:number;typeOfHand:number};
const calculatorFiles=[mit("balatro-sim"),mit("breakdown")];
const calculators=calculatorFiles.every(file=>existsSync(file))
  ? calculatorFiles.map(file=>runInNewContext(readFileSync(file,"utf8")+"\nHand") as Hand)
  : [];
const card=(rank:Rank,suit:Suit=0,enhancement?:PlayingCard["enhancement"])=>({rank,suit,enhancement});
type Card=ReturnType<typeof card>;
const encode=(c:Card,i:number)=>[c.rank-2,c.suit,0,["","bonus","mult","wild","glass","steel","stone","gold","lucky"].indexOf(c.enhancement??""),0,0,0,i+1,0];
// A fixture's value is the calculator input (number of triggers), independent of stored engine units.
type Fixture=[number,number?,Card[]?,number[]?,Card[]?];
const pair=[card(4),card(4,1)],straight=[card(4),card(5,1),card(6),card(7),card(8)];
const fixtures:Fixture[]=[
  [51,0,[card(13)], [72]],[52,0,[card(9),card(3)]],[53,-10],[55,2],[56,0,[card(4)],[115]],
  [58,3],[61],[62],[63,2],[64,2],[65,2,[...pair,card(9),card(10)]],[68,1,[card(7,0,"bonus")]],
  [69,0,[card(3),card(5,1),card(7),card(9),card(11)]],[70,2],[72,0,pair,[],[card(13)]],
  [75,1],[76,0,[card(12)],[106]],[78,0,[card(12)]],[81,2],
  [86,5],[89,2],[91,2],[92,0,pair,[19]],[93,10],[96,2],[97,1],[98,1,[...pair,card(6),card(6,2)]],
  [99,0],[100,25],[101],[102],[103,3],[104,0,[card(11)]],[105,2],[106,0,[card(5,0,"gold")]],
  [108,1],[109,0,[card(12)]],[110,0,pair,[1]],[113,0,[card(4),card(6,2),card(7),card(9,2),card(14)]],
  [114,2],[115],[117,0,[card(5)],[126]],[118,0,[card(5,3)]],[119,0,[card(5,1)]],
  [120,2,pair,[68]],[122,0,[card(4),card(4,1),card(6,2),card(6,3)]],[123,0,pair,[1]],[124,1,[card(2)]],
  [126,0,[card(5)],[117]],[127,8],[128],[130,2],[131],[132,0,[...pair,card(4,2)]],
  [133,0,[...pair,card(4,2),card(4,3)]],[134,0,straight],[135,0,straight.map(c=>card(c.rank))],
  [136],[138,0,pair,[1]],[140,0,pair,[],[card(12)]],[141,16],[145,2],[146,2],[147,0,[card(13)]],[148,3]
];
it.skipIf(!calculators.length).each(fixtures)("compares scoring Joker #%i with both MIT calculators",(n,v=0,cards=pair,others=[],held=[])=>{
  const r=create({type:"startRun",seed:"MIT"},initial());
  const j=joker(r,n);
  r.jokers=[j,...others.map(k=>joker(r,k))];
  if(n===138)r.jokers.reverse();
  r.money=10;r.handsLeft=1;
  if(n===62)r.handLevels[10]!.playedThisRound=1;
  if(n===75)r.handLevels[11]!.playedCount=2;
  if(n===53)r.pile=r.pile.slice(10);
  if(n===81)r.fullDeck.splice(0,2);
  if(n===86)r.runStats.tarotsUsed=5;
  if(n===89||n===141)for(const c of r.fullDeck.slice(0,v))c.enhancement="stone";
  if(n===114)r.skips=2;
  if(n===127){j.state.targetSuit=0;j.state.targetRank=4}
  const x:Record<number,number>={55:1.2,64:2,68:1.1,70:1.5,75:1.2,91:1.5,100:1.75,105:1.5,120:2.5,130:2,146:3,148:3};
  j.state.xMult=x[n]??1;
  j.state.mult=({58:3,63:6,96:4,97:16,98:2} as Record<number,number>)[n]??0;
  j.state.chips=({65:8,103:9,124:8} as Record<number,number>)[n]??0;
  const expected=calculators.map(Model=>{
    const m=new Model({cards:cards.map(encode),cardsInHand:held.map(encode),breakdown:false,
      hands:r.handLevels.map(h=>[1,0,h.playedCount,h.playedThisRound]),
      jokers:r.jokers.map(k=>[k.order===124?40:k.pos[1]*10+k.pos[0],k===j?v:0,0,0,k.sellValue])});
    m.compileAll();
    const [a,b]=m.simulateWorstHand();
    return [Math.floor(Number(a+"e"+b)),m.earnedMoney,hands[m.typeOfHand]];
  });
  const make=(c:Card):PlayingCard=>({...c,id:++r.serial,debuffed:false,faceDown:false,extraChips:0});
  r.hand=held.map(make);
  const result=scoreHand(r,cards.map(make));
  const hand=r.lastScoreSteps.find(e=>e.sourceType==="hand")!.sourceId;
  for(const ref of expected)expect([result,r.money-10,hand],j.name).toEqual(ref);
});

it("persists the +0.75 Glass Joker increment specified in cards.js and the brief",()=>{
  const r=create({type:"startRun",seed:"glass"},initial());
  r.jokers=[joker(r,120)];
  const glass=r.fullDeck[0]!;
  glass.enhancement="glass";destroy(r,glass);
  expect(r.jokers[0]?.state.xMult).toBe(1.75);
  expect(scoreHand(r,[r.fullDeck[0]!])).toBe(14);
  // Without Vampire the calculator adds its initial VALUE twice. Keep that discrepancy visible.
  for(const Model of calculators){
    const model=new Model({cards:[encode(card(3),0)],jokers:[[31,1,0,0,3]],breakdown:false});
    model.compileAll();const [m,e]=model.simulateWorstHand();
    expect(m*10**e).toBeCloseTo(20);
  }
});

it("requires an exercised scoring or event effect for every catalog key",()=>{
  const checked=verifyEvents();
  for(const [order] of fixtures)checked.add(order);
  const conditions:Record<number,Rank[]>={
    6:[5,5],7:[5,5,5],8:[4,4,5,5],9:[2,3,4,5,6],10:[4,6,8,10,12],
    11:[5,5],12:[5,5,5],13:[4,4,5,5],14:[2,3,4,5,6],15:[4,6,8,10,12],
    33:[12],40:[5],41:[14],49:[2,3,4,5,6]
  };
  for(const d of catalog.jokers.slice(0,50)){
    const n=d.order;
    if(checked.has(n))continue;
    const r=create({type:"startRun",seed:"coverage"},initial());
    const j=joker(r,n);r.jokers=[j];r.handsLeft=1;
    if(n===25)j.state.counter=0;
    if(n===23)r.discardsLeft=0;
    if(n===32)r.fullDeck[10]!.enhancement="steel";
    if(n===29||n===48)r.hand=[r.fullDeck[14]!];
    const cards=(conditions[n]??[2]).map((rank,i)=>{
      const suit=[2,0,3,1][n-2]??([10,15].includes(n)?0:i%4);
      return r.fullDeck.find(c=>c.rank===rank&&c.suit===suit)!;
    });
    scoreHand(r,cards);
    expect(r.lastScoreSteps.some(e=>e.sourceType==="joker"&&e.sourceId===j.id),d.name).toBe(true);
    checked.add(n);
  }
  expect(catalog.jokers.filter(j=>!checked.has(j.order))).toEqual([]);
});

it("runs 300 rotating cases including all challenges and writes the shared audit",()=>{
  let index=0;
  const orders=new Set<number>(),deckKeys=new Set<string>(),stakeKeys=new Set<string>(),challenges=new Set<number>();
  const result=runZeroTokenGameAudit({...audit,setupMatch:({seed})=>{
    const i=index++,p=initial();
    p.wins=decks.map(()=>stakes.map((_,k)=>k));p.decks=decks.map((_,k)=>k);
    p.challenges=catalog.challenges.map((_,k)=>k);
    if(i>=200){
      const challengeId=i%20;
      challenges.add(challengeId);
      return create({type:"startRun",challengeId},p,false,seed);
    }
    const r=create({type:"startRun",deckKey:decks[i%15]!.key,stakeKey:stakes[i%8]!.key},p,false,seed);
    r.jokers.push(joker(r,1+i%150));orders.add(r.jokers[0]!.order);
    deckKeys.add(r.deckKey);stakeKeys.add(r.stakeKey);
    return r;
  }},300);
  expect(result.passed,JSON.stringify(result.failurePinpoint)).toBe(true);
  expect([result.totalMatches,orders.size,deckKeys.size,stakeKeys.size,challenges.size]).toEqual([300,150,15,8,20]);
  const dir=new URL("../../../../docs/audits/",import.meta.url);
  mkdirSync(dir,{recursive:true});
  const parityReport=calculators.length
    ? "Đối chiếu "+fixtures.length+" ca tính điểm với hai bộ tính MIT.\n"+
      "- Glass Joker tăng X0.75 mỗi lá Kính bị phá theo cards.js. Hai bộ tính MIT cộng hai lần số lá đã phá khi không có Vampire."
    : "Bỏ qua đối chiếu điểm với hai bộ tính vì thiếu dữ liệu tham chiếu cục bộ.";
  writeFileSync(new URL("solo-balatro-audit.md",dir),formatAuditMarkdown(audit,result,
    "- 200 ván luân phiên 150 Joker khởi đầu, 15 bộ bài và 8 mức cược. 100 ván thử thách, mỗi màn 5 lần.\n"+
    "- Kiểm tra ID bài, trạng thái ẩn và khả năng kết thúc ván. "+parityReport));
},90000);
