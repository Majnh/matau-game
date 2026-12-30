import { solo } from "./solo-vault";
import { coopUpgrade } from "./solo-vault/vampire-survivors/coop-upgrade";
export { VsCoopRoomServer } from "./solo-vault/vampire-survivors/coop-do";
import { DurableObject } from "cloudflare:workers";
import { Hono } from "hono";
import { cors } from "hono/cors";
import type { RoomCommand, SettlementReport } from "./contracts";
import { command, verify } from "./core/anti-grief";
import { sha256 } from "./core/fair-rng";
import { gameRegistry } from "./core/game-registry";
import { Room } from "./core/room-do";
import { archive } from "./db/schema";

const app = new Hono<{ Bindings: Env }>();
const origins = (env: Env) => env.ALLOWED_ORIGINS.split(",").map(s => s.trim());

app.get("/api/solo/vs/coop/:code", c => coopUpgrade(c.req.raw, c.env, c.req.param("code")));

app.use("/api/*", (c, next) => cors({
  origin: origins(c.env), allowMethods: ["GET", "POST", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"]
})(c, next));

app.route("/api/solo", solo);

app.get("/api/health", c => c.json({
  brand: "MaTau Game", status: "ok", environment: c.env.ENVIRONMENT
}));
app.get("/api/games", c => c.json([...gameRegistry.values()].map(p => p.manifest)));

// Redeem the single-use challenge before allocating a room. No secrets in URLs.
app.get("/rooms/:code", async c => {
  const code = c.req.param("code").toUpperCase();
  const origin = c.req.header("Origin");
  if (!/^[A-Z0-9]{4,16}$/.test(code)) return c.text("Invalid code", 400);
  if (c.req.header("Upgrade")?.toLowerCase() !== "websocket") return c.text("Upgrade required", 426);
  if (!origin || !origins(c.env).includes(origin)) return c.text("Forbidden", 403);
  const dev = c.env.ENVIRONMENT === "development";
  const ip = c.req.header("CF-Connecting-IP") || (dev ? "127.0.0.1" : "");
  const protocols = c.req.header("Sec-WebSocket-Protocol")?.split(",").map(s => s.trim()) ?? [];
  const token = protocols.find(p => p.startsWith("ts."))?.slice(3);
  if (!ip || !protocols.includes("matau") || !token || token.length > 2048 ||
      !await verify(token, ip, new URL(origin).hostname, c.env.TURNSTILE_SECRET_KEY, dev))
    return c.text("Forbidden", 403);
  const headers = new Headers(c.req.raw.headers);
  headers.set("Sec-WebSocket-Protocol", "matau");
  headers.set("X-Room-IP", sha256(code + "/" + ip));
  return c.env.MATAU_ROOM.getByName(code).fetch(new Request(c.req.raw, { headers }));
});

type Socket = { id: string; code: string; ipHash: string; joined: boolean };
type Outbox = { code: string; report: SettlementReport };

async function schedule(tx: DurableObjectTransaction, room: Room) {
  const retry = await tx.get<number>("retry");
  const next = Math.min(room.alarmAt ?? Infinity, retry ?? Infinity);
  if (Number.isFinite(next)) await tx.setAlarm(next);
  else await tx.deleteAlarm();
}

export class MaTauRoomServer extends DurableObject<Env> {
  fetch(request: Request): Response {
    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    const code = new URL(request.url).pathname.split("/").pop()!.toUpperCase();
    const info: Socket = { id: crypto.randomUUID(), ipHash: request.headers.get("X-Room-IP")!, code, joined: false };
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(info);
    return new Response(null, { status: 101, webSocket: client, headers: { "Sec-WebSocket-Protocol": "matau" } });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    const info: Socket = ws.deserializeAttachment();
    try {
      if (typeof data !== "string" || data.length > 16384) throw Error("Invalid frame");
      const input = command.parse(JSON.parse(data)) as RoomCommand;
      if (info.joined === (input.type === "join")) throw Error("Invalid login");
      await this.update(info.code, room => {
        room.handle(info.id, input, Date.now(), input.type === "join" ?
          { tokenHash: sha256(input.guestToken), ipHash: info.ipHash } : undefined);
      }, ws);
    } catch {
      if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "error" }));
    }
  }

  async webSocketClose(ws: WebSocket, code: number) {
    const info: Socket = ws.deserializeAttachment();
    if (info.joined) await this.update(info.code, room => room.disconnect(info.id, Date.now()));
    if (ws.readyState === WebSocket.CLOSING) ws.close(code === 1000 ? 1000 : 1001);
  }
  async webSocketError(ws: WebSocket) { await this.webSocketClose(ws, 1001); }

  private async update(code: string, change?: (room: Room) => void, sender?: WebSocket) {
    const room = await this.ctx.storage.transaction(async tx => {
      const previous = await tx.get<Room>("room");
      const current = Object.assign(new Room(code), previous);
      const now = Date.now();
      if (current.alarmAt !== null && current.alarmAt <= now) current.tick(now);
      else if (!change) return;
      const finished = current.report;
      change?.(current);
      const report = finished ?? current.report;
      if (report && !previous?.report) {
        await tx.put("archive/" + report.matchId, { code: current.code, report });
        if (await tx.get("retry") === undefined) await tx.put("retry", now + 1);
      }
      await tx.put("room", { ...current });
      await schedule(tx, current);
      return current;
    });
    if (!room) return;
    if (sender) sender.serializeAttachment({ ...sender.deserializeAttachment(), joined: true });
    for (const socket of this.ctx.getWebSockets()) {
      const info: Socket = socket.deserializeAttachment();
      if (!info.joined || socket.readyState !== WebSocket.OPEN) continue;
      try {
        const packet = room.event(info.id);
        socket.send(JSON.stringify(packet));
        if (packet.type === "removed") socket.close(1000, "Removed");
      } catch {
        socket.close(1011, "Delivery failed");
      }
    }
  }

  async alarm() {
    const storage = this.ctx.storage;
    await this.update("");
    const retry = await storage.get<number>("retry");
    if (retry === undefined || retry > Date.now()) return;
    const queue = await storage.list<Outbox>({ prefix: "archive/", limit: 1 });
    let failed = false;
    for (const [key, job] of queue) {
      try {
        await archive(this.env.DB, job.code, job.report);
        await storage.delete(key);
      } catch {
        failed = true;
        console.error({ message: "[MATAU][ROOM:" + job.code + "][GAME:" + job.report.gameSlug + "] D1 retry" });
      }
    }
    await storage.transaction(async tx => {
      if ((await tx.list({ prefix: "archive/", limit: 1 })).size)
        await tx.put("retry", Date.now() + (failed ? 30000 : 1));
      else await tx.delete("retry");
      await schedule(tx, Object.assign(new Room(""), await tx.get<Room>("room")));
    });
  }
}

export default app;
