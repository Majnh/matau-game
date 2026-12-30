import type { VsProfile } from "../../../contracts/vampire-survivors";
import { computeHeroStats, VS_CHARACTER_MAP } from "../data/catalog-characters";
import { VS_STAGE_MAP } from "../data/catalog-stages";
import { clampWalls } from "./stage-events";
import type { PlayerState, VsSimState, VsStepInput } from "./sim-types";
import type { VsWeaponEffectKind } from "../render/types";

export function makePlayer(profile:VsProfile, key:string, id:number, hyper:boolean):PlayerState {
  const hero=VS_CHARACTER_MAP[key] ?? VS_CHARACTER_MAP.antonio!;
  const stats=computeHeroStats(hero.key,1,profile.powerUps,[],hyper);
  const starter={key:hero.startingWeapon as VsWeaponEffectKind,level:1,cooldownTimer:0.1,
    evolved:false,totalDamage:0,acquiredAt:0};
  const p:PlayerState={
    id,charKey:hero.key,spriteKey:hero.spriteKey,palette:hero.palette,stats,
    x:id*40,y:0,vx:0,vy:0,facingX:1,hp:stats.maxHp,maxHp:stats.maxHp,invulnTimer:0,walkPhase:0,
    status:"ALIVE",coffinProgress:0,coffinTicks:0,downs:0,
    weapons:[starter],passives:[],banishedItems:[],shield:0,bloodHp:0,healingPulse:0,catPower:0,
    revivalsUsed:0,rerollsLeft:stats.reroll,skipsLeft:stats.skip,banishesLeft:stats.banish,
  };
  if (key==="pugnala") p.weapons.push({...starter,key:"eight_sparrow"});
  return p;
}

export function nearest(s:VsSimState,x:number,y:number) {
  let target=s.players[0]!,best=Infinity;
  for (const p of s.players) {
    if (p.status==="COFFIN") continue;
    const d=(x-p.x)**2+(y-p.y)**2;
    if (d<best) {target=p;best=d;}
  }
  return target;
}

const idle={dx:0,dy:0};
export function moveParty(s:VsSimState,inputs:VsStepInput|readonly VsStepInput[],dt:number) {
  const stage=VS_STAGE_MAP[s.stageKey]!;
  let x=0,y=0,count=0;
  for (const p of s.players) {
    if (p.status==="COFFIN") continue;
    const {dx,dy}="dx" in inputs ? inputs : inputs[p.id] ?? idle;
    const speed=135*p.stats.moveSpeed / Math.max(1,Math.hypot(dx,dy));
    p.vx=dx*speed;p.vy=dy*speed;
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    if (Math.abs(dx)>0.05) p.facingX=dx>=0?1:-1;
    if (dx*dx+dy*dy>0.01) p.walkPhase+=dt*13;
    if (stage.clampY) p.y=Math.max(-stage.clampY,Math.min(stage.clampY,p.y));
    if (stage.clampX) p.x=Math.max(-stage.clampX,Math.min(stage.clampX,p.x));
    if (s.stageKey==="dairy_plant") clampWalls(p);
    x+=p.x;y+=p.y;count++;
  }
  if (!count) return;
  s.camX=x/count;s.camY=y/count;
  if (s.cameraMode==="tether" && count>1) tether(s);
}

export function tether(s:VsSimState) {
  const w=Math.max(0,s.viewW/2-20),h=Math.max(0,s.viewH/2-20);
  for (const p of s.players) if (p.status==="ALIVE") {
    p.x=Math.max(s.camX-w,Math.min(s.camX+w,p.x));
    p.y=Math.max(s.camY-h,Math.min(s.camY+h,p.y));
  }
}

export function down(s:VsSimState) {
  const p=s.player;
  p.status="COFFIN";
  p.vx=p.vy=p.hp=p.coffinTicks=0;
  p.coffinProgress=Number.EPSILON;
  p.downs++;
  if (s.players.every(v=>v.status==="COFFIN")) s.modal="GAME_OVER";
}
export function revive(s:VsSimState,p:PlayerState) {
  const duration=(15+5*(p.downs-1))*60;
  p.coffinProgress=++p.coffinTicks/duration;
  if (p.coffinTicks<duration) return;
  p.status="ALIVE";
  p.hp=p.maxHp/2;
  p.coffinProgress=p.coffinTicks=0;
  p.invulnTimer=2.5;
  s.revivalWaveTimer=0.6;s.revivalWaveX=p.x;s.revivalWaveY=p.y;
  const pool=s.pools.enemies;
  for (let i=0;i<pool.size;i++) {
    const e=pool.items[pool.ids[i]!]!;
    const dx=e.x-p.x,dy=e.y-p.y,dist=Math.hypot(dx,dy);
    if (dist>180) continue;
    e.knockX=dist?dx/dist*650:650;
    e.knockY=dist?dy/dist*650:0;
  }
  s.events.onRevival?.();
}
