import type {ConsumableInstance as Item,Enhancement,PlayingCard as Card,Rank,Suit} from "../../contracts/solo";

import {active} from "./state";
import {addCard} from "./state";
import {available,card,acquire,edition,enhancements,newJoker,discoverItem,pickConsumableKey,planetPool} from "./items";
import {chance,pick,roll} from "./rng";
import {copyCard,destroy,give,legal,level,space,type Run} from "./state";
import {planets} from "./catalog-planets";
import {tarots} from "./catalog-tarots";

const enhance:Record<string,Enhancement>={
  "The Magician":"lucky","The Empress":"mult","The Hierophant":"bonus","The Lovers":"wild",
  "The Chariot":"steel",Justice:"glass","The Devil":"gold","The Tower":"stone"
};
const seals:Record<string,Card["seal"]>={Talisman:"gold","Deja Vu":"red",Trance:"blue",Medium:"purple"};
export function use(r:Run,item:Item,ids:number[]=[]){
  const key=item.key,targets=r.hand.filter(c=>ids.includes(c.id));
  legal(targets.length===ids.length);
  const one=()=>{legal(targets.length===1);return targets[0]!};
  const range=(max:number)=>legal(targets.length>=1&&targets.length<=max);
  const suit=["The Sun","The Moon","The Star","The World"].indexOf(key);
  const plain=()=>pick(r,"plain",r.jokers.filter(j=>!j.edition));
  if(item.set==="planet"){level(r,planets.indexOf(key));for(const j of active(r,55))j.state.xMult=(j.state.xMult*10+1)/10}
  else if(enhance[key]){
    range(["The Magician","The Empress","The Hierophant"].includes(key)?2:1);
    for(const c of targets)c.enhancement=enhance[key];
  }else if(suit>=0){
    range(3);for(const c of targets)c.suit=suit as Suit;
  }else if(seals[key])one().seal=seals[key];
  else switch(key){
    case "The Fool":legal(r.lastUsed&&r.lastUsed.key!==key&&space(r));give(r,r.lastUsed.set,r.lastUsed.key);break;
    case "The High Priestess":case "The Emperor":{
      legal(space(r));
      const planet=key==="The High Priestess";
      for(let i=0;i<2&&space(r);i++){
        const set=planet?"planet":"tarot";
        const pool=(planet?planetPool(r,planets):tarots).filter(k=>available(r,k,[key]));
        give(r,set,pickConsumableKey(r,"create",set,pool));
      }break;
    }
    case "The Hermit":r.money+=Math.min(20,Math.max(0,r.money));break;
    case "Temperance":r.money+=Math.min(50,r.jokers.reduce((sum,j)=>sum+j.sellValue,0));break;
    case "The Wheel of Fortune":{
      legal(r.jokers.some(j=>!j.edition));
      if(chance(r,"wheel",4))plain().edition=edition(r);break;
    }
    case "Strength":range(2);for(const c of targets)c.rank=(c.rank===14?2:c.rank+1) as Rank;break;
    case "The Hanged Man":range(2);for(const c of targets)destroy(r,c);break;
    case "Death":{
      legal(targets.length===2);
      // Physical left/right order is authoritative, independent of click order.
      const left=targets[0]!,right=targets[1]!;
      left.enhancement=left.edition=left.seal=undefined;
      Object.assign(left,right,{id:left.id});break;
    }
    case "Judgement":acquire(r,newJoker(r));break;
    case "Black Hole":r.handLevels.forEach((_,i)=>level(r,i));break;
    case "The Soul":acquire(r,newJoker(r,4));break;
    case "Aura":legal(!one().edition);one().edition=edition(r);break;
    case "Cryptid":copyCard(r,one());copyCard(r,one());break;
    case "Sigil":case "Ouija":{
      legal(r.hand.length);
      if(key==="Sigil"){
        const suit=roll(r,"sigil",4) as Suit;
        for(const c of r.hand)c.suit=suit;
      }else{
        const rank=(2+roll(r,"ouija",13)) as Rank;
        for(const c of r.hand)c.rank=rank;
        r.baseSize--;r.handSize--;
      }break;
    }
    case "Wraith":acquire(r,newJoker(r,3));r.money=0;break;
    case "Ectoplasm":plain().edition="negative";r.baseSize-=++r.ectoplasm;r.handSize-=r.ectoplasm;break;
    case "Hex":case "Ankh":{
      const j=key==="Hex"?plain():pick(r,"ankh",r.jokers);
      r.jokers=r.jokers.filter(x=>x===j||x.eternal);
      if(key==="Hex")j.edition="polychrome";
      else {
        const copy={...structuredClone(j),id:++r.serial,edition:j.edition==="negative"?undefined:j.edition};
        if(copy.perishableRoundsLeft!==undefined){copy.perishableRoundsLeft=5;copy.disabled=false}
        acquire(r,copy);
      }
      break;
    }
    case "Immolate":{
      legal(r.hand.length);
      for(let i=0;i<5&&r.hand.length;i++)destroy(r,pick(r,"immolate",r.hand));
      r.money+=20;break;
    }
    case "Familiar":case "Grim":case "Incantation":{
      destroy(r,pick(r,"sacrifice",r.hand));
      const count=key==="Grim"?2:key==="Familiar"?3:4;
      for(let i=0;i<count;i++){
        const rank=key==="Grim"?14:key==="Familiar"?11+roll(r,"face",3):2+roll(r,"number",9);
        const c=card(r,rank as Rank);
        c.enhancement=pick(r,"enhance",enhancements.slice(0,-1));
        addCard(r,c);r.hand.push(c);
      }break;
    }
    default:legal(false);
  }
  if(item.set==="planet")r.runStats.planetsUsed=[...new Set([...(r.runStats.planetsUsed??[]),key])];
  if(item.set==="tarot")r.runStats.tarotsUsed=(r.runStats.tarotsUsed??0)+1;
  if(item.set!=="spectral")r.lastUsed=item;
  if(r.phase==="SHOP"||r.phase==="BLIND_SELECT")r.pile=r.fullDeck.map(c=>c.id);
  discoverItem(r,item);
}
