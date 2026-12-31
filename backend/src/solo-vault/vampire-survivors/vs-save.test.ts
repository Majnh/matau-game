import {it,expect} from "vitest";
import {newProfile} from "./saves";
import {build} from "esbuild";
import {convertV4MiniflareOptions,Miniflare} from "miniflare";
import {readFileSync} from "node:fs";
import type {VsSaveSnapshot} from "../../contracts/vampire-survivors";
it("authenticates all roles, serializes writes and swaps owner profiles in D1",async()=>{
  const bundle=await build({entryPoints:["src/index.ts"],external:["cloudflare:*","node:*"],
    bundle:true,format:"esm",platform:"browser",write:false});
  const origin="https://solo.test",password=crypto.randomUUID(),email="owner@example.org";
  const mf=new Miniflare(convertV4MiniflareOptions({
    modules:true,script:bundle.outputFiles[0]!.text,compatibilityDate:"2025-02-14",
    compatibilityFlags:["nodejs_compat"],cf:false,bindings:{ALLOWED_ORIGINS:origin,ENVIRONMENT:"production",
      SOLO_ADMIN_EMAIL:email,SOLO_APPROVER_EMAIL:email,SOLO_ADMIN_USERNAME:"solo_admin",SOLO_ADMIN_PASSWORD:password,
      SOLO_JWT_SECRET:crypto.randomUUID(),PUBLIC_API_URL:origin},
    durableObjects:{MATAU_ROOM:{className:"MaTauRoomServer",useSQLite:true}},d1Databases:["DB"]
  }));
  const call=(path:string,token="",data?:unknown)=>mf.dispatchFetch(origin+"/api/solo/"+path,{
    headers:{"Content-Type":"application/json","CF-Connecting-IP":"192.0.2.10",Authorization:"Bearer "+token},
    method:data?"POST":"GET",body:JSON.stringify(data)
  });
  const login=async(username:string)=>{
    const r=await call("login","",{username,password});
    expect(r.status).toBe(200);
    return (await r.json() as {token:string}).token;
  };
  try{
    const db=await mf.getD1Database("DB");
    for(const file of ["0002_solo","0003_solo_password_reset","0004_solo_alternate_saves","0005_solo_owner","0006_vampire_survivors","0007_solo_sessions"]){
      const sql=readFileSync("migrations/"+file+".sql","utf8").replace(/^--.*$/gm,"").replace(/\s+/g," ").trim();
      await db.exec(sql.replace(/; (?=CREATE |UPDATE solo_users |DROP |ALTER )/g,";\n"));
    }
    expect((await call("vs/save")).status).toBe(401);
    const owner=await login("solo_admin");
    const get=async(token=owner)=>await (await call("vs/save",token)).json() as VsSaveSnapshot;
    const act=(revision:number,command:unknown,token=owner)=>call("vs/action",token,{revision,command});
    const enable={type:"masterUnlock",enabled:true};
    expect(await get()).toEqual({revision:0,profile:newProfile(),hasAlternateSave:false});
    for(const role of ["ADMIN","PLAYER"]){
      const name="test_"+role.toLowerCase();
      await db.prepare(`INSERT INTO solo_users(id,username,email,password_hash,role,created_at)
        SELECT ?,?,?,password_hash,?,? FROM solo_users WHERE is_owner=1`)
        .bind(crypto.randomUUID(),name,name+"@example.org",role,Date.now()).run();
      const token=await login(name);
      expect((await get(token)).revision).toBe(0);
      expect((await act(0,enable,token)).status).toBe(403);
      expect((await act(0,{type:"updatePrefs",prefs:{language:"en"}},token)).status).toBe(200);
    }
    expect((await act(0,{type:"updatePrefs",prefs:{bgmVolume:101}})).status).toBe(400);
    const run={type:"submitRun",summary:{
      stageKey:"mad_forest",charKey:"antonio",mode:"solo",victory:false,survivedSeconds:120,
      levelReached:9,goldEarned:800,kills:10,healed:2,enemyKills:{bat:10},killedBy:"bat",
      weapons:[{key:"fire_wand",level:4,totalDamage:120,dps:1,heldSeconds:120}],
      discoveredItems:["item"],openedCoffins:[],
      modifiers:{hyper:false,hurry:false,arcanas:false,inverse:false,endless:false,limitBreak:false}
    }};
    const results=await Promise.all([act(0,run),act(0,run)]);
    expect(results.map(r=>r.status).sort()).toEqual([200,412]);
    expect((await get()).profile).toMatchObject({gold:800,totalRuns:1,bestiaryKills:{bat:10},bestiaryDeaths:{bat:1}});
    expect((await act(1,{type:"buyCharacter",charKey:"arca"})).status).toBe(200);
    const original=await get();
    expect(original.profile.gold).toBe(300);
    expect((await act(2,enable)).status).toBe(200);
    const master=await get();
    expect((await act(3,enable)).status).toBe(200);
    expect(await get()).toEqual(master);
    expect(master).toMatchObject({hasAlternateSave:true,profile:{unlockAll:true,gold:500300}});
    expect(master.profile.unlockedStages).toHaveLength(7);
    expect(master.profile.purchasedChars).toHaveLength(23);
    expect((await act(3,{type:"masterUnlock",enabled:false})).status).toBe(200);
    expect((await get()).profile).toEqual(original.profile);
    expect((await act(4,enable)).status).toBe(200);
    expect((await get()).profile).toEqual(master.profile);
    expect((await act(5,{type:"masterUnlock",enabled:false})).status).toBe(200);
    const clear = (stageKey:string, mode:string) => ({
      ...run,summary:{...run.summary,stageKey,mode,survivedSeconds:1800,victory:mode==="solo"}
    });
    expect((await act(6,clear("mad_forest","solo"))).status).toBe(200);
    expect((await act(7,clear("inlaid_library","coop"))).status).toBe(200);
    const saved = (await get()).profile;
    expect(saved.unlockedStages).toContain("dairy_plant");
    expect(saved.stageRecords).toEqual({
      mad_forest:{bestSeconds:1800,clears:1},
      inlaid_library:{bestSeconds:1800,clears:1}
    });
    expect((await act(8,enable)).status).toBe(200);
    expect((await get()).profile).toEqual(master.profile);
  }finally{await mf.dispose()}
},30000);

