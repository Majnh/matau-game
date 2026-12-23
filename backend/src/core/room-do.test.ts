import { expect, it } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import type { RoomPublicState } from "../contracts";
import { template } from "../games/_template";
import { formatAuditMarkdown, runZeroTokenGameAudit } from "./audit-harness";
import { createGameRegistry } from "./game-registry";
import { Room } from "./room-do";
import { sha256 } from "./fair-rng";

const other = { ...template, manifest: { ...template.manifest, slug: "other",
  theme: { ...template.manifest.theme, id: "other" } } };
const registry = createGameRegistry([template, other]);
function enter(room: Room, id: string, now = 0, spectator = false, ip = id) {
  room.handle(id, { type: "join", displayName: "Guest " + id, avatarId: id, guestToken: id, spectator },
    now, { tokenHash: id, ipHash: "ip-" + ip });
}
function state(room: Room, id = "a"): RoomPublicState {
  const evt = room.event(id);
  if (evt.type !== "state") throw Error("Missing state");
  return structuredClone(evt.state);
}
function lobby() {
  const room = new Room("TEST", registry);
  for (const id of ["a", "b", "c"]) enter(room, id);
  room.handle("a", { type: "select", slug: "template" }, 0);
  return room;
}
function vote(room: Room, decision: "seat" | "spectator" | "reject") {
  const requestId = state(room).pendingRejoinRequests[0]!.requestId;
  room.handle("a", { type: "review", requestId, decision }, 46000);
}
function pass(room: Room, connection: string, now: number) {
  room.handle(connection, { type: "action", matchId: room.match!.matchId, action: { type: "pass" } }, now);
}

it("runs the 600-match template audit", () => {
  const result = runZeroTokenGameAudit(template);
  expect(result.passed, JSON.stringify(result.failurePinpoint)).toBe(true);
  expect(result.totalMatches).toBe(600);
  const dir = new URL("../../../docs/audits/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("template-audit.md", dir), formatAuditMarkdown(template, result,
    "- Chỉ dùng mẫu để kiểm tra lõi. Mỗi người nhận một lá riêng. Mặc định chơi ba vòng, có thể bật nhân đôi điểm."));
});

it("changes profile, validates host settings and switches manifests and recommendations live", () => {
  const room = lobby();
  room.handle("b", { type: "rename", displayName: "Mây", avatarId: "cloud" }, 1);
  expect(state(room).seats[1]).toMatchObject({ displayName: "Mây", avatarId: "cloud" });
  expect(state(room).isPublicListed).toBe(false);
  expect(() => room.handle("b", { type: "select", slug: "other" }, 1)).toThrow();
  expect(() => room.handle("a", { type: "select", slug: "missing" }, 1)).toThrow();
  const invalid: RoomPublicState["activeGameSettings"][] = [{ rounds: 1.5 }, { bonus: 12 }, { turnSeconds: 1 }, { unknown: true }];
  for (const patch of invalid)
    expect(() => room.handle("a", { type: "settings", patch }, 1)).toThrow();
  room.handle("a", { type: "settings", patch: { bonus: true } }, 1);
  expect(state(room,"c").activeGameSettings.bonus).toBe(true);
  room.handle("a", { type: "select", slug: "other" }, 2);
  expect(state(room,"c").manifest?.theme.id).toBe("other");
  for (let i = 3; i <= 8; i++) {
    if (i > 3) enter(room, String(i));
    expect(state(room).activeGameSettings).toEqual(template.getRecommendedSettings(i));
    expect(state(room).recommendation?.playerCount).toBe(i);
  }
  expect(() => enter(room, "ninth")).toThrow();
  room.handle("a", { type: "settings", patch: { rounds: 1 } }, 2);
  room.handle("a", { type: "recommend" }, 2);
  expect(state(room).activeGameSettings.rounds).toBe(3);
});

it("restores only within grace and requires host approval at 45s or after explicit leave", () => {
  const room = lobby();
  const id = room.member("b")!.id;
  room.disconnect("b", 0);
  room.handle("a", { type: "lock", locked: true }, 1);
  expect(() => enter(room, "x")).toThrow();
  enter(room, "b", 44999);
  expect(room.member("b")!.id).toBe(id);
  expect(state(room).pendingRejoinRequests).toHaveLength(0);
  room.handle("a", { type: "lock", locked: false }, 44999);
  room.disconnect("b", 45000);
  room.tick(90000);
  enter(room, "b", 90000);
  expect(room.event("b").type).toBe("pending");
  expect(state(room,"c").pendingRejoinRequests).toHaveLength(0);
  vote(room,"seat");
  expect(room.seat(id)?.seatIndex).toBe(1);
  room.handle("b", { type: "leave" }, 91000);
  enter(room, "b", 91001);
  vote(room, "reject");
  expect(room.event("b").type).toBe("removed");
  enter(room, "b", 91002);
  vote(room,"spectator");
  expect(state(room).spectatorCount).toBe(1);
});

it("transfers host, queues kicked members and bans both identity and IP", () => {
  const room = lobby();
  const id = room.member("b")!.id;
  room.handle("a", { type: "kick", playerId: id }, 1);
  enter(room,"b");
  vote(room,"seat");
  room.handle("a", { type: "ban", playerId: id }, 2);
  expect(() => enter(room,"b",3,false,"new")).toThrow();
  expect(() => enter(room,"new",3,false,"b")).toThrow();
  room.handle("a", { type: "leave" }, 4);
  expect(room.host()?.playerId).toBe(room.member("c")!.id);
});

it("keeps a former player's bot seat private on spectator approval", () => {
  const room = lobby();
  room.handle("a", { type: "start" }, 0);
  const before = JSON.stringify(state(room, "b").gameView);
  expect(before).toContain("private-card");
  room.handle("b", { type: "leave" }, 2);
  enter(room,"b",3);
  vote(room,"spectator");
  expect(JSON.stringify(state(room,"b"))).not.toContain("private-card");
  expect(() => pass(room,"b",4)).toThrow();
  expect(() => room.handle("a", { type: "select", slug: "other" }, 4)).toThrow();
});

it("resumes from durable state, takes over after two misses, settles once and isolates a second match", () => {
  let room = lobby();
  enter(room, "watch", 0, true);
  room.handle("a", { type: "settings", patch: { turnSeconds: 5 } }, 0);
  room.handle("a", { type: "start" }, 0);
  const first = state(room);
  const secret = room.match!.seed;
  expect(first.publicSeedHash).toBe(sha256(secret));
  expect(JSON.stringify(first)).not.toContain(secret);
  expect(JSON.stringify(state(room,"watch"))).not.toContain("private-card");
  expect(() => pass(room, "watch", 1)).toThrow();
  room.tick(5000);
  expect(room.seats[0]?.consecutiveTimeouts).toBe(1);
  pass(room,"b",5001);
  pass(room,"c",5002);
  room = Object.assign(new Room("TEST", registry), structuredClone({ ...room }));
  room.tick(10002);
  expect(room.seats[0]?.status).toBe("AFK_BOT_CONTROLLED");
  pass(room,"b",10003);
  pass(room,"c",10004);
  expect(state(room).gameView).toMatchObject({ turn: 7 });
  pass(room,"b",10005);
  pass(room,"c",10006);
  expect(room.report?.revealedSeed).toBe(secret);
  expect(room.match).toBeUndefined();
  const scores = room.seats.map(s => s.sessionScore);
  room.tick(50000);
  expect(room.seats.map(s => s.sessionScore)).toEqual(scores);
  room.handle("a", { type: "waiting" }, 50001);
  room.handle("a", { type: "start" }, 50002);
  expect(state(room).matchId).not.toBe(first.matchId);
  expect(state(room).publicSeedHash).not.toBe(first.publicSeedHash);
  expect(state(room).settlement).toBeNull();
  expect(state(room).gameView).toMatchObject({ turn: 0 });
  expect(room.seats.map(s => s.sessionScore)).toEqual(scores);
  expect(room.seats[0]?.consecutiveTimeouts).toBe(0);
});
it("resets consecutive misses after a valid human action", () => {
  const room = lobby();
  room.handle("a", { type: "start" }, 0);
  room.tick(45000);
  pass(room,"b",45001);
  pass(room,"c",45002);
  pass(room,"a",45003);
  pass(room,"b",45004);
  pass(room,"c",45005);
  room.tick(90005);
  expect(room.seats[0]).toMatchObject({ status: "CONNECTED", consecutiveTimeouts: 1 });
});

it("restores a disconnected player as host if the old host leaves, then resets a vacated lobby", () => {
  const room = lobby();
  room.disconnect("b", 1);
  room.disconnect("c", 1);
  room.handle("a", { type: "leave" }, 2);
  enter(room,"c",100);
  expect(room.host()?.playerId).toBe(room.member("c")!.id);
  room.disconnect("c", 101);
  room.tick(45101);
  enter(room,"a",45200);
  expect(room.host()?.playerId).toBe(room.member("a")!.id);
  expect(room.seats).toHaveLength(1);
});

it("drops a spectator view that contains a token marked private by the plugin", () => {
  const unsafe = { ...template, getSpectatorView: (s: Parameters<typeof template.getSpectatorView>[0]) =>
    ({ turn: s.turn, card: Object.values(s.cards)[0]! }) };
  const room = new Room("TEST", createGameRegistry([unsafe]));
  for (const id of ["a","b","c"]) enter(room,id);
  enter(room,"d",0,true);
  room.handle("a", { type: "select", slug: "template" }, 0);
  room.handle("a", { type: "start" }, 0);
  expect(state(room,"d").gameView).toBeNull();
  expect(state(room,"a").gameView).not.toBeNull();
});

it("rejects duplicate game slugs and missing recommendation tiers", () => {
  expect(() => createGameRegistry([template, template])).toThrow();
  expect(() => createGameRegistry([{ ...template, manifest: {
    ...template.manifest, recommendationsByPlayerCount: []
  } }])).toThrow();
});
it("enforces count-dependent options on the production registry as players leave", () => {
  const room = new Room("LIVE");
  for (const id of ["a","b","c","d","e","f"]) enter(room,id);
  room.handle("a", { type: "select", slug: "ban-tiec-combo" }, 0);
  room.handle("a", { type: "settings", patch: { menuPreset: "banquet", turnSeconds: 15 } }, 0);
  room.handle("f", { type: "leave" }, 1);
  expect(state(room).activeGameSettings).toEqual({ menuPreset: "spicy", turnSeconds: 15 });
  expect(() => room.handle("a", { type: "settings", patch: { menuPreset: "banquet" } }, 2)).toThrow();
  room.handle("a", { type: "select", slug: "lat-mat" }, 3);
  expect(() => room.handle("a", { type: "settings", patch: { enableInquisitor: true } }, 3)).toThrow();
  expect(() => room.handle("a", { type: "settings", patch: { turnSeconds: 20 } }, 3)).toThrow();
  room.handle("a", { type: "select", slug: "xep-so" }, 4);
  room.handle("a", { type: "start" }, 5);
  expect(state(room).gameView).toMatchObject({ deckSize: 54, turn: 1 });
  const deadline = room.deadline!;
  passFirstCard();
  function passFirstCard() {
    const view = state(room).gameView as { hand: string[]; turn: number };
    room.handle("a", { type: "action", matchId: room.match!.matchId,
      action: { type: "pick", turn: view.turn, card: view.hand[0] } }, 6);
  }
  expect(room.deadline).toBe(deadline);
  expect(() => passFirstCard()).toThrow();
});
it("keeps dedicated bots server-side, schedules their moves and exposes only a public final frame", () => {
  const room = new Room("BOTS",registry);
  enter(room,"a");
  room.handle("a",{type:"select",slug:"template"},0);
  room.handle("a",{type:"addBot"},0);
  room.handle("a",{type:"addBot"},0);
  expect(room.seats.map(s=>s.status)).toEqual(["CONNECTED","BOT","BOT"]);
  room.handle("a",{type:"settings",patch:{rounds:1}},0);
  room.handle("a",{type:"start"},0);
  pass(room,"a",1);
  room.tick(room.alarmAt!);
  expect(state(room).gameView).toMatchObject({turn:2});
  room.tick(room.alarmAt!);
  expect(state(room)).toMatchObject({phase:"SETTLEMENT",gameView:{turn:3,card:null}});
  room.handle("a",{type:"waiting"},2000);
  expect(room.seats).toHaveLength(3);
  expect(state(room).gameView).toBeNull();
});