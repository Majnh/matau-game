import type { VsCoopHostSnapshot,VsCoopLobbyState,VsCoopServerPacket,VsProfile } from "../../../contracts/vampire-survivors";
import type { VsRenderDamageNumber,VsRenderEnemy,VsRenderPickup,VsRenderPlayer,VsRenderProjectile,
  VsRenderState,VsRenderLightSource } from "../render/types";
import { VS_CHARACTER_MAP } from "../data/catalog-characters";
import { VS_STAGE_MAP } from "../data/catalog-stages";
import { Pool } from "../engine/pool";
import type { VsSimEvents,VsStepInput } from "../engine/sim-types";
import { CoopHost,type Send } from "./coop-host";
import { lerp,Track } from "./interpolate";
import { pickups,sprites,weapons } from "./snapshot";
import type { VsCoopChange } from "../../../contracts/vampire-survivors";

export class CoopGuest {
  latest?:VsCoopHostSnapshot;
  private seq=0;
  private last?:VsStepInput;
  private age=0;
  private tick=-1;
  private history:{tick:number;changes:VsCoopChange[]}[]=[];
  private players:VsRenderPlayer[];
  private lights:VsRenderLightSource[]=[];
  private from:{x:number;y:number}[];
  private x=0;
  private y=0;
  private damage=new Pool<VsRenderDamageNumber>(300,()=>({active:false,x:0,y:0,age:0,duration:0.5,value:0,kind:"normal"}));
  private enemies=new Track<VsRenderEnemy>(6,()=>({active:true,x:0,y:0,flashTimer:0,spriteKey:"",radius:14,
    hp:100,maxHp:100,facingX:1}),(v,a,i)=>{
    const flags=a[i+5]!;
    v.spriteKey=sprites[a[i+1]!]??"enemy_bat";v.hp=a[i+4]!;
    v.flashTimer=flags&1?0.1:0;v.isBoss=!!(flags&2);v.isRedDeath=!!(flags&4);
    v.facingX=flags&8?-1:1;v.radius=flags>>4||14;
  });
  private projectiles=new Track<VsRenderProjectile>(6,()=>({active:true,x:0,y:0,kind:"whip",age:0,
    duration:1,angle:0,radius:1,vx:0,vy:0}),(v,a,i)=>{
    v.kind=weapons[a[i+1]!]??"whip";v.angle=a[i+4]!*Math.PI/180;v.radius=a[i+5]!;
    v.vx=(a[i+2]!-v.x)*20;v.vy=(a[i+3]!-v.y)*20;
  });
  private drops=new Track<VsRenderPickup>(4,()=>({active:true,x:0,y:0,kind:"gem_blue"}),
    (v,a,i)=>{v.kind=pickups[a[i+1]!]??"gem_blue"});

  constructor(private lobby:VsCoopLobbyState,readonly slot:number,private send:Send,private events:VsSimEvents={}) {
    this.players=lobby.members.map(m=>{
      const hero=VS_CHARACTER_MAP[m.charKey]!;
      return {id:m.slot,label:m.username,spriteKey:hero.spriteKey,palette:hero.palette,
        hp:0,maxHp:1,facingX:1,coffinProgress:0,x:0,y:0,vx:0,vy:0,walkPhase:0,invulnTimer:0};
    });
    this.from=this.players.map(()=>({x:0,y:0}));
  }

  reset() {
    this.last=undefined;
    this.tick=-1;
  }
  input({dx,dy}:VsStepInput) {
    if(this.last?.dx===dx && this.last.dy===dy)return;
    this.last={dx,dy};
    this.send({type:"input",dx,dy,seq:++this.seq});
  }

  promote(packet:Extract<VsCoopServerPacket,{type:"promote_host"}>,profile:VsProfile,events?:VsSimEvents) {
    if(packet.newHostSlot!==this.slot)return;
    const host=new CoopHost(this.lobby,profile,this.slot,this.send,packet.lastCheckpointJson,events);
    host.catchUp(this.history);
    return host;
  }

  receive({tick,payload:p}:Extract<VsCoopServerPacket,{type:"host_snapshot"}>) {
    if(tick<=this.tick || (this.tick<0 && p.delta))return;
    if(this.history.length && this.history[this.history.length-1]!.tick>=tick)this.history=[];
    this.history.push({tick,changes:p.changes??[]});
    if(this.history.length>110)this.history.shift();
    const prev=this.latest;
    this.tick=tick;
    this.age=0;
    this.x=prev?.camX??p.camX;this.y=prev?.camY??p.camY;
    for(const next of p.players) {
      const v=this.players[next.slot]!,from=this.from[next.slot]!;
      if(!prev){v.x=next.x;v.y=next.y}
      from.x=v.x;from.y=v.y;
      if(v.hp>next.hp)this.events.onHurt?.();
      if(v.coffinProgress && !next.coffinProgress)this.events.onRevival?.();
      v.vx=20*(next.x-v.x);v.vy=20*(next.y-v.y);
      v.hp=next.hp;v.maxHp=next.maxHp;v.facingX=next.facingX;v.coffinProgress=next.coffinProgress;
    }
    this.enemies.update(p.enemies,p.delta);
    this.projectiles.update(p.projectiles,p.delta);
    const fx=p.projectileFx??[];
    for(let i=0;i<fx.length;i+=5){
      const v=this.projectiles.get(fx[i]!);
      if(!v)continue;
      v.age=fx[i+1]!/1000;v.duration=Math.max(1,fx[i+2]!)/1000;
      v.facingX=fx[i+3]!;v.beam=fx[i+4]!;
    }
    this.drops.update(p.pickups,p.delta);
    this.lights.length=0;
    const lights=p.lights??[];
    for(let i=0;i<lights.length;i+=2)this.lights.push({x:lights[i]!,y:lights[i+1]!,active:true,spriteKey:"torch"});
    const hits=p.hits??[];
    for(let i=0;i<hits.length;i+=4) {
      const id=this.damage.acquire();
      if(id<0)break;
      const d=this.damage.items[id]!;
      d.active=true;d.age=0;d.x=hits[i]!;d.y=hits[i+1]!;d.value=hits[i+2]!;
      d.kind=hits[i+3]===1?"crit":hits[i+3]===2?"heal":"normal";
      if(d.kind!=="heal")this.events.onHit?.(d.kind==="crit");
    }
    if(prev && p.teamXp>prev.teamXp)this.events.onGem?.();
    if(prev && p.gold>prev.gold)this.events.onCoin?.();
    if(p.modal!==prev?.modal){
      if(p.modal==="LEVEL_UP")this.events.onLevelUp?.();
      if(p.modal==="CHEST")this.events.onChest?.(p.chestTier??1);
    }
    this.latest=p;
  }

  frame(seconds:number,width=Infinity,height=Infinity):VsRenderState|undefined {
    const p=this.latest;
    if(!p)return;
    this.age+=seconds;
    const t=Math.min(1,this.age*20);
    for(const next of p.players){
      const v=this.players[next.slot]!,from=this.from[next.slot]!;
      v.x=lerp(from.x,next.x,t);v.y=lerp(from.y,next.y,t);
      if(v.vx || v.vy)v.walkPhase+=seconds*13;
    }
    this.enemies.interpolate(t);this.projectiles.interpolate(t);this.drops.interpolate(t);
    if(p.modal==="NONE")for(const projectile of this.projectiles.items)projectile.age+=seconds;
    const pool=this.damage;
    for(let i=pool.size-1;i>=0;i--){
      const id=pool.ids[i]!,d=pool.items[id]!;
      d.age+=seconds;
      if(d.age>=d.duration){d.active=false;pool.release(id)}
    }
    const camera=this.lobby.cameraMode==="free"?this.players[this.slot]:undefined;
    // Keep the local hero visible when a tethered guest has a narrower viewport than the host.
    const local=this.players[this.slot]!;
    const follow=(center:number,pos:number,extent:number)=>{
      const limit=Math.max(0,extent/2-48);
      return Math.max(pos-limit,Math.min(pos+limit,center));
    };
    const [freezeTimer=0,rosaryFlashTimer=0,revivalWaveTimer=0,revivalWaveX,revivalWaveY]=p.effects??[];
    return {
      stageKey:VS_STAGE_MAP[this.lobby.stageKey]!.key,inverse:this.lobby.modifiers.inverse,runTime:p.runTime,
      camX:camera?.x??follow(lerp(this.x,p.camX,t),local.x,width),
      camY:camera?.y??follow(lerp(this.y,p.camY,t),local.y,height),
      freezeTimer,rosaryFlashTimer,revivalWaveTimer,revivalWaveX,revivalWaveY,
      players:this.players,enemies:this.enemies.items,projectiles:this.projectiles.items,pickups:this.drops.items,
      lightSources:this.lights,damageNumbers:pool.items,damageIds:pool.ids,damageCount:pool.size
    };
  }
}
