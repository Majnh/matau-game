import {it,expect} from "vitest";
import {gameRegistry} from "./game-registry";
import {Room} from "./room-do";
import {recordResult} from "./table-book";
import type {TableBook} from "../contracts/playing";
import type {SettlementReport} from "../contracts";

function table(){
  const r=new Room("T");
  for (const id of ["a","b","c"]) r.handle(id,{type:"join",guestToken:id,avatarId:id,displayName:id},0,
    {ipHash:id,tokenHash:id});
  r.handle("a",{type:"select",slug:"poker"},0);
  r.handle("a",{type:"settings",patch:{unit:5}},0);
  r.handle("a",{type:"start"},1);
  return r;
}

it("never uses seat wealth to select the deal, board or first dealer",()=>{
  const players=["a","b","c"].map((playerId,seatIndex)=>({seatIndex,playerId,displayName:playerId}));
  for(const g of gameRegistry.values()){
    if(!g.manifest.pointTable) continue;
    const setup=(stacks:Record<string,number>)=>g.setupMatch({
      seed:"6".repeat(64),matchId:"fair",settings:g.getRecommendedSettings(3),players,stacks
    }) as {players:{hand:string[]}[];deck:{pile:string[]};dealer:number};
    const a=setup({a:25,b:10000,c:100}),b=setup({a:10000,b:100,c:25});
    expect(a.players.map(p=>p.hand)).toEqual(b.players.map(p=>p.hand));
    expect(a.dealer).toBe(b.dealer);
    expect(a.deck.pile).toEqual(b.deck.pile);
  }
});
it("records actual all-in losses, allows only the busted seat to borrow, preserves debt across games",()=>{
  const r=table();
  expect(()=>r.handle("a",{type:"closeBook"},2)).toThrow();
  const act=(id:string,turn:number,type:string,amount?:number)=>r.handle(id,{
    type:"action",matchId:r.match!.matchId,action:{turn,type,amount}
  },5+turn);
  const s=r.match!.state as {actor:number};
  const ids=["a","b","c"];
  act(ids[s.actor]!,1,"raise",100);
  act(ids[s.actor]!,2,"call");
  act(ids[s.actor]!,3,"fold");
  expect(r.phase).toBe("SETTLEMENT");
  expect(r.book!.accounts.reduce((n,a)=>n+a.net,0)).toBe(0);
  const original=r.book!;
  // A tied board can split the all-in. Use an exact, balanced second hand for the loan boundary.
  const entries=original.accounts.map((a,i)=>({playerId:a.id,sessionScoreDelta:i===0?-a.balance:i===1?original.accounts[0]!.balance:0}));
  recordResult(original,{gameSlug:"poker",entries} as SettlementReport);
  expect(()=>r.handle("b",{type:"closeBook"},10)).toThrow();
  r.handle("a",{type:"refill"},10);
  expect(original.accounts[0]).toMatchObject({initial:500,borrowed:500,balance:500,net:-500});
  expect(()=>r.handle("a",{type:"refill"},11)).toThrow();
  r.handle("a",{type:"waiting"},12);
  expect(()=>r.handle("a",{type:"settings",patch:{unit:10}},13)).toThrow();
  r.handle("a",{type:"select",slug:"phom"},13);
  expect(r.book).toBeUndefined();
  r.handle("a",{type:"select",slug:"poker"},14);
  expect(r.config.settings.unit).toBe(5);
  r.handle("a",{type:"closeBook"},15);
  expect((r.book as TableBook).closedAt).toBe(15);
  r.handle("a",{type:"start"},16);
  expect(r.book!.rounds).toBe(0);
  expect(r.book!.accounts.every(a=>!a.borrowed&&!a.net)).toBe(true);
});

it("respects the physical seat cap while keeping spectator entry explicit",()=>{
  const room=new Room("PHOM");
  const join=(id:string,spectator=false)=>room.handle(id,{type:"join",guestToken:id,displayName:id,
    avatarId:id,spectator},0,{ipHash:id,tokenHash:id});
  join("a");
  room.handle("a",{type:"select",slug:"phom"},0);
  for(const id of ["b","c","d"])join(id);
  expect(()=>join("e")).toThrow("Full");
  join("e",true);
  expect(room.seats.length).toBe(4);
  expect(room.members.length).toBe(5);
});

it("rate limits reactions per sender without changing turn timing",()=>{
  const r=table(),deadline=r.alarmAt;
  const b=r.seats[1]!.playerId,c=r.seats[2]!.playerId;
  r.handle("a",{type:"react",to:b,icon:"🍅"},2);
  r.handle("a",{type:"react",to:c,icon:"🧱"},3);
  expect(r.reaction).toMatchObject({to:b,icon:"🍅"});
  r.handle("a",{type:"react",to:c,icon:"🧱"},2002);
  expect(r.reaction?.to).toBe(c);
  expect(r.alarmAt).toBe(deadline);
});

it("logs voluntary 50..500 top-ups publicly and requires all players Ready before starting next match",()=>{
  const r=new Room("READY");
  for(const id of ["a","b","c"])r.handle(id,{type:"join",guestToken:id,avatarId:id,displayName:id},0,{ipHash:id,tokenHash:id});
  r.handle("a",{type:"select",slug:"poker"},0);
  r.handle("a",{type:"settings",patch:{buyIn:200,unit:1}},0);
  // B takes an extra +250 right in the waiting room -> recorded in ledger!
  r.handle("b",{type:"refill",amount:250},0);
  expect(r.book!.accounts.find(x=>x.id===r.seats[1]!.playerId)).toMatchObject({initial:200,borrowed:250,balance:450});
  r.handle("a",{type:"start"},1);
  const s=r.match!.state as {actor:number};
  const ids=["a","b","c"];
  r.handle(ids[s.actor]!,{type:"action",matchId:r.match!.matchId,action:{turn:1,type:"fold"}},2);
  r.handle(ids[s.actor]!,{type:"action",matchId:r.match!.matchId,action:{turn:2,type:"fold"}},3);
  expect(r.phase).toBe("SETTLEMENT");
  // Non-host seats start Unready (Gray) after match
  expect(r.seats.map(x=>x.isReady)).toEqual([true,false,false]);
  expect(()=>r.handle("a",{type:"start"},4)).toThrow("Players not ready");
  r.handle("b",{type:"ready",ready:true},4);
  r.handle("c",{type:"ready",ready:true},5);
  r.handle("a",{type:"start"},6);
  expect(r.phase).toBe("IN_MATCH");
});
