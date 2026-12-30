import { it,expect } from "vitest";
import type { WebSocket } from "miniflare";
import { soloTestWorker } from "../solo-test-worker";
import { CoopHost } from "../../../../frontend/src/solo-vault/vampire-survivors/coop/coop-host";
import { CoopGuest } from "../../../../frontend/src/solo-vault/vampire-survivors/coop/coop-guest";
import { newProfile } from "./saves";
import type { VsCoopClientPacket } from "../../contracts/vampire-survivors";
import type { VsCoopServerPacket } from "../../contracts/vampire-survivors";

function peer(ws:WebSocket) {
  const inbox:VsCoopServerPacket[]=[];
  ws.addEventListener("message",e=>inbox.push(JSON.parse(String(e.data))));
  ws.accept();
  return {
    ws,send:(value:unknown)=>ws.send(JSON.stringify(value)), inbox,
    async next<T extends VsCoopServerPacket["type"]>(type:T) {
      const end=Date.now()+8500;
      while(Date.now()<end){
        const i=inbox.findIndex(p=>p.type===type);
        if(i>=0)return inbox.splice(i,1)[0] as Extract<VsCoopServerPacket,{type:T}>;
        await new Promise(resolve=>setTimeout(resolve,10));
      }
      throw Error("Missing "+type+" received "+inbox.map(p=>p.type).join(","));
    }
  };
}

it("authenticates four sockets, routes by owner, migrates after grace and fences the old host",async()=>{
  const {mf,api,db,origin,password}=await soloTestWorker();
  const peers:ReturnType<typeof peer>[]=[];
  try{
    const connect=(token:string,from=origin,path="ABC123")=>mf.dispatchFetch("http://localhost:8787/api/solo/vs/coop/"+path,{
      headers:{Origin:from,Upgrade:"websocket","Sec-WebSocket-Protocol":"vs, vs.token."+token}
    });
    const login=async(username:string)=>(await api<{token:string}>("login",{username,password})).token;
    const tokens=[await login("e2e_admin")];
    for(let i=1;i<=4;i++){
      const name="test_"+i;
      await db.prepare(`INSERT INTO solo_users(id,username,email,password_hash,role,created_at)
        SELECT ?,?,?,password_hash,'PLAYER',? FROM solo_users WHERE is_owner=1`)
        .bind(crypto.randomUUID(),name,name+"@example.org",Date.now()).run();
      tokens.push(await login(name));
    }
    expect((await connect("invalid")).status).toBe(401);
    expect((await connect(tokens[0]!,"https://other.test")).status).toBe(403);
    expect((await connect("invalid",origin,"ABC123?token=x")).status).toBe(400);
    for(let i=0;i<4;i++){
      const response=await connect(tokens[i]!);
      expect(response.status).toBe(101);
      expect(response.headers.get("Sec-WebSocket-Protocol")).toBe("vs");
      const client=peer(response.webSocket!);
      peers.push(client);
      const {state,selfSlot}=await client.next("lobby");
      expect(selfSlot).toBe(i);
      expect(state.maxWeaponsPerPlayer).toBe([6,4,3,2][i]);
      if(i===1){
        client.send({type:"lobby_update",charKey:"antonio"});
        await client.next("error");
        client.send({type:"lobby_update",cameraMode:"free"});
        await client.next("error");
      }
      client.send({type:"lobby_update",ready:true,charKey:["antonio","imelda","pasqualina","gennaro"][i],
        ...(i?{}:{cameraMode:"free",stageKey:"inlaid_library",modifiers:{hurry:true}})});
      expect((await client.next("lobby")).state.members[i]?.ready).toBe(true);
    }
    expect((await connect(tokens[4]!)).status).toBe(409);
    await db.prepare("DELETE FROM solo_sessions WHERE user_id=(SELECT id FROM solo_users WHERE username='test_4')").run();
    expect((await connect(tokens[4]!)).status).toBe(401);
    const host=peers[0]!,guest=peers[1]!;
    guest.send({type:"start_match"});await guest.next("error");
    host.send({type:"start_match"});
    const state=(await peers[3]!.next("lobby")).state;
    expect(state).toMatchObject({phase:"PLAYING",cameraMode:"free",stageKey:"inlaid_library",modifiers:{hurry:true}});
    expect(state.seed).toHaveLength(64);
    guest.send({type:"input",seq:1,dx:1,dy:0,slot:3});
    expect(await host.next("guest_input")).toMatchObject({slot:1,dx:1});
    guest.send({type:"pick_upgrade",choiceIndex:1});
    expect(await host.next("guest_pick")).toMatchObject({slot:1,choiceIndex:1});
    guest.send({type:"claim_chest"});
    expect(await host.next("guest_claim_chest")).toMatchObject({slot:1});
    const frames:VsCoopClientPacket[]=[];
    const simulation=new CoopHost(state,newProfile(),0,p=>frames.push(p));
    simulation.frame(0.05,{dx:1,dy:0});
    const [checkpoint,snapshot]=frames;
    if(checkpoint?.type!=="host_checkpoint" || snapshot?.type!=="host_snapshot")throw Error("Missing initial state");
    guest.send(snapshot);await guest.next("error");
    host.send(checkpoint);
    host.send(snapshot);
    for(const p of peers.slice(1))expect(await p.next("host_snapshot")).toEqual(snapshot);
    host.ws.close(1000);
    const returning=peer((await connect(tokens[0]!)).webSocket!);
    peers.push(returning);
    expect((await returning.next("lobby")).state.members[0]?.isHost).toBe(true);
    expect((await returning.next("promote_host")).newHostSlot).toBe(0);
    expect(guest.inbox.some(p=>p.type==="promote_host")).toBe(false);
    const start=Date.now();
    returning.ws.close(1000);
    const promotion=await guest.next("promote_host");
    expect(promotion).toMatchObject({newHostSlot:1,lastCheckpointJson:checkpoint.rawStateJson});
    expect(Date.now()-start).toBeGreaterThanOrEqual(4900);
    const client=new CoopGuest(state,1,()=>{});
    client.receive(snapshot);
    const resumed=client.promote(promotion,newProfile())!;
    expect(resumed.state.runTime).toBe(simulation.state.runTime);
    expect(resumed.state.players[0]!.x).toBe(simulation.state.players[0]!.x);
    const old=peer((await connect(tokens[0]!)).webSocket!);
    peers.push(old);
    expect((await old.next("lobby")).state.members[0]?.isHost).toBe(false);
    old.send(snapshot);await old.next("error");
    guest.send(snapshot);
    expect(await old.next("host_snapshot")).toEqual(snapshot);
  } finally {
    for(const p of peers)if(p.ws.readyState===1)p.ws.close(1000);
    await mf.dispose();
  }
},25000);
