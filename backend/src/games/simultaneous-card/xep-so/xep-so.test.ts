import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { runZeroTokenGameAudit, formatAuditMarkdown } from "../../../core/audit-harness";
import { xepSo as plugin } from "./index";

it("audits 600 matches at 3, 5 and 8 seats", () => {
  const res = runZeroTokenGameAudit(plugin, 200);
  expect(res.passed, JSON.stringify(res.failurePinpoint)).toBe(true);
  expect(res.statsByPlayerCount.map(t => [t.playerCount, t.matches])).toEqual([[3,200],[5,200],[8,200]]);
  const shortNotesVi = `- A · Khuyên dùng bộ vừa khít đến 6 người. B · Bộ 104 lá tăng bất định, mặc định cho 7–8 người.
- Máy xếp theo số tăng dần. Dập lửa chỉ dùng một lần mỗi đợt và phải chọn cùng lá bài.`;
  const dir = new URL("../../../../../docs/audits/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("xep-so-audit.md", dir), formatAuditMarkdown(plugin, res, shortNotesVi));
}, 60000);

const card = (n: number) => "x1:" + String(n).padStart(3,"0");
function preset(numbers: number[]) {
  const players = [0,1,2].map(seatIndex => ({ seatIndex, playerId: "p"+seatIndex, displayName: "P"+seatIndex }));
  const s = plugin.setupMatch({ players, seed: "b".repeat(64), matchId: "fixture", settings: { deckMode: "classic" } });
  s.rows = [[12,19,24,31,40],[50],[61],[75]].map(row => row.map(card));
  const rest = Array.from({ length: 104 }, (_,i) => card(i+1))
    .filter(c => !s.rows.flat().includes(c) && !numbers.map(card).includes(c));
  s.players.forEach((p,i) => { p.hand = [card(numbers[i]!), ...rest.splice(0,8)]; });
  s.reserve = rest;
  return s;
}
it("locks secret picks and resolves the sixth position in ascending order", () => {
  const s = preset([43,42,66]);
  plugin.applyAction(s,"p0",{ turn: 1, type: "pick", card: card(43) });
  expect(JSON.stringify(plugin.getPlayerView(s,"p1"))).not.toContain(card(43));
  expect(JSON.stringify(plugin.getSpectatorView(s))).not.toContain(card(43));
  expect(() => plugin.applyAction(s,"p0",{ turn: 1, type: "pick", card: card(43) })).toThrow();
  plugin.applyAction(s,"p2",{ turn: 1, type: "pick", card: card(66) });
  plugin.applyAction(s,"p1",{ turn: 1, type: "pick", card: card(42), cool: true });
  expect(s.rows[0]).toEqual([card(42),card(43)]);
  expect(s.players[1]!.captured).toHaveLength(5);
  expect(s.moves[0]!.saved).toBe(3);
  expect(() => plugin.applyAction(s,"p1",{ turn: 2, type: "pick", card: s.players[1]!.hand[0]!, cool: true })).toThrow();
  expect(plugin.checkInvariant!(s)).toBeNull();
});

it("allows only the low card owner to choose a row and resumes placements", () => {
  const s = preset([1,43,66]);
  s.players.forEach(p => plugin.applyAction(s,p.id,{ turn: 1, type: "pick", card: p.hand[0]! }));
  expect(plugin.getPendingActorIds(s)).toEqual(["p0"]);
  expect(() => plugin.applyAction(s,"p1",{ turn: 1, type: "take", row: 1 })).toThrow();
  plugin.applyAction(s,"p0",{ turn: 1, type: "take", row: 1 });
  expect(s.players[0]!.captured).toEqual([card(50)]);
  expect(s.rows[0]).toEqual([card(43)]);
  expect(s.turn).toBe(2);
  expect(plugin.checkInvariant!(s)).toBeNull();
});