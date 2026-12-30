import {it,expect} from "vitest";
import type { VsCoopLobbyState,VsCoopClientPacket } from "../../contracts/vampire-survivors";
import { SnapshotEncoder } from "../../../../frontend/src/solo-vault/vampire-survivors/coop/snapshot";
import { validSnapshot } from "./coop-relay";
import { CoopHost } from "../../../../frontend/src/solo-vault/vampire-survivors/coop/coop-host";
import { CoopGuest } from "../../../../frontend/src/solo-vault/vampire-survivors/coop/coop-guest";
import { checkpoint } from "../../../../frontend/src/solo-vault/vampire-survivors/coop/checkpoint";
import { step } from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-core";
import { spawnPickup } from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-waves";
import { createLobby,join } from "./coop-lobby";
import { newProfile } from "./saves";

function lobby(n:number):VsCoopLobbyState {
  const s=createLobby("ABCDEF");
  for(let i=0;i<n;i++)join(s,"user"+i,"player"+i)!.charKey=["antonio","imelda","pasqualina","gennaro"][i]!;
  s.phase="PLAYING";
  s.seed="seed";
  return s;
}

it.each([2,3,4])("relays %i players at 20Hz and promotes without losing simulated ticks",n=>{
  const l=lobby(n),profile=newProfile();
  let saved="",snapshots=0,checkpoints=0;
  const guests=l.members.slice(1).map(m=>new CoopGuest(l,m.slot,()=>{}));
  const send=(packet:VsCoopClientPacket)=>{
    if(packet.type==="host_checkpoint"){
      saved=packet.rawStateJson;
      checkpoints++;
    }else if(packet.type==="host_snapshot"){
      snapshots++;
      for(const guest of guests)guest.receive(packet);
    }
  };
  const host=new CoopHost(l,profile,0,send);
  for(let tick=0;tick<480;tick++){
    if(tick===320)host.receive({type:"guest_input",slot:1,dx:0,dy:1,seq:3});
    host.frame(1/60,{dx:tick<380?1:0,dy:0});
    for(const guest of guests)guest.frame(1/60);
  }
  expect(snapshots).toBe(160);
  expect(checkpoints).toBe(2);
  expect(JSON.parse(saved).tick).toBe(300);
  const guest=guests[0]!;
  const promoted=guest.promote({type:"promote_host",newHostSlot:1,lastCheckpointJson:saved},profile)!;
  expect(JSON.parse(checkpoint(promoted.state,480))).toEqual(JSON.parse(checkpoint(host.state,480)));
  expect(promoted.state.players[1]!.y).toBeGreaterThan(0);
  for(let i=0;i<90;i++){step(host.state,[]);step(promoted.state,[])}
  expect(JSON.parse(checkpoint(promoted.state,570))).toEqual(JSON.parse(checkpoint(host.state,570)));
});

it("lerps movement, sends only direction changes, removes pickups and plays local hit feedback",()=>{
  const s=lobby(2),out:VsCoopClientPacket[]=[];
  s.cameraMode="free";
  let hits=0;
  const guest=new CoopGuest(s,1,p=>out.push(p),{onHit:()=>hits++});
  const host=new CoopHost(s,newProfile(),0,p=>{if(p.type==="host_snapshot")guest.receive(p)});
  const right={dx:1,dy:0};
  guest.input(right);guest.input(right);guest.input({dx:0,dy:0});
  expect(out).toHaveLength(2);
  host.receive({type:"guest_input",slot:1,seq:0,...right});
  spawnPickup(host.state,"gem_blue",200,0,1);
  host.frame(0.05,right);
  const a=guest.frame(0.05)!;
  const x=a.players[1]!.x;
  expect(a.pickups.filter(p=>p.kind==="gem_blue")).toHaveLength(1);
  const pool=host.state.pools.pickups;
  pool.release(pool.ids[pool.size-1]!);
  host.state.events.onDamage?.(10,20,42,"crit");
  host.frame(0.05,right);
  const b=guest.frame(0.025)!;
  expect(b.players[1]!.x).toBeCloseTo((x+host.state.players[1]!.x)/2);
  expect(b.camX).toBe(b.players[1]!.x);
  expect(b.pickups.some(p=>p.kind==="gem_blue")).toBe(false);
  expect(b.damageCount).toBe(1);
  expect(hits).toBe(1);
});

it("sends actual guest damage and enemy counts only at the end of a match",()=>{
  const l=lobby(2),encoder=new SnapshotEncoder();
  const {state}=new CoopHost(l,newProfile(),0,()=>{});
  expect(encoder.encode(state).players[1]!.result).toBeUndefined();
  state.players[1]!.weapons[0]!.totalDamage=240;
  state.runTime=30;
  state.kills=2;
  state.enemyKills={bat:1,skeleton:1};
  state.modal="GAME_OVER";
  const packet=JSON.parse(JSON.stringify(encoder.encode(state)));
  expect(validSnapshot(packet,2)).toBe(true);
  const guest=packet.players[1].result;
  expect(guest.weapons[0]).toMatchObject({totalDamage:240,dps:8});
  expect(guest.enemyKills).toEqual(state.enemyKills);
  packet.players[1].result.goldEarned++;
  expect(validSnapshot(packet,2)).toBe(false);
});

it("keeps a tethered guest visible on a phone without moving the shared camera",()=>{
  const s=lobby(2);
  s.cameraMode="tether";
  const guest=new CoopGuest(s,1,()=>{});
  const host=new CoopHost(s,newProfile(),0,p=>{if(p.type==="host_snapshot")guest.receive(p)});
  host.state.viewW=1440;
  host.state.players[1]!.x=600;
  host.frame(.05,{dx:0,dy:0});
  const phone=guest.frame(.05,390,844)!;
  expect(phone.players[1]!.x-phone.camX).toBeCloseTo(147);
  expect(guest.frame(0,1440,900)!.camX).toBeCloseTo(host.state.centerX);
});

it("tethers only living teammates and permits independent free cameras",()=>{
  const host=new CoopHost(lobby(2),newProfile(),0,()=>{});
  const s=host.state;
  s.viewW=200;
  s.players[1]!.x=500;
  step(s,[]);
  expect(s.players.every(p=>Math.abs(p.x-s.camX)<=100)).toBe(true);
  s.cameraMode="free";s.players[1]!.x=500;
  step(s,[]);
  expect(s.players[1]!.x).toBe(500);
});
