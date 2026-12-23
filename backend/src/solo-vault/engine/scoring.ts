import type {PlayingCard} from "../../contracts/solo";
import {evaluate} from "./hand-eval";
import {ScoreContext} from "./score-context";
import {beforeCards,scoreJokers} from "./scoring-jokers";
import {scoreCards} from "./scoring-cards";
import {big,plus,times,value,numeric,formatScore} from "./big-num";
import {boss,destroy,give,level,owns,type Run} from "./state";
import {chance} from "./rng";
import {planets} from "./catalog-planets";

// Played cards have already moved out of the hand. All mutations occur on the pending save.
export function scoreHand(r:Run,played:PlayingCard[]){
  const hand=evaluate(played,r.jokers),i=hand.index,h=r.handLevels[i]!;
  const ctx=new ScoreContext(r,hand);
  const first=r.handLevels.every(v=>!v.playedThisRound);
  const most=r.handLevels.every(v=>v.playedCount<=h.playedCount);
  r.handsLeft--;
  r.runStats.cardsPlayed+=played.length;
  h.playedCount++;h.playedThisRound++;h.secretUnlocked=true;
  r.runStats.mostPlayedHand=r.handLevels.reduce((a,b)=>b.playedCount>a.playedCount?b:a).name;
  const matador=()=>{
    for(const s of ctx.slots)if(s.effect?.order===129)ctx.trigger(s,"money",8);
  };
  if(boss(r,"psychic")&&played.length!==5||boss(r,"eye")&&h.playedThisRound>1||
     boss(r,"mouth")&&r.mouth!==undefined&&r.mouth!==i){
    matador();ctx.emit("boss",r.bossKey,"blocked","Not Allowed!");
    return 0;
  }
  r.mouth??=i;
  const lowered=boss(r,"arm")&&h.level>1;
  if(lowered){level(r,i,-1);ctx.emit("boss","arm","level",-1)}
  if(boss(r,"tooth"))ctx.emit("boss","tooth","money",-played.length);
  if(boss(r,"ox")&&r.ox===h.name)ctx.emit("boss","ox","money",-r.money);
  if(boss(r,"flint")||boss(r,"ox")&&r.ox===h.name||lowered||
    ["plant","pillar","verdant_leaf","club","window","goad","head"].some(k=>boss(r,k))&&hand.involvedCards.some(c=>c.debuffed))
    matador();
  beforeCards(ctx,played,first,most);
  const divisor=boss(r,"flint")?2:1;
  ctx.chips=big(h.chips/divisor);ctx.mult=big(h.mult/divisor);
  ctx.emit("hand",h.name,"level","Lv. "+h.level);
  if(divisor===2)ctx.emit("boss","flint","debuff","÷2");
  scoreCards(ctx);
  scoreJokers(ctx,played);
  ctx.phase=4;
  if(owns(r,"Observatory"))for(const c of r.consumables){
    if(c.set==="planet"&&c.key===planets[i])ctx.emit("consumable",c.id,"xmult",1.5);
  }
  ctx.phase=5;
  if(r.deckKey==="plasma"){
    const avg=value(times(plus(ctx.chips,ctx.mult),big(.5)),true);
    ctx.chips=ctx.mult=big(avg);
    ctx.emit("deck","plasma","balance","Balance!");
  }
  if(r.challengeId===2&&numeric(value(ctx.chips))>r.money)ctx.chips=big(Math.max(0,r.money));
  const score=value(times(ctx.chips,ctx.mult),true);
  r.roundScore=value(plus(big(r.roundScore),big(score)),true);
  if(numeric(score)>numeric(r.runStats.bestHandScore))r.runStats.bestHandScore=score;
  ctx.emit("hand",h.name,"chips",formatScore(score));
  for(const c of hand.involvedCards)if(!c.debuffed&&r.fullDeck.some(x=>x.id===c.id)&&c.enhancement==="glass"&&chance(r,"glass",4)){
    destroy(r,c);ctx.emit("card",c.id,"shatter","Broken!");
  }
  r.jokers=r.jokers.filter(j=>{
    if(j.disabled)return true;
    if(j.order===50)return (j.state.chips-=5)>0;
    if(j.order===102)return --j.state.counter>0;
    if(j.order===25)j.state.counter=j.state.counter?j.state.counter-1:5;
    return true;
  });
  if(r.blindTarget!=="naneinf"&&numeric(r.roundScore)>=numeric(r.blindTarget)){
    const mime=ctx.slots.filter(s=>s.effect?.order===19).length;
    for(const c of r.hand)if(!c.debuffed){
      for(let k=0;k<=mime+Number(c.seal==="red");k++){
        if(c.seal==="blue"&&give(r,"planet",planets[i]!))ctx.emit("held_card",c.id,"level",planets[i]!);
        if(c.enhancement==="gold")ctx.emit("held_card",c.id,"money",3);
      }
    }
  }
  return score;
}
