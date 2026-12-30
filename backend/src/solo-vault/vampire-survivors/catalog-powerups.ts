import type {VsPowerUpKey} from "../../contracts/vampire-survivors";

const entry=(maxRank:number,baseCost:number)=>({maxRank,baseCost});
export const powerUps={
  might:entry(5,200), armor:entry(3,600), maxHp:entry(3,200), recovery:entry(5,200),
  cooldown:entry(2,900), area:entry(2,300), speed:entry(2,300), duration:entry(2,400),
  amount:entry(1,5000), moveSpeed:entry(2,100), magnet:entry(5,100), luck:entry(5,100),
  growth:entry(5,200), greed:entry(5,100), curse:entry(5,166), revival:entry(2,10000),
  reroll:entry(4,200), skip:entry(4,100), banish:entry(4,500), seal:entry(10,10000)
} satisfies Record<VsPowerUpKey,ReturnType<typeof entry>>;

export function powerUpPrice(baseCost:number,rankBought:number,totalRanksBought:number){
  return Math.floor(baseCost*(1+rankBought)*(1+totalRanksBought/10));
}
export function emptyRanks(){
  return Object.fromEntries(Object.keys(powerUps).map(k=>[k,0])) as Record<VsPowerUpKey,number>;
}
