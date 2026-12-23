import type {MaTauGamePlugin} from "../../contracts";
import type {SoloCommand} from "../../contracts/solo";
import {initial,type Run} from "./state";
import {create,transition} from "./run-controller";
import {evaluate} from "./hand-eval";
import {expose} from "../saves";

function invariant(s:Run){
  const ids=new Set(s.fullDeck.map(c=>c.id)),live=[...s.hand.map(c=>c.id),...s.pile];
  if(ids.size!==s.fullDeck.length||live.length!==new Set(live).size||live.some(i=>!ids.has(i)))return "Deck conservation";
  if(s.handsLeft<0||s.discardsLeft<0)return "Negative action count";
  return null;
}
function bot(s:Run):SoloCommand{
  if(s.phase==="BLIND_SELECT")return {type:"selectBlind"};
  if(s.phase==="CASH_OUT")return {type:"cashOut"};
  if(s.phase==="SHOP"){
    const j=s.shopCards.find(c=>"order" in c&&s.jokers.length<s.jokerSlotLimit&&c.cost<=s.money);
    return j?{type:"buyShopItem",id:j.id}:{type:"leaveShop"};
  }
  const sorted=s.hand.slice().sort((a,b)=>b.rank-a.rank);
  const count=(v:number)=>sorted.filter(c=>c.rank===v).length;
  const options=[sorted.slice().sort((a,b)=>count(b.rank)-count(a.rank)),sorted,...[0,1,2,3].map(i=>sorted.filter(c=>c.suit===i))];
  let best=-1,ids:number[]=[];
  for(const list of options){
    const subset=list.slice(0,5);
    if(!subset.length||s.forcedCardId&&!subset.some(c=>c.id===s.forcedCardId))continue;
    const h=evaluate(subset,s.jokers),base=s.handLevels[h.index]!;
    const points=(base.chips+h.involvedCards.reduce((sum,c)=>sum+Math.min(c.rank,10),0))*base.mult;
    if(points>best){best=points;ids=subset.map(c=>c.id)}
  }
  return {type:"playHand",ids:ids.length?ids:[s.forcedCardId!]};
}
const title={vi:"Balatro",en:"Balatro"};
// Test-only adapter, never registered with the multiplayer room.
export const audit:MaTauGamePlugin<Run,SoloCommand,unknown>={
  manifest:{slug:"solo-balatro",family:"press-your-luck",title,tagline:title,minPlayers:1,maxPlayers:1,
    estimatedMinutes:[10,30],difficulty:2,settingsSchema:[],recommendationsByPlayerCount:[],
    theme:{id:"solo",tablePrimaryHex:"#123",tableSecondaryHex:"#345",accentGlowHex:"#ffa",cardBackAccentHex:"#9ff",
      ambientParticle:"sparks",surfaceStyle:"arcane-felt"}},
  getRecommendedSettings:()=>({}),
  setupMatch:({seed})=>create({type:"startRun"},initial(),false,seed),
  getBotAction:bot,getPendingActorIds:()=>["p1"],
  applyAction:(s,_,a)=>transition(s,initial(),a).run!,
  isMatchOver:s=>s.phase==="GAME_OVER"||s.phase==="VICTORY",
  checkInvariant:invariant,getPlayerView:expose,getSpectatorView:()=>null,
  getForbiddenTokensForViewer:s=>[s.seed,'"streams":','"pile":'],
  settleMatch:s=>({mode:"HIGHEST_COMBO",headline:title,subheadline:title,entries:[{
    playerId:"p1",displayName:"Bot",rank:1,isWinner:s.phase==="VICTORY",fateSummary:title,totalMatchPoints:Number(s.runStats.bestHandScore),
    sessionScoreDelta:Number(s.runStats.bestHandScore),pointBreakdown:[{label:title,points:Number(s.runStats.bestHandScore)}]
  }]})
};
