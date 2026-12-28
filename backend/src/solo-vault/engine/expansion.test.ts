import {expect,it} from "vitest";
import {catalog,initial} from "./state";
import {create,transition} from "./run-controller";
import {anteBase} from "./catalog-stakes";
import {big,formatScore,value} from "./big-num";
import {expose} from "../saves";
import {unlock} from "./catalog-decks";
import {unlocked} from "./progress";
import {jokerUnlocked,newJoker} from "./items";
it("adds earned decks without removing saved decks and filters shop items by progress",()=>{
  const p=initial();
  expect(p.decks).toEqual([0]);
  p.decks.push(13);
  p.discovered=Array.from({length:20},(_,i)=>String(i));
  unlock(p);
  expect(p.decks).toEqual([0,13,1]);
  const r=create({type:"startRun"},p,false,"shop-unlocks");
  const locked=catalog.jokers.find(j=>!j.unlocked&&!j.enhancement_gate&&j.rarity!==4)!;
  const exclude=catalog.jokers.filter(j=>j.key!==locked.key).map(j=>j.key);
  expect(jokerUnlocked(locked,r.known,r.progress,false)).toBe(false);
  expect(newJoker(r,locked.rarity,true,exclude).key).not.toBe(locked.key);
  r.progress["joker"+locked.order]=1;
  expect(newJoker(r,locked.rarity,true,exclude).key).toBe(locked.key);
  r.progress.planetPack=24;
  expect(unlocked(r,"Observatory")).toBe(false);
  r.progress.planetPack++;
  expect(unlocked(r,"Observatory")).toBe(true);
});
it("checks all catalog sizes and stable identifiers",()=>{
  const sizes={decks:15,stakes:8,blinds:30,bosses:28,challenges:20,jokers:150,tarots:22,planets:12,spectrals:18,tags:24,vouchers:32};
  for(const k of Object.keys(sizes) as (keyof typeof sizes)[])expect(catalog[k]).toHaveLength(sizes[k]);
  catalog.jokers.forEach((j,i)=>expect(j.order).toBe(i+1));
  expect(catalog.jokers[49]?.name).toBe("Ice Cream");
});
it("keeps the 1.0.1f stakes and the endless threshold",()=>{
  expect(anteBase("white",3)).toBe(2000);expect(anteBase("green",8)).toBe(100000);
  expect(anteBase("purple",8)).toBe(200000);expect(anteBase("white",9)).toBe(110000);
  expect(formatScore(1048)).toBe("1,048");expect(formatScore(1.24e11)).toBe("1.24e11");
  expect(value(big(anteBase("white",39)))).toBe("naneinf");
});
it("creates all challenges and forbids unauthorized master jumps",()=>{
  for(const [challengeId] of catalog.challenges.entries()){
    const r=create({type:"startRun",challengeId,master:true},initial(),true);
    expect(transition(r,initial(),{type:"selectBlind"}).run?.hand.length).toBeGreaterThan(0);
  }
  expect(()=>create({type:"startRun",master:true},initial())).toThrow();
  expect(()=>create({type:"startRun",ante:2},initial())).toThrow();
});
it("replays seeded inputs after a JSON save without leaking private streams",()=>{
  const start=()=>create({type:"startRun",seed:"replay"},initial());
  const a=transition(start(),initial(),{type:"selectBlind"}).run!;
  const b=transition(JSON.parse(JSON.stringify(start())),initial(),{type:"selectBlind"}).run!;
  expect(a).toEqual(b);
  const v=expose(b)!;expect(v).not.toHaveProperty("streams");expect(v).not.toHaveProperty("pile");
  expect(v.remainingDeck).toHaveLength(44);
});
