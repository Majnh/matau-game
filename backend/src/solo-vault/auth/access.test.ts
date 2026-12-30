import {hash} from "./security";
import {readFileSync} from "node:fs";
import {build} from "esbuild";
import {convertV4MiniflareOptions,Miniflare,Response} from "miniflare";
import {it,expect,vi} from "vitest";
import type {AdminQueue} from "../../contracts/solo";

it("runs single-use email decisions, accounts and isolated CAS saves in workerd + D1",async()=>{
  const bundle=await build({entryPoints:["src/index.ts"],external:["cloudflare:*","node:*"],
    bundle:true,format:"esm",platform:"browser",write:false});
  const password=crypto.randomUUID(),admin="admin@example.org",origin="https://solo.test";
  const inbox:{html:string;to:string[];subject:string;reply_to?:string}[]=[];
  const mf=new Miniflare(convertV4MiniflareOptions({
    modules:true,script:bundle.outputFiles[0]!.text,compatibilityDate:"2025-02-14",
    compatibilityFlags:["nodejs_compat"],cf:false,bindings:{ALLOWED_ORIGINS:origin,ENVIRONMENT:"production",
      SOLO_ADMIN_EMAIL:admin,SOLO_APPROVER_EMAIL:admin,SOLO_ADMIN_USERNAME:"solo_admin",SOLO_ADMIN_PASSWORD:password,
      SOLO_JWT_SECRET:crypto.randomUUID(),RESEND_API_KEY:crypto.randomUUID(),SOLO_MAIL_FROM:"MaTau <game@example.org>",
      SOLO_MAIL_REPLY_TO:"support@example.com",PUBLIC_API_URL:origin},
    durableObjects:{MATAU_ROOM:{className:"MaTauRoomServer",useSQLite:true}},d1Databases:["DB"],
    outboundService:async req=>{
      if(req.url!=="https://api.resend.com/emails")return new Response(null,{status:403});
      inbox.push(await req.json() as typeof inbox[number]);return Response.json({id:"mail"});
    }
  }));
  const call=(path:string,data?:unknown,token="",ip="192.0.2.16")=>mf.dispatchFetch(origin+"/api/solo/"+path,{
    headers:{"Content-Type":"application/json","CF-Connecting-IP":ip,"Authorization":"Bearer "+token},
    method:data?"POST":"GET",body:JSON.stringify(data)
  });
  try{
    const db=await mf.getD1Database("DB");
    for(const filename of ["0002_solo.sql","0003_solo_password_reset.sql","0004_solo_alternate_saves.sql"]){
      const sql=readFileSync("migrations/"+filename,"utf8").replace(/\s+/g," ").trim().replace(/; (?=CREATE )/g,";\n");
      await db.exec(sql);
    }
    const originalId=crypto.randomUUID();
    await db.prepare("INSERT INTO solo_users(id,username,email,password_hash,role,created_at) VALUES(?,?,?,?,'ADMIN',?)")
      .bind(originalId,"solo_admin",admin,await hash(password),Date.now()).run();
    await db.prepare("UPDATE solo_saves SET revision=17 WHERE user_id=?").bind(originalId).run();
    await db.exec(readFileSync("migrations/0005_solo_owner.sql","utf8"));
    await db.exec(readFileSync("migrations/0007_solo_sessions.sql","utf8"));
    expect(await db.prepare("SELECT revision FROM solo_saves WHERE user_id=?").bind(originalId).first("revision")).toBe(17);
    const login=async(username:string,password:string,ip?:string)=>{
      const r=await call("login",{username,password},"",ip);expect(r.status).toBe(200);
      return (await r.json() as {token:string}).token;
    };
    const root=await login("solo_admin",password);
    expect((await (await call("admin",undefined,root)).json() as AdminQueue).staff)
      .toEqual([{id:originalId,role:"OWNER",username:"solo_admin"}]);
    expect(await (await call("session",undefined,root)).json()).toMatchObject({role:"OWNER"});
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
    expect(inbox[1]?.reply_to).toBe("support@example.com");
    expect((await mf.dispatchFetch(link)).status).toBe(409);
    const user=await login("wave",granted);
    const emailCall=(email:string)=>call("email-password",{email},"","192.0.2.31");
    expect((await emailCall(person.email)).status).toBe(202);
    await vi.waitFor(()=>expect(inbox.at(-1)?.subject).toBe("MaTau Premium · Sign in"));
    const otp=inbox.at(-1)!.html.match(/<code>([^<]+)</)![1]!;
    const emailLogin=()=>call("login",{username:person.email.toUpperCase(),password:otp},"","192.0.2.32");
    expect((await Promise.all([emailLogin(),emailLogin()])).map(r=>r.status).sort()).toEqual([200,401]);
    expect(await login(person.email,granted)).toBeTruthy();
    expect((await emailCall(person.email)).status).toBe(202);
    await vi.waitFor(()=>expect(inbox.filter(m=>m.subject.endsWith("· Sign in"))).toHaveLength(2));
    const expiredOtp=inbox.at(-1)!.html.match(/<code>([^<]+)</)![1]!;
    await db.prepare("UPDATE solo_password_resets SET expires_at=0 WHERE token_hash LIKE 'login:%'").run();
    expect((await call("login",{username:person.email,password:expiredOtp},"","192.0.2.33")).status).toBe(401);
    const firstEmail="newplayer@example.org";
    expect((await emailCall(firstEmail)).status).toBe(202);
    expect(inbox.at(-1)?.to).toEqual([admin]);
    const approve=inbox.at(-1)!.html.match(/href="([^"]+action=approve)"/)![1]!.replace("&amp;","&");
    expect((await mf.dispatchFetch(approve)).status).toBe(200);
    expect(inbox.at(-1)?.to).toEqual([firstEmail]);
    expect(await login(firstEmail,inbox.at(-1)!.html.match(/<code>([^<]+)</)![1]!)).toBeTruthy();
    const extra={username:"temp",email:"temp@example.org"};
    expect((await call("request-access",extra)).status).toBe(202);
    const reject=inbox.at(-1)!.html.match(/href="([^"]+action=reject)"/)![1]!.replace("&amp;","&");
    expect((await mf.dispatchFetch(reject)).status).toBe(200);
    expect((await mf.dispatchFetch(reject)).status).toBe(409);
    expect((await call("request-access",extra)).status).toBe(202);
    const expired=inbox.at(-1)!.html.match(/href="([^"]+)"/)![1]!.replace("&amp;","&");
    await db.prepare("UPDATE solo_access_requests SET expires_at=0 WHERE status='PENDING'").run();
    expect((await mf.dispatchFetch(expired)).status).toBe(409);
    const sent=inbox.length;
    const quick=(identifier:string,password="chosen-pass")=>call("admin",{action:"create",identifier,password},root);
    expect((await quick("temp","short")).status).toBe(400);
    for(const identifier of ["temp",extra.email]){
      expect(await (await quick(identifier)).json()).toEqual({ok:true});
      expect(await login(identifier,"chosen-pass","192.0.2.55")).toBeTruthy();
      expect((await quick(identifier.toUpperCase())).status).toBe(409);
    }
    expect(inbox.length).toBe(sent);
    expect((await quick("solo_admin")).status).toBe(409);
    expect((await call("admin",undefined,user)).status).toBe(403);
    expect(await (await call("save",undefined,user)).json()).toMatchObject({revision:0,profile:{decks:[0]},run:null});
    const start={revision:0,command:{type:"start"}};
    const jump={revision:0,command:{type:"start",master:true,ante:8,boss:25}};
    expect((await call("action",jump,user)).status).toBe(403);
    const writes=await Promise.all([call("action",start,user),call("action",start,user)]);
    expect(writes.map(x=>x.status).sort()).toEqual([200,412]);
    expect((await call("action",{...jump,revision:17},root)).status).toBe(200);
    expect((await call("action",{revision:1,command:{type:"select"}},user)).status).toBe(200);
    expect(await (await call("save",undefined,user)).json()).toMatchObject({
      revision:2,profile:{discovered:["deck-0"]},run:{phase:"PLAYING_ROUND",ante:1}});
    expect(await (await call("save",undefined,root)).json()).toMatchObject({run:{ante:8,boss:25}});
    const queue=await (await call("admin",undefined,root)).json() as AdminQueue;
    const id=queue.users.find(x=>x.username==="wave")!.id;
    const manage=(action:string)=>call("admin",{action,id},root);
    expect((await manage("ban")).status).toBe(200);
    const locked=await call("session",undefined,user);
    expect(locked.status).toBe(403);
    expect(await locked.json()).toEqual({error:"Balatro account locked"});
    expect((await call("save",undefined,user)).status).toBe(403);
    expect((await emailCall(person.email)).status).toBe(202);
    expect((await call("login",{username:"wave",password:granted})).status).toBe(403);
    expect((await call("forgot-password",{email:person.email})).status).toBe(202);
    expect(await db.prepare("SELECT COUNT(*) FROM solo_password_resets WHERE user_id=?").bind(id).first<number>("COUNT(*)")).toBe(0);
    await manage("unban");
    expect((await call("save",undefined,user)).status).toBe(401);
    const reset=await (await manage("reset")).json() as {password:string};
    const resetSession=await login("wave",reset.password);
    const newPassword="v3lvet";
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

    const otherIp="192.0.2.17";
    const recover=(path:string,data:unknown)=>call(path,data,"",otherIp);
    const request=await recover("forgot-password",{email:person.email});
    const unknown=await recover("forgot-password",{email:"missing@example.org"});
    expect([request.status,unknown.status]).toEqual([202,202]);
    expect(await unknown.json()).toEqual(await request.json());
    const resetInbox=()=>inbox.filter(mail=>mail.subject==="MaTau Premium · Password reset");
    await vi.waitFor(()=>expect(resetInbox()).toHaveLength(1));
    expect(resetInbox()[0]?.to).toEqual([person.email]);
    expect(resetInbox()[0]?.reply_to).toBe("support@example.com");
    expect((await recover("forgot-password",{email:person.email})).status).toBe(202);
    const expiredCode=resetInbox()[0]!.html.match(/<code>([^<]+)</)![1]!;
    await db.prepare("UPDATE solo_password_resets SET expires_at=0 WHERE user_id=?").bind(id).run();
    expect((await recover("reset-password",{code:expiredCode,newPassword:"p1xel7"})).status).toBe(400);
    expect((await recover("forgot-password",{email:person.email})).status).toBe(202);
    await vi.waitFor(()=>expect(resetInbox()).toHaveLength(2));
    const code=resetInbox()[1]!.html.match(/<code>([^<]+)</)![1]!;
    expect((await call("session",undefined,changedSession)).status).toBe(200);
    const recovery=await Promise.all(Array.from({length:2},()=>recover("reset-password",{code,newPassword:"p1xel7"})));
    expect(recovery.map(response=>response.status).sort()).toEqual([200,400]);
    expect((await call("session",undefined,changedSession)).status).toBe(401);
    expect((await recover("login",{username:"wave",password:newPassword})).status).toBe(401);
    const recovered=await login("wave","p1xel7",otherIp);

    expect((await recover("forgot-password",{email:person.email})).status).toBe(202);
    expect((await call("admin",{action:"delete",id},recovered)).status).toBe(403);
    expect((await call("admin",{action:"delete",id:claims.sub},root)).status).toBe(404);
    expect((await manage("delete")).status).toBe(200);
    expect((await manage("delete")).status).toBe(404);
    const deleted=await call("session",undefined,recovered);
    expect(deleted.status).toBe(403);
    expect(await deleted.json()).toEqual({error:"Balatro account deleted"});
    const remaining=await db.prepare(`SELECT
      (SELECT COUNT(*) FROM solo_profiles WHERE user_id=?) AS profiles,
      (SELECT COUNT(*) FROM solo_saves WHERE user_id=?) AS saves,
      (SELECT COUNT(*) FROM solo_password_resets WHERE user_id=?) AS resets`).bind(id,id,id).first();
    expect(remaining).toEqual({profiles:0,saves:0,resets:0});

    const create=(username:string,role:string,token=root)=>call("admin",{
      action:"create",identifier:username,password:"helper-pass",role
    },token);
    expect((await create("helper","PLAYER")).status).toBe(200);
    const old=await login("helper","helper-pass","192.0.2.50");
    const list=async(token:string)=>await (await call("admin",undefined,token)).json() as AdminQueue;
    const helper=(await list(root)).users.find(u=>u.username==="helper")!.id;
    const act=(action:string,id:string,token=root)=>call("admin",{action,id},token);
    expect((await create("otherowner","OWNER")).status).toBe(400);
    expect((await create("staff","ADMIN")).status).toBe(200);
    expect((await act("ban",helper)).status).toBe(200);
    expect((await act("promote",helper)).status).toBe(404);
    await act("unban",helper);
    const before=await login("helper","helper-pass","192.0.2.50");
    const promoted=await (await act("promote",helper)).json() as {password:string};
    expect((await call("session",undefined,before)).status).toBe(401);
    expect((await call("login",{username:"helper",password:"helper-pass"},"","192.0.2.51")).status).toBe(401);
    const delegated=await login("helper",promoted.password,"192.0.2.50");
    expect((await call("action",jump,delegated)).status).toBe(403);
    const panel=await list(delegated);
    expect(panel.viewerRole).toBe("ADMIN");
    expect(panel.staff.map(u=>u.role)).toEqual(["OWNER","ADMIN","ADMIN"]);
    expect(panel.users.some(u=>u.id===helper)).toBe(false);
    expect((await create("visitor","PLAYER",delegated)).status).toBe(200);
    expect((await create("forbidden","ADMIN",delegated)).status).toBe(403);
    const visitor=(await list(root)).users.find(u=>u.username==="visitor")!.id;
    for(const action of ["promote","demote","delete"])expect((await act(action,visitor,delegated)).status).toBe(403);
    for(const action of ["ban","reset","unban"]){
      expect((await act(action,visitor,delegated)).status).toBe(200);
      for(const id of [helper,originalId])expect((await act(action,id,delegated)).status).toBe(404);
    }
    expect((await act("demote",originalId)).status).toBe(404);
    expect((await act("demote",helper)).status).toBe(200);
    expect((await call("admin",undefined,delegated)).status).toBe(401);
    expect((await list(root)).users.find(u=>u.id===helper)?.role).toBe("PLAYER");
    expect((await call("admin",undefined,old)).status).toBe(401);

    const replaceAdmin=(currentPassword:string,newPassword:string)=>
      call("change-password",{currentPassword,newPassword},root,otherIp);
    const adminNext="a7dmin";
    expect((await replaceAdmin(password,adminNext.slice(0,5))).status).toBe(400);
    const wrongAdmin=await replaceAdmin("incorrect",adminNext);
    expect(wrongAdmin.status).toBe(400);
    expect(await wrongAdmin.json()).toEqual({error:"Incorrect current password"});
    const changedAdmin=await replaceAdmin(password,adminNext);
    expect(changedAdmin.status).toBe(200);
    const updatedAdmin=await changedAdmin.json() as {token:string;role:string};
    expect(updatedAdmin.role).toBe("OWNER");
    expect((await call("admin",undefined,root)).status).toBe(401);
    expect((await call("admin",undefined,updatedAdmin.token)).status).toBe(200);
    expect((await recover("login",{username:"solo_admin",password})).status).toBe(401);
    expect(await login("solo_admin",adminNext,otherIp)).toBeTruthy();
  }finally{await mf.dispose();}
},30000);
