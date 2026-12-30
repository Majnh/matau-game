import type { VsWeaponEffectKind as Key } from "../render/types";
import type { VsWeaponDef, VsPassiveDef, VsEvolutionRecipe } from "./catalog-weapons";

const book: Record<string, VsWeaponDef> = {};
function weapon(
  key: Key,
  icon: string,
  damage: number,
  cooldown: number,
  area: number,
  duration: number,
  speed: number,
  vi: string,
  en: string,
  evolved = false,
  amount = 1,
) {
  const count = evolved ? 1 : key === "victory_sword" ? 12 : 8;
  const levels = Array.from({ length: count }, (_, i) => ({
    damage: damage === 9999 ? damage : Math.round(damage * (1 + i * 0.15)),
    cooldown: cooldown * (1 - (i * (key === "pentagram" ? 0.5 : 0.24)) / (count === 1 ? 1 : count - 1)),
    area: area * (1 + 0.08 * i),
    speed: speed * (1 + 0.04 * i),
    duration: duration * (1 + 0.1 * i),
    amount: amount + Math.floor(i / 3),
    pierce: 999,
    desc: { vi, en },
  }));
  const name = key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace("Of Mana", "of Mana");
  book[key] = { key, name, icon, levels, evolved };
}
weapon("santa_water", "⚗", 10, 4.5, 2.8, 2, 0, "Tạo vũng lửa thánh", "Leave pools of holy fire");
weapon("la_borra", "🌊", 40, 3, 4, 4, 65, "Vũng lan rộng và bám theo bạn", "Pools grow and follow you", true, 4);
weapon(
  "pentagram",
  "⛤",
  9999,
  90,
  1,
  0.6,
  0,
  "Quét màn hình, có thể mất vật phẩm",
  "Clear the screen at the risk of losing drops",
);
weapon("gorgeous_moon", "🌕", 9999, 45, 1, 1, 0, "Quét quái, hút ngọc", "Erase enemies and collect gems", true);
weapon("gatti_amari", "🐈", 10, 5, 1.5, 6, 210, "Mèo ăn gà để mạnh hơn", "Cats grow stronger by eating chicken");
weapon(
  "vicious_hunger",
  "👁",
  35,
  3,
  2.6,
  6,
  160,
  "Biến quái và ngọc thành vàng",
  "Transmute enemies and gems into gold",
  true,
  3,
);
weapon("song_of_mana", "♬", 10, 2, 2.5, 0.75, 0, "Đánh dọc màn hình", "Strike a vertical column");
weapon("mannajja", "♒", 45, 1.8, 5, 1, 0, "Cột sóng làm chậm", "Wide slowing waves", true);
weapon(
  "shadow_pinion",
  "➤",
  8,
  1,
  1,
  6,
  450,
  "Thả mũi khoan khi chạy, dừng để bắn",
  "Lay drills while moving, stop to fire",
);
weapon(
  "valkyrie_turner",
  "🔥",
  50,
  0.45,
  2.5,
  7,
  920,
  "Dừng chạy để phóng lửa",
  "Stop moving to fire spreading flames",
  true,
  3,
);
weapon("peachone", "🕊", 10, 1.4, 2.2, 0.35, 0, "Oanh tạc theo vòng", "Bomb a rotating target");
weapon("ebony_wings", "🪶", 10, 1.4, 2.2, 0.35, 0, "Oanh tạc ngược chiều", "Bomb in reverse orbit");
weapon("vandalier", "🦅", 55, 0.65, 3.4, 0.42, 0, "Oanh tạc hai hướng", "Bomb both orbits", true, 6);
weapon("phiera", "🔴", 5, 1.4, 1, 0.95, 380, "Bắn chéo bốn hướng", "Fire on four diagonals");
weapon("eight_sparrow", "🔵", 5, 1.4, 1, 0.95, 380, "Đạn chéo màu lam", "Blue diagonal shots");
weapon(
  "phieraggi",
  "✳",
  22,
  2.5,
  0.65,
  2.3,
  1.7,
  "Tia xoay theo số hồi sinh",
  "Rotating beams scale with Revivals",
  true,
  4,
);
weapon("clock_lancet", "🕑", 0, 2, 1, 0.42, 0, "Đóng băng theo kim đồng hồ", "Freeze along a clock hand");
weapon("infinite_corridor", "🕛", 0, 1, 1, 0.6, 0, "Mỗi vòng chia đôi máu địch", "Halve enemy HP every rotation", true);
weapon("laurel", "🌿", 0, 10, 2, 0.5, 0, "Chặn một đòn", "Block a hit");
weapon("crimson_shroud", "♦", 0, 6, 2.5, 0.6, 0, "Chặn đòn, nhận tối đa 10 HP", "Block hits and cap damage at 10", true);
weapon("bone", "🦴", 20, 2.5, 1, 3, 250, "Xương nảy khi va chạm", "Bones bounce on contact");
weapon("cherry_bomb", "🍒", 12, 2, 1, 2.3, 180, "Bom nảy và nổ", "Bouncing timed bombs");
weapon("carrello", "🛒", 20, 2, 1.7, 4, 380, "Xe đẩy xuyên ngang", "Rolling horizontal carts");
weapon("celestial_dusting", "🌸", 5, 0.6, 1.3, 2, 65, "Rải hoa sau lưng", "Leave flowers in your wake");
weapon("vento_sacro", "🌬", 5, 0.7, 3, 0.24, 0, "Quất về phía trước", "Whip forward");
weapon("fuwalafuwaloo", "💗", 45, 0.5, 4, 0.3, 0, "Quất và hút máu", "Lashing life steal", true, 3);
weapon("victory_sword", "⚔", 15, 1.1, 2.2, 0.22, 0, "Chém địch gần nhất", "Slash nearby foes");
weapon("sole_solution", "🌌", 90, 8, 1, 3, 0, "Thiên hà cuốn quái", "Engulf enemies in a galaxy", true);

export const specialRecipes: VsEvolutionRecipe[] = [
  { baseWeapon: "santa_water", passive: "attractorb", evolvedWeapon: "la_borra" },
  { baseWeapon: "pentagram", passive: "crown", evolvedWeapon: "gorgeous_moon" },
  { baseWeapon: "gatti_amari", passive: "stone_mask", evolvedWeapon: "vicious_hunger" },
  { baseWeapon: "song_of_mana", passive: "skull_omaniac", evolvedWeapon: "mannajja" },
  { baseWeapon: "shadow_pinion", passive: "wings", evolvedWeapon: "valkyrie_turner" },
  { baseWeapon: "peachone", partner: "ebony_wings", passive: "", evolvedWeapon: "vandalier" },
  { baseWeapon: "phiera", partner: "eight_sparrow", passive: "tiragisu", evolvedWeapon: "phieraggi" },
  {
    baseWeapon: "clock_lancet",
    passive: "silver_ring",
    second: "gold_ring",
    max: true,
    evolvedWeapon: "infinite_corridor",
  },
  { baseWeapon: "laurel", passive: "metaglio_l", second: "metaglio_r", max: true, evolvedWeapon: "crimson_shroud" },
  { baseWeapon: "vento_sacro", partner: "bloody_tear", passive: "", evolvedWeapon: "fuwalafuwaloo" },
  { baseWeapon: "victory_sword", passive: "torronas_box", max: true, evolvedWeapon: "sole_solution" },
];
export const specialPassives: Record<string, VsPassiveDef> = {};
function passive(key: string, name: string, icon: string, vi: string, en: string) {
  specialPassives[key] = { key, name, icon, maxLevel: 9, perLevelDesc: { vi, en } };
}
passive("silver_ring", "Silver Ring", "⚪", "+5% diện tích và thời lượng", "+5% Area and Duration");
passive("gold_ring", "Gold Ring", "🟡", "+5% lời nguyền", "+5% Curse");
passive("metaglio_l", "Metaglio Left", "◀", "Tăng máu và hồi phục", "Increase HP and Recovery");
passive("metaglio_r", "Metaglio Right", "▶", "+5% lời nguyền", "+5% Curse");
passive(
  "torronas_box",
  "Torrona's Box",
  "📦",
  "Tăng sức mạnh, cấp cuối tăng lời nguyền",
  "Boost stats, final rank adds Curse",
);
for (const r of specialRecipes) {
  const base = book[r.baseWeapon]!;
  base.evolvesWith = r.partner || r.passive;
  base.evolvesInto = r.evolvedWeapon;
  book[r.evolvedWeapon]!.evolvesFrom = r.baseWeapon;
  if (r.partner && book[r.partner]) {
    book[r.partner]!.evolvesInto = r.evolvedWeapon;
    book[r.partner]!.evolvesWith = r.baseWeapon;
  }
  if (specialPassives[r.passive]) specialPassives[r.passive]!.evolvesWeapon = r.baseWeapon;
}
export const specialWeapons = book;
export const specialBases = Object.values(book)
  .filter((w) => !w.evolved)
  .map((w) => w.key);
