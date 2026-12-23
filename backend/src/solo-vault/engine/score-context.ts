import type {ScoreStepEvent as Event} from "../../contracts/solo";
import {big,plus,times,value,type BigNum} from "./big-num";
import type {evaluate} from "./hand-eval";
import {rack,type Slot,type Run} from "./state";

export class ScoreContext{
  phase:Event["phase"]=0;
  chips:BigNum=[0,0];
  mult:BigNum=[0,0];
  slots:Slot[];
  constructor(public r:Run,public hand:ReturnType<typeof evaluate>){
    r.lastScoreSteps=[];
    this.slots=rack(r);
  }
  emit(sourceType:Event["sourceType"],sourceId:Event["sourceId"],badgeKind:Event["badgeKind"],amount:number|string,copiedByJokerId?:number){
    let badgeText=String(amount);
    if(typeof amount==="number"){
      if(badgeKind==="chips")this.chips=plus(this.chips,big(amount));
      if(badgeKind==="mult")this.mult=plus(this.mult,big(amount));
      if(badgeKind==="xmult")this.mult=times(this.mult,big(amount));
      if(badgeKind==="money")this.r.money+=amount;
      badgeText=(badgeKind==="xmult"?"×":amount>=0?"+":"−")+(badgeKind==="money"?"$":"")+Math.abs(amount);
    }
    this.r.lastScoreSteps.push({phase:this.phase,sourceType,sourceId,copiedByJokerId,badgeKind,badgeText,
      chips:value(this.chips),mult:value(this.mult)});
  }
  trigger({slot,effect}:Slot,kind:Event["badgeKind"],amount:number|string){
    if(effect)this.emit("joker",effect.id,kind,amount,slot!==effect?slot.id:undefined);
  }
}
