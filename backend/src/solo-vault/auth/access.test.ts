import {readFileSync} from "node:fs";
import {build} from "esbuild";
import {convertV4MiniflareOptions,Miniflare,Response} from "miniflare";
import {it,expect} from "vitest";
import type {AdminQueue} from "../../contracts/solo";

it("runs single-use email decisions, accounts and isolated CAS saves in workerd + D1",async()=>{
  const bundle=await build({entryPoints:["src/index.ts"],external:["cloudflare:*","node:*"],
    bundle:true,format:"esm",platform:"browser",write:false});
  const password=crypto.randomUUID(),admin="admin@example.org",origin="https://solo.test";
  const inbox:{html:string;to:string[]}[]=[];
  const mf=new Miniflare(convertV4MiniflareOptions({
    modules:true,script:bundle.outputFiles[0]!.text,compatibilityDate:"2025-02-14",
    compatibilityFlags:["nodejs_compat"],cf:false,bindings:{ALLOWED_ORIGINS:origin,ENVIRONMENT:"production",
      SOLO_ADMIN_EMAIL:admin,SOLO_APPROVER_EMAIL:admin,SOLO_ADMIN_USERNAME:"solo_admin",SOLO_ADMIN_PASSWORD:password,
      SOLO_JWT_SECRET:crypto.randomUUID(),RESEND_API_KEY:crypto.randomUUID(),PUBLIC_API_URL:origin},
    durableObjects:{MATAU_ROOM:{className:"MaTauRoomServer",useSQLite:true}},d1Databases:["DB"],
    outboundService:async req=>{
      if(req.url!=="https://api.resend.com/emails")return new Response(null,{status:403});
      inbox.push(await req.json() as typeof inbox[number]);return Response.json({id:"mail"});
    }
  }));
  const call=(path:string,data?:unknown,token="")=>mf.dispatchFetch(origin+"/api/solo/"+path,{
    headers:{"Content-Type":"application/json","CF-Connecting-IP":"192.0.2.16","Authorization":"Bearer "+token},
    method:data?"POST":"GET",body:JSON.stringify(data)
  });
  try{
    const db=await mf.getD1Database("DB");
    const sql=readFileSync("migrations/0002_solo.sql","utf8").replace(/\s+/g," ").trim()
      .replace(/; (?=CREATE )/g,";\n");
    await db.exec(sql);
    const login=async(username:string,password:string)=>{
      const r=await call("login",{username,password});expect(r.status).toBe(200);
      return (await r.json() as {token:string}).token;
    };
    const root=await login("solo_admin",password);
    expect(root.split(".")).toHaveLength(3);
    const claims=JSON.parse(Buffer.from(root.split(".")[1]!,"base64url").toString("utf8"));
    expect(claims).toMatchObject({iss:"matau-solo",exp:expect.any(Number)});
    expect(Object.values(claims)).not.toContain(password);
    const person={username:"wave",email:"wave@example.org"};
    expect((await call("request-access",{...person,note:"<b>test</b>"})).status).toBe(202);
    expect(inbox[0]?.to).toEqual([admin]);expect(inbox[0]?.html).not.toContain("<b>test");
    const link=inbox[0]!.html.match(/href="([^"]+)"/)![1]!.replace("&amp;","&");
    expect((await mf.dispatchFetch(link.replace("action=approve","action=reject"))).status).toBe(403);
    const r=await mf.dispatchFetch(link);
    expect(r.status).toBe(200);
    const granted=inbox[1]!.html.match(/<code>([^<]+)</)![1]!;
    expect(await r.text()).not.toContain(granted);
    expect(inbox[1]?.to).toEqual([person.email]);
    expect((await mf.dispatchFetch(link)).status).toBe(409);
    const user=await login("wave",granted);
    const extra={username:"temp",email:"temp@example.org"};
    expect((await call("request-access",extra)).status).toBe(202);
    const reject=inbox.at(-1)!.html.match(/href="([^"]+action=reject)"/)![1]!.replace("&amp;","&");
    expect((await mf.dispatchFetch(reject)).status).toBe(200);
    expect((await mf.dispatchFetch(reject)).status).toBe(409);
    expect((await call("request-access",extra)).status).toBe(202);
    const expired=inbox.at(-1)!.html.match(/href="([^"]+)"/)![1]!.replace("&amp;","&");
    await db.prepare("UPDATE solo_access_requests SET expires_at=0 WHERE status='PENDING'").run();
    expect((await mf.dispatchFetch(expired)).status).toBe(409);
    expect((await call("admin",{action:"create",...extra},root)).status).toBe(200);
    for(const [username,email,message] of [
      ["TEMP","different@example.org","Username already exists"],
      ["different","TEMP@example.org","Email already exists"],
      ["solo_admin","different@example.org","Admin account already exists"],
    ]){
      const conflict=await call("admin",{action:"create",username,email},root);
      expect(conflict.status).toBe(409);
      expect(await conflict.json()).toEqual({error:message});
    }
    expect((await call("admin",undefined,user)).status).toBe(403);
    const start={revision:0,command:{type:"start"}};
    const jump={revision:0,command:{type:"start",master:true,ante:8,boss:25}};
    expect((await call("action",jump,user)).status).toBe(403);
    const writes=await Promise.all([call("action",start,user),call("action",start,user)]);
    expect(writes.map(x=>x.status).sort()).toEqual([200,409]);
    expect((await call("action",jump,root)).status).toBe(200);
    expect((await call("action",{revision:1,command:{type:"select"}},user)).status).toBe(200);
    expect(await (await call("save",undefined,user)).json()).toMatchObject({
      revision:2,profile:{discovered:["deck-0"]},run:{phase:"PLAYING_ROUND",ante:1}});
    expect(await (await call("save",undefined,root)).json()).toMatchObject({run:{ante:8,boss:25}});
    const queue=await (await call("admin",undefined,root)).json() as AdminQueue;
    const id=queue.users.find(x=>x.username==="wave")!.id;
    const manage=(action:string)=>call("admin",{action,id},root);
    expect((await manage("ban")).status).toBe(200);
    expect((await call("save",undefined,user)).status).toBe(401);
    expect((await call("login",{username:"wave",password:granted})).status).toBe(401);
    await manage("unban");
    expect((await call("save",undefined,user)).status).toBe(401);
    const reset=await (await manage("reset")).json() as {password:string};
    const resetSession=await login("wave",reset.password);
    const newPassword="v3lvet";
    expect((await call("change-password",{currentPassword:password,newPassword},root)).status).toBe(403);
    expect((await call("change-password",{newPassword},resetSession)).status).toBe(400);
    const incorrect=await call("change-password",{currentPassword:"incorrect",newPassword},resetSession);
    expect(incorrect.status).toBe(400);
    expect(await incorrect.json()).toEqual({error:"Incorrect current password"});
    expect((await call("change-password",{currentPassword:reset.password,newPassword:newPassword.slice(0,5)},resetSession)).status).toBe(400);
    const changed=await call("change-password",{currentPassword:reset.password,newPassword},resetSession);
    expect(changed.status).toBe(200);
    const {token:changedSession}=await changed.json() as {token:string};
    expect((await call("save",undefined,resetSession)).status).toBe(401);
    expect(await (await call("save",undefined,changedSession)).json()).toMatchObject({revision:2,run:{phase:"PLAYING_ROUND",ante:1}});
    expect((await call("login",{username:"wave",password:reset.password})).status).toBe(401);
    expect(await login("wave",newPassword)).toBeTruthy();
    await Promise.all(Array.from({length:3},()=>call("login",{username:"wave",password:granted})));
    expect((await call("login",{username:"solo_admin",password})).status).toBe(429);
  }finally{await mf.dispose();}
},30000);
