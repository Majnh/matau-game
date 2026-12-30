import {pick} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/picker";
import {createSoloSim,stepSoloSim,createPartySim,step} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-core";
import {stepProgress,stepProjectiles,stepCollisions} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-collide";
import {condenseRedGems,spawnPickup,stepWaves} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-waves";
import {recomputeStats,rollTreasureChest,applyLevelUpOption,buildLevelUpChoices} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-progression";
import {stepWeaponsFire} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/sim-weapons";
import {spawnProj} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/weapons-core";
import {VS_WEAPONS} from "../../../../frontend/src/solo-vault/vampire-survivors/data/catalog-weapons";
import type {VsWeaponEffectKind} from "../../../../frontend/src/solo-vault/vampire-survivors/render/types";
import {it,expect} from "vitest";
import {createRng} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/rng";
import {createStep} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/step";
import {SpatialGrid} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/spatial-grid";
import {createPools} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/pool";
import {cooldownMultiplier,evolutionEligible,xpRequired} from "../../../../frontend/src/solo-vault/vampire-survivors/engine/stats";
import {applyCommand,newProfile} from "./saves";
import {powerUps} from "./catalog-powerups";

it("xp_walls_l20_l40",()=>{
  expect([1,19,20,21,39,40,41].map(xpRequired)).toEqual([5,185,795,267,501,2914,648]);
  expect([599,600].map(evolutionEligible)).toEqual([false,true]);
  expect(cooldownMultiplier(0.98)).toBe(0.1);
});
it("replays 60 seconds with independent cosmetic draws and frozen UI",()=>{
  const tape:number[]=[],a=createRng(42,tape),b=createRng(42);
  const state={modal:"PAUSE",ticks:0,runTime:0,modifiers:{hurry:false}};
  let order="";
  const step=createStep({
    ui:()=>{order+="0"},waves:()=>{order+="1";a.gameplayRng()},move:()=>{order+="2"},
    status:()=>{order+="3"},fire:()=>{order+="4"},projectiles:()=>{order+="5"},
    steer:()=>{order+="6"},collide:()=>{order+="7"},progress:()=>{order+="8"}
  });
  step(state,null);
  expect(state.ticks).toBe(0);
  state.modal="NONE";
  for(let i=0;i<3600;i++){a.cosmeticRng();step(state,null)}
  expect(state.runTime).toBe(60);
  expect(order).toBe("0"+"12345678".repeat(3600));
  expect(tape).toEqual(Array.from({length:3600},()=>b.gameplayRng()));
  expect(tape[0]).toBe(0.6011037519201636);
});
it("reuses slots and handles negative cell boundaries",()=>{
  const factory=()=>({x:0});
  const pools=createPools(factory,factory,factory,factory);
  expect(Object.values(pools).map(p=>p.items.length)).toEqual([1500,800,1200,300]);
  const pool=pools.enemies,id=pool.acquire();
  pool.acquire();
  expect(pool.release(id)).toBe(true);
  expect(pool.release(id)).toBe(false);
  expect(pool.acquire()).toBe(id);
  const grid=new SpatialGrid(),out:number[]=[];
  grid.insert(1,-96,0);grid.insert(2,0,-1);grid.insert(3,1,0);
  grid.queryRect(-96,-1,0,0,out);
  expect(out.sort()).toEqual([1,2]);
  grid.clear();
  expect(grid.queryRect(-96,-1,0,0,out)).toBe(0);
  expect(out).toEqual([]);
});
it("refunds actual spending and clears seals",()=>{
  const p=newProfile();
  expect(Object.keys(powerUps)).toHaveLength(20);
  p.gold=20000;
  p.collection.push("item");
  for(const key of ["might","might","seal"] as const)applyCommand(p,{type:"buyPowerUp",key});
  expect(p.powerUpSpentGold).toBe(12640);
  applyCommand(p,{type:"toggleSeal",itemKey:"item"});
  expect(p.sealedItems).toEqual(["item"]);
  applyCommand(p,{type:"refundPowerUps"});
  applyCommand(p,{type:"refundPowerUps"});
  expect(p).toEqual({...newProfile(),collection:["item"],gold:20000});
});

const mods={hyper:false,hurry:false,arcanas:false,inverse:false,endless:false,limitBreak:false};
function solo(){
  const seed=[..."VS-GOLD-01"].reduce((n,c)=>(n*31+c.charCodeAt(0))|0,0);
  return createSoloSim(newProfile(),"antonio","mad_forest",mods,seed);
}
function max(key:VsWeaponEffectKind){
  return {key,level:VS_WEAPONS[key]!.levels.length,cooldownTimer:0,totalDamage:0,evolved:false,acquiredAt:0};
}
it("antonio_mad_forest_60s",()=>{
  function replay(){
    const s=solo();
    for(let i=0;i<3600;i++)stepSoloSim(s,{dx:1,dy:0});
    return [s.runTime,s.player.x,s.player.y,s.pools.enemies.size,s.kills,s.xp,s.player.hp];
  }
  const values=replay();
  expect(values).toEqual(replay());
  expect(values.every(Number.isFinite)).toBe(true);
  expect(values).toEqual([60,8100,0,41,5,4,104]);
});
it("powerup_price_and_refund",()=>{
  const prices=[["might","armor","speed","area","luck"],["luck","area","speed","armor","might"]] as const;
  const spent=prices.map(order=>{
    const p=newProfile();p.gold=100000;
    let cost=0;
    for(const [i,key] of order.entries()){
      applyCommand(p,{type:"buyPowerUp",key});
      cost+=Math.floor(powerUps[key].baseCost*(1+i/10));
    }
    expect(p.gold).toBe(100000-cost);
    applyCommand(p,{type:"refundPowerUps"});
    expect(p.gold).toBe(100000);
    return cost;
  });
  expect(spent[0]).not.toEqual(spent[1]);
});
it("cooldown_hard_cap_90",()=>{
  const s=solo();s.charKey="arca";s.level=40;s.arcanas=[20];s.powerUps.cooldown=2;
  s.passives=[{key:"empty_tome",level:5}];recomputeStats(s);
  s.weapons[0]!.cooldownTimer=0;stepWeaponsFire(s,1/60);
  expect(s.weapons[0]!.cooldownTimer).toBeCloseTo(VS_WEAPONS.whip!.levels[0]!.cooldown*.1);
});
it("evolution_time_gate",()=>{
  const s=solo();s.weapons=[max("whip")];s.passives=[{key:"hollow_heart",level:1}];
  s.runTime=599;rollTreasureChest(s);expect(s.weapons[0]!.key).toBe("whip");
  s.runTime=600;rollTreasureChest(s);expect(s.weapons[0]!.key).toBe("bloody_tear");
});
it("union_frees_slot",()=>{
  const s=solo();s.runTime=600;s.weapons=[max("peachone"),max("ebony_wings"),max("knife")];
  rollTreasureChest(s);expect(s.weapons.map(w=>w.key)).toEqual(["vandalier","knife"]);
});
it("penta_chest_luck_roll",()=>{
  const s=solo();s.gameplayRng=()=>.15;
  rollTreasureChest(s);expect(s.pendingChest?.tier).toBe(1);
  s.stats.luck=2;rollTreasureChest(s);
  expect(s.pendingChest).toMatchObject({tier:3,items:[expect.anything(),expect.anything(),expect.anything()]});
  s.stats.luck=16;rollTreasureChest(s);expect(s.pendingChest?.items).toHaveLength(5);
});
it("red_gem_condensing_250",()=>{
  const s=solo();
  for(let i=0;i<320;i++)spawnPickup(s,"gem_blue",1800+i,0,2);
  condenseRedGems(s);
  const gems=s.pools.pickups.items.filter(p=>p.active&&p.kind.startsWith("gem"));
  expect(gems).toHaveLength(1);
  expect(gems[0]).toMatchObject({kind:"gem_red",xpValue:640});
});
it("runetracer_camera_bounce",()=>{
  const s=solo();s.camX=300;s.camY=-450;s.viewW=400;s.viewH=200;
  const p=spawnProj(s,max("runetracer"))!;p.bounces=true;
  for(const sign of [-1,1]){
    p.x=s.camX+199*sign;p.y=s.camY+99*sign;p.vx=p.vy=sign*60;
    stepProjectiles(s,1/60);
    expect([p.x,p.y,p.vx,p.vy]).toEqual([300+200*sign,-450+100*sign,-60*sign,-60*sign]);
    stepProjectiles(s,1/60);expect(p.vx).toBe(-60*sign);
  }
});
it("rosary_zero_xp_and_red_death_30m",()=>{
  const s=solo();stepWaves(s,1);
  const e=s.pools.enemies.items[0]!;e.x=e.y=10;
  spawnPickup(s,"pickup_rosary",0,0);stepProgress(s,1/60);
  expect(s.kills).toBe(1);expect(s.pools.pickups.items.some(p=>p.active&&p.xpValue)).toBe(false);
  s.level=22;s.runTime=1800;stepWaves(s,1/60);
  const death=s.pools.enemies.items.find(e=>e.active&&e.isRedDeath)!;
  expect(death.hp).toBe(655350*22);
  death.x=death.y=0;s.grid.insert(death.id,0,0);
  s.weapons=[max("infinite_corridor"),max("crimson_shroud")];
  for(let i=0;i<12;i++){s.weapons[0]!.cooldownTimer=0;stepWeaponsFire(s,1/60)}
  expect(death.hp).toBe(death.maxHp/2);
  s.shield=0;
  const pool=s.pools.projectiles;
  while(pool.size)pool.release(pool.ids[0]!);
  stepCollisions(s);expect(s.player.hp).toBe(s.player.maxHp-10);
});

const heroes=["antonio","imelda","pasqualina","gennaro"];
const party=(n=4)=>createPartySim(newProfile(),heroes.slice(0,n),"mad_forest",mods,42);

it("coop_slot_caps_and_turns",()=>{
  for(const [i,cap] of [6,4,3,2].entries()){
    const s=party(i+1);
    expect(s.maxSlots).toBe(cap);
    for(const key of ["axe","knife","cross","garlic","magic_wand","king_bible"])
      applyLevelUpOption(s,{kind:"weapon",key,nextLevel:1,isNew:true});
    expect(s.weapons).toHaveLength(cap);
    for(const key of ["spinach","empty_tome","wings","armor","pummarola","hollow_heart","duplicator"])
      applyLevelUpOption(s,{kind:"passive",key,nextLevel:1,isNew:true});
    expect(s.passives).toHaveLength(cap);
    expect(buildLevelUpChoices(s).every(c=>!c.isNew)).toBe(true);
  }
  const s=party();
  for(let slot=0;slot<4;slot++){
    spawnPickup(s,"gem_blue",s.players[3]!.x,0,s.nextXp);
    step(s,[]);
    expect([s.level,s.modal,s.activePickerSlot]).toEqual([slot+2,"LEVEL_UP",slot]);
    expect(pick(s,(slot+1)%4,0)).toBe(false);
    if(slot!==3)expect(pick(s,slot,0)).toBe(true);
  }
  const ticks=s.ticks;
  for(let i=0;i<1199;i++)step(s,[]);
  expect(s.modal).toBe("LEVEL_UP");
  step(s,[]);
  expect(s.modal).toBe("NONE");
  expect(s.ticks).toBe(ticks);
});

it("coop_coffin_revive_and_amulet",()=>{
  const s=party(),p=s.players[1]!;
  stepWaves(s,1);
  const enemy=s.pools.enemies.items[0]!;
  const knockOut=()=>{
    enemy.x=p.x;enemy.y=p.y;enemy.damage=10000;enemy.speed=0;enemy.hp=1e8;
    s.grid.clear();s.grid.insert(enemy.id,enemy.x,enemy.y);
    p.invulnTimer=0;stepCollisions(s);
    expect(p.status).toBe("COFFIN");
    expect(s.modal).toBe("NONE");
  };
  s.spawnTimer=100;
  knockOut();
  for(let i=0;i<899;i++)step(s,[]);
  expect(p.status).toBe("COFFIN");
  enemy.x=p.x;enemy.y=p.y;
  step(s,[]);
  expect([p.status,p.hp,p.invulnTimer,p.coffinProgress]).toEqual(["ALIVE",p.maxHp/2,2.5,0]);
  expect(Math.hypot(enemy.knockX,enemy.knockY)).toBeGreaterThan(0);
  spawnPickup(s,"pickup_amulet",p.x,p.y);
  step(s,[]);
  expect(s.players.map(v=>v.weapons[0]!.level)).toEqual([2,2,2,2]);
  s.gameplayRng=()=>0.99999;
  const amulet=buildLevelUpChoices(s).find(c=>c.kind==="amulet")!;
  applyLevelUpOption(s,amulet);
  s.gameplayRng=()=>0.2;
  rollTreasureChest(s);
  expect(s.pendingChest?.items[0]?.kind).toBe("amulet");
  expect(s.players.map(v=>v.weapons[0]!.level)).toEqual([4,4,4,4]);
  s.modal="NONE";s.pendingChest=null;
  knockOut();
  for(let i=0;i<1199;i++)step(s,[]);
  expect(p.status).toBe("COFFIN");
  step(s,[]);expect(p.hp).toBe(p.maxHp/2);
  for(const player of s.players){player.x=p.x;player.y=p.y;player.invulnTimer=0}
  enemy.x=p.x;enemy.y=p.y;s.grid.clear();s.grid.insert(enemy.id,enemy.x,enemy.y);
  stepCollisions(s);
  expect(s.modal).toBe("GAME_OVER");
  expect(s.players.every(v=>v.status==="COFFIN")).toBe(true);
});

it("stress_1000_enemies_60fps",()=>{
  const p=newProfile();
  const s=createSoloSim(p,"antonio","mad_forest",{hyper:true,hurry:true,arcanas:false,inverse:false,endless:false,limitBreak:false},777);
  for(const key of ["magic_wand","knife","axe","cross","king_bible"])
    applyLevelUpOption(s,{kind:"weapon",key,nextLevel:1,isNew:true});
  for(let i=0;i<1000;i++){
    const id=s.pools.enemies.acquire();
    if(id<0)break;
    const e=s.pools.enemies.items[id]!;
    const a=(i/1000)*Math.PI*2,r=140+(i%10)*28;
    e.active=true;e.id=id;e.kind="bat";e.spriteKey="enemy_bat";
    e.x=Math.cos(a)*r;e.y=Math.sin(a)*r;e.knockX=0;e.knockY=0;
    e.hp=40;e.maxHp=40;e.speed=75;e.damage=1;e.xpValue=2;e.radius=13;
    e.isBoss=false;e.isRedDeath=false;e.flashTimer=0;e.hitCd=0;e.facingX=1;
  }
  expect(s.pools.enemies.size).toBe(1000);
  const t0=performance.now();
  for(let tick=0;tick<180;tick++){
    if(s.modal==="LEVEL_UP"){applyLevelUpOption(s,s.levelUpChoices[0]!);s.modal="NONE"}
    stepSoloSim(s,{dx:Math.cos(tick*0.05),dy:Math.sin(tick*0.05)},1/60);
  }
  const msPerTick=(performance.now()-t0)/180;
  expect(Number.isFinite(s.player.x)&&Number.isFinite(s.player.y)).toBe(true);
  expect(s.kills).toBeGreaterThan(0);
  expect(msPerTick).toBeLessThan(16.67);
});
