import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { runZeroTokenGameAudit, formatAuditMarkdown } from "../../../core/audit-harness";
import { latMat as plugin } from "./index";

it("audits 600 matches at 3, 5 and 8 seats", () => {
  const res = runZeroTokenGameAudit(plugin, 200);
  expect(res.passed, JSON.stringify(res.failurePinpoint)).toBe(true);
  expect(res.statsByPlayerCount.map(t => [t.playerCount, t.matches])).toEqual([[3,200],[5,200],[8,200]]);
  const shortNotesVi = `- A · Khuyên dùng hai vai kín, thêm Phán Quan từ 6 người. B · Tắt Phán Quan hoặc đổi mốc bắt buộc sang 8 xu.
- Nếu nhiều người bắt bài, ưu tiên theo chiều kim đồng hồ sau người xưng vai. Sau 9 lượt mỗi ghế ban đầu, Lật Mặt miễn phí bắt buộc.`;
  const dir = new URL("../../../../../docs/audits/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("lat-mat-audit.md", dir), formatAuditMarkdown(plugin, res, shortNotesVi));
}, 60000);

function court(n = 3) {
  const players = Array.from({ length: n }, (_,seatIndex) => ({ seatIndex, playerId: "p"+seatIndex, displayName: "P"+seatIndex }));
  const s = plugin.setupMatch({ players, seed: "a".repeat(64), matchId: "fixture", settings: { startingCoins: 3 } });
  return { s, actor: s.players[s.current]!, victim: s.players[(s.current+1)%n]!, other: s.players[(s.current+2)%n]! };
}

it("keeps replies secret and resolves simultaneous challenges clockwise", () => {
  const { s, actor, victim, other } = court();
  const role = s.roles.find(r => !actor.hand.some(c => c.role === r))!;
  const target = role === "captain" || role === "assassin" ? victim.id : undefined;
  plugin.applyAction(s,actor.id,{ turn: 1, type: "claim", role, target });
  const copy = structuredClone(s);
  plugin.applyAction(s,other.id,{ turn: 1, type: "respond", challenge: true });
  plugin.applyAction(copy,other.id,{ turn: 1, type: "respond", challenge: false });
  expect(plugin.getSpectatorView(s)).toEqual(plugin.getSpectatorView(copy));
  plugin.applyAction(s,victim.id,{ turn: 1, type: "respond", challenge: true });
  expect(s.last).toMatchObject({ challenger: victim.id, truthful: false });
  expect(plugin.getPendingActorIds(s)).toEqual([actor.id]);
  plugin.applyAction(s,actor.id,{ turn: 1, type: "lose", card: actor.hand[0]!.id });
  expect(actor.lost).toHaveLength(1);
  expect(plugin.checkInvariant!(s)).toBeNull();
});

it("charges three coins, replaces proof and resolves both losses on a wrong challenge", () => {
  const { s, actor, victim, other } = court();
  const source = [...s.players.flatMap(p => p.hand), ...s.deck.pile].find(c => c.role === "assassin")!;
  [source.role, actor.hand[0]!.role] = [actor.hand[0]!.role, source.role];
  const proof = actor.hand[0]!.id;
  plugin.applyAction(s,actor.id,{ turn: 1, type: "claim", role: "assassin", target: victim.id });
  plugin.applyAction(s,victim.id,{ turn: 1, type: "respond", challenge: true });
  plugin.applyAction(s,other.id,{ turn: 1, type: "respond", challenge: false });
  expect(actor.coins).toBe(0);
  expect(actor.hand[0]!.id).not.toBe(proof);
  expect(s.wounds).toEqual([victim.id,victim.id]);
  expect(plugin.getSpectatorView(s).lossesPending).toEqual([victim.id,victim.id]);
  plugin.applyAction(s,victim.id,{ turn: 1, type: "lose", card: victim.hand[0]!.id });
  plugin.applyAction(s,victim.id,{ turn: 1, type: "lose", card: victim.hand[0]!.id });
  expect(victim.rank).toBe(3);
  expect(plugin.checkInvariant!(s)).toBeNull();
});

it("shows the inspected role only to the inquisitor and enforces the compulsory threshold", () => {
  const { s, actor, victim } = court(6);
  const before = victim.hand[0]!;
  plugin.applyAction(s,actor.id,{ turn: 1, type: "claim", role: "inquisitor", target: victim.id });
  for (const id of plugin.getPendingActorIds(s))
    plugin.applyAction(s,id,{ turn: 1, type: "respond", challenge: false });
  expect(plugin.getPlayerView(s,actor.id).inspected).toBe(before.role);
  expect(plugin.getPlayerView(s,victim.id).inspected).toBeNull();
  expect(plugin.getSpectatorView(s).inspected).toBeNull();
  plugin.applyAction(s,actor.id,{ turn: 1, type: "inspect", replace: true });
  expect(victim.hand[0]!.id).not.toBe(before.id);
  victim.coins = s.threshold;
  expect(() => plugin.applyAction(s,victim.id,{ turn: 2, type: "income" })).toThrow();
  plugin.applyAction(s,victim.id,{ turn: 2, type: "unmask", target: actor.id });
  expect(victim.coins).toBe(s.threshold-7);
  expect(plugin.checkInvariant!(s)).toBeNull();
});
it("explains an assassination against a shield without leaking the proof",()=>{
  const {s,actor,victim}=court();
  victim.guard=true;
  plugin.applyAction(s,actor.id,{turn:1,type:"claim",role:"assassin",target:victim.id});
  const v=plugin.getSpectatorView(s);
  expect(v.challenge).toMatchObject({cost:3,reward:0,actor:actor.id,target:victim.id,shielded:true});
  expect(v.challenge?.wrong.en).toContain("shield");
  for(const id of v.pending)plugin.applyAction(s,id,{turn:1,type:"respond",challenge:false});
  expect(s.last).toMatchObject({cost:3,shielded:true,lost:[]});
  expect(victim.guard).toBe(false);
});
