import type { VsSimState } from "../engine/sim-types";
import { createRng } from "../engine/rng";

const transient=new Set(["pools","player","grid","queryBuf","events"]);
function fields(s:VsSimState) {
  return Object.keys(s).filter(k=>!transient.has(k) && !Object.getOwnPropertyDescriptor(s,k)?.get &&
    typeof s[k as keyof VsSimState]!=="function");
}

export function checkpoint(s:VsSimState,tick:number) {
  const {enemies,projectiles,pickups}=s.pools;
  const state=Object.fromEntries(fields(s).map(k=>[k,s[k as keyof VsSimState]]));
  return JSON.stringify({tick,state,rng:s.rngState(),owner:s.player.id,
    enemies:enemies.save(),projectiles:projectiles.save(),pickups:pickups.save()});
}

// Restore into a fresh simulation so methods, typed buffers and local event handlers stay local.
export function restore(s:VsSimState,raw:string):number {
  const data=JSON.parse(raw);
  if(!Number.isSafeInteger(data.tick) || data.tick<0 || data.state.players.length!==s.players.length ||
    data.state.stageKey!==s.stageKey || !data.state.players[data.owner]) throw Error("Invalid checkpoint");
  for(const k of fields(s)) if(Object.hasOwn(data.state,k)) Reflect.set(s,k,data.state[k]);
  s.player=s.players[data.owner]!;
  Object.assign(s,createRng(data.rng[0],undefined,data.rng[1]));
  s.pools.enemies.restore(data.enemies);
  s.pools.projectiles.restore(data.projectiles);
  for(const item of s.pools.pickups.items)item.active=false;
  s.pools.pickups.restore(data.pickups);
  return data.tick;
}
