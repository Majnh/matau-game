import {vnd} from "../contracts/playing";
import { z } from "zod";
import { FiniteDeck, shuffle } from "../core/fair-rng";
import type { BilingualText, GameManifest, MaTauGamePlugin, MatchResult } from "../contracts";
import { text, matchSettings, type Setup } from "../contracts/game-config";
import type { CardMove, PlayingView, Option } from "../contracts/playing";

export const pack = Array.from({length:52},(_,i)=>"@"+("SHCD"[i%4])+String(1+Math.floor(i/4)).padStart(2,"0"));
export const rank=(c:string)=>Number(c.slice(2));
export const suit=(c:string)=>c[1]!;
export const face=(c:string)=>" A23456789TJQK"[rank(c)]!.replace("T","10")+"♠♥♣♦"["SHCD".indexOf(suit(c))];
export const show=(cards:string[])=>cards.map(face).join(" ");
export const option=(type:string,vi:string,en:string):Option=>({type,label:text(vi,en)});
export const sum=(xs:number[])=>xs.reduce((a,b)=>a+b,0);
export type Player={id:string;name:string;hand:string[];net:number;lines:{label:BilingualText;points:number}[]};
export type Base={
  players:Player[]; deck:ReturnType<FiniteDeck<string>["snapshot"]>; spent:string[];
  turn:number;actor:number;dealer:number;over:boolean;unit:number;note:BilingualText;
};
export function deal(input:Setup, manifest:GameManifest, count:number):Base {
  const settings=matchSettings(manifest,input);
  const deck=new FiniteDeck(pack,input.seed,manifest.slug);
  const players=input.players.map(p=>({id:p.playerId,name:p.displayName,hand:[] as string[],net:0,lines:[]}));
  for(let i=0;i<count;i++) for(const p of players) p.hand.push(deck.draw());
  const dealer=input.dealerIndex ?? shuffle(players.map((_,i)=>i),input.seed,"dealer")[0]!;
  return {players,deck:deck.snapshot(),dealer,actor:dealer,spent:[],turn:1,over:false,
    unit:Number(settings.unit),note:text("Bắt đầu","Dealt")};
}
export function pull(s:Base){
  const deck=FiniteDeck.restore(s.deck);
  const c=deck.draw();
  s.deck=deck.snapshot();
  return c;
}
export function credit(s:Base,p:Player,n:number,label:BilingualText){
  p.net+=n*s.unit;
  p.lines.push({label,points:n*s.unit});
}
export function pay(s:Base,from:Player,to:Player,n:number,label:BilingualText){
  credit(s,from,-n,label); credit(s,to,n,label);
}
export function result(s:Base,title:BilingualText,details:(i:number)=>BilingualText,
  won?:(i:number)=>boolean):MatchResult{
  if(!s.over || sum(s.players.map(p=>p.net))!==0) throw Error("Unbalanced result");
  return {headline:title,subheadline:text("Mệnh giá "+vnd(s.unit),"Unit "+vnd(s.unit)),mode:"TABLE_POINTS",
    entries:s.players.map((p,i)=>{
      const rank=1+s.players.filter(x=>x.net>p.net).length;
      return {playerId:p.id,displayName:p.name,rank,isWinner:won?won(i):rank===1,
        fateSummary:details(i),totalMatchPoints:p.net,sessionScoreDelta:p.net,
        pointBreakdown:p.lines.length?p.lines:[{label:text("Hòa","Even"),points:0}]};
    })};
}
export function frame(s:Base,id:string|null,stage:BilingualText,board:string[],details:(i:number)=>string|BilingualText):PlayingView{
  return {turn:s.turn,actor:s.over?"":s.players[s.actor]!.id,stage,status:s.note,stock:s.deck.pile.length,
    hand:s.players.find(p=>p.id===id)?.hand??[],board,options:[],
    players:s.players.map((p,i)=>({id:p.id,count:p.hand.length,detail:details(i)}))};
}
const move=z.object({type:z.string(),turn:z.number().int(),cards:z.array(z.string()).max(10).optional(),
  targetPlayerId:z.string().min(1).optional(),amount:z.number().int().positive().optional()}).strict();

export function plugin<S extends Base>(manifest:GameManifest,setup:(p:Setup)=>S,apply:(s:S,m:CardMove)=>void,
  bot:(s:S)=>CardMove,view:(s:S,id:string|null)=>PlayingView,settle:(s:S)=>MatchResult,
  publicCards:(s:S,i:number)=>string[]=()=>[]):
  MaTauGamePlugin<S,CardMove,PlayingView>{
  return {manifest, getRecommendedSettings:n=>manifest.recommendationsByPlayerCount.find(x=>x.playerCount===n)!.recommendedSettings,
    setupMatch:setup,isMatchOver:s=>s.over,getPendingActorIds:s=>s.over?[]:[s.players[s.actor]!.id],
    applyAction(s,id,input){
      const m=move.parse(input);
      if(s.over||id!==s.players[s.actor]!.id||s.turn!==m.turn) throw Error("Out of turn");
      apply(s,m); s.turn++; return s;
    },
    getBotAction:bot,getPlayerView:view,getSpectatorView:s=>view(s,null),
    getForbiddenTokensForViewer:(s,id)=>[s.deck.seed,...s.deck.pile,...s.players.flatMap((p,i)=>p.id===id||s.over?[]:p.hand.filter(c=>!publicCards(s,i).includes(c)))],
    checkInvariant(s){
      const all=[...s.deck.pile,...s.spent,...s.players.flatMap(p=>p.hand)];
      if(all.length!==52||new Set(all).size!==52||all.some(c=>!pack.includes(c)))return "Physical count";
      return sum(s.players.map(p=>p.net))===0?null:"Net imbalance";
    },
    settleMatch:settle};
}
