import type {PlayingCard} from "../../contracts/solo";
import type {ScoreContext} from "./score-context";
import {copyCard,destroy,face,has,level} from "./state";
import {chance,roll} from "./rng";
import {generate} from "./joker-events";

export function beforeCards(ctx:ScoreContext,played:PlayingCard[],first:boolean,most:boolean){
  const {r,hand}=ctx;
  const valid=hand.involvedCards.filter(c=>!c.debuffed);
  for(const s of ctx.slots){
    const j=s.effect;
    if(!j)continue;
    const state=j.state;
    if(j.order===45&&chance(r,"space",4)){
      level(r,hand.index);ctx.trigger(s,"level",1);
    }
    if(j.order===51&&first&&played.length===1)copyCard(r,played[0]!);
    if(j.order===60&&state.targetHand===hand.index)ctx.trigger(s,"money",4);
    if(j.order===59&&hand.hasStraight&&played.some(c=>c.rank===14&&c.enhancement!=="stone"))generate(r);
    if(j.order===66&&hand.index===3)generate(r,"spectral");
    if(j.order===71&&r.money<=4)generate(r);
    if(s.slot!==j)continue;
    switch(j.order){
      case 44:state.mult=valid.some(c=>face(r,c))?0:state.mult+1;break;
      case 49:if(hand.hasStraight)state.chips+=15;break;
      case 54:if(first&&played.length===1&&played[0]!.rank===6&&played[0]!.enhancement!=="stone"&&r.fullDeck.some(c=>c.id===played[0]!.id)){
        destroy(r,played[0]!);generate(r,"spectral");
      }break;
      case 58:state.mult++;break;
      case 65:if(played.length===4)state.chips+=4;break;
      case 68:for(const c of valid)if(c.enhancement){
        delete c.enhancement;
        state.xMult=(10*state.xMult+1)/10;
        ctx.trigger(s,"xmult","×"+state.xMult);
      }break;
      case 75:state.xMult=most?1:(5*state.xMult+1)/5;break;
      case 76:for(const c of valid)if(face(r,c))c.enhancement="gold";break;
      case 98:if(hand.hasTwoPair)state.mult+=2;break;
    }
  }
}
export function scoreJokers(ctx:ScoreContext,played:PlayingCard[]){
  ctx.phase=3;
  const {r,hand,slots}=ctx;
  const suits=hand.involvedCards.filter(c=>c.enhancement!=="stone");
  const live=suits.filter(c=>!c.debuffed);
  const matches=[hand.hasPair,hand.hasThreeOfAKind,hand.hasTwoPair,hand.hasStraight,hand.hasFlush];
  for(const s of slots){
    const {slot,effect:j}=s;
    if(slot.disabled)continue;
    if(slot.edition==="foil")ctx.emit("joker",slot.id,"chips",50);
    if(slot.edition==="holo")ctx.emit("joker",slot.id,"mult",10);
    if(j){
      const {order:n,state}=j;
      const mult=(v:number)=>v&&ctx.trigger(s,"mult",v);
      const chips=(v:number)=>v&&ctx.trigger(s,"chips",v);
      const times=(v:number)=>v!==1&&ctx.trigger(s,"xmult",v);
      if(n>=6&&n<=10&&matches[n-6])mult([8,12,10,12,10][n-6]!);
      if(n>=11&&n<=15&&matches[n-11]&&!(n===13&&hand.hasFourOfAKind))chips([50,100,80,100,80][n-11]!);
      switch(n){
        case 1:mult(4);break;
        case 16:if(played.length<=3)mult(20);break;
        case 17:times(Math.max(1,r.jokerSlotLimit-r.jokers.filter(x=>x.order!==17&&x.edition!=="negative").length));break;
        case 21:case 44:case 58:case 63:case 96:case 97:case 98:mult(state.mult);break;
        case 22:chips(30*r.discardsLeft);break;
        case 23:if(!r.discardsLeft)mult(15);break;
        case 25:if(!state.counter)times(4);break;
        case 27:mult(roll(r,"misprint",24));break;
        case 32:times(1+.2*r.fullDeck.filter(c=>c.enhancement==="steel").length);break;
        case 34:mult(3*r.jokers.length);break;
        case 38:mult(15);break;
        case 43:mult(r.handLevels[hand.index]!.playedCount);break;
        case 48:if(r.hand.every(c=>c.enhancement==="wild"||c.enhancement!=="stone"&&c.suit%2))times(3);break;
        case 49:case 50:case 65:case 103:case 124:chips(state.chips);break;
        case 53:chips(2*r.pile.length);break;
        case 61:times(3);break;
        case 62:if(r.handLevels[hand.index]!.playedThisRound>1)times(3);break;
        case 81:mult(4*Math.max(0,(r.deckKey==="abandoned"?40:r.challengeId===5?32:52)-r.fullDeck.length));break;
        case 86:mult(r.runStats.tarotsUsed??0);break;
        case 89:chips(25*r.fullDeck.filter(c=>c.enhancement==="stone").length);break;
        case 93:chips(2*Math.max(0,r.money));break;
        case 55:case 64:case 68:case 70:case 75:case 91:case 100:case 105:case 120:case 130:case 146:case 148:times(state.xMult);break;
        case 108:if(!r.handsLeft)times(3);break;
        case 110:mult(r.jokers.reduce((sum,x)=>sum+(x===j?0:x.sellValue),0));break;
        case 114:times(1+r.skips*.25);break;
        case 122:{
          const fixed=new Set(suits.filter(c=>c.enhancement!=="wild").map(c=>c.suit));
          if(fixed.size+live.filter(c=>c.enhancement==="wild").length>=4)times(3);
          break;
        }
        case 128:{
          const smeared=has(r,113);
          const clubs=live.filter(c=>c.enhancement==="wild"||c.suit===1||smeared&&c.suit===3);
          if(clubs.some(c=>live.some(x=>x!==c&&(smeared||x.suit!==1||x.enhancement==="wild"))))times(2);
          break;
        }
        case 136:chips(250);break;
        case 141:if(r.fullDeck.filter(c=>c.enhancement).length>=16)times(3);break;
        case 145:mult(2*Math.max(0,Math.floor(r.money/5)));break;
        case 131:if(hand.hasPair)times(2);break;
        case 132:if(hand.hasThreeOfAKind)times(3);break;
        case 133:if(hand.hasFourOfAKind)times(4);break;
        case 134:if(hand.hasStraight)times(3);break;
        case 135:if(hand.hasFlush)times(2);break;
      }
    }
    if(slot.edition==="polychrome")ctx.emit("joker",slot.id,"xmult",1.5);
    if(slot.rarity===2)for(const b of slots)if(b.effect?.order===92)ctx.trigger(b,"xmult",1.5);
  }
}
