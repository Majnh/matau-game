import { VS_PASSIVE_KEYS } from "./catalog-weapons";
import type { VsStageKey } from "../render/types";

export interface VsWaveDef {
  fromSec: number;
  interval: number;
  maxEnemies: number;
  enemyKind: string;
  spriteKey: string;
  hp: number;
  speed: number;
  damage: number;
  xpValue: number;
  radius: number;
}

export interface VsBossEvent {
  atSec: number;
  enemyKind: string;
  spriteKey: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  isRedDeath?: boolean;
}

export interface VsFloorItemSpawn {
  itemKey: string;
  x: number;
  y: number;
}

export interface VsStageDef {
  key: VsStageKey;
  name: { vi: string; en: string };
  subtitle: { vi: string; en: string };
  timeLimitSec: number;
  unlockHint: { vi: string; en: string };
  goldBonus: string;
  luckBonus: string;
  speedBonus: string;
  floorItems: readonly VsFloorItemSpawn[];
  coffinPos?: { x: number; y: number; heroName: string };
  clampY?: number;
  clampX?: number;
  waves: readonly VsWaveDef[];
  bosses: readonly VsBossEvent[];
}

export const MAD_FOREST_WAVES: readonly VsWaveDef[] = [
  { fromSec: 0, interval: 0.72, maxEnemies: 45, enemyKind: "bat", spriteKey: "enemy_bat", hp: 10, speed: 68, damage: 5, xpValue: 1, radius: 13 },
  { fromSec: 60, interval: 0.56, maxEnemies: 75, enemyKind: "zombie", spriteKey: "enemy_zombie", hp: 20, speed: 56, damage: 7, xpValue: 2, radius: 14 },
  { fromSec: 180, interval: 0.45, maxEnemies: 110, enemyKind: "skeleton", spriteKey: "enemy_skeleton", hp: 34, speed: 74, damage: 9, xpValue: 2, radius: 14 },
  { fromSec: 300, interval: 0.36, maxEnemies: 150, enemyKind: "ghost", spriteKey: "enemy_ghost", hp: 46, speed: 84, damage: 11, xpValue: 4, radius: 14 },
  { fromSec: 480, interval: 0.3, maxEnemies: 190, enemyKind: "bat_red", spriteKey: "enemy_bat_red", hp: 62, speed: 105, damage: 13, xpValue: 5, radius: 14 },
  { fromSec: 600, interval: 0.25, maxEnemies: 240, enemyKind: "werewolf", spriteKey: "enemy_werewolf", hp: 96, speed: 95, damage: 16, xpValue: 10, radius: 16 },
  { fromSec: 900, interval: 0.22, maxEnemies: 290, enemyKind: "plant", spriteKey: "enemy_plant", hp: 140, speed: 78, damage: 18, xpValue: 10, radius: 16 },
  { fromSec: 1200, interval: 0.19, maxEnemies: 340, enemyKind: "knight", spriteKey: "enemy_knight", hp: 220, speed: 88, damage: 22, xpValue: 14, radius: 17 },
  { fromSec: 1500, interval: 0.16, maxEnemies: 400, enemyKind: "mummy", spriteKey: "enemy_mummy", hp: 320, speed: 96, damage: 26, xpValue: 20, radius: 18 },
];

export const MAD_FOREST_BOSSES: readonly VsBossEvent[] = [
  { atSec: 60, enemyKind: "giant_bat", spriteKey: "enemy_boss", hp: 240, speed: 76, damage: 12, radius: 24 },
  { atSec: 180, enemyKind: "mantis_boss", spriteKey: "enemy_boss", hp: 520, speed: 82, damage: 16, radius: 25 },
  { atSec: 300, enemyKind: "werewolf_alpha", spriteKey: "enemy_boss", hp: 950, speed: 92, damage: 19, radius: 26 },
  { atSec: 480, enemyKind: "venus_boss", spriteKey: "enemy_boss", hp: 1500, speed: 84, damage: 22, radius: 26 },
  { atSec: 600, enemyKind: "coven_boss", spriteKey: "enemy_boss", hp: 2200, speed: 94, damage: 25, radius: 28 },
  { atSec: 780, enemyKind: "knight_captain", spriteKey: "enemy_boss", hp: 3100, speed: 96, damage: 28, radius: 28 },
  { atSec: 960, enemyKind: "ancient_stalker", spriteKey: "enemy_boss", hp: 4400, speed: 100, damage: 32, radius: 29 },
  { atSec: 1200, enemyKind: "dread_warden", spriteKey: "enemy_boss", hp: 6200, speed: 105, damage: 36, radius: 30 },
  { atSec: 1500, enemyKind: "elder_lich", spriteKey: "enemy_boss", hp: 8500, speed: 108, damage: 42, radius: 32 },
  { atSec: 1800, enemyKind: "red_death", spriteKey: "enemy_reaper", hp: 655350, speed: 290, damage: 65535, radius: 30, isRedDeath: true },
];

function relics(axis:"x"|"y"|"both"):VsFloorItemSpawn[]{
  return ["silver_ring","gold_ring","metaglio_l","metaglio_r"].map((itemKey,i)=>{
    const distance=(i%2?1:-1)*(1800+Math.floor(i/2)*500);
    const vertical=axis==="y"||axis==="both"&&i<2;
    return {itemKey,x:vertical?0:distance,y:vertical?distance:0};
  });
}
export const VS_STAGES: readonly VsStageDef[] = [
  {
    key: "mad_forest",
    name: { vi: "Mad Forest (Khu Rừng Điên)", en: "Mad Forest" },
    subtitle: { vi: "Đồng cỏ Gothic mở rộng vô hạn — 5 vật phẩm sàn & Rương Tiến Hóa sau 10:00.", en: "Endless Gothic woodland — 5 floor passives & Evolution Chests after 10:00." },
    timeLimitSec: 1800,
    unlockHint: { vi: "Mở sẵn từ đầu", en: "Unlocked by default" },
    goldBonus: "100%",
    luckBonus: "100%",
    speedBonus: "100%",
    floorItems: [
      ...relics("both"),
      { itemKey: "spinach", x: -420, y: -560 },
      { itemKey: "clover", x: 540, y: -480 },
      { itemKey: "hollow_heart", x: -640, y: 420 },
      { itemKey: "pummarola", x: 580, y: 520 },
      { itemKey: "skull_omaniac", x: 960, y: -840 },
    ],
    coffinPos: { x: 1450, y: 920, heroName: "Pugnala" },
    waves: MAD_FOREST_WAVES,
    bosses: MAD_FOREST_BOSSES,
  },
  {
    key: "inlaid_library",
    name: { vi: "Inlaid Library (Thư Viện Cổ)", en: "Inlaid Library" },
    subtitle: { vi: "Hành lang ngang cổ kính — Empty Tome bên trái, Stone Mask bên phải.", en: "Horizontal gothic corridor — Empty Tome left, Stone Mask right." },
    timeLimitSec: 1800,
    unlockHint: { vi: "Đạt cấp 20 hoặc sống 30 phút ở Mad Forest", en: "Reach level 20 or survive 30 min in Mad Forest" },
    goldBonus: "100%",
    luckBonus: "100%",
    speedBonus: "100%",
    floorItems: [
      ...relics("x"),
      { itemKey: "empty_tome", x: -900, y: 0 },
      { itemKey: "stone_mask", x: 900, y: 0 },
    ],
    coffinPos:{x:1550,y:0,heroName:"Giovanna"},
    clampY: 280,
    waves: MAD_FOREST_WAVES,
    bosses: MAD_FOREST_BOSSES,
  },
  {
    key: "dairy_plant", coffinPos:{x:1280,y:-650,heroName:"Poppea"},
    name: { vi: "Dairy Plant (Nhà Máy Sữa)", en: "Dairy Plant" },
    subtitle: { vi: "Nhà máy cạm bẫy với Attractorb, Wings, Armor & Candelabrador trên sàn.", en: "Trap-filled factory with Attractorb, Wings, Armor & Candelabrador." },
    timeLimitSec: 1800,
    unlockHint: { vi: "Đạt cấp 40 hoặc sống 30 phút ở Inlaid Library", en: "Reach level 40 or survive 30 min in Inlaid Library" },
    goldBonus: "120%",
    luckBonus: "100%",
    speedBonus: "110%",
    floorItems: [
      ...relics("both"),
      { itemKey: "attractorb", x: -600, y: -400 },
      { itemKey: "wings", x: 600, y: -400 },
      { itemKey: "armor", x: -600, y: 400 },
      { itemKey: "candelabrador", x: 600, y: 400 },
    ],
    waves: MAD_FOREST_WAVES,
    bosses: MAD_FOREST_BOSSES,
  },
  {
    key: "gallo_tower",
    name: { vi: "Gallo Tower (Tháp Gallo)", en: "Gallo Tower" },
    subtitle: { vi: "Tháp dọc u ám — Bracer phía bắc, Spellbinder phía nam.", en: "Vertical gothic tower — Bracer north, Spellbinder south." },
    timeLimitSec: 1800,
    unlockHint: { vi: "Đạt cấp 60 hoặc sống 30 phút ở Dairy Plant", en: "Reach level 60 or survive 30 min in Dairy Plant" },
    goldBonus: "130%",
    luckBonus: "110%",
    speedBonus: "115%",
    floorItems: [
      ...relics("y"),
      { itemKey: "bracer", x: 0, y: -900 },
      { itemKey: "spellbinder", x: 0, y: 900 },
    ],
    coffinPos:{x:0,y:1540,heroName:"Concetta"},
    clampX: 320,
    waves: MAD_FOREST_WAVES,
    bosses: MAD_FOREST_BOSSES,
  },
  {
    key: "cappella_magna", clampX:540, coffinPos:{x:0,y:-1600,heroName:"Zi'Assunta"},
    name: { vi: "Cappella Magna (Thánh Đường)", en: "Cappella Magna" },
    subtitle: { vi: "Thánh đường boss dồn dập — Crown, Tiragisú & Duplicator trên sàn.", en: "Boss gauntlet cathedral — Crown, Tiragisú & Duplicator." },
    timeLimitSec: 1800,
    unlockHint: { vi: "Đạt cấp 80 hoặc sống 30 phút ở Gallo Tower", en: "Reach level 80 or survive 30 min in Gallo Tower" },
    goldBonus: "150%",
    luckBonus: "120%",
    speedBonus: "120%",
    floorItems: [
      ...relics("y"),
      { itemKey: "crown", x: -400, y: -700 },
      { itemKey: "tiragisu", x: 400, y: -700 },
      { itemKey: "duplicator", x: 0, y: 800 },
    ],
    waves: MAD_FOREST_WAVES,
    bosses: MAD_FOREST_BOSSES,
  },
  {
    key:"moongolow",name:{vi:"Moongolow",en:"Moongolow"},
    subtitle:{vi:"15 phút · 16 vật phẩm quanh tâm",en:"15 minutes · 16 items around spawn"},
    unlockHint:{vi:"Mở 4 màn chính",en:"Unlock 4 main stages"},
    timeLimitSec:900,goldBonus:"100%",luckBonus:"100%",speedBonus:"100%",
    floorItems:VS_PASSIVE_KEYS.slice(0,16).map((itemKey,i)=>({itemKey,x:360*Math.cos(i*Math.PI/8),y:360*Math.sin(i*Math.PI/8)})),
    waves:MAD_FOREST_WAVES.map(w=>({...w,fromSec:w.fromSec/2,interval:w.interval*.8})),
    bosses:MAD_FOREST_BOSSES.map(b=>({...b,atSec:b.atSec/2})),
  },
  {
    key:"bone_zone",name:{vi:"Vùng Xương",en:"The Bone Zone"},
    subtitle:{vi:"Không gà hồi máu · +50% vàng",en:"No floor chicken · +50% gold"},
    unlockHint:{vi:"Hạ trùm phút 25 ở 3 màn chính",en:"Defeat minute 25 bosses on 3 main stages"},
    timeLimitSec:1800,goldBonus:"150%",luckBonus:"100%",speedBonus:"100%",floorItems:[],
    waves:MAD_FOREST_WAVES.map(w=>({...w,enemyKind:"skeleton",spriteKey:"enemy_skeleton"})),
    bosses:MAD_FOREST_BOSSES.map(b=>b.isRedDeath?b:{...b,enemyKind:"skeleton_boss",spriteKey:"enemy_skeleton"}),
  },
];
export const dairyWalls = [{x:-400,y:-210,w:300,h:40},{x:100,y:170,w:300,h:40},
  {x:-820,y:120,w:48,h:460},{x:772,y:-580,w:48,h:460}];
export const cartTracks=[-110,110];
export const VS_STAGE_MAP: Record<string, VsStageDef> = Object.fromEntries(
  VS_STAGES.map((s) => [s.key, s]),
);
