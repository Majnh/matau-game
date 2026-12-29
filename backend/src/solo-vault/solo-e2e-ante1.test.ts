import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { convertV4MiniflareOptions, Miniflare, Response } from "miniflare";
import { expect, it } from "vitest";
import type { PlayingCard as Card, SoloCatalog, SoloSnapshot } from "../contracts/solo";
import { evaluate } from "./engine/hand-eval";

function pickBestFive(hand: Card[]): number[] {
  let bestIds = [hand[0]!.id];
  let bestRank = 99;
  const n = hand.length;
  // Evaluate all 5-card subsets (or full hand if <5) to clear Ante 1 reliably
  if (n <= 5) return hand.map((c) => c.id);
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const sub = [hand[a]!, hand[b]!, hand[c]!, hand[d]!, hand[e]!];
            const ev = evaluate(sub);
            if (ev.index < bestRank) {
              bestRank = ev.index;
              bestIds = sub.map((x) => x.id);
            }
          }
        }
      }
    }
  }
  return bestIds;
}

it("verifies the configured admin login, Master Unlock stage select, full Ante 1 playthrough, F5 Auto-Save & VI/EN toggle", async () => {
  const bundle = await build({
    entryPoints: ["src/index.ts"],
    external: ["cloudflare:*", "node:*"],
    bundle: true,
    format: "esm",
    platform: "browser",
    write: false,
  });
  const password = crypto.randomUUID();
  const origin = "http://localhost:5173";
  const inbox:{to:string[];html:string}[]=[];
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: bundle.outputFiles[0]!.text,
      compatibilityDate: "2025-02-14",
      compatibilityFlags: ["nodejs_compat"],
      cf: false,
      bindings: {
        ALLOWED_ORIGINS: origin,
        ENVIRONMENT: "development",
        SOLO_ADMIN_EMAIL: "admin@example.org",
        SOLO_APPROVER_EMAIL: "admin@example.org",
        SOLO_ADMIN_USERNAME: "e2e_admin", RESEND_API_KEY:crypto.randomUUID(),
        SOLO_ADMIN_PASSWORD: password,
        SOLO_JWT_SECRET: "matau-e2e-test-jwt-secret-minimum-32-characters",
        PUBLIC_API_URL: "http://localhost:8787",
      },
      durableObjects: { MATAU_ROOM: { className: "MaTauRoomServer", useSQLite: true } },
      d1Databases: ["DB"],
      outboundService:async req=>{
        if(req.url!=="https://api.resend.com/emails")return new Response(null,{status:403});
        inbox.push(await req.json() as typeof inbox[number]);
        return Response.json({id:"test"});
      },
    })
  );

  const api = async <T>(path: string, body?: unknown, token = "", expectedStatus?:number): Promise<T> => {
    const res = await mf.dispatchFetch(`http://localhost:8787/api/solo/${path}`, {
      method: body !== undefined ? "POST" : "GET",
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if(expectedStatus===undefined)expect(res.status, `API ${path} failed`).toBeLessThan(300);
    else expect(res.status, `API ${path} returned the wrong status`).toBe(expectedStatus);
    return (await res.json()) as T;
  };

  try {
    const db = await mf.getD1Database("DB");
    const sql = readFileSync("migrations/0002_solo.sql", "utf8")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/; (?=CREATE )/g, ";\n");
    await db.exec(sql);
    await db.exec(readFileSync("migrations/0004_solo_alternate_saves.sql","utf8").replace(/\s+/g," ").trim());

    await db.exec(readFileSync("migrations/0005_solo_owner.sql","utf8"));
    await api("request-access",{username:"solo_test",email:"player@example.org"});
    expect(inbox[0]?.to).toEqual(["admin@example.org"]);
    const link=inbox[0]!.html.match(/href="([^"]+action=approve)"/)![1]!.replaceAll("&amp;","&");
    expect((await mf.dispatchFetch(link)).status).toBe(200);
    expect(inbox[1]?.to).toEqual(["player@example.org"]);
    expect((await mf.dispatchFetch(link)).status).toBe(409);

    // 1. Log in as the configured admin
    const auth = await api<{ token: string; role: string; username: string }>("login", {
      username: "e2e_admin",
      password,
    });
    expect(auth.username).toBe("e2e_admin");
    expect(auth.role).toBe("OWNER");

    const catalog = await api<SoloCatalog>("catalog", undefined, auth.token);
    expect(catalog.decks).toHaveLength(15);
    expect(catalog.stakes).toHaveLength(8);
    expect(catalog.jokers).toHaveLength(150);
    expect(catalog.challenges).toHaveLength(20);
    expect(catalog.jokers.every(j=>j.rarity)).toBe(true);
    expect(catalog.jokers.at(-1)?.rarity).toBe(4);

    let snap = await api<SoloSnapshot>("save", undefined, auth.token);
    expect(snap.profile.decks).toEqual([0,1,2,3,4]);
    snap = await api<SoloSnapshot>("action", {
      revision:snap.revision, command:{type:"startRun"}
    },auth.token);
    snap = await api<SoloSnapshot>("action", {
      revision:snap.revision, command:{type:"selectBlind"}
    },auth.token);
    const legacy = {decks:[0,9],wins:[[1]],discovered:["deck-0"],highScore:98765,
      challenges:[3],progress:{joker120:1},legacyField:"keep"};
    const adminId = await db.prepare("SELECT id FROM solo_users WHERE role='ADMIN'").first<string>("id");
    await db.prepare("UPDATE solo_profiles SET data=? WHERE user_id=?").bind(JSON.stringify(legacy),adminId).run();
    const rawProfile=()=>db.prepare("SELECT data FROM solo_profiles WHERE user_id=?").bind(adminId).first<string>("data");
    const rawRun=()=>db.prepare("SELECT data FROM solo_saves WHERE user_id=?").bind(adminId).first<string>("data");
    const beforeRun=await rawRun();
    const loaded=await api<SoloSnapshot>("save",undefined,auth.token);
    expect(loaded.profile).toMatchObject(legacy);
    expect(loaded.unlockedJokers).toContain(120);
    expect(loaded.unlockedJokers).not.toContain(126);
    expect(loaded.run).toEqual(snap.run);
    expect(await api<SoloSnapshot>("action",{revision:loaded.revision,command:{type:"resumeRun"}},auth.token)).toEqual(loaded);
    expect(await rawProfile()).toBe(JSON.stringify(legacy));
    expect(await rawRun()).toBe(beforeRun);

    // A second login reads the same settings and can cheaply poll for newer saves.
    const second = await api<{token:string}>("login", {username:"e2e_admin",password});
    const prefs = {gameSpeed:2, volume:37, crtEnabled:false, highContrastCards:true};
    snap = await api<SoloSnapshot>(
      "action",
      { revision: snap.revision, command: { type: "profile", language: "en", tutorialSkipped: true, prefs } },
      auth.token
    );
    expect(snap.profile.language).toBe("en");
    expect(snap.profile.tutorialSkipped).toBe(true);
    expect(JSON.parse((await rawProfile())!)).toEqual({...legacy,language:"en",tutorialSkipped:true,prefs});
    expect(await rawRun()).toBe(beforeRun);
    expect((await api<SoloSnapshot>("save?since=0", undefined, second.token)).profile.prefs).toEqual(prefs);
    expect(await api("save?since="+snap.revision, undefined, second.token)).toBeNull();

    snap = await api<SoloSnapshot>(
      "action",
      { revision: snap.revision, command: { type: "profile", language: "vi" } },
      auth.token
    );
    expect(snap.profile.language).toBe("vi");

    // 3. Verify Admin Master Unlock + Free Ante Stage Selector (Deck 13 Plasma, Gold Stake 7, Ante 4)
    snap = await api<SoloSnapshot>(
      "action",
      { revision: snap.revision, command: { type: "startRun", deckKey: "plasma", stakeKey: "gold", master: true, ante: 4 } },
      auth.token
    );
    expect(snap.run?.ante).toBe(4);
    expect(snap.run?.deckKey).toBe("plasma");
    expect(snap.run?.stakeKey).toBe("gold");
    expect(snap.unlockedJokers).toEqual(loaded.unlockedJokers);
    expect(snap.profile.discovered).toEqual(legacy.discovered);

    // 4. Start full Ante 1 run on unlocked Deck 0 & play Small Blind -> Big Blind -> Boss Blind -> Ante 2
    snap = await api<SoloSnapshot>(
      "action",
      { revision: snap.revision, command: { type: "startRun", seed: "ANTE1_FULL_CHECK" } },
      auth.token
    );
    expect(snap.run?.ante).toBe(1);

    for (let leg = 0; leg < 3; leg++) {
      expect(snap.run?.phase).toBe("BLIND_SELECT");
      expect(snap.run?.blindSlot).toBe(["SMALL","BIG","BOSS"][leg]);

      snap = await api<SoloSnapshot>(
        "action",
        { revision: snap.revision, command: { type: "selectBlind" } },
        auth.token
      );
      expect(snap.run?.phase).toBe("PLAYING_ROUND");

      // Simulate F5 browser reload mid-round & verify exact Auto-Save state matches
      const reloaded = await api<SoloSnapshot>("save", undefined, auth.token);
      expect(reloaded).toEqual(snap);

      while (snap.run?.phase === "PLAYING_ROUND") {
        const ids = pickBestFive(snap.run.hand);
        snap = await api<SoloSnapshot>(
          "action",
          { revision: snap.revision, command: { type: "playHand", ids } },
          auth.token
        );
      }

      expect(snap.run?.phase).toBe("CASH_OUT");
      snap = await api<SoloSnapshot>(
        "action",
        { revision: snap.revision, command: { type: "cashOut" } },
        auth.token
      );
      expect(snap.run?.phase).toBe("SHOP");

      // Buy affordable Joker in Shop if available
      const affordable = snap.run!.shopCards.find(
        (o) => "order" in o && o.cost <= snap.run!.money
      );
      if (affordable) {
        snap = await api<SoloSnapshot>(
          "action",
          { revision: snap.revision, command: { type: "buyShopItem", id: affordable.id } },
          auth.token
        );
      }

      snap = await api<SoloSnapshot>(
        "action",
        { revision: snap.revision, command: { type: "leaveShop" } },
        auth.token
      );
    }

    // Completed full Ante 1 -> advanced to Ante 2!
    expect(snap.run?.ante).toBe(2);
    expect(snap.run?.blindSlot).toBe("SMALL");

    const trial = await api<SoloSnapshot>("action", {
      revision: snap.revision, command: {type:"startRun", master:true, challengeId:19}
    }, auth.token);
    expect(trial.run).toMatchObject({stakeKey:"white",jokerSlotLimit:0,jokers:[],challengeId:19});
    expect(trial.unlockedJokers).toEqual(loaded.unlockedJokers);
    expect(await api<SoloSnapshot>("save",undefined,auth.token)).toEqual(trial);
    const fragile=await api<SoloSnapshot>("action",{
      revision:trial.revision,command:{type:"startRun",master:true,challengeId:13}
    },auth.token);
    expect(fragile.run?.jokers.map(j=>[j.order,j.eternal,j.edition])).toEqual([[126,true,"negative"],[126,true,"negative"]]);
    expect(fragile.run?.fullDeck.filter(c=>c.enhancement==="glass")).toHaveLength(52);
    expect(await api<SoloSnapshot>("save",undefined,auth.token)).toEqual(fragile);
    expect(snap.run?.phase).toBe("BLIND_SELECT");

    const savedRun=await rawRun();
    const savedProgress=await rawProfile();
    const unlocked=await api<SoloSnapshot>("action",{
      revision:fragile.revision,command:{type:"profile",unlockAll:true}
    },auth.token);
    expect(unlocked.hasAlternateSave).toBe(true);
    expect(unlocked.profile).toMatchObject({unlockAll:true,discoveryPercent:100,highScore:legacy.highScore,wins:legacy.wins});
    expect(unlocked.unlockedJokers).toHaveLength(catalog.jokers.length);
    expect(await rawRun()).toBe(savedRun);

    // Play the unlocked slot independently, then restore the progression slot exactly.
    const sandbox=await api<SoloSnapshot>("action",{
      revision:unlocked.revision,command:{type:"startRun",deckKey:"plasma",stakeKey:"gold",seed:"UNLOCKED_SLOT"}
    },auth.token);
    const sandboxRun=await rawRun();
    const sandboxProfile=await rawProfile();
    await api("action",{revision:unlocked.revision,command:{type:"profile",unlockAll:false}},second.token,412);
    expect(await rawRun()).toBe(sandboxRun);
    expect(await rawProfile()).toBe(sandboxProfile);
    const restored=await api<SoloSnapshot>("action",{
      revision:sandbox.revision,command:{type:"profile",unlockAll:false}
    },second.token);
    expect(restored).toEqual({...fragile,revision:sandbox.revision+1,hasAlternateSave:true});
    expect(await rawRun()).toBe(savedRun);
    expect(await rawProfile()).toBe(savedProgress);
    expect(await api<SoloSnapshot>("save",undefined,auth.token)).toEqual(restored);
    const reopened=await api<SoloSnapshot>("action",{
      revision:restored.revision,command:{type:"profile",unlockAll:true}
    },auth.token);
    expect(reopened).toEqual({...sandbox,revision:restored.revision+1});
    expect(await rawRun()).toBe(sandboxRun);
    expect(await rawProfile()).toBe(sandboxProfile);

    // Each slot has its own run, but switching must keep the last selected language.
    let active=reopened;
    for(const language of ["en","vi"] as const){
      const changed=await api<SoloSnapshot>("action",{
        revision:active.revision,command:{type:"profile",language}
      },auth.token);
      const progress=await api<SoloSnapshot>("action",{
        revision:changed.revision,command:{type:"profile",unlockAll:false}
      },auth.token);
      expect(progress.profile).toEqual({...fragile.profile,language});
      expect(await rawRun()).toBe(savedRun);
      active=await api<SoloSnapshot>("action",{
        revision:progress.revision,command:{type:"profile",unlockAll:true}
      },auth.token);
      expect(active.profile).toEqual({...sandbox.profile,language});
      expect(await rawRun()).toBe(sandboxRun);
      expect(await api<SoloSnapshot>("save",undefined,auth.token)).toEqual(active);
    }

    // Simulate a legacy profile that unlocked before separate saves existed.
    await db.prepare("DELETE FROM solo_alternate_saves WHERE user_id=?").bind(adminId).run();
    await api("action",{revision:active.revision,command:{type:"profile",unlockAll:false}},auth.token,400);
    expect(await rawRun()).toBe(sandboxRun);
    expect(await rawProfile()).toBe(sandboxProfile);
  } finally {
    await mf.dispose();
  }
},30000);
