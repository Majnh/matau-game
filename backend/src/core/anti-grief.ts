import { reactions } from "../contracts/playing";
import { z } from "zod";
import type { PendingRejoinRequest, RoomCommand, RoomPlayerSeat, RoomProfile } from "../contracts";

const profile = {
  displayName: z.string().trim().min(1).max(40),
  avatarId: z.string().trim().min(1).max(80)
};
export const command = z.discriminatedUnion("type", [
  z.object({ type: z.literal("join"), ...profile, guestToken: z.string().regex(/^[\w-]{32,128}$/),
    spectator: z.boolean().optional() }),
  z.object({ type: z.literal("rename"), ...profile }),
  z.object({ type: z.literal("select"), slug: z.string() }),
  z.object({ type: z.literal("settings"), patch: z.record(z.union([z.boolean(), z.number(), z.string()])) }),
  z.object({ type: z.literal("review"), requestId: z.string(), decision: z.enum(["seat","spectator","reject"]) }),
  z.object({ type: z.literal("lock"), locked: z.boolean() }),
  z.object({ type: z.enum(["kick", "ban"]), playerId: z.string() }),
  z.object({type:z.literal("react"),to:z.string().max(64),icon:z.enum(reactions)}),
  z.object({ type: z.literal("ready"), ready: z.boolean().optional() }),
  z.object({ type: z.literal("refill"), amount: z.number().int().positive().optional() }),
  z.object({ type: z.literal("action"), matchId: z.string(), action: z.unknown().refine(x => x !== undefined) }),
  z.object({ type: z.enum(["closeBook","addBot","recommend","start","leave","waiting"]) })
]);

export async function verify(token: string, ip: string, hostname: string, secret: string | undefined, dev: boolean) {
  const test = "1x0000000000000000000000000000000AA";
  const key = secret || (dev ? test : "");
  if (!token || !key || (!dev && /^[123]x0+AA$/.test(key))) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: new URLSearchParams({ secret: key, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return false;
    const data = await response.json<{ success: boolean; action?: string; hostname?: string }>();
    return data.success === true && ((dev && key === test) ||
      (data.action === "join_room" && data.hostname === hostname));
  } catch { return false; }
}

type Member = RoomProfile & {
  id: string; tokenHash: string; ipHash: string; connection?: string;
  automated?: boolean; previous?: number; score: number; until?: number; pending?: PendingRejoinRequest;
};
export class Roster {
  seats: RoomPlayerSeat[] = [];
  members: Member[] = [];
  banned: string[] = [];
  locked = false;

  seat(id: string) { return this.seats.find(s => s.playerId === id); }
  member(connection: string) { return this.members.find(m => m.connection === connection); }
  host() {
    const current = this.seats.find(s => s.isHost);
    if (current) return current;
    const next = this.seats.find(s => s.status === "CONNECTED") ??
      this.seats.find(s => s.status === "AFK_BOT_CONTROLLED" && this.members.some(m => m.id === s.playerId && m.connection));
    if (next) next.isHost = true;
    return next;
  }
  occupy(m: Member, index: number) {
    const taken = this.seats.find(s => s.seatIndex === index);
    if (taken && taken.playerId !== m.id) throw Error("Seat taken");
    const seat: RoomPlayerSeat = taken ?? {
      seatIndex: index, playerId: m.id, displayName: m.displayName, avatarId: m.avatarId,
      isHost: false, isReady: true, status: "CONNECTED", sessionScore: m.score, consecutiveTimeouts: 0
    };
    if (!taken) this.seats.push(seat);
    this.seats.sort((a, b) => a.seatIndex - b.seatIndex);
    m.previous = index;
    Object.assign(seat, { displayName: m.displayName, avatarId: m.avatarId, status: "CONNECTED" });
    this.host();
  }
  join(connection: string, tokenHash: string, ipHash: string, input: RoomProfile & { spectator?: boolean },
    waiting: boolean, now: number, capacity = 8) {
    if (this.banned.includes(tokenHash) || this.banned.includes(ipHash)) throw Error("Banned");
    let m = this.members.find(x => x.tokenHash === tokenHash);
    if (m?.connection || this.member(connection)) throw Error("Already joined");
    const grace = m?.until !== undefined && now < m.until;
    if (this.locked && !grace) throw Error("Locked");
    if (waiting && !input.spectator && m?.previous === undefined && this.seats.length >= capacity)
      throw Error("Full");
    if (!m) {
      m = { id: crypto.randomUUID(), tokenHash, ipHash, score: 0, displayName: "", avatarId: "" };
      this.members.push(m);
    }
    Object.assign(m, { connection, ipHash, displayName: input.displayName, avatarId: input.avatarId });
    delete m.until;
    if (grace && m.previous !== undefined) {
      const seat = this.seat(m.id)!;
      if (seat.status === "DISCONNECTED_GRACE") seat.status = "CONNECTED";
      if (waiting) this.occupy(m, m.previous);
      else this.host();
      return;
    }
    if (m.previous !== undefined) {
      m.pending = { requestId: crypto.randomUUID(), previousPlayerId: m.id, requestedName: m.displayName,
        previousSeatIndex: m.previous, requestedAt: now };
    } else if (waiting && !input.spectator) {
      const index = Array.from({ length: 8 }, (_, i) => i).find(i => !this.seats.some(s => s.seatIndex === i));
      if (index === undefined) throw Error("Full");
      this.occupy(m, index);
    }
  }
  isAi(id: string) { return this.members.some(m => m.id === id && m.automated); }

  addBot() {
    const index = Array.from({ length: 8 }, (_, i) => i).find(i => !this.seats.some(s => s.seatIndex === i));
    if (index === undefined) throw Error("Full");
    const id = crypto.randomUUID();
    const member: Member = { id, tokenHash: id, ipHash: id, score: 0, automated: true,
      displayName: "Bot " + (index + 1), avatarId: "cyber-bot" };
    this.members.push(member);
    this.occupy(member, index);
    this.seat(id)!.status = "BOT";
  }

  review(input: Extract<RoomCommand, { type: "review" }>, waiting: boolean) {
    const m = this.members.find(x => x.pending?.requestId === input.requestId);
    if (!m) throw Error("Unknown request");
    if (input.decision === "seat") {
      if (!waiting && !this.seat(m.id)) throw Error("Match in progress");
      this.occupy(m, m.previous!);
    } else if (input.decision === "reject") delete m.connection;
    delete m.pending;
  }
  disconnect(connection: string, now: number) {
    const m = this.member(connection);
    if (!m) return;
    delete m.connection;
    const seat = this.seat(m.id);
    if (!m.pending && seat && seat.status !== "BOT") {
      m.until = now + 45000;
      if (seat.status === "CONNECTED") seat.status = "DISCONNECTED_GRACE";
    }
    delete m.pending;
    if (m.previous === undefined) this.members = this.members.filter(x => x !== m);
  }
  remove(id: string, waiting: boolean, ban = false) {
    const m = this.members.find(x => x.id === id);
    if (!m) throw Error("Unknown member");
    if (ban && !m.automated) this.banned = [...new Set([...this.banned, m.tokenHash, m.ipHash])];
    delete m.connection;
    delete m.pending;
    delete m.until;
    const seat = this.seat(id);
    if (seat) {
      m.score = seat.sessionScore;
      seat.isHost = false;
      if (waiting) this.seats = this.seats.filter(s => s !== seat);
      else seat.status = "BOT";
    }
    this.host();
    if (m.automated || (!seat && m.previous === undefined)) this.members = this.members.filter(x => x !== m);
    if (this.seats.every(s => s.status === "BOT")) this.locked = false;
  }
}
