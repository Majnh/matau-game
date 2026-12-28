import type {SoloProfile} from "../../contracts/solo";
const keys=["red","blue","yellow","green","black","magic","nebula","ghost","abandoned","checkered","zodiac","painted","anaglyph","plasma","erratic"];
const discoveries=[0,20,50,75,100],stakeWins=[1,2,3,4,6];
export const decks=keys.map((key,i)=>({
  key,unlock:i<5?"discover:"+discoveries[i]:i<10?"win:"+keys[i-5]:"stake:"+stakeWins[i-10],
  hands:4+Number(key==="blue")-Number(key==="black"),discards:3+Number(key==="red"),
  size:key==="painted"?10:8,slots:5+Number(key==="black")-Number(key==="painted"),
  money:key==="yellow"?14:4,capacity:2+Number(key==="magic")-Number(key==="nebula"),
  vouchers:key==="magic"?["Crystal Ball"]:key==="nebula"?["Telescope"]:key==="zodiac"?["Tarot Merchant","Planet Merchant","Overstock"]:[]
}));
export function unlock(p:SoloProfile){
  if(p.unlockAll){p.decks=keys.map((_,i)=>i);return}
  const earned=keys.flatMap((_,i)=>(i<5?p.discovered.length>=discoveries[i]!:i<10?(p.wins[i-5]?.length??0)>0:
    p.wins.some(w=>w.some(s=>s>=stakeWins[i-10]!)))?[i]:[]);
  for(const id of earned)if(!p.decks.includes(id))p.decks.push(id);
}
