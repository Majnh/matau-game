import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { runZeroTokenGameAudit, formatAuditMarkdown } from "../../../core/audit-harness";
import { banTiecCombo as plugin } from "./index";

it("audits 600 matches at 3, 5 and 8 seats", () => {
  const res = runZeroTokenGameAudit(plugin, 200);
  expect(res.passed, JSON.stringify(res.failurePinpoint)).toBe(true);
  expect(res.statsByPlayerCount.map(t => [t.playerCount, t.matches])).toEqual([[3,200],[5,200],[8,200]]);
  const shortNotesVi = `- A · Cơ bản cho 3–4 người, Cay cho 5 người, Đại Tiệc từ 6 người. B · Giữ Cơ bản khi cả bàn mới chơi.
- Máy chuyền theo chiều kim đồng hồ, tính điểm món từng mâm và cộng thưởng trà sữa cuối ván.`;
  const dir = new URL("../../../../../docs/audits/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("ban-tiec-combo-audit.md", dir), formatAuditMarkdown(plugin, res, shortNotesVi));
}, 60000);

function feast(menuPreset: string, n = 3) {
  const players = Array.from({ length:n }, (_,seatIndex) => ({ seatIndex, playerId: "p"+seatIndex, displayName: "P"+seatIndex }));
  return plugin.setupMatch({ players, seed: "c".repeat(64), matchId: "fixture", settings: { menuPreset } });
}

it("reveals picks simultaneously, passes clockwise and consumes sauce once", () => {
  const s = feast("classic");
  const first = s.players[0]!, third = s.players[2]!;
  first.hand[0]!.dish = "wasabi";
  third.hand[1]!.dish = "wagyu";
  const next = third.hand.slice(1);
  const pick = (i: number) => plugin.applyAction(s,"p"+i,{
    type: "pick", turn: s.turn, card: s.players[i]!.hand[0]!.id
  });
  pick(0);
  expect(first.plate).toEqual([]);
  expect(JSON.stringify(plugin.getPlayerView(s,"p1"))).not.toContain(first.selected);
  expect(plugin.getSpectatorView(s).hand).toEqual([]);
  pick(2);
  pick(1);
  expect(first.hand).toEqual(next);
  expect(first.sauces).toBe(1);
  pick(0); pick(1); pick(2);
  expect(first.sauces).toBe(0);
  expect(first.points.grill).toBe(9);
  expect(plugin.checkInvariant!(s)).toBeNull();
});

it("scores spicy transfers and shared hotpots from the same reveal", () => {
  const spicy = feast("spicy");
  spicy.players[0]!.hand[0]!.dish = "chili";
  spicy.players[1]!.hand[0]!.dish = "dumpling";
  spicy.players[2]!.hand[0]!.dish = "tea";
  spicy.players.forEach(p => plugin.applyAction(spicy,p.id,{ type: "pick", turn: 1, card: p.hand[0]!.id }));
  expect(spicy.players.map(p => p.points.chili)).toEqual([3,-2,0]);
  expect(() => feast("banquet",5)).toThrow();
  const large = feast("banquet",6);
  large.players.forEach(p => { p.hand[0]!.dish = "hotpot"; });
  large.players.forEach(p => plugin.applyAction(large,p.id,{ type: "pick", turn: 1, card: p.hand[0]!.id }));
  expect(large.players.every(p => p.points.hotpot === 6)).toBe(true);
});