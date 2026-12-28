import type {JokerInstance,PlayingCard} from "../../contracts/solo";
import {active,addCard,destroy,face,give,has,level,rack,room,space,type Run} from "./state";
import {acquire,available,card,newJoker,pickConsumableKey} from "./items";
import {pick} from "./rng";
import {evaluate} from "./hand-eval";
import {tarots} from "./catalog-tarots";
import {spectrals} from "./catalog-spectrals";

export function generate(r:Run,set:"tarot"|"spectral"="tarot"){
  if(!space(r))return;
  const pool=(set==="tarot"?tarots:spectrals.slice(0,-2)).filter(k=>available(r,k));
  return give(r,set,pickConsumableKey(r,set,set,pool));
}
export function handBonus(r:Run){
  return active(r,87).length+2*active(r,111).length-active(r,125).length-2*active(r,136).length+
    active(r,80).reduce((sum,j)=>sum+j.state.counter,0);
}
export function rollJokerTarget(r:Run,j:JokerInstance){
  const suited=r.fullDeck.filter(c=>c.enhancement!=="stone"),st=j.state;
  if(j.order===60)st.targetHand=pick(r,"todo",r.handLevels.flatMap((h,i)=>h.secretUnlocked?[i]:[]));
  if(j.order===99)st.targetSuit=pick(r,"ancient",([0,1,2,3] as const).filter(s=>s!==st.targetSuit));
  if(j.order===83)st.targetRank=suited.length?pick(r,"mail",suited).rank:14;
  if(j.order===103)st.targetSuit=suited.length?pick(r,"castle",suited).suit:0;
  if(j.order===127){
    const target=suited.length?pick(r,"idol",suited):undefined;
    st.targetSuit=target?.suit??0;st.targetRank=target?.rank??14;
  }
}
export function rolledTargets(r:Run){
  for(const j of r.jokers)rollJokerTarget(r,j);
}
export function onSelect(r:Run){
  for(const {effect:j,slot} of rack(r)){
    if(!j||!r.jokers.includes(slot)||!r.jokers.includes(j))continue;
    switch(j.order){
      case 47:r.handsLeft+=3;r.discardsLeft=0;break;
      case 24:addCard(r,{...card(r),enhancement:"stone"});break;
      case 21:{
        const i=r.jokers.indexOf(j)+1,other=r.jokers[i];
        if(j===slot&&other&&!other.eternal){j.state.mult+=2*other.sellValue;r.jokers.splice(i,1)}
        break;
      }
      case 64:if(j===slot&&r.blindSlot!=="BOSS"){
        j.state.xMult+=.5;
        const victims=r.jokers.filter(x=>x!==j&&!x.eternal);
        if(victims.length){
          const victim=pick(r,"madness",victims);
          r.jokers=r.jokers.filter(x=>x!==victim);
        }
      }break;
      case 67:for(let i=0;i<2&&room(r);i++)acquire(r,newJoker(r,1));break;
      case 142:generate(r);break;
    }
  }
  for(const j of r.jokers){
    const st=j.state;
    if(j.order===60&&st.targetHand===undefined||j.order===83&&st.targetRank===undefined||
      (j.order===99||j.order===103)&&st.targetSuit===undefined||
      j.order===127&&(st.targetSuit===undefined||st.targetRank===undefined))rollJokerTarget(r,j);
  }
}
export function certificate(r:Run){
  for(const {effect} of rack(r))if(effect?.order===112){
    const c=card(r);c.seal=pick(r,"certificate",["gold","red","blue","purple"] as const);
    addCard(r,c);r.hand.push(c);
  }
}
export function onDiscard(r:Run,cards:PlayingCard[],manual:boolean){
  const first=manual&&r.discardStart===r.runStats.cardsDiscarded;
  const suited=cards.filter(c=>c.enhancement!=="stone");
  for(const {effect:j,slot} of rack(r)){
    if(!j)continue;
    const st=j.state;
    if(j.order===57&&cards.filter(c=>face(r,c)).length>=3)r.money+=5;
    if(j.order===83)r.money+=5*suited.filter(c=>c.rank===st.targetRank).length;
    if(first&&j.order===144)level(r,evaluate(cards,r.jokers).index);
    if(j!==slot)continue;
    switch(j.order){
      case 58:st.mult=Math.max(0,st.mult-1);break;
      case 95:if(first&&cards.length===1&&r.hand.includes(cards[0]!)){destroy(r,cards[0]!);r.money+=3}break;
      case 100:st.xMult=(Math.round(st.xMult*100)-cards.length)/100;break;
      case 103:st.chips+=3*suited.filter(c=>c.suit===st.targetSuit||c.enhancement==="wild"||
        has(r,113)&&c.suit%2===(st.targetSuit??0)%2).length;break;
      case 130:st.xMult+=.5*suited.filter(c=>c.rank===11).length;break;
      case 148:st.counter+=cards.length;st.xMult=1+Math.floor(st.counter/23);break;
    }
  }
  r.jokers=r.jokers.filter(j=>j.order!==100||j.state.xMult>1||j.eternal);
}
export function onSale(r:Run,j?:JokerInstance){
  for(const fire of active(r,105))fire.state.xMult+=.25;
  if(!j||j.disabled)return;
  if(j.order===94)r.queuedTags.push("Double");
  if(j.order===137&&j.state.counter>=2&&r.jokers.length&&room(r)){
    const copy=structuredClone(pick(r,"invisible",r.jokers));
    if(copy.edition==="negative")delete copy.edition;
    if(copy.perishableRoundsLeft!==undefined){copy.perishableRoundsLeft=5;copy.disabled=false}
    if(copy.order===137)copy.state.counter=0;
    copy.id=++r.serial;acquire(r,copy);
  }
}
export function endRound(r:Run,line:(key:string,amount:number)=>void){
  const boss=r.blindSlot==="BOSS";
  line("Cloud 9",active(r,73).length*r.fullDeck.filter(c=>c.rank===9&&c.enhancement!=="stone").length);
  line("Golden Joker",active(r,90).length*4);
  line("Satellite",active(r,139).length*(r.runStats.planetsUsed?.length??0));
  const gifts=active(r,79).length;
  for(const item of [...r.jokers,...r.consumables]){
    item.extraSellValue=(item.extraSellValue??0)+gifts;item.sellValue+=gifts;
  }
  for(const j of active(r,137))j.state.counter=Math.min(2,j.state.counter+1);
  for(const j of active(r,130))j.state.xMult=1;
  if(boss)for(const j of active(r,105))j.state.xMult=1;
  rolledTargets(r);
  r.jokers=r.jokers.filter(j=>{
    if(j.disabled)return true;
    if(j.order===80)return --j.state.counter>0;
    if(j.order===97)return (j.state.mult-=4)>0;
    return true;
  });
}
