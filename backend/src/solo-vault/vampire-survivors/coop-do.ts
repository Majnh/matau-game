import { DurableObject } from "cloudflare:workers";
import { vsSlotCap, type VsCoopLobbyState, type VsCoopServerPacket } from "../../contracts/vampire-survivors";
import { changeLobby, createLobby, join } from "./coop-lobby";
import { guestPacket, validSnapshot } from "./coop-relay";

type Room = { state: VsCoopLobbyState; promoteAt?: number; expireAt?: number };
type Peer = { userId:string; id:string };
type Budget = { start:number; frames:number; checkpoint:number };

export class VsCoopRoomServer extends DurableObject<Env> {
  private room = this.ctx.storage.kv.get<Room>("room");
  private budgets = new Map<string,Budget>();

  private sockets() {
    return this.ctx.getWebSockets().filter(ws=>ws.readyState===WebSocket.OPEN);
  }
  private member(ws:WebSocket) {
    const {userId}:Peer=ws.deserializeAttachment();
    return this.room?.state.members.find(m=>m.userId===userId);
  }
  private send(ws:WebSocket, packet:VsCoopServerPacket) {
    ws.send(JSON.stringify(packet));
  }
  private save() {
    const room=this.room!;
    this.ctx.storage.kv.put("room",room);
    for (const ws of this.sockets()) {
      const member=this.member(ws);
      if (member) this.send(ws,{type:"lobby",state:room.state,selfSlot:member.slot});
    }
  }
  private async schedule() {
    const at=this.room?.promoteAt ?? this.room?.expireAt;
    if (at) await this.ctx.storage.setAlarm(at);
    else await this.ctx.storage.deleteAlarm();
  }
  private resume(ws:WebSocket, slot:number) {
    const lastCheckpointJson=this.ctx.storage.kv.get<string>("checkpoint");
    this.send(ws,{type:"promote_host",newHostSlot:slot,lastCheckpointJson});
  }

  async fetch(request:Request) {
    const userId=request.headers.get("X-User"), username=request.headers.get("X-Name");
    if (!userId || !username || request.headers.get("Upgrade")!=="websocket") return new Response(null,{status:403});
    const room:Room=this.room ??= {state:createLobby(new URL(request.url).pathname.slice(1))};
    const member=join(room.state,userId,username);
    if (!member) return new Response(null,{status:409});
    for (const old of this.sockets()) if (this.member(old)===member) old.close(4001,"Replaced");
    const {0:client,1:server}=new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({userId,id:crypto.randomUUID()} satisfies Peer);
    room.expireAt=undefined;
    if (member.isHost) room.promoteAt=undefined;
    else if (!room.state.members.some(m=>m.isHost && m.connected)) room.promoteAt ??= Date.now()+5000;
    this.save();
    if (member.isHost && room.state.phase==="PLAYING") this.resume(server,member.slot);
    await this.schedule();
    const headers=new Headers();
    if (request.headers.has("Sec-WebSocket-Protocol")) headers.set("Sec-WebSocket-Protocol","vs");
    return new Response(null,{status:101,webSocket:client,headers});
  }

  webSocketMessage(ws:WebSocket,data:string|ArrayBuffer) {
    const member=this.member(ws), state=this.room?.state;
    if (!member?.connected || !state || ws.readyState!==WebSocket.OPEN) return;
    const now=Date.now();
    const budget=this.budgets.get(member.userId) ?? {start:now,frames:0,checkpoint:0};
    this.budgets.set(member.userId,budget);
    if (now-budget.start>=1000) {budget.frames=0;budget.start=now;}
    if (++budget.frames>90 || typeof data!=="string" || data.length>(member.isHost?1800000:1024)) {
      ws.close(1008,"Frame limit"); return;
    }
    try {
      const p=JSON.parse(data);
      if (state.phase==="LOBBY") {
        if (data.length<=1024 && changeLobby(state,member,p)) { this.save(); return; }
      } else if (state.phase==="PLAYING" && member.isHost && Number.isSafeInteger(p.tick) && p.tick>=0) {
        if (p.type==="host_checkpoint" && typeof p.rawStateJson==="string" && now-budget.checkpoint>=4000) {
          if (new TextEncoder().encode(p.rawStateJson).length>1600000 || !p.rawStateJson.startsWith("{"))
            throw Error();
          budget.checkpoint=now;
          this.ctx.storage.kv.put("checkpoint",p.rawStateJson);
          return;
        }
        if (p.type==="host_snapshot" && data.length<=300000 && validSnapshot(p.payload,state.members.length)) {
          for (const peer of this.sockets()) if (!this.member(peer)?.isHost) peer.send(data);
          if (p.payload.modal==="GAME_OVER" || p.payload.modal==="VICTORY") {
            state.phase="ENDED";
            this.save();
          }
          return;
        }
      } else if (state.phase==="PLAYING" && !member.isHost) {
        const message=guestPacket(member.slot,p);
        if (message) {
          const host=this.sockets().find(peer=>this.member(peer)?.isHost);
          if (host) this.send(host,message);
          return;
        }
      }
    } catch { /* Invalid frame. Keep the connection available for the next input. */ }
    this.send(ws,{type:"error",message:"INVALID_ACTION"});
  }

  async webSocketClose(ws:WebSocket) {
    if (ws.readyState===WebSocket.CLOSING) ws.close(1000);
    const room=this.room,m=this.member(ws);
    if (!room || !m?.connected) return;
    const sockets=this.sockets();
    const info:Peer=ws.deserializeAttachment();
    if (sockets.some(peer=>this.member(peer)===m && peer.deserializeAttachment().id!==info.id)) return;
    this.budgets.delete(m.userId);
    m.connected=false;
    if (m.isHost) room.promoteAt=Date.now()+5000;
    else if (room.state.phase==="LOBBY") this.compact();
    if (!room.state.members.some(p=>p.connected)) room.expireAt=Date.now()+45000;
    this.save();
    await this.schedule();
  }
  async webSocketError(ws:WebSocket) { await this.webSocketClose(ws); }

  private compact() {
    const s=this.room!.state;
    s.members=s.members.filter(m=>m.connected || m.isHost);
    s.members.forEach((m,i)=>m.slot=i);
    if (s.members.length) s.maxWeaponsPerPlayer=vsSlotCap(s.members.length);
  }

  async alarm() {
    const room=this.room;
    if (!room) return;
    if (room.expireAt && Date.now()>=room.expireAt) {
      this.ctx.storage.kv.delete("room");
      this.ctx.storage.kv.delete("checkpoint");
      this.room=undefined;
      return;
    }
    if (room.promoteAt && Date.now()>=room.promoteAt) {
      room.promoteAt=undefined;
      const s=room.state, old=s.members.find(m=>m.isHost)!;
      const next=s.members.find(m=>m.connected && m.slot>old.slot) ?? s.members.find(m=>m.connected);
      if (next && !old.connected) {
        old.isHost=false;
        next.isHost=true;
        if (s.phase==="LOBBY") this.compact();
        this.save();
        const ws=this.sockets().find(peer=>this.member(peer)===next);
        if (ws && s.phase==="PLAYING") this.resume(ws,next.slot);
      } else this.ctx.storage.kv.put("room",room);
    }
    await this.schedule();
  }
}
