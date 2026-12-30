import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { convertV4MiniflareOptions, Miniflare, Response } from "miniflare";
import { expect } from "vitest";
export async function soloTestWorker(){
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
      durableObjects: { VS_COOP_ROOM:{className:"VsCoopRoomServer",useSQLite:true}, MATAU_ROOM: { className: "MaTauRoomServer", useSQLite: true } },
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
    await db.exec(readFileSync("migrations/0007_solo_sessions.sql","utf8"));
    return {mf,api,db,origin,inbox,password};
  } catch(error) {await mf.dispose();throw error;}
}
