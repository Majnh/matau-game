import type {SoloCommand,SoloProfile} from "../../contracts/solo";
import {face,type Run} from "./state";
import {evaluate} from "./hand-eval";
import {numeric} from "./big-num";
import {tarots} from "./catalog-tarots";
import {planets} from "./catalog-planets";
import {vouchers} from "./catalog-vouchers";
const voucherMilestones:Record<string,readonly [string,number]>={
  "Overstock Plus":["spent",2500],Liquidation:["vouchers",10],"Glow Up":["editions",5],"Reroll Glut":["reroll",100],
  "Omen Globe":["tarotPack",25],Observatory:["planetPack",25],"Nacho Tong":["played",2500],Recyclomancy:["discarded",2500],
  "Tarot Tycoon":["tarot",50],"Planet Tycoon":["planet",50],"Money Tree":["interest",10],Antimatter:["blank",10],
  Illusion:["cards",20],Petroglyph:["ante",12],Palette:["small",1]
};
export function unlocked(r:Run,key:string){
  if(r.master||r.challengeId!==undefined||r.known.includes(key))return true;
  if(key==="Retcon")return r.blindsSeen.length>=25;
  const milestone=voucherMilestones[key];
  if(!milestone)return vouchers.some(v=>v.key===key&&!v.requires);
  return (r.progress[milestone[0]]??0)>=milestone[1];
}
export function progress(r:Run,prev:Run|null,p:SoloProfile,a:SoloCommand){
  const stats=r.progress;
  const inc=(key:string,n=1)=>stats[key]=(stats[key]??0)+n;
  const max=(key:string,n:number)=>stats[key]=Math.max(stats[key]??0,n);
  if(a.type==="selectBlind"){
    r.playedHearts=[];
    const key=r.blindSlot==="BOSS"?r.bossKey:r.blindSlot;
    if(!r.blindsSeen.includes(key))r.blindsSeen.push(key);
  }
  if(a.type==="startRun")stats.streak=0;
  if(a.type==="playHand"||a.type==="discardHand"){
    inc("played",r.runStats.cardsPlayed-prev!.runStats.cardsPlayed);
    inc("discarded",r.runStats.cardsDiscarded-prev!.runStats.cardsDiscarded);
    if(r.phase==="CASH_OUT"){
      const interest=r.cashOutLines.find(l=>l.labelKey==="interest")?.amount;
      const cap=r.vouchers.includes("Money Tree")?20:r.vouchers.includes("Seed Money")?10:5;
      if(interest!==undefined&&interest>=cap)inc("streak");else stats.streak=0;
      max("interest",stats.streak!);
    }
  }

  const grant=(order:number)=>stats["joker"+order]=1;
  r.peakJokers=Math.max(r.peakJokers??0,r.jokers.length);
  if(r.phase==="GAME_OVER"&&prev?.phase!=="GAME_OVER"&&inc("losses")>=5)grant(107);
  if(a.type==="sellJoker"&&inc("jokersSold")>=20)grant(110);
  if((a.type==="sellJoker"||a.type==="sellConsumable")&&inc("cardsSold")>=50)grant(144);
  if(r.fullDeck.some(c=>c.enhancement==="gold"&&c.seal==="gold"))grant(112);
  if(a.type==="resumeRun"&&r.round>0)grant(114);
  if(r.ante>=4)grant(121);
  if(r.ante>=8)grant(122);
  if(r.money>=400)grant(139);
  if(r.fullDeck.filter(c=>c.enhancement).length>=16)grant(141);
  const found=new Set([...p.discovered,...r.seen]);
  if(tarots.every(k=>found.has(k)))grant(142);
  if(planets.every(k=>found.has(k)))grant(143);
  if(r.jokers.filter(j=>j.edition==="polychrome").length>=2)grant(145);
  for(const j of r.jokers)if(j.rarity===4)grant(j.order);
  if(prev&&(a.type==="playHand"||a.type==="discardHand")){
    const cards=prev.hand.filter(c=>a.ids.includes(c.id));
    const h=evaluate(cards,prev.jokers);
    if(a.type==="playHand"){
      inc("hands");inc("faces",cards.filter(c=>face(prev,c)).length);
      r.playedHearts.push(...cards.filter(c=>c.suit===0).map(c=>c.id));
      if(r.playedHearts.length&&r.fullDeck.every(c=>c.suit!==0||r.playedHearts.includes(c.id)))grant(140);
      if(cards.filter(c=>c.rank===7&&c.suit===1&&c.enhancement!=="stone").length>=4)grant(128);
      if(numeric(r.runStats.bestHandScore)>=1e8)grant(136);
      if(r.phase==="CASH_OUT"){
        const plays=r.handLevels.reduce((n,x)=>n+x.playedThisRound,0);
        if(plays===1&&(r.firstHandWins=(r.firstHandWins??0)+1)>=5)grant(111);
        if(r.blindSlot==="BOSS"&&plays===1&&r.discardStart===r.runStats.cardsDiscarded)grant(129);
      }
      if(stats.hands!>=200)grant(108);
      if(stats.faces!>=300)grant(109);
      if(cards.length===5&&cards.every(c=>c.enhancement==="gold"))grant(106);
      if(r.phase==="CASH_OUT"&&h.index===11)grant(115);
      if(numeric(r.runStats.bestHandScore)>=10000)grant(126);
      if(numeric(r.runStats.bestHandScore)>=1000000)grant(127);
    }else{
      if(h.index===3&&cards.length===5&&cards.every(c=>c.rank>=10))grant(138);
      if(cards.filter(c=>c.rank===11&&c.enhancement!=="stone").length>=5)grant(130);
    }
  }
  if(a.type==="cashOut"&&r.phase==="VICTORY"){
    grant(123);
    if(r.round<=12)grant(125);
    if(r.peakJokers<=4)grant(137);
    if(r.round<=18)grant(124);
    [10,8,4,7,6].forEach((index,i)=>{if(!r.handLevels[index]!.playedCount)grant(131+i)});
  }
  if(r.fullDeck.filter(c=>c.enhancement==="wild").length>=3)grant(113);
  if(r.fullDeck.filter(c=>c.enhancement==="glass").length>=5)grant(120);
  [2,0,3,1].forEach((s,i)=>{if(r.fullDeck.filter(c=>c.suit===s).length>=30)grant(116+i)});
  if(a.type==="rerollShop"){inc("reroll");inc("spent",prev!.rerollCost)}
  if(a.type==="buyShopItem"){
    const item=prev!.shopCards.find(x=>x.id===a.id)!;
    inc("spent",item.cost);
    if("set" in item)inc(item.set);else if("rank" in item)inc("cards");
  }
  if(a.type==="buyVoucher"){
    inc("spent",prev!.shopVoucher!.cost);
    if(prev!.shopVoucher!.key==="Blank")inc("blank");
  }
  if(a.type==="openPack")inc("spent",prev!.shopPacks.find(x=>x.id===a.id)!.cost);
  if(a.type==="pickPackOption"){
    const item=prev!.activePack!.options.find(x=>x.id===a.id)!;
    if("set" in item)inc(item.set+"Pack");
  }
  max("ante",r.ante);max("editions",r.jokers.filter(j=>j.edition).length);max("vouchers",r.vouchers.length);
  if(r.handSize<=5)stats.small=1;
  for(const j of [...r.jokers,...r.fullDeck])if(j.edition)stats[j.edition]=1;
  if(!r.master&&!r.isSeeded&&r.challengeId===undefined){
    p.progress={...stats};p.blindsSeen=[...r.blindsSeen];
  }
}
