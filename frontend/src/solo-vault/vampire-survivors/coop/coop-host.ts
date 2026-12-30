import type { VsCoopChange,VsCoopClientPacket,VsCoopLobbyState,VsCoopServerPacket,VsProfile } from "../../../contracts/vampire-survivors";
import type { VsSimEvents,VsSimState,VsStepInput } from "../engine/sim-types";
import { VS_STAGE_MAP } from "../data/catalog-stages";
import { createPartySim,step,toRenderState } from "../engine/sim-core";
import { FIXED_DT } from "../engine/step";
import { claimChest,pick,type PickAction } from "../engine/picker";
import { checkpoint,restore } from "./checkpoint";
import { SnapshotEncoder } from "./snapshot";

export type Send=(packet:VsCoopClientPacket)=>void;
export class CoopHost {
  readonly state:VsSimState;
  readonly inputs:VsStepInput[];
  private encoder=new SnapshotEncoder();
  private accumulator=0;
  private hits:number[]=[];
  private tick=0;
  private changes:VsCoopChange[]=[];
  private previous:VsStepInput[]=[];
  private finished=false;

  constructor(lobby:VsCoopLobbyState,profile:VsProfile,readonly slot:number,private send:Send,
    raw?:string,events:VsSimEvents={}) {
    const seed=[...lobby.seed].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))|0,0);
    this.inputs=lobby.members.map(()=>({dx:0,dy:0}));
    const sim=createPartySim(profile,lobby.members.map(m=>m.charKey),VS_STAGE_MAP[lobby.stageKey]!.key,
      lobby.modifiers,seed,lobby.cameraMode,{...events,onDamage:(x,y,value,kind)=>{
        if(this.hits.length<1200)this.hits.push(Math.round(x),Math.round(y),value,kind==="crit"?1:kind==="heal"?2:0);
        events.onDamage?.(x,y,value,kind);
      }});
    if(raw)this.tick=restore(sim,raw);
    for(const p of sim.players)p.label=lobby.members[p.id]!.username;
    this.state=sim;
    if(!raw)this.save();
  }

  receive(packet:VsCoopServerPacket) {
    if(packet.type==="lobby"){
      for(const m of packet.state.members)if(!m.connected)this.inputs[m.slot]={dx:0,dy:0};
    } else if(packet.type==="guest_input" && this.inputs[packet.slot])
      this.inputs[packet.slot]={dx:packet.dx,dy:packet.dy};
    else if(packet.type==="guest_pick")this.choose(packet.slot,packet.choiceIndex,packet.action);
    else if(packet.type==="guest_claim_chest")this.claim(packet.slot);
  }

  choose(slot:number,index:number,action:PickAction="pick"){
    if(pick(this.state,slot,index,action))this.changes.push([this.tick,slot,action,index]);
  }
  claim(slot:number){
    if(claimChest(this.state,slot))this.changes.push([this.tick,slot,"claim",0]);
  }

  resume(){
    this.encoder=new SnapshotEncoder();
    this.previous=[];
    for(let i=0;i<this.inputs.length;i++)this.inputs[i]={dx:0,dy:0};
  }

  catchUp(history:{tick:number;changes:VsCoopChange[]}[]) {
    const events=this.state.events;
    this.state.events={};
    try {
      for(const frame of history){
        if(frame.tick<=this.tick)continue;
        if(frame.tick!==this.tick+3)break;
        for(const [at,slot,action,value] of frame.changes){
          if(!Number.isInteger(at) || at<this.tick || at>=frame.tick || !this.inputs[slot])continue;
          while(this.tick<at){step(this.state,this.inputs);this.tick++}
          if(typeof action==="number")this.inputs[slot]={dx:action,dy:value};
          else if(action==="claim")claimChest(this.state,slot);
          else pick(this.state,slot,value,action);
        }
        while(this.tick<frame.tick){step(this.state,this.inputs);this.tick++}
      }
    } finally {
      this.state.events=events;
      for(const input of this.inputs){input.dx=0;input.dy=0}
    }
  }

  private save() {
    this.send({type:"host_checkpoint",tick:this.tick,rawStateJson:checkpoint(this.state,this.tick)});
  }

  frame(seconds:number,input:VsStepInput) {
    this.inputs[this.slot]=input;
    this.accumulator+=Math.min(0.05,Math.max(0,seconds));
    while(!this.finished && this.accumulator+1e-10>=FIXED_DT) {
      this.accumulator-=FIXED_DT;
      for(let i=0;i<this.inputs.length;i++){
        const v=this.inputs[i]!,prev=this.previous[i];
        if(this.tick%300===0 || v.dx!==prev?.dx || v.dy!==prev?.dy){
          this.changes.push([this.tick,i,v.dx,v.dy]);
          this.previous[i]={...v};
        }
      }
      step(this.state,this.inputs);
      this.tick++;
      this.finished=this.state.modal==="VICTORY" || this.state.modal==="GAME_OVER";
      if(this.tick%3===0 || this.finished) {
        const payload=this.encoder.encode(this.state,this.hits);
        payload.changes=this.changes;
        this.changes=[];
        this.send({type:"host_snapshot",tick:this.tick,payload});
        this.hits=[];
      }
      if(!this.finished && this.tick%300===0)this.save();
    }
    return toRenderState(this.state,this.slot);
  }
}
