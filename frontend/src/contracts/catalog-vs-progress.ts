/**
 * [AUTO-SYNCED CONTRACT FILE — DO NOT EDIT DIRECTLY IN FRONTEND]
 * Source of truth: backend/src/contracts/
 * Run `npm run sync` from the repository root after modifying contracts.
 */

export const mainStages = ["mad_forest","inlaid_library","dairy_plant","gallo_tower","cappella_magna"];
export function stageTimeLimit(stageKey: string): number {
  return stageKey === "moongolow" ? 900 : 1800;
}
export const coffinHeroes = ["pugnala","giovanna","poppea","concetta","zi_assunta"];
export const allStages = [...mainStages, "moongolow", "bone_zone"];
export const floorLoot = {
  gem_blue:["💎","Ngọc lam","Blue gem"], gem_green:["💚","Ngọc lục","Green gem"], gem_red:["♦","Ngọc đỏ","Red gem"],
  chest:["🎁","Rương","Treasure chest"], coin_gold:["🪙","Vàng","Gold"], pickup_chicken:["🍗","Gà quay","Floor chicken"],
  pickup_clock:["⏱","Đồng hồ","Orologion"], pickup_rosary:["✝","Tràng hạt","Rosary"], pickup_vacuum:["🧲","Máy hút","Vacuum"]
} as const;
// Sigma's own equipment cannot be required for recruiting her.
export const collectionGoal = [
  "whip","bloody_tear","magic_wand","holy_wand","knife","thousand_edge","axe","death_spiral",
  "cross","heaven_sword","king_bible","unholy_vespers","fire_wand","hellfire","garlic","soul_eater",
  "runetracer","no_future","lightning_ring","thunder_loop","santa_water","la_borra","pentagram","gorgeous_moon",
  "gatti_amari","vicious_hunger","song_of_mana","mannajja","shadow_pinion","valkyrie_turner",
  "peachone","ebony_wings","vandalier","phiera","eight_sparrow","phieraggi","clock_lancet","infinite_corridor",
  "laurel","crimson_shroud","bone","cherry_bomb","carrello","celestial_dusting","vento_sacro","fuwalafuwaloo",
  "spinach","armor","hollow_heart","pummarola","empty_tome","candelabrador","bracer","spellbinder","duplicator",
  "wings","attractorb","clover","crown","stone_mask","skull_omaniac","tiragisu","silver_ring","gold_ring",
  "metaglio_l","metaglio_r","torronas_box",...Object.keys(floorLoot)
];
export const modifierGoals = {
  hyper:["Hạ trùm phút 25","Defeat a minute 25 boss"],
  hurry:["Mở Thư Viện Cổ","Unlock Inlaid Library"],
  arcanas:["Mở Gallo Tower","Unlock Gallo Tower"],
  inverse:["Sống 15 phút ở Cappella Magna","Survive 15 minutes in Cappella Magna"],
  endless:["Sống 30 phút ở một màn chính","Survive 30 minutes on a main stage"],
  limitBreak:["Tiến hóa một vũ khí","Evolve a weapon"],
} as const;
