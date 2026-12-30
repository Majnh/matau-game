import { starterWeapons } from "./catalog-starter-weapons";
import { specialWeapons, specialPassives, specialRecipes, specialBases } from "./catalog-special";
import type { VsWeaponEffectKind } from "../render/types";

export interface VsWeaponLevelSpec {
  damage: number;
  cooldown: number;
  area: number;
  speed: number;
  duration: number;
  amount: number;
  pierce: number;
  desc: { vi: string; en: string };
}

export interface VsWeaponDef {
  key: VsWeaponEffectKind;
  name: string;
  icon: string;
  evolved?: boolean;
  evolvesFrom?: VsWeaponEffectKind;
  evolvesWith?: string; // passive key
  evolvesInto?: VsWeaponEffectKind;
  critChance?: number;
  critMult?: number;
  healOnHit?: number;
  levels: VsWeaponLevelSpec[];
}

export interface VsPassiveDef {
  key: string;
  name: string;
  icon: string;
  maxLevel: number;
  perLevelDesc: { vi: string; en: string };
  evolvesWeapon?: VsWeaponEffectKind;
}

export interface VsEvolutionRecipe {
  baseWeapon: VsWeaponEffectKind;
  passive: string;
  partner?: VsWeaponEffectKind;
  second?: string;
  max?: boolean;
  evolvedWeapon: VsWeaponEffectKind;
}

export const VS_WEAPONS: Record<string, VsWeaponDef> = {
  ...specialWeapons,
  ...starterWeapons,
  king_bible: {
    key: "king_bible",
    name: "King Bible",
    icon: "📖",
    evolvesWith: "spellbinder",
    evolvesInto: "unholy_vespers",
    levels: [
      { damage: 10, cooldown: 3.0, area: 1.0, speed: 2.8, duration: 3.0, amount: 1, pierce: 999, desc: { vi: "Sách thánh quay quanh người đẩy lùi quái.", en: "Orbits around the character." } },
      { damage: 10, cooldown: 3.0, area: 1.0, speed: 2.8, duration: 3.0, amount: 2, pierce: 999, desc: { vi: "+1 Quyển sách.", en: "Fires 1 more book." } },
      { damage: 10, cooldown: 3.0, area: 1.25, speed: 3.6, duration: 3.0, amount: 2, pierce: 999, desc: { vi: "+25% Phạm vi, +30% Tốc xoay.", en: "+25% Area, +30% Speed." } },
      { damage: 20, cooldown: 3.0, area: 1.25, speed: 3.6, duration: 3.5, amount: 2, pierce: 999, desc: { vi: "+0.5s Tồn tại, +10 Sát thương.", en: "+0.5s Duration, +10 Damage." } },
      { damage: 20, cooldown: 3.0, area: 1.25, speed: 3.6, duration: 3.5, amount: 3, pierce: 999, desc: { vi: "+1 Quyển sách.", en: "Fires 1 more book." } },
      { damage: 20, cooldown: 3.0, area: 1.5, speed: 4.4, duration: 3.5, amount: 3, pierce: 999, desc: { vi: "+25% Phạm vi, +30% Tốc xoay.", en: "+25% Area, +30% Speed." } },
      { damage: 30, cooldown: 3.0, area: 1.5, speed: 4.4, duration: 4.0, amount: 3, pierce: 999, desc: { vi: "+0.5s Tồn tại, +10 Sát thương.", en: "+0.5s Duration, +10 Damage." } },
      { damage: 30, cooldown: 3.0, area: 1.5, speed: 4.4, duration: 4.0, amount: 4, pierce: 999, desc: { vi: "+1 Quyển sách. Đạt MAX!", en: "+1 Book. MAX level!" } },
    ],
  },
  unholy_vespers: {
    key: "unholy_vespers",
    name: "Unholy Vespers",
    icon: "📕",
    evolved: true,
    evolvesFrom: "king_bible",
    evolvesWith: "spellbinder",
    levels: [
      { damage: 38, cooldown: 0.5, area: 1.65, speed: 5.0, duration: 999, amount: 6, pierce: 999, desc: { vi: "Tiến hóa King Bible: Vòng sách quay vĩnh viễn không ngắt!", en: "Evolved King Bible: Orbits forever without stopping!" } },
    ],
  },
  fire_wand: {
    key: "fire_wand",
    name: "Fire Wand",
    icon: "🔥",
    evolvesWith: "spinach",
    evolvesInto: "hellfire",
    levels: [
      { damage: 20, cooldown: 3.0, area: 1.0, speed: 260, duration: 2.0, amount: 3, pierce: 1, desc: { vi: "Bắn loạt cầu lửa về phía quái ngẫu nhiên.", en: "Fires a burst of fireballs at random enemies." } },
      { damage: 30, cooldown: 3.0, area: 1.0, speed: 260, duration: 2.0, amount: 3, pierce: 1, desc: { vi: "+10 Sát thương gốc.", en: "Base damage +10." } },
      { damage: 40, cooldown: 3.0, area: 1.0, speed: 312, duration: 2.0, amount: 3, pierce: 1, desc: { vi: "+10 Sát thương, +20% Tốc độ.", en: "+10 Damage, +20% Speed." } },
      { damage: 50, cooldown: 3.0, area: 1.0, speed: 312, duration: 2.0, amount: 3, pierce: 1, desc: { vi: "+10 Sát thương gốc.", en: "Base damage +10." } },
      { damage: 60, cooldown: 3.0, area: 1.0, speed: 364, duration: 2.0, amount: 3, pierce: 1, desc: { vi: "+10 Sát thương, +20% Tốc độ.", en: "+10 Damage, +20% Speed." } },
      { damage: 70, cooldown: 3.0, area: 1.0, speed: 364, duration: 2.0, amount: 3, pierce: 1, desc: { vi: "+10 Sát thương gốc.", en: "Base damage +10." } },
      { damage: 80, cooldown: 3.0, area: 1.0, speed: 416, duration: 2.0, amount: 3, pierce: 1, desc: { vi: "+10 Sát thương, +20% Tốc độ.", en: "+10 Damage, +20% Speed." } },
      { damage: 90, cooldown: 3.0, area: 1.1, speed: 416, duration: 2.0, amount: 3, pierce: 1, desc: { vi: "+10 Sát thương. Đạt MAX!", en: "Base damage +10. MAX level!" } },
    ],
  },
  hellfire: {
    key: "hellfire",
    name: "Hellfire",
    icon: "☄",
    evolved: true,
    evolvesFrom: "fire_wand",
    evolvesWith: "spinach",
    levels: [
      { damage: 115, cooldown: 2.7, area: 1.65, speed: 310, duration: 2.5, amount: 3, pierce: 999, desc: { vi: "Tiến hóa Fire Wand: Cầu lửa khổng lồ xuyên qua cả đàn quái!", en: "Evolved Fire Wand: Giant fireballs pass through enemies!" } },
    ],
  },
  garlic: {
    key: "garlic",
    name: "Garlic",
    icon: "🧄",
    evolvesWith: "pummarola",
    evolvesInto: "soul_eater",
    levels: [
      { damage: 5, cooldown: 1.3, area: 1.0, speed: 0, duration: 0.25, amount: 1, pierce: 999, desc: { vi: "Vòng tỏi quanh thân gây sát thương & đẩy lùi.", en: "Damages nearby enemies and reduces knockback resistance." } },
      { damage: 7, cooldown: 1.3, area: 1.4, speed: 0, duration: 0.25, amount: 1, pierce: 999, desc: { vi: "+40% Phạm vi, +2 Sát thương.", en: "+40% Area, +2 Damage." } },
      { damage: 8, cooldown: 1.2, area: 1.4, speed: 0, duration: 0.25, amount: 1, pierce: 999, desc: { vi: "-0.1s Hồi chiêu, +1 Sát thương.", en: "-0.1s Cooldown, +1 Damage." } },
      { damage: 9, cooldown: 1.2, area: 1.6, speed: 0, duration: 0.25, amount: 1, pierce: 999, desc: { vi: "+20% Phạm vi, +1 Sát thương.", en: "+20% Area, +1 Damage." } },
      { damage: 11, cooldown: 1.1, area: 1.6, speed: 0, duration: 0.25, amount: 1, pierce: 999, desc: { vi: "-0.1s Hồi chiêu, +2 Sát thương.", en: "-0.1s Cooldown, +2 Damage." } },
      { damage: 12, cooldown: 1.1, area: 1.8, speed: 0, duration: 0.25, amount: 1, pierce: 999, desc: { vi: "+20% Phạm vi, +1 Sát thương.", en: "+20% Area, +1 Damage." } },
      { damage: 13, cooldown: 1.0, area: 1.8, speed: 0, duration: 0.25, amount: 1, pierce: 999, desc: { vi: "-0.1s Hồi chiêu, +1 Sát thương.", en: "-0.1s Cooldown, +1 Damage." } },
      { damage: 15, cooldown: 1.0, area: 2.0, speed: 0, duration: 0.25, amount: 1, pierce: 999, desc: { vi: "+20% Phạm vi, +2 Sát thương. MAX!", en: "+20% Area, +2 Damage. MAX!" } },
    ],
  },
  soul_eater: {
    key: "soul_eater",
    name: "Soul Eater",
    icon: "👁",
    evolved: true,
    evolvesFrom: "garlic",
    evolvesWith: "pummarola",
    healOnHit: 1,
    levels: [
      { damage: 24, cooldown: 0.8, area: 2.2, speed: 0, duration: 0.25, amount: 1, pierce: 999, desc: { vi: "Tiến hóa Garlic: Hút sinh lực quái & tăng lực khi hồi máu!", en: "Evolved Garlic: Steals hearts and grows stronger as you heal!" } },
    ],
  },
  runetracer: {
    key: "runetracer",
    name: "Runetracer",
    icon: "◇",
    evolvesWith: "armor",
    evolvesInto: "no_future",
    levels: [
      { damage: 10, cooldown: 3.0, area: 1.0, speed: 340, duration: 2.25, amount: 1, pierce: 999, desc: { vi: "Tia xuyên vô hạn bật nảy 4 cạnh màn hình.", en: "Passes through enemies, bounces around screen edges." } },
      { damage: 15, cooldown: 3.0, area: 1.0, speed: 408, duration: 2.25, amount: 1, pierce: 999, desc: { vi: "+5 Sát thương, +20% Tốc độ.", en: "+5 Damage, +20% Speed." } },
      { damage: 20, cooldown: 3.0, area: 1.0, speed: 408, duration: 2.55, amount: 1, pierce: 999, desc: { vi: "+5 Sát thương, +0.3s Tồn tại.", en: "+5 Damage, +0.3s Duration." } },
      { damage: 20, cooldown: 3.0, area: 1.0, speed: 408, duration: 2.55, amount: 2, pierce: 999, desc: { vi: "+1 Tia nảy.", en: "Fires 1 more projectile." } },
      { damage: 25, cooldown: 3.0, area: 1.0, speed: 476, duration: 2.55, amount: 2, pierce: 999, desc: { vi: "+5 Sát thương, +20% Tốc độ.", en: "+5 Damage, +20% Speed." } },
      { damage: 30, cooldown: 3.0, area: 1.0, speed: 476, duration: 2.85, amount: 2, pierce: 999, desc: { vi: "+5 Sát thương, +0.3s Tồn tại.", en: "+5 Damage, +0.3s Duration." } },
      { damage: 30, cooldown: 3.0, area: 1.0, speed: 476, duration: 2.85, amount: 3, pierce: 999, desc: { vi: "+1 Tia nảy.", en: "Fires 1 more projectile." } },
      { damage: 35, cooldown: 3.0, area: 1.15, speed: 476, duration: 3.15, amount: 3, pierce: 999, desc: { vi: "+5 Sát thương, +0.3s Tồn tại. MAX!", en: "+5 Damage, +0.3s Duration. MAX!" } },
    ],
  },
  no_future: {
    key: "no_future",
    name: "NO FUTURE",
    icon: "◈",
    evolved: true,
    evolvesFrom: "runetracer",
    evolvesWith: "armor",
    levels: [
      { damage: 48, cooldown: 2.2, area: 1.35, speed: 520, duration: 3.6, amount: 4, pierce: 999, desc: { vi: "Tiến hóa Runetracer: Tia nảy phát nổ mỗi lần bật tường!", en: "Evolved Runetracer: Explodes on every screen bounce!" } },
    ],
  },
  lightning_ring: {
    key: "lightning_ring",
    name: "Lightning Ring",
    icon: "⚡",
    evolvesWith: "duplicator",
    evolvesInto: "thunder_loop",
    levels: [
      { damage: 15, cooldown: 4.5, area: 1.0, speed: 0, duration: 0.22, amount: 2, pierce: 999, desc: { vi: "Gọi sét đánh thẳng quái ngẫu nhiên.", en: "Strikes random enemies with lightning." } },
      { damage: 15, cooldown: 4.5, area: 1.0, speed: 0, duration: 0.22, amount: 3, pierce: 999, desc: { vi: "+1 Tia sét.", en: "+1 Strike." } },
      { damage: 25, cooldown: 4.5, area: 1.3, speed: 0, duration: 0.22, amount: 3, pierce: 999, desc: { vi: "+10 Sát thương, +30% Phạm vi.", en: "+10 Damage, +30% Area." } },
      { damage: 25, cooldown: 4.5, area: 1.3, speed: 0, duration: 0.22, amount: 4, pierce: 999, desc: { vi: "+1 Tia sét.", en: "+1 Strike." } },
      { damage: 45, cooldown: 4.5, area: 1.3, speed: 0, duration: 0.22, amount: 4, pierce: 999, desc: { vi: "+20 Sát thương gốc.", en: "Base damage +20." } },
      { damage: 45, cooldown: 4.5, area: 1.6, speed: 0, duration: 0.22, amount: 5, pierce: 999, desc: { vi: "+1 Tia sét, +30% Phạm vi.", en: "+1 Strike, +30% Area." } },
      { damage: 65, cooldown: 4.5, area: 1.6, speed: 0, duration: 0.22, amount: 5, pierce: 999, desc: { vi: "+20 Sát thương gốc.", en: "Base damage +20." } },
      { damage: 65, cooldown: 4.5, area: 1.8, speed: 0, duration: 0.22, amount: 6, pierce: 999, desc: { vi: "+1 Tia sét, +20% Phạm vi. MAX!", en: "+1 Strike, +20% Area. MAX!" } },
    ],
  },
  thunder_loop: {
    key: "thunder_loop",
    name: "Thunder Loop",
    icon: "🌩",
    evolved: true,
    evolvesFrom: "lightning_ring",
    evolvesWith: "duplicator",
    levels: [
      { damage: 85, cooldown: 3.4, area: 2.0, speed: 0, duration: 0.28, amount: 7, pierce: 999, desc: { vi: "Tiến hóa Lightning Ring: Sét đánh 2 nhịp liên hoàn diện rộng!", en: "Evolved Lightning Ring: Strikes twice with huge area!" } },
    ],
  },
};

export const VS_BASE_WEAPON_KEYS: readonly VsWeaponEffectKind[] = [
  "whip",
  "magic_wand",
  "knife",
  "axe",
  "cross",
  "king_bible",
  "fire_wand",
  "garlic",
  "runetracer",
  "lightning_ring", ...specialBases,
];

export const VS_PASSIVES: Record<string, VsPassiveDef> = {
  spinach: { key: "spinach", name: "Spinach", icon: "🌿", maxLevel: 5, perLevelDesc: { vi: "+10% Sát thương (Might).", en: "Raises inflicted damage by 10%." }, evolvesWeapon: "fire_wand" },
  armor: { key: "armor", name: "Armor", icon: "🛡", maxLevel: 5, perLevelDesc: { vi: "-1 Sát thương nhận vào.", en: "Reduces incoming damage by 1." }, evolvesWeapon: "runetracer" },
  hollow_heart: { key: "hollow_heart", name: "Hollow Heart", icon: "🖤", maxLevel: 5, perLevelDesc: { vi: "+20% Máu tối đa.", en: "Augments Max Health by 20%." }, evolvesWeapon: "whip" },
  pummarola: { key: "pummarola", name: "Pummarola", icon: "🍅", maxLevel: 5, perLevelDesc: { vi: "+0.2 HP hồi mỗi giây.", en: "Recovers +0.2 HP per second." }, evolvesWeapon: "garlic" },
  empty_tome: { key: "empty_tome", name: "Empty Tome", icon: "📘", maxLevel: 5, perLevelDesc: { vi: "-8% Thời gian hồi chiêu.", en: "Reduces weapon cooldown by 8%." }, evolvesWeapon: "magic_wand" },
  candelabrador: { key: "candelabrador", name: "Candelabrador", icon: "🕯", maxLevel: 5, perLevelDesc: { vi: "+10% Phạm vi đòn đánh.", en: "Augments attack area by 10%." }, evolvesWeapon: "axe" },
  bracer: { key: "bracer", name: "Bracer", icon: "🧤", maxLevel: 5, perLevelDesc: { vi: "+10% Tốc độ đạn bay.", en: "Augments projectile speed by 10%." }, evolvesWeapon: "knife" },
  spellbinder: { key: "spellbinder", name: "Spellbinder", icon: "🔮", maxLevel: 5, perLevelDesc: { vi: "+10% Thời gian tồn tại chiêu.", en: "Increases weapon duration by 10%." }, evolvesWeapon: "king_bible" },
  duplicator: { key: "duplicator", name: "Duplicator", icon: "💍", maxLevel: 2, perLevelDesc: { vi: "+1 Số lượng đạn mọi vũ khí.", en: "Weapons fire +1 more projectile." }, evolvesWeapon: "lightning_ring" },
  wings: { key: "wings", name: "Wings", icon: "🪽", maxLevel: 5, perLevelDesc: { vi: "+10% Tốc độ di chuyển.", en: "Moves 10% faster." } },
  attractorb: { key: "attractorb", name: "Attractorb", icon: "🧲", maxLevel: 5, perLevelDesc: { vi: "Tăng mạnh bán kính hút Ngọc XP.", en: "Pick up XP gems from further away." } },
  clover: { key: "clover", name: "Clover", icon: "🍀", maxLevel: 5, perLevelDesc: { vi: "+10% May mắn (Rương 3/5, Crit).", en: "Gets 10% luckier." }, evolvesWeapon: "cross" },
  crown: { key: "crown", name: "Crown", icon: "👑", maxLevel: 5, perLevelDesc: { vi: "+8% Kinh nghiệm nhận thêm.", en: "Gains 8% more experience." } },
  stone_mask: { key: "stone_mask", name: "Stone Mask", icon: "🎭", maxLevel: 5, perLevelDesc: { vi: "+10% Vàng nhặt được.", en: "Earns 10% more coins." } },
  skull_omaniac: { key: "skull_omaniac", name: "Skull O'Maniac", icon: "💀", maxLevel: 5, perLevelDesc: { vi: "+10% Tốc độ, Máu & Số lượng quái.", en: "Increases enemy speed, health, and quantity by 10%." } },
  tiragisu: { key: "tiragisu", name: "Tiragisú", icon: "🍰", maxLevel: 2, perLevelDesc: { vi: "+1 Mạng hồi sinh trong trận.", en: "Revives once with 50% health." } },
  ...specialPassives,
};
for(const r of specialRecipes){
  for(const key of [r.passive,r.second])if(key)VS_PASSIVES[key]!.evolvesWeapon=r.baseWeapon;
}
export const VS_PASSIVE_KEYS: readonly string[] = Object.keys(VS_PASSIVES);

export const VS_EVOLUTION_RECIPES: readonly VsEvolutionRecipe[] = [...specialRecipes, ...VS_BASE_WEAPON_KEYS
  .filter(k=>!specialWeapons[k])
  .filter((k) => VS_WEAPONS[k]?.evolvesWith && VS_WEAPONS[k]?.evolvesInto)
  .map((k) => ({
    baseWeapon: k,
    passive: VS_WEAPONS[k]!.evolvesWith!,
    evolvedWeapon: VS_WEAPONS[k]!.evolvesInto!,
  }))];
