import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { convertV4MiniflareOptions, Miniflare, Response, type WebSocket } from "miniflare";
import { expect, it } from "vitest";
import type { RoomCommand, RoomEvent } from "../contracts";

function receive(ws: WebSocket) {
  return new Promise<RoomEvent>((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error("No room event")), 3000);
    ws.addEventListener("message", e => {
      clearTimeout(timeout);
      resolve(JSON.parse(String(e.data)));
    }, { once: true });
  });
}
function send(ws: WebSocket, command: RoomCommand) {
  const next = receive(ws);
  ws.send(JSON.stringify(command));
  return next;
}

it("runs WebSocket upgrades, broadcasts, actor turns and D1 archival in workerd", async () => {
  const bundle = await build({
    stdin: { contents: `
      import { gameRegistry } from "./src/core/game-registry";
      import { template } from "./src/games/_template";
      gameRegistry.set(template.manifest.slug, template);
      export { default, MaTauRoomServer } from "./src/index";
    `, resolveDir: process.cwd() },
    external: ["cloudflare:*", "node:*"], bundle: true, format: "esm", platform: "browser", write: false
  });
  const origin = "https://example.org";
  const used = new Set<string>();
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, script: bundle.outputFiles[0]!.text, compatibilityDate: "2025-02-14",
    compatibilityFlags: ["nodejs_compat"], cf: false,
    bindings: { ALLOWED_ORIGINS: origin, ENVIRONMENT: "production", TURNSTILE_SECRET_KEY: "test-only" },
    durableObjects: { MATAU_ROOM: { className: "MaTauRoomServer", useSQLite: true } },
    d1Databases: ["DB"],
    outboundService: async req => {
      const data = new URLSearchParams(await req.text());
      const token = data.get("response")!;
      const success = !used.has(token) && req.url.endsWith("/siteverify") && data.get("secret") === "test-only";
      used.add(token);
      return Response.json({ success, hostname: token === "foreign" ? "foreign.test" : "example.org",
        action: token === "wrong" ? "other" : "join_room" });
    }
  }));
  const open = (token: string, from = origin) => mf.dispatchFetch("https://worker.test/rooms/abcd", {
    headers: { Upgrade: "websocket", Origin: from, "CF-Connecting-IP": "192.0.2.10",
      "Sec-WebSocket-Protocol": "matau, ts." + token }
  });
  const sockets: WebSocket[] = [];
  try {
    const db = await mf.getD1Database("DB");
    await db.exec(readFileSync("migrations/0001_init.sql", "utf8").replace(/\s+/g, " ").replace("; ", ";\n"));
    expect((await open("one", "https://other.test")).status).toBe(403);
    expect((await open("foreign")).status).toBe(403);
    expect((await open("wrong")).status).toBe(403);
    for (const token of ["one","two","three"]) {
      const response = await open(token);
      expect(response.status).toBe(101);
      const ws = response.webSocket!;
      sockets.push(ws);
      ws.accept();
      const previous = sockets.slice(0, -1).map(receive);
      const joined = await send(ws, { type: "join", guestToken: crypto.randomUUID(), displayName: token, avatarId: "a" });
      await Promise.all(previous);
      expect(joined.type).toBe("state");
    }
    expect((await open("one")).status).toBe(403);
    const [host, second, third] = sockets as [WebSocket, WebSocket, WebSocket];
    async function broadcast(ws: WebSocket, input: RoomCommand) {
      const pending = sockets.map(receive);
      ws.send(JSON.stringify(input));
      return (await Promise.all(pending))[1]!;
    }
    expect(await send(second, { type: "lock", locked: true })).toEqual({ type: "error" });
    for (const slug of ["lat-mat", "xep-so", "ban-tiec-combo"]) {
      const live = await broadcast(host, { type: "select", slug });
      expect(live).toMatchObject({ state: { selectedGameSlug: slug, recommendation: { playerCount: 3 } } });
    }
    const selected = await broadcast(host, { type: "select", slug: "template" });
    expect(selected).toMatchObject({ state: { selectedGameSlug: "template", seats: expect.any(Array) } });
    await broadcast(host, { type: "settings", patch: { rounds: 1 } });
    const start = await broadcast(host, { type: "start" });
    if (start.type !== "state" || !start.state.matchId) throw Error("Failed to start");
    const matchId = start.state.matchId;
    const pass = { type: "action", matchId, action: { type: "pass" } } as const;
    await broadcast(host, pass);
    await broadcast(second, pass);
    expect(await broadcast(third, pass)).toMatchObject({ state: { phase: "SETTLEMENT" } });
    await expect.poll(() => db.prepare("SELECT match_id FROM matches").first("match_id"), { timeout: 5000 })
      .toBe(matchId);
  } finally {
    for (const ws of sockets) ws.close();
    await mf.dispose();
  }
}, 20000);