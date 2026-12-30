import { defaultHeroes,DEFAULT_BASE } from "./catalog-starters";
import type { VsPowerUpKey } from "../../../contracts/vampire-survivors";
import { cooldownMultiplier } from "../engine/stats";

export interface VsHeroStats {
  maxHp: number;
  recovery: number;
  armor: number;
  moveSpeed: number; // multiplier around 1.0
  might: number; // multiplier around 1.0
  speed: number; // projectile speed multiplier around 1.0
  duration: number; // multiplier around 1.0
  area: number; // multiplier around 1.0
  cooldown: number; // reduction 0..0.90 (displayed as -X%)
  amount: number; // flat bonus projectiles
  revival: number; // extra lives
  magnet: number; // multiplier around 1.0
  luck: number; // multiplier around 1.0
  growth: number; // multiplier around 1.0
  greed: number; // multiplier around 1.0
  curse: number; // multiplier around 1.0
  reroll: number;
  skip: number;
  banish: number;
}

export interface VsCharacterDef {
  key: string;
  name: string;
  surname: string;
  spriteKey: string;
  palette?: string;
  startingWeapon: string;
  baseCost: number;
  unlockHint: { vi: string; en: string };
  passiveDesc: { vi: string; en: string };
  base: {
    maxHp: number;
    recovery: number;
    armor: number;
    moveSpeed: number;
    might: number;
    speed: number;
    duration: number;
    area: number;
    cooldown: number;
    amount: number;
    revival: number;
    magnet: number;
    luck: number;
    growth: number;
    greed: number;
    curse: number;
  };
  applyLevelBonus?: (stats: VsHeroStats, level: number) => void;
}


function hero(key:string, name:string, startingWeapon:string, baseCost:number, sprite:string,
  vi:string, en:string, passiveVi:string, passiveEn:string, base:Partial<VsCharacterDef["base"]>={},
  applyLevelBonus?:VsCharacterDef["applyLevelBonus"]):VsCharacterDef {
  return {key,name,surname:"",startingWeapon,baseCost,spriteKey:sprite==="reaper"?"enemy_reaper":"hero_"+sprite,
    unlockHint:{vi,en},passiveDesc:{vi:passiveVi,en:passiveEn},base:{...DEFAULT_BASE,...base},applyLevelBonus};
}
function amountHero(key:string,name:string,weapon:string,sprite:string,target:string,stage=false) {
  return hero(key,name,weapon,500,sprite,stage?"Hạ 3.000 quái ở "+target:"Hạ 3.000 "+target,stage?"Defeat 3,000 enemies in "+target:"Defeat 3,000 "+target,
    "+1 đạn mỗi 20 cấp, tối đa +3","+1 projectile every 20 levels, up to +3",{},
    (s,l)=>{s.amount+=Math.min(3,Math.floor(l/20))});
}
export const VS_CHARACTERS: readonly VsCharacterDef[] = [
  ...defaultHeroes,
  hero("lama","Lama","axe",500,"lama","Sống 20 phút với ít nhất 10% Lời nguyền","Survive 20 min with at least 10% Curse",
    "+5% sức mạnh, tốc chạy và lời nguyền mỗi 10 cấp đến cấp 40","+5% Might, MoveSpeed and Curse every 10 levels until 40",
    {maxHp:110,might:1.1,moveSpeed:1.1,curse:1.1},(s,l)=>{const b=.05*Math.min(4,Math.floor(l/10));s.might+=b;s.moveSpeed+=b;s.curse+=b}),
  hero("clerici","Suor Clerici","santa_water",500,"clerici","Hồi tổng cộng 1.000 HP","Recover 1,000 HP overall",
    "+400% diện tích, giảm dần đến cấp 5","+400% Area fading by level 5",{maxHp:150,recovery:.5},(s,l)=>{s.area+=Math.max(0,5-l)}),
  hero("dommario","Dommario","king_bible",500,"dommario","Kiếm 5.000 vàng trong một ván","Earn 5,000 gold in one run",
    "+40% thời lượng và tốc đạn, −40% tốc chạy","+40% Duration and Speed, −40% MoveSpeed",{duration:1.4,speed:1.4,moveSpeed:.6}),
  hero("christine","Christine","pentagram",500,"christine","Pentagram cấp 7","Level 7 Pentagram",
    "Khởi đầu cấp 2, giảm 25% hồi chiêu","Starts at level 2 with 25% cooldown reduction",{maxHp:50,moveSpeed:1.3,might:.65,cooldown:.25}),
  hero("pugnala","Pugnala","phiera",1000,"pugnala","Mở quan tài Mad Forest","Open the Mad Forest coffin",
    "Song súng, +1% sức mạnh mỗi cấp","Dual guns, +1% Might per level",{moveSpeed:1.2},(s,l)=>{s.might+=.01*l}),
  hero("giovanna","Giovanna","gatti_amari",1000,"giovanna","Mở quan tài Inlaid Library","Open the Inlaid Library coffin",
    "+1% tốc đạn mỗi cấp","+1% Speed per level",{moveSpeed:1.2},(s,l)=>{s.speed+=.01*l}),
  hero("poppea","Poppea","song_of_mana",1000,"poppea","Mở quan tài Dairy Plant","Open the Dairy Plant coffin",
    "+1% thời lượng mỗi cấp","+1% Duration per level",{moveSpeed:1.2,duration:1.1},(s,l)=>{s.duration+=.01*l}),
  hero("concetta","Concetta","shadow_pinion",1000,"concetta","Mở quan tài Gallo Tower","Open the Gallo Tower coffin",
    "+1% diện tích mỗi cấp","+1% Area per level",{moveSpeed:1.2,curse:1.1},(s,l)=>{s.area+=.01*l}),
  amountHero("mortaccio","Mortaccio","bone","mortaccio","Skeleton"),
  amountHero("cavallo","Yatta Cavallo","cherry_bomb","cavallo","Lion / Mummy"),
  amountHero("ramba","Bianca Ramba","carrello","ramba","Dairy Plant",true),
  amountHero("osole","O'Sole Meeo","celestial_dusting","osole","Gallo Tower",true),
  hero("zi_assunta","Zi'Assunta","vento_sacro",5000,"zi_assunta","Mở quan tài Cappella Magna","Open the Cappella Magna coffin",
    "+0,5% sức mạnh, tốc đạn, thời lượng và diện tích mỗi cấp","+0.5% Might, Speed, Duration and Area per level",{},
    (s,l)=>{s.might+=.005*l;s.speed+=.005*l;s.duration+=.005*l;s.area+=.005*l}),
  hero("sigma","Queen Sigma","victory_sword",0,"sigma","Sưu tầm đủ đồ ngoài trang bị của Sigma","Collect all items except Sigma's gear",
    "+1% sức mạnh và tăng trưởng mỗi cấp","+1% Might and Growth per level",{maxHp:333,recovery:3,armor:3,moveSpeed:1.5,might:1.5,cooldown:.25,amount:1,revival:1},
    (s,l)=>{s.might+=.01*l;s.growth+=.01*l}),
  hero("red_death","Mask of the Red Death","death_spiral",666,"reaper","Hạ Red Death từ phút 30","Defeat Red Death at 30 minutes",
    "Tốc chạy gấp đôi, +20% sức mạnh","Double MoveSpeed, +20% Might",{maxHp:255,moveSpeed:2,might:1.2}),
];

export const VS_CHARACTER_MAP: Record<string, VsCharacterDef> = Object.fromEntries(
  VS_CHARACTERS.map((c) => [c.key, c]),
);

export function characterPrice(baseCost: number, ownedPurchasedCount: number): number {
  return Math.floor(baseCost * (1 + Math.max(0, ownedPurchasedCount) * 0.1));
}

export function computeHeroStats(
  charKey: string,
  level: number,
  powerUps: Record<VsPowerUpKey, number>,
  passives: ReadonlyArray<{ key: string; level: number }> = [],
  stageHyper = false,
): VsHeroStats {
  const def = VS_CHARACTER_MAP[charKey] ?? VS_CHARACTERS[0]!;
  const p = powerUps;
  const stats: VsHeroStats = {
    maxHp: Math.round(def.base.maxHp * (1 + (p.maxHp ?? 0) * 0.1)),
    recovery: def.base.recovery + (p.recovery ?? 0) * 0.1,
    armor: def.base.armor + (p.armor ?? 0),
    moveSpeed: def.base.moveSpeed + (p.moveSpeed ?? 0) * 0.05 + (stageHyper ? 0.5 : 0),
    might: def.base.might + (p.might ?? 0) * 0.05,
    speed: def.base.speed + (p.speed ?? 0) * 0.1,
    duration: def.base.duration + (p.duration ?? 0) * 0.15,
    area: def.base.area + (p.area ?? 0) * 0.05,
    cooldown: def.base.cooldown + (p.cooldown ?? 0) * 0.025,
    amount: def.base.amount + (p.amount ?? 0),
    revival: def.base.revival + (p.revival ?? 0),
    magnet: def.base.magnet + (p.magnet ?? 0) * 0.25,
    luck: def.base.luck + (p.luck ?? 0) * 0.1,
    growth: def.base.growth + (p.growth ?? 0) * 0.03,
    greed: def.base.greed + (p.greed ?? 0) * 0.1 + (stageHyper ? 0.5 : 0),
    curse: def.base.curse + (p.curse ?? 0) * 0.1,
    reroll: p.reroll ?? 0,
    skip: p.skip ?? 0,
    banish: p.banish ?? 0,
  };

  def.applyLevelBonus?.(stats, level);

  let hpMult = 1;
  for (const item of passives) {
    const lv = item.level;
    switch (item.key) {
      case "spinach": stats.might += 0.1 * lv; break;
      case "armor": stats.armor += lv; break;
      case "hollow_heart": hpMult += 0.2 * lv; break;
      case "pummarola": stats.recovery += 0.2 * lv; break;
      case "empty_tome": stats.cooldown += 0.08 * lv; break;
      case "candelabrador": stats.area += 0.1 * lv; break;
      case "bracer": stats.speed += 0.1 * lv; break;
      case "spellbinder": stats.duration += 0.1 * lv; break;
      case "duplicator": stats.amount += lv; break;
      case "wings": stats.moveSpeed += 0.1 * lv; break;
      case "attractorb": stats.magnet += lv > 0 ? 0.5 + (lv - 1) * 0.33 : 0; break;
      case "clover": stats.luck += 0.1 * lv; break;
      case "crown": stats.growth += 0.08 * lv; break;
      case "stone_mask": stats.greed += 0.1 * lv; break;
      case "skull_omaniac": stats.curse += 0.1 * lv; break;
      case "tiragisu": stats.revival += lv; break;
      case "silver_ring": stats.duration+=.05*(lv-1);stats.area+=.05*(lv-1);break;
      case "metaglio_l": hpMult+=.05*(lv-1);stats.recovery+=.1*(lv-1);break;
      case "metaglio_r": case "gold_ring": stats.curse+=.05*(lv-1);break;
      case "torronas_box": {
        const b=.04*Math.min(lv,8);
        stats.might+=b;stats.speed+=b;stats.duration+=b;stats.area+=b;
        if(lv===9)stats.curse++;
        break;
      }
      default: break;
    }
  }
  stats.maxHp = Math.max(10, Math.round(stats.maxHp * hpMult));
  stats.cooldown = Math.min(0.9, Math.max(0, 1 - cooldownMultiplier(stats.cooldown)));
  return stats;
}
