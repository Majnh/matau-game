// Phase order follows triggerCard and triggerCardInHand in the MIT calculator.
import type {PlayingCard as Card} from "../../contracts/solo";
import {active,face,has,type Slot} from "./state";
import {chance} from "./rng";
import {generate} from "./joker-events";
import type {ScoreContext} from "./score-context";
const chips=(c:Card)=>c.rank===14?11:Math.min(10,c.rank);

function scored(ctx:ScoreContext,c:Card,firstFace:Card|undefined){
  const {r,slots}=ctx,stone=c.enhancement==="stone",isFace=face(r,c),rank=stone?0:c.rank;
  const suit=(s:number)=>!stone&&(c.enhancement==="wild"||c.suit===s||(has(r,113)&&c.suit%2===s%2));
  ctx.emit("card",c.id,"chips",(stone?50:chips(c))+c.extraChips);
  switch(c.enhancement){
    case "bonus":ctx.emit("card",c.id,"chips",30);break;
    case "mult":ctx.emit("card",c.id,"mult",4);break;
    case "glass":ctx.emit("card",c.id,"xmult",2);break;
    case "lucky":{
      const mult=chance(r,"luckyMult",5),cash=chance(r,"luckyMoney",15);
      if(mult)ctx.emit("card",c.id,"mult",20);
      if(cash)ctx.emit("card",c.id,"money",20);
      if(mult||cash)for(const j of active(r,91))j.state.xMult+=.25;
    }
  }
  if(c.edition==="foil")ctx.emit("card",c.id,"chips",50);
  if(c.edition==="holo")ctx.emit("card",c.id,"mult",10);
  if(c.edition==="polychrome")ctx.emit("card",c.id,"xmult",1.5);
  if(c.seal==="gold")ctx.emit("card",c.id,"money",3);
  for(const s of slots){
    const j=s.effect;
    if(!j)continue;
    const add=(kind:"chips"|"mult"|"money"|"xmult",n:number)=>ctx.trigger(s,kind,n);
    switch(j.order){
      case 2:case 3:case 4:case 5:if(suit([2,0,3,1][j.order-2]!))add("mult",3);break;
      case 26:if(rank===8&&chance(r,"eight",4))generate(r);break;
      case 31:if([2,3,5,8,14].includes(rank))add("mult",8);break;
      case 33:if(isFace)add("chips",30);break;
      case 39:if(rank&&rank<=10&&rank%2===0)add("mult",4);break;
      case 40:if(rank===14||rank<=9&&rank%2===1)add("chips",31);break;
      case 41:if(rank===14){add("chips",20);add("mult",4)}break;
      case 42:if(isFace&&chance(r,"business",2))add("money",2);break;
      case 56:c.extraChips+=5;ctx.trigger(s,"chips","+5");break;
      case 78:if(c===firstFace)add("xmult",2);break;
      case 99:if(suit(j.state.targetSuit??0))add("xmult",1.5);break;
      case 101:if(rank===4||rank===10){add("chips",10);add("mult",4)}break;
      case 104:if(isFace)add("mult",5);break;
      case 106:if(c.enhancement==="gold")add("money",4);break;
      case 116:if(suit(2))add("money",1);break;
      case 117:if(suit(0)&&chance(r,"bloodstone",2))add("xmult",1.5);break;
      case 118:if(suit(3))add("chips",50);break;
      case 119:if(suit(1))add("mult",7);break;
      case 124:if(rank===2&&s.slot===j)j.state.chips+=8;break;
      case 127:if(suit(j.state.targetSuit??0)&&rank===j.state.targetRank)add("xmult",2);break;
      case 147:if(rank===12||rank===13)add("xmult",2);break;
    }
  }
}
function repeats(ctx:ScoreContext,c:Card,held:boolean){
  const list:(Slot|null)[]=[];
  if(c.seal==="red")list.push(null);
  for(const s of ctx.slots){
    const n=s.effect?.order;
    if(held){if(n===19)list.push(s);continue}
    if(n===115&&ctx.hand.involvedCards[0]===c)list.push(s,s);
    if(n===109&&face(ctx.r,c)||n===36&&c.rank<=5||n===28&&!ctx.r.handsLeft||n===102)list.push(s);
  }
  return list;
}
export function scoreCards(ctx:ScoreContext){
  const {r,hand}=ctx;
  const firstFace=hand.involvedCards.find(c=>!c.debuffed&&face(r,c));
  ctx.phase=1;
  for(const c of hand.involvedCards){
    if(c.debuffed){ctx.emit("card",c.id,"debuff","Debuffed!");continue}
    scored(ctx,c,firstFace);
    for(const s of repeats(ctx,c,false)){
      if(s)ctx.trigger(s,"retrigger","Again!");
      else ctx.emit("card",c.id,"retrigger","Again!");
      scored(ctx,c,firstFace);
    }
  }
  ctx.phase=2;
  const lowest=r.hand.filter(c=>c.enhancement!=="stone").sort((a,b)=>b.rank-a.rank).at(-1);
  for(const c of r.hand){
    if(c.debuffed)continue;
    const held=()=>{
      if(c.enhancement==="steel")ctx.emit("held_card",c.id,"xmult",1.5);
      for(const s of ctx.slots){
        const n=s.effect?.order;
        if(n===82&&face(r,c)&&chance(r,"parking",2))ctx.trigger(s,"money",1);
        if(c.enhancement==="stone")continue;
        if(n===29&&c===lowest)ctx.trigger(s,"mult",2*chips(c));
        if(n===140&&c.rank===12)ctx.trigger(s,"mult",13);
        if(n===72&&c.rank===13)ctx.trigger(s,"xmult",1.5);
      }
    };
    held();
    for(const s of repeats(ctx,c,true)){
      if(s)ctx.trigger(s,"retrigger","Again!");
      else ctx.emit("held_card",c.id,"retrigger","Again!");
      held();
    }
  }
}
