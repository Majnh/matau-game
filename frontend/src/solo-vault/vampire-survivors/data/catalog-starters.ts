import type { VsCharacterDef } from "./catalog-characters";
export const DEFAULT_BASE = {
  maxHp: 100,
  recovery: 0,
  armor: 0,
  moveSpeed: 1,
  might: 1,
  speed: 1,
  duration: 1,
  area: 1,
  cooldown: 0,
  amount: 0,
  revival: 0,
  magnet: 1,
  luck: 1,
  growth: 1,
  greed: 1,
  curse: 1,
};

export const defaultHeroes:VsCharacterDef[]=[
  {
    key: "antonio",
    name: "Antonio",
    surname: "Belpaese",
    spriteKey: "hero_antonio",
    startingWeapon: "whip",
    baseCost: 0,
    unlockHint: { vi: "Mở sẵn từ đầu", en: "Unlocked by default" },
    passiveDesc: {
      vi: "+10% Sát thương mỗi 10 cấp (tối đa +50% ở Lv50). Khởi đầu +20 Máu & +1 Giáp.",
      en: "Gains +10% Might every 10 levels (max +50% at Lv50). Starts with +20 Max HP & +1 Armor.",
    },
    base: { ...DEFAULT_BASE, maxHp: 120, armor: 1 },
    applyLevelBonus: (s, lv) => {
      s.might += Math.min(5, Math.floor(lv / 10)) * 0.1;
    },
  },
  {
    key: "imelda",
    name: "Imelda",
    surname: "Belpaese",
    spriteKey: "hero_imelda",
    startingWeapon: "magic_wand",
    baseCost: 10,
    unlockHint: { vi: "Mở sẵn để mua (10 Vàng)", en: "Available to purchase (10 Gold)" },
    passiveDesc: {
      vi: "+10% Kinh nghiệm (Growth) mỗi 10 cấp (tối đa +30% ở Lv30).",
      en: "Gains +10% XP Growth every 10 levels (max +30% at Lv30).",
    },
    base: { ...DEFAULT_BASE },
    applyLevelBonus: (s, lv) => {
      s.growth += Math.min(3, Math.floor(lv / 10)) * 0.1;
    },
  },
  {
    key: "pasqualina",
    name: "Pasqualina",
    surname: "Belpaese",
    spriteKey: "hero_pasqualina",
    startingWeapon: "runetracer",
    baseCost: 10,
    unlockHint: { vi: "Mở sẵn để mua (10 Vàng)", en: "Available to purchase (10 Gold)" },
    passiveDesc: {
      vi: "+10% Tốc độ đạn mỗi 10 cấp (tối đa +30%). Khởi đầu +10% Tốc độ chạy.",
      en: "Gains +10% Projectile Speed every 10 levels (max +30%). +10% MoveSpeed.",
    },
    base: { ...DEFAULT_BASE, moveSpeed: 1.1 },
    applyLevelBonus: (s, lv) => {
      s.speed += Math.min(3, Math.floor(lv / 10)) * 0.1;
    },
  },
  {
    key: "gennaro",
    name: "Gennaro",
    surname: "Belpaese",
    spriteKey: "hero_gennaro",
    startingWeapon: "knife",
    baseCost: 10,
    unlockHint: { vi: "Mở sẵn để mua (10 Vàng)", en: "Available to purchase (10 Gold)" },
    passiveDesc: {
      vi: "Vĩnh viễn +1 Đạn/đòn đánh (Amount) cho mọi vũ khí. +20 Máu, +10% Tốc chạy.",
      en: "Permanent +1 Amount for all weapons. +20 Max HP, +10% MoveSpeed.",
    },
    base: { ...DEFAULT_BASE, maxHp: 120, moveSpeed: 1.1, amount: 1 },
  },
  {
    key: "arca",
    name: "Arca",
    surname: "Ladonna",
    spriteKey: "hero_arca",
    startingWeapon: "fire_wand",
    baseCost: 500,
    unlockHint: { vi: "Nâng Fire Wand lên Cấp 4 trong 1 ván", en: "Get Fire Wand to Level 4 in a run" },
    passiveDesc: {
      vi: "-5% Hồi chiêu mỗi 10 cấp (tối đa -15%). Khởi đầu +10% Sát thương.",
      en: "Weapon Cooldown reduced by 5% every 10 levels (max -15%). +10% Might.",
    },
    base: { ...DEFAULT_BASE, might: 1.1 },
    applyLevelBonus: (s, lv) => {
      s.cooldown += Math.min(3, Math.floor(lv / 10)) * 0.05;
    },
  },
  {
    key: "porta",
    name: "Porta",
    surname: "Ladonna",
    spriteKey: "hero_porta",
    startingWeapon: "lightning_ring",
    baseCost: 500,
    unlockHint: { vi: "Nâng Lightning Ring lên Cấp 4 trong 1 ván", en: "Get Lightning Ring to Level 4 in a run" },
    passiveDesc: {
      vi: "+30% Phạm vi đánh vĩnh viễn. Cấp 1 có -90% Hồi chiêu (giảm dần đến Lv4).",
      en: "Permanent +30% Area. Starts with temporary -90% Cooldown fading by Lv4.",
    },
    base: { ...DEFAULT_BASE, area: 1.3 },
    applyLevelBonus: (s, lv) => {
      if (lv === 1) s.cooldown += 0.9;
      else if (lv === 2) s.cooldown += 0.6;
      else if (lv === 3) s.cooldown += 0.3;
    },
  },
  {
    key: "poe",
    name: "Poe",
    surname: "Ratcho",
    spriteKey: "hero_poe",
    startingWeapon: "garlic",
    baseCost: 500,
    unlockHint: { vi: "Nâng Garlic lên Cấp 7 trong 1 ván", en: "Get Garlic to Level 7 in a run" },
    passiveDesc: {
      vi: "Vĩnh viễn +25% Bán kính hút ngọc (Magnet), nhưng -30 Máu tối đa.",
      en: "Permanent +25% Pickup Radius (Magnet), starts with -30 Max HP.",
    },
    base: { ...DEFAULT_BASE, maxHp: 70, magnet: 1.25 },
  },
  {
    key: "krochi",
    name: "Krochi",
    surname: "Freetto",
    spriteKey: "hero_krochi",
    startingWeapon: "cross",
    baseCost: 500,
    unlockHint: { vi: "Hạ tổng cộng 10.000 quái vật", en: "Defeat 10,000 enemies in total" },
    passiveDesc: {
      vi: "+30% Tốc chạy. Bắt đầu với +1 Hồi sinh và thêm +1 Hồi sinh nữa ở Lv33.",
      en: "+30% MoveSpeed. Starts with +1 Revival and gains +1 more Revival at Lv33.",
    },
    base: { ...DEFAULT_BASE, moveSpeed: 1.3, revival: 1 },
    applyLevelBonus: (s, lv) => {
      if (lv >= 33) s.revival += 1;
    },
  },
];
