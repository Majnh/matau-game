import {joker,give,type Run} from "./state";
export const challenges=["The Omelette","15 Minute City","Rich get Richer","On a Knife's Edge","X-ray Vision",
 "Mad World","Luxury Tax","Non-Perishable","Medusa","Double or Nothing","Typecast","Inflation","Bram Poker",
 "Fragile","Monolith","Blast Off","Five-Card Draw","Golden Needle","Cruelty","Jokerless"];
type Restrictions = {
  bannedCards:string[]; bannedVouchers:string[]; bannedTags:string[]; bannedBlinds:string[]; bannedPacks:string[];
};
// Save files use zero-based indices. Keep the published challenge number separate.
const restrictions:Record<number,Partial<Restrictions>>={
  1:{bannedVouchers:["Seed Money","Money Tree"],bannedCards:["To the Moon","Rocket","Golden Joker","Satellite"]},
  6:{bannedBlinds:["plant"]},
  8:{bannedBlinds:["verdant_leaf"],bannedCards:["Gros Michel","Cavendish","Ice Cream","Turtle Bean","Ramen","Diet Cola",
    "Seltzer","Popcorn","Mr. Bones","Invisible Joker","Luchador"]},
  11:{bannedBlinds:["verdant_leaf"]},
  12:{bannedVouchers:["Clearance Sale","Liquidation"]},
  14:{bannedCards:["Marble Joker","Vampire","Midas Mask","Certificate","The Magician","The Empress","The Hierophant",
    "The Chariot","The Devil","The Tower","The Lovers","Incantation","Grim","Familiar"],
    bannedVouchers:["Magic Trick","Illusion"],bannedTags:["Standard"],bannedPacks:["standard"]},
  16:{bannedVouchers:["Grabber","Nacho Tong"],bannedCards:["Burglar"]},
  17:{bannedCards:["Juggler","Troubadour","Turtle Bean"]},
  18:{bannedVouchers:["Grabber","Nacho Tong"],bannedCards:["Burglar"]},
  20:{bannedCards:["Judgement","Wraith","The Soul"],bannedTags:["Uncommon","Rare","Negative","Foil","Holographic",
    "Polychrome","Buffoon","Top-up"],bannedVouchers:["Antimatter"],bannedPacks:["buffoon"],
    bannedBlinds:["crimson_heart","verdant_leaf","amber_acorn"]}
};
export const challengeRules=challenges.map((name,id)=>({
  name,order:id+1,bannedCards:[],bannedVouchers:[],bannedTags:[],bannedBlinds:[],bannedPacks:[],...restrictions[id+1]
}));
const exclusions=challengeRules.map(({name,order,...lists})=>new Set(Object.values(lists).flat()));
export const allowed=(r:Run,k:string)=>!exclusions[r.challengeId??-1]?.has(k);
export function setupChallenge(r:Run){
  const add=(order:number,eternal=true,negative=false)=>{
    const j=joker(r,order);j.eternal=eternal;if(negative)j.edition="negative";r.jokers.push(j);
  };
  switch(r.challengeId){
    case 0:for(let i=0;i<5;i++)add(46,false);break;
    case 1:
      add(44);add(69);
      r.fullDeck=r.fullDeck.filter(c=>c.rank>3&&c.rank<14);
      r.fullDeck.push(...r.fullDeck.filter(c=>c.rank>=11).map(c=>({...c,id:++r.serial})));break;
    case 2:r.money=100;r.vouchers.push("Seed Money","Money Tree");break;
    case 3:add(21);r.jokers[0]!.pinned=true;break;
    case 5:add(37,true,true);add(42);r.fullDeck=r.fullDeck.filter(c=>c.rank<=9);break;
    case 6:r.handSize=r.baseSize=10;break;
    case 8:add(24);for(const c of r.fullDeck)if(c.rank>=11&&c.rank<=13)c.enhancement="stone";break;
    case 9:for(const c of r.fullDeck)c.seal="red";break;
    case 11:add(20,false);break;
    case 12:add(68);give(r,"tarot","The Emperor");give(r,"tarot","The Empress");r.vouchers.push("Magic Trick","Illusion");break;
    case 13:add(126,true,true);add(126,true,true);for(const c of r.fullDeck)c.enhancement="glass";break;
    case 14:add(75);add(24,true,true);break;
    case 15:add(55);add(74);r.jokerSlotLimit=4;r.vouchers.push("Planet Merchant","Planet Tycoon");break;
    case 16:add(62,false);add(1,false);r.handSize=r.baseSize=5;r.jokerSlotLimit=7;break;
    case 17:add(20,false);r.money=10;break;
    case 18:r.jokerSlotLimit=3;break;
    case 19:r.jokerSlotLimit=0;break;
  }
}
