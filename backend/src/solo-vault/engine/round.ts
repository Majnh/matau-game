import {active,boss,legal,owns,rack,room,type Run,level} from "./state";
import {chance,pick} from "./rng";
import {decks,unlock} from "./catalog-decks";
import {stakes} from "./catalog-stakes";
import {freePacks} from "./catalog-tags";
import {newAnte,nextBoss,target,draw,discarded,heart} from "./blinds";
import {openPack} from "./packs";
import {enterShop,takeTag} from "./shop";
import {acquire,newJoker} from "./items";
import {numeric} from "./big-num";
import {endRound} from "./joker-events";
import {scoreHand} from "./scoring";
import type {SoloProfile} from "../../contracts/solo";

function advance(r:Run){
  if(r.blindSlot==="BOSS"){r.ante++;newAnte(r);return}
  r.blindSlot=r.blindSlot==="SMALL"?"BIG":"BOSS";r.blindStatuses[r.blindSlot]="CURRENT";
  target(r);
}
export function skip(r:Run){
  legal(r.blindSlot!=="BOSS");
  const tag=r.upcomingTags[r.blindSlot==="SMALL"?0:1];
  r.runStats.blindsSkipped=++r.skips;r.blindStatuses[r.blindSlot]="SKIPPED";advance(r);
  let count=1;
  if(tag!=="Double")while(takeTag(r,"Double"))count++;
  while(count--){
    const packType=freePacks[tag];
    if(packType)r.pendingPacks.push({id:++r.serial,packType,size:tag==="Ethereal"?"normal":"mega",cost:0});
    else switch(tag){
      case "Speed":r.money+=5*r.skips;break;
      case "Handy":r.money+=r.handLevels.reduce((n,h)=>n+h.playedCount,0);break;
      case "Garbage":r.money+=r.unused;break;
      case "Economy":r.money+=Math.max(0,Math.min(40,r.money));break;
      case "Boss":nextBoss(r);target(r);break;
      case "Orbital":level(r,pick(r,"orbital",r.handLevels.flatMap((h,i)=>h.secretUnlocked?[i]:[])),3);break;
      case "Top-up":for(let i=0;i<2&&room(r);i++)acquire(r,newJoker(r,1));break;
      default:r.queuedTags.push(tag);
    }
  }
  const p=r.pendingPacks.shift();if(p)openPack(r,p);
}
function win(r:Run){
  r.phase="CASH_OUT";r.blindStatuses[r.blindSlot]="DEFEATED";
  r.cashOutLines=[];r.unused+=r.discardsLeft;
  const green=r.deckKey==="green",isBoss=r.blindSlot==="BOSS";
  const line=(labelKey:string,amount:number,count?:number)=>{if(amount)r.cashOutLines.push({labelKey,count,amount})};
  if(r.challengeId!==0&&(r.challengeId!==18||isBoss))line(r.blindSlot,isBoss?(r.ante%8===0?8:5):r.blindSlot==="BIG"?4:stakes.find(x=>x.key===r.stakeKey)!.small);
  if(r.challengeId!==0&&r.challengeId!==5)line("hands",r.handsLeft*(green?2:1),r.handsLeft);
  if(green)line("discards",r.discardsLeft,r.discardsLeft);
  if(r.runStats.cardsDiscarded===r.discardStart)line("Delayed Gratification",2*r.discardsLeft*active(r,35).length);
  for(const j of active(r,74)){if(isBoss)j.state.counter+=2;line("Rocket",1+j.state.counter)}
  endRound(r,line);
  if(isBoss){
    if(r.challengeId===10&&r.ante===4){r.jokerSlotLimit=0;for(const j of r.jokers)j.eternal=true}
    if(r.deckKey==="anaglyph")r.queuedTags.push("Double");
    while(takeTag(r,"Investment"))line("Investment",25);
  }
  for(const j of active(r,46)){j.extraSellValue+=3;j.sellValue+=3}
  line("rental",-3*r.jokers.filter(j=>j.rental).length);
  if(!green&&r.challengeId!==0&&r.challengeId!==5)line("interest",(1+active(r,84).length)*Math.min(owns(r,"Money Tree")?20:owns(r,"Seed Money")?10:5,Math.max(0,Math.floor(r.money/5))));
  r.jokers=r.jokers.filter(j=>{
    if(!j.disabled&&!j.eternal&&j.order===38&&chance(r,"banana",6)){r.extinct=true;return false}
    if(!j.disabled&&!j.eternal&&j.order===61&&chance(r,"banana",1000))return false;
    if(j.perishableRoundsLeft)j.perishableRoundsLeft--;
    j.disabled=j.perishableRoundsLeft===0;j.faceDown=false;
    return true;
  });
  for(const c of r.fullDeck){c.faceDown=false;c.debuffed=r.debuffIds.includes(c.id)}
  r.handSize=r.baseSize;delete r.forcedCardId;
}
export function play(r:Run,ids:number[],discard:boolean){
  const selected=r.hand.filter(c=>ids.includes(c.id));
  legal(selected.length===ids.length&&ids.length>=1&&ids.length<=5&&(!r.forcedCardId||ids.includes(r.forcedCardId)));
  if(discard){
    legal(r.discardsLeft>0);r.discardsLeft--;if(r.challengeId===17)r.money--;
    discarded(r,ids,true);draw(r,"discard");return;
  }
  for(const c of selected)c.faceDown=false;
  r.hand=r.hand.filter(c=>!ids.includes(c.id));
  if(boss(r,"hook"))for(let i=0;i<2&&r.hand.length;i++)discarded(r,[pick(r,"hook",r.hand).id]);
  scoreHand(r,selected);
  if(r.challengeId===9)r.debuffIds=[...new Set([...r.debuffIds,...ids])];
  r.played=[...new Set([...r.played,...ids])];
  if(r.blindTarget!=="naneinf"&&numeric(r.roundScore)>=numeric(r.blindTarget)){win(r);return}
  if(!r.handsLeft||(!r.hand.length&&!r.pile.length)){
    const bones=active(r,107)[0];
    if(bones&&numeric(r.roundScore)>=numeric(r.blindTarget)/4){
      r.jokers=r.jokers.filter(j=>j!==bones);win(r);return;
    }
    r.phase="GAME_OVER";r.runStats.defeatedBy=r.blindSlot==="BOSS"?r.bossKey:r.blindSlot;return;
  }
  heart(r);draw(r,"play");
}
export function cashOut(r:Run,p:SoloProfile){
  r.money+=r.cashOutLines.reduce((n,l)=>n+l.amount,0);
  if(r.blindSlot==="BOSS"&&r.ante===8&&!r.endless){
    if(!r.master&&!r.isSeeded&&r.challengeId!==undefined){
      if(!p.challenges.includes(r.challengeId))p.challenges.push(r.challengeId);
    }else if(!r.master&&!r.isSeeded){
      const wins=(p.wins[decks.findIndex(x=>x.key===r.deckKey)]??=[]),i=stakes.findIndex(x=>x.key===r.stakeKey);
      if(!wins.includes(i))wins.push(i);
      unlock(p);
    }
    r.phase="VICTORY";return;
  }
  if(r.blindSlot==="BOSS"){r.shopVoucher=null;r.voucherBought=false}
  enterShop(r);
}
export function leaveShop(r:Run){
  for(const s of rack(r))if(s.effect?.order===150&&r.consumables.length){
    const item=pick(r,"perkeo",r.consumables);
    r.consumables.push({...item,id:++r.serial,negative:true});
  }
  r.phase="BLIND_SELECT";r.shopCards=[];r.shopPacks=[];r.extraVouchers=[];
  r.roundScore=0;r.lastScoreSteps=[];r.cashOutLines=[];
  r.pile=r.fullDeck.map(c=>c.id);
  advance(r);
}
