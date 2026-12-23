import {allowed} from "./catalog-challenges";
import {shuffle} from "../../core/fair-rng";
import {active,boss,face,has,legal,owns,type Run} from "./state";
import {chance,deal,pick} from "./rng";
import {pay} from "./items";
import {decks} from "./catalog-decks";
import {stakes,anteBase} from "./catalog-stakes";
import {bosses} from "./catalog-bosses";
import {laterTags,tags} from "./catalog-tags";
import {certificate,generate,handBonus,onDiscard,onSelect} from "./joker-events";
import {big,value} from "./big-num";

export function target(r:Run){
  const b=bosses.find(x=>x.key===r.bossKey)!;
  const factor=r.blindSlot==="SMALL"?1:r.blindSlot==="BIG"?1.5:r.bossDisabled&&b.factor>2?2:b.factor;
  r.blindTarget=value(big(anteBase(r.stakeKey,r.ante)*factor*(r.deckKey==="plasma"?2:1)),true);
}
export function nextBoss(r:Run){
  const list=bosses.filter(x=>allowed(r,x.key)&&x.finisher===(r.ante>0&&r.ante%8===0)&&x.minAnte<=Math.max(1,r.ante)&&x.key!==r.bossKey);
  const least=Math.min(...list.map(x=>r.bossHistory[x.key]??0));
  r.bossKey=pick(r,"boss",list.filter(x=>(r.bossHistory[x.key]??0)===least)).key;
  r.bossHistory[r.bossKey]=least+1;
}
export function newAnte(r:Run,forced?:string){
  r.blindSlot="SMALL";r.blindStatuses={SMALL:"CURRENT",BIG:"UPCOMING",BOSS:"UPCOMING"};
  r.bossDisabled=false;r.bossRerolled=false;r.played=[];
  r.extraVouchers=[];
  if(forced){legal(allowed(r,forced)&&bosses.some(b=>b.key===forced));r.bossKey=forced}else nextBoss(r);
  const tag=()=>pick(r,"tag",tags.filter(k=>{
    if(!allowed(r,k)||r.ante<=1&&laterTags.has(k))return false;
    if(r.master||r.challengeId!==undefined)return true;
    if(k==="Rare")return r.known.includes("j_blueprint");
    if(["Foil","Holographic","Negative","Polychrome"].includes(k))return !!r.progress[k==="Holographic"?"holo":k.toLowerCase()];
    return true;
  }));
  r.upcomingTags=[tag(),tag()];
  target(r);
}
export function rerollBoss(r:Run){
  legal(owns(r,"Retcon")||owns(r,"Director's Cut")&&!r.bossRerolled);
  pay(r,10);nextBoss(r);r.bossRerolled=true;target(r);
}
export function refresh(r:Run){
  const suit=["head","club","window","goad"].indexOf(r.bossKey);
  for(const c of r.fullDeck){
    c.debuffed=r.debuffIds.includes(c.id)||r.phase==="PLAYING_ROUND"&&r.blindSlot==="BOSS"&&!r.bossDisabled&&(
      suit>=0&&c.enhancement!=="stone"&&(c.suit===suit||c.enhancement==="wild"||has(r,113)&&suit%2===c.suit%2)||
      boss(r,"plant")&&face(r,c)||boss(r,"pillar")&&r.played.includes(c.id)||boss(r,"verdant_leaf"));
  }
}
function roundLimits(r:Run){
  const d=decks.find(x=>x.key===r.deckKey)!,st=stakes.find(x=>x.key===r.stakeKey)!;
  const bonus=(...keys:string[])=>keys.filter(k=>owns(r,k)).length;
  const hands=r.challengeId===15?2:r.challengeId===17?1:d.hands;
  const discards=r.challengeId===15?2:r.challengeId===16||r.challengeId===17?6:r.challengeId!==undefined?3:d.discards;
  return {
    hands:Math.max(1,hands+bonus("Grabber","Nacho Tong")-bonus("Hieroglyph")-active(r,111).length),
    discards:Math.max(0,discards-st.discardPenalty+bonus("Wasteful","Recyclomancy")-bonus("Petroglyph")+
      active(r,88).length+3*active(r,125).length)
  };
}
export function disableBoss(r:Run){
  if(boss(r,"manacle"))r.handSize++;
  if(boss(r,"water")&&!has(r,47))r.discardsLeft=roundLimits(r).discards;
  if(boss(r,"needle"))r.handsLeft+=roundLimits(r).hands-1;
  r.bossDisabled=true;delete r.forcedCardId;
  for(const j of r.jokers){j.disabled=j.perishableRoundsLeft===0;j.faceDown=false}
  for(const c of r.hand)c.faceDown=false;
  refresh(r);target(r);
}
export function heart(r:Run){
  if(!boss(r,"crimson_heart"))return;
  const choices=r.jokers.filter(j=>!j.disabled);
  for(const j of r.jokers)j.disabled=j.perishableRoundsLeft===0;
  if(choices.length)pick(r,"heart",choices).disabled=true;
  else if(r.jokers.length===1)r.jokers[0]!.disabled=true;
}
export function draw(r:Run,reason:"first"|"play"|"discard"){
  let count=reason!=="first"&&boss(r,"serpent")?3:r.handSize-r.hand.length;
  while(count-->0&&r.pile.length){
    const id=r.pile.pop(),c=r.fullDeck.find(v=>v.id===id)!;
    c.faceDown=r.challengeId===4&&chance(r,"xray",4)||boss(r,"house")&&reason==="first"||boss(r,"fish")&&reason==="play"||
      boss(r,"mark")&&face(r,c)||boss(r,"wheel")&&chance(r,"faceDown",7);
    r.hand.push(c);
  }
  if(boss(r,"cerulean_bell")&&r.hand.length&&!r.hand.some(c=>c.id===r.forcedCardId))
    r.forcedCardId=pick(r,"bell",r.hand).id;
  refresh(r);
  if(!r.hand.length){r.phase="GAME_OVER";r.runStats.defeatedBy=r.blindSlot==="BOSS"?r.bossKey:r.blindSlot}
}
export function selectBlind(r:Run){
  r.phase="PLAYING_ROUND";r.round++;r.roundScore=0;r.lastScoreSteps=[];
  r.bossDisabled=r.blindSlot==="BOSS"&&has(r,149);
  target(r);
  delete r.mouth;delete r.forcedCardId;r.ox=r.runStats.mostPlayedHand;
  for(const h of r.handLevels)h.playedThisRound=0;
  const limits=roundLimits(r);
  r.handsLeft=boss(r,"needle")?1:limits.hands;
  r.discardsLeft=boss(r,"water")?0:limits.discards;
  r.handSize=r.baseSize-(r.challengeId===6?Math.max(0,Math.floor(r.money/5)):0)-Number(boss(r,"manacle"))+3*r.queuedTags.filter(t=>t==="Juggle").length;
  r.queuedTags=r.queuedTags.filter(t=>t!=="Juggle");
  r.discardStart=r.runStats.cardsDiscarded;
  if(boss(r,"amber_acorn")){
    const pinned=r.jokers.find(j=>j.pinned);
    r.jokers=shuffle(r.jokers,r.seed,"acorn/"+r.round);
    if(pinned)r.jokers=[pinned,...r.jokers.filter(j=>j!==pinned)];
    for(const j of r.jokers)j.faceDown=true;
  }
  heart(r);
  onSelect(r);
  r.handSize+=handBonus(r);
  deal(r);certificate(r);draw(r,"first");
}
export function discarded(r:Run,ids:number[],manual=false){
  const cards=r.hand.filter(c=>ids.includes(c.id));
  onDiscard(r,cards,manual);
  for(const c of cards)if(c.seal==="purple"&&!c.debuffed&&r.hand.includes(c))generate(r);
  r.hand=r.hand.filter(c=>!ids.includes(c.id));r.runStats.cardsDiscarded+=ids.length;
}
