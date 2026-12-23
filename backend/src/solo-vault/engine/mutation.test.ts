import {it,expect} from "vitest";
import {consumable,initial,joker} from "./state";
import {create,transition} from "./run-controller";
it("rejects duplicate physical IDs, invalid targeting and illegal sales atomically",()=>{
  const p=initial(),r=transition(create({type:"startRun"},p),p,{type:"selectBlind"}).run!;
  const c=consumable(r,"tarot","Death");r.consumables.push(c);
  const j=joker(r,1);j.eternal=true;r.jokers.push(j);
  const id=r.hand[0]!.id,before=structuredClone(r);
  expect(()=>transition(r,p,{type:"useConsumable",id:c.id,targetCardIds:[id,id]})).toThrow();
  expect(()=>transition(r,p,{type:"playHand",ids:[id,id]})).toThrow();
  expect(()=>transition(r,p,{type:"sellJoker",id:j.id})).toThrow();
  expect(()=>transition(r,p,{type:"buyVoucher"})).toThrow();
  expect(r).toEqual(before);
});
