import { vsAudio } from "../audio/vs-audio";
import { ENV } from "../../../config/env";
import type { SoloSession } from "../../api/soloClient";
import type { VsCoopClientPacket,VsCoopLobbyState,VsCoopServerPacket,VsProfile } from "../../../contracts/vampire-survivors";
import type { PickAction } from "../engine/picker";
import type { VsStepInput,VsSimEvents } from "../engine/sim-types";
import type { VsRenderState } from "../render/types";
import { CoopGuest } from "./coop-guest";
import { CoopHost } from "./coop-host";

export function roomCode() {
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>alphabet[n&31]).join("");
}

export class CoopClient {
  lobby?:VsCoopLobbyState;
  slot=-1;
  host?:CoopHost;
  private suspended?:CoopHost;
  guest?:CoopGuest;
  private socket?:WebSocket;
  private retry?:number;
  private attempts=0;
  private raf?:number;

  constructor(private session:SoloSession,private code:string,private profile:VsProfile,
    private onPacket:(packet:VsCoopServerPacket)=>void,private events:VsSimEvents={
      onHurt:()=>vsAudio.playPlayerHurt(),onRevival:()=>vsAudio.playRevival(),onHit:crit=>vsAudio.playHitTick(crit),
      onGem:()=>vsAudio.playGemPickup(),onCoin:()=>vsAudio.playCoinPickup(),onLevelUp:()=>vsAudio.playLevelUp(),
      onChest:tier=>vsAudio.playChestFanfare(tier)
    }) {}

  connect() {
    if(this.socket)return;
    if(this.session.expiresAt<=Date.now()){
      this.onPacket({type:"error",message:"SESSION_EXPIRED"});
      return;
    }
    if(!/^[A-Z0-9]{6}$/i.test(this.code))throw Error("Invalid room code");
    window.clearTimeout(this.retry);
    const socket=this.socket=new WebSocket(ENV.WS_URL+"/api/solo/vs/coop/"+this.code.toUpperCase(),
      ["vs","vs.token."+this.session.token]);
    socket.onmessage=e=>{
      if(socket!==this.socket)return;
      const packet:VsCoopServerPacket=JSON.parse(e.data);
      if(packet.type==="lobby"){
        this.attempts=0;
        const previous=this.lobby;
        this.lobby=packet.state;
        this.slot=packet.selfSlot;
        if(previous?.seed!==packet.state.seed || !packet.state.members[this.slot]?.isHost)this.suspended=undefined;
        if(packet.state.phase==="PLAYING"){
          const owner=packet.state.members.find(m=>m.isHost)!;
          if(!this.host && !this.guest){
            if(owner.slot===this.slot && previous?.phase==="LOBBY")
              this.host=new CoopHost(packet.state,this.profile,this.slot,this.send,undefined,this.events);
            else this.guest=new CoopGuest(packet.state,this.slot,this.send,this.events);
          }
          const old=previous?.members.find(m=>m.isHost);
          if(old?.slot!==owner.slot || !old.connected || !owner.connected)this.guest?.reset();
          this.host?.receive(packet);
        }
      } else if(packet.type==="promote_host" && packet.newHostSlot===this.slot){
        if(this.suspended){
          this.host=this.suspended;
          this.suspended=undefined;
          this.host.resume();
        }else this.host=this.guest?.promote(packet,this.profile,this.events);
        if(this.host)this.guest=undefined;
      } else if(packet.type==="host_snapshot")this.guest?.receive(packet);
      else this.host?.receive(packet);
      this.onPacket(packet);
    };
    socket.onclose=e=>{
      if(socket!==this.socket)return;
      this.socket=undefined;
      this.suspended=this.host??this.suspended;
      this.host=undefined;this.guest=undefined;
      if(e.code===4001 || e.code===1008 || this.lobby?.phase==="ENDED" || this.attempts>=7){
        this.onPacket({type:"error",message:"CONNECTION_CLOSED"});
        return;
      }
      const jitter=crypto.getRandomValues(new Uint8Array(1))[0]!;
      this.retry=window.setTimeout(()=>this.connect(),Math.min(4000,250*2**this.attempts++)+jitter);
    };
  }

  send=(packet:VsCoopClientPacket)=>{
    if(this.socket?.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify(packet));
  };
  choose(choiceIndex:number,action:PickAction="pick"){
    if(this.host)this.host.choose(this.slot,choiceIndex,action);
    else this.send({type:"pick_upgrade",choiceIndex,action});
  }
  claim(){
    if(this.host)this.host.claim(this.slot);
    else this.send({type:"claim_chest"});
  }

  frame(seconds:number,input:VsStepInput,width?:number,height?:number){
    if(this.host)return this.host.frame(seconds,input);
    if(this.lobby?.phase==="PLAYING")this.guest?.input(input);
    return this.guest?.frame(seconds,width,height);
  }

  run(input:()=>VsStepInput,render:(state:VsRenderState)=>void){
    if(this.raf!==undefined)return;
    let last=performance.now();
    const loop=(now:number)=>{
      const frame=this.frame(Math.max(0,(now-last)/1000),input());
      last=now;
      this.raf=requestAnimationFrame(loop);
      if(frame)render(frame);
    };
    this.raf=requestAnimationFrame(loop);
  }
  close(){
    window.clearTimeout(this.retry);
    if(this.raf!==undefined)cancelAnimationFrame(this.raf);
    this.raf=undefined;
    this.socket?.close(1000);
    this.socket=undefined;
    this.host=undefined;this.guest=undefined;this.lobby=undefined;this.suspended=undefined;
  }
}
