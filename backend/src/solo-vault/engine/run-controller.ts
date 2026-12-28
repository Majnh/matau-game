import type {SoloCommand,SoloProfile,Rank,Suit} from "../../contracts/solo";
import {secret256} from "../../core/fair-rng";
import {boss,catalog,discoveryPercent,give,legal,syncHand,type Run} from "./state";
import {decks,unlock} from "./catalog-decks";
import {stakes} from "./catalog-stakes";
import {bosses} from "./catalog-bosses";
import {setupChallenge,challenges} from "./catalog-challenges";
import {handLevels} from "./catalog-planets";
import {card,pay} from "./items";
import {numeric} from "./big-num";
import {draw,newAnte,refresh,rerollBoss,selectBlind,disableBoss} from "./blinds";
import {skip,play,cashOut,leaveShop} from "./round";
import {choose,openPack} from "./packs";
import {buy,buyVoucher,enterShop,reroll,updatePrices} from "./shop";
import {use} from "./consumables";
import {handBonus,onSale} from "./joker-events";
import {progress} from "./progress";

export function create(a:Extract<SoloCommand,{type:"startRun"}>,p:SoloProfile,admin=false,seed=secret256()):Run{
  const master=admin&&!!a.master;
  legal(master||!a.master&&a.ante===undefined&&a.bossKey===undefined);
  const challenge=a.challengeId!==undefined;
  if(challenge)legal(challenges[a.challengeId!]&&!a.seed&&(master||p.unlockAll||a.challengeId!<5+p.challenges.length));
  const i=decks.findIndex(d=>d.key===(challenge?"red":a.deckKey??"red"));
  const stake=stakes.findIndex(s=>s.key===(challenge?"white":a.stakeKey??"white"));
  legal(i>=0&&stake>=0&&(master||p.unlockAll||p.decks.includes(i)&&(!stake||p.wins[i]?.includes(stake-1))));
  const d=decks[i]!,key=d.key;
  const r:Run={
    schema:2,serial:0,streams:{},pile:[],played:[],bossHistory:{},bossRerolled:false,extinct:false,skips:0,unused:0,
    endless:false,baseSize:d.size,freeRolls:0,paidRoll:5,ectoplasm:0,pendingPacks:[],seen:[],extraVouchers:[],
    discardStart:0,voucherBought:false,phase:"BLIND_SELECT",deckKey:key,stakeKey:stakes[stake]!.key,challengeId:a.challengeId,
    seed:a.seed??seed,isSeeded:!!a.seed,master,ante:a.ante??1,round:0,blindSlot:"SMALL",
    blindStatuses:{SMALL:"CURRENT",BIG:"UPCOMING",BOSS:"UPCOMING"},upcomingTags:["",""],queuedTags:[],
    bossKey:"",bossDisabled:false,blindTarget:0,roundScore:0,handsLeft:d.hands,discardsLeft:d.discards-stakes[stake]!.discardPenalty,
    money:d.money,handSize:d.size,jokerSlotLimit:d.slots,consumableSlotLimit:d.capacity,handLevels:handLevels(),
    hand:[],fullDeck:[],jokers:[],consumables:[],vouchers:[...d.vouchers],cashOutLines:[],shopCards:[],shopVoucher:null,
    shopPacks:[],activePack:null,rerollCost:5,lastScoreSteps:[],runStats:{bestHandScore:0,mostPlayedHand:"High Card",
      cardsPlayed:0,cardsDiscarded:0,cardsPurchased:0,timesRerolled:0,newDiscoveries:0},
    progress:structuredClone(p.progress??{}),blindsSeen:[...p.blindsSeen??[]],known:[...p.discovered],debuffIds:[],playedHearts:[]
  };
  for(let suit=0;suit<4;suit++)for(let rank=2;rank<=14;rank++){
    if(key==="abandoned"&&rank>=11&&rank<=13)continue;
    const s=key==="checkered"?(suit%2?3:0):suit;
    r.fullDeck.push(key==="erratic"?card(r):card(r,rank as Rank,s as Suit));
  }
  if(key==="magic"){give(r,"tarot","The Fool");give(r,"tarot","The Fool")}
  if(key==="ghost")give(r,"spectral","Hex");
  if(challenge)setupChallenge(r);
  r.pile=r.fullDeck.map(c=>c.id);
  r.seen.push("deck-"+i);
  newAnte(r,bosses.find(b=>b.id===a.bossKey)?.key??a.bossKey);
  return r;
}
function reorder<T extends {id:number}>(items:T[],ids:number[]){
  legal(ids.length===items.length&&new Set(ids).size===ids.length);
  return ids.map(id=>{const x=items.find(v=>v.id===id);legal(x);return x});
}
function move(r:Run,p:SoloProfile,a:SoloCommand){
  const phase=r.phase;
  if(a.type==="cashOut"){legal(phase==="CASH_OUT");cashOut(r,p);return}
  if(a.type==="continueEndless"){legal(phase==="VICTORY");r.endless=true;r.shopVoucher=null;r.voucherBought=false;enterShop(r);return}
  legal(["SHOP","BLIND_SELECT","PLAYING_ROUND","PACK_OPEN"].includes(phase));
  switch(a.type){
    case "resumeRun":break;
    case "selectBlind":legal(phase==="BLIND_SELECT");r.discardStart=r.runStats.cardsDiscarded;selectBlind(r);break;
    case "skipBlind":legal(phase==="BLIND_SELECT");skip(r);break;
    case "rerollBoss":legal(phase==="BLIND_SELECT");rerollBoss(r);break;
    case "playHand":case "discardHand":legal(phase==="PLAYING_ROUND");play(r,a.ids,a.type==="discardHand");break;
    case "sortHand":r.hand.sort((x,y)=>a.by==="rank"?y.rank-x.rank||x.suit-y.suit:x.suit-y.suit||y.rank-x.rank);break;
    case "reorderHand":r.hand=reorder(r.hand,a.ids);break;
    case "reorderJokers":
      legal(r.jokers.every((j,i)=>!j.pinned||a.ids[i]===j.id));r.jokers=reorder(r.jokers,a.ids);break;
    case "sellJoker":{
      const j=r.jokers.find(x=>x.id===a.id);legal(j&&!j.eternal);
      r.money+=j.sellValue;r.jokers=r.jokers.filter(x=>x!==j);
      onSale(r,j);
      if(phase==="PLAYING_ROUND"&&(boss(r,"verdant_leaf")||r.blindSlot==="BOSS"&&j.order===77&&!j.disabled))disableBoss(r);
      break;
    }
    case "sellConsumable":case "useConsumable":{
      const item=r.consumables.find(x=>x.id===a.id);legal(item);
      r.consumables=r.consumables.filter(x=>x!==item);
      if(a.type==="useConsumable")use(r,item,a.targetCardIds);else {r.money+=item.sellValue;onSale(r)}
      break;
    }
    case "skipPack":case "pickPackOption":
      legal(phase==="PACK_OPEN");
      if(a.type==="pickPackOption")choose(r,a.id,a.targetCardIds);else choose(r);break;
    case "openPack":{
      const pack=r.shopPacks.find(x=>x.id===a.id);legal(phase==="SHOP"&&pack);
      pay(r,pack.cost);r.shopPacks=r.shopPacks.filter(x=>x!==pack);openPack(r,pack);break;
    }
    case "buyShopItem":legal(phase==="SHOP");buy(r,a.id,a.buyAndUse,a.targetCardIds);break;
    case "buyVoucher":legal(phase==="SHOP");buyVoucher(r);break;
    case "rerollShop":legal(phase==="SHOP");reroll(r);break;
    case "leaveShop":legal(phase==="SHOP");leaveShop(r);break;
    default:legal(false);
  }
  if(a.type==="openPack"||a.type==="buyVoucher")r.runStats.cardsPurchased++;
  updatePrices(r);
  if(r.phase==="PLAYING_ROUND"){
    if(r.blindSlot==="BOSS"&&!r.bossDisabled&&r.jokers.some(j=>j.order===149&&!j.disabled))disableBoss(r);
    if(!r.hand.length)draw(r,"discard");
    else refresh(r);
  }
}
export function transition(prev:Run|null,profile:SoloProfile,a:SoloCommand,admin=false,seed?:string){
  const p=structuredClone(profile);
  if(a.type==="profile"){
    if(a.prefs)p.prefs={...p.prefs,...a.prefs};
    if(a.language)p.language=a.language;
    if(a.tutorialSkipped!==undefined)p.tutorialSkipped=a.tutorialSkipped;
    if(a.unlockAll){
      p.unlockAll=true;
      p.decks=decks.map((_,idx)=>idx);
      const allKeys=[
        ...decks.map((_,idx)=>"deck-"+idx),
        ...catalog.jokers.map(j=>j.key),
        ...catalog.tarots,...catalog.planets,...catalog.spectrals,
        ...catalog.vouchers.map(v=>v.key),
      ];
      p.discovered=[...new Set([...p.discovered,...allKeys])];
      p.discoveryPercent=discoveryPercent(p);
    }
    return {profile:p,run:prev};
  }
  const run=a.type==="startRun"?create(a,p,admin,seed):structuredClone(prev);
  legal(run);
  if(a.type!=="startRun"){
    run.known=[...new Set([...p.discovered,...run.known??[]])];
    run.progress={...p.progress,...run.progress};
    syncHand(run);move(run,p,a);
    if(prev?.phase==="PLAYING_ROUND"&&run.phase==="PLAYING_ROUND"&&a.type!=="playHand")
      run.handSize+=handBonus(run)-handBonus(prev);
  }
  for(const j of [...run.jokers,...run.consumables])if(!run.seen.includes(j.key))run.seen.push(j.key);
  progress(run,prev,p,a);
  if(!run.isSeeded&&!run.master&&run.challengeId===undefined){
    for(const key of run.seen)if(!p.discovered.includes(key)){
      p.discovered.push(key);run.runStats.newDiscoveries++;
    }
    p.discoveryPercent=discoveryPercent(p);unlock(p);
    p.highScore=Math.max(p.highScore,Math.min(1e308,numeric(run.runStats.bestHandScore)));
    run.known=[...p.discovered];
  }
  return {run,profile:p};
}
