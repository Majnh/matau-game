import { buildRunSummary } from "../engine/sim-progression";
import { inFlight } from "../engine/flight";
import { VS_STAGES } from "../data/catalog-stages";
import { VS_WEAPONS } from "../data/catalog-weapons";
import type { VsSimState } from "../engine/sim-types";
import type { VsCoopHostSnapshot } from "../../../contracts/vampire-survivors";
import type { VsPickupKind, VsWeaponEffectKind } from "../render/types";

export const sprites=[...new Set(["enemy_knight",...VS_STAGES.flatMap(stage=>
  [...stage.waves,...stage.bosses].map(e=>e.spriteKey))])];
export const weapons=Object.keys(VS_WEAPONS) as VsWeaponEffectKind[];
export const pickups:VsPickupKind[]=["gem_blue","gem_green","gem_red","coin_gold","chest","coffin",
  "pickup_chicken","pickup_vacuum","pickup_rosary","pickup_clock","pickup_amulet","floor_item"];
const round=Math.round;

class Changes {
  private previous=new Map<number,number[]>();
  constructor(private width:number) {}
  encode(values:number[],delta:boolean) {
    const next=new Map<number,number[]>(),out:number[]=[];
    for(let i=0;i<values.length;i+=this.width) {
      const id=values[i]!,prior=this.previous.get(id);
      if(delta && prior && prior.every((v,j)=>v===values[i+j])) next.set(id,prior);
      else {
        const row=values.slice(i,i+this.width);
        next.set(id,row);
        if(delta)out.push(...row);
      }
    }
    if(delta)for(const id of this.previous.keys())if(!next.has(id)){
      out.push(id,-1,0,0);
      if(this.width===6)out.push(0,0);
    }
    this.previous=next;
    return delta?out:values;
  }
}

function visible(s:VsSimState,x:number,y:number,margin=120) {
  const w=s.viewW/2+margin,h=s.viewH/2+margin;
  if(s.cameraMode==="tether")return Math.abs(x-s.camX)<w && Math.abs(y-s.camY)<h;
  for(const p of s.players)if(Math.abs(x-p.x)<w && Math.abs(y-p.y)<h)return true;
  return false;
}

export class SnapshotEncoder {
  private ages=new Map<number,number>();
  private enemies=new Changes(6);
  private projectiles=new Changes(6);
  private drops=new Changes(4);
  private frames=0;

  encode(s:VsSimState,hits:number[]=[]):VsCoopHostSnapshot {
    const delta=this.frames++%20!==0;
    const enemies:number[]=[], projectiles:number[]=[], drops:number[]=[],lights:number[]=[];
    const projectileFx:number[]=[],ages=new Map<number,number>();
    const {enemies:e,projectiles:p,pickups:d}=s.pools;
    for(let i=0;i<e.size;i++) {
      const v=e.items[e.ids[i]!]!;
      if(!visible(s,v.x,v.y))continue;
      const flags=(v.flashTimer>0?1:0)|(v.isBoss?2:0)|(v.isRedDeath?4:0)|(v.facingX<0?8:0)|(round(v.radius)<<4);
      enemies.push(v.id,Math.max(0,sprites.indexOf(v.spriteKey)),round(v.x),round(v.y),round(v.hp/v.maxHp*100),flags);
    }
    for(let i=0;i<p.size;i++) {
      const v=p.items[p.ids[i]!]!;
      if((v.age<0 && !inFlight(v)) || !visible(s,v.x,v.y,120+v.radius))continue;
      projectiles.push(v.id,weapons.indexOf(v.kind),round(v.x),round(v.y),round(v.angle*180/Math.PI),round(v.radius));
      const previous=this.ages.get(v.id);
      if(!delta || previous===undefined || v.age<previous || (v.age<=0.05 && s.modal==="NONE"))
        projectileFx.push(v.id,round(v.age*1000),round(v.duration*1000),v.facingX??1,round(v.beam??0));
      ages.set(v.id,v.age);
    }
    this.ages=ages;
    for(let i=0;i<d.size;i++) {
      const v=d.items[d.ids[i]!]!;
      if(visible(s,v.x,v.y))drops.push(v.id,pickups.indexOf(v.kind),round(v.x),round(v.y));
    }
    for(const v of s.lightSources)if(v.active)lights.push(round(v.x),round(v.y));
    return {
      delta,hits,lights,projectileFx,effects:[s.freezeTimer,s.rosaryFlashTimer,s.revivalWaveTimer,s.revivalWaveX,s.revivalWaveY],
      runTime:s.runTime,teamLevel:s.level,teamXp:s.xp,nextXp:s.nextXp,gold:s.gold,kills:s.kills,
      camX:s.centerX,camY:s.centerY,modal:s.modal,activePickerSlot:s.activePickerSlot,arcanas:s.arcanas.slice(),
      pickerTimeoutSec:s.modal==="NONE"?0:Math.max(0,20-s.pickerTicks/60),
      chestTier:s.pendingChest?.tier,
      modalChoices:s.pendingChest?s.pendingChest.items.map(({kind,key,newLevel})=>({kind,key,nextLevel:newLevel})):
        s.levelUpChoices.map(({kind,key,nextLevel})=>({kind,key,nextLevel})),
      players:s.players.map(v=>({
        result:s.modal==="GAME_OVER" || s.modal==="VICTORY" ? buildRunSummary(s,s.modal==="VICTORY",v) : undefined,
        slot:v.id,x:v.x,y:v.y,facingX:v.facingX,hp:v.hp,maxHp:v.maxHp,
        coffinProgress:v.coffinProgress,weapons:v.weapons.map(w=>[w.key,w.level]),passives:v.passives.map(w=>[w.key,w.level])})),
      enemies:this.enemies.encode(enemies,delta), projectiles:this.projectiles.encode(projectiles,delta),
      pickups:this.drops.encode(drops,delta)
    };
  }
}
