import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { runZeroTokenGameAudit, formatAuditMarkdown } from "../../../core/audit-harness";
import { phom as plugin } from "./index";
import { best, isKhan, options } from "./cards";
import { apply, setup } from "./rules";

it("audits 600 matches with Ù khan and Tái hạ enabled", () => {
  const res = runZeroTokenGameAudit(plugin, 200);
  expect(res.passed, JSON.stringify(res.failurePinpoint)).toBe(true);
  expect(res.totalMatches).toBe(600);
  const dir = new URL("../../../../../docs/audits/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  const notes =
    "- Bật đủ luật chuẩn: Ù khan đầu ván (không đôi, không cạp đồng chất <=2), Tái hạ khi bị ăn cây chốt sau khi hạ phỏm, và Tự gửi bài.";
  writeFileSync(new URL("phom-audit.md", dir), formatAuditMarkdown(plugin, res, notes));
}, 90000);

it("protects eaten cards and avoids double-counting an overlapping set and run", () => {
  const hand = ["@S05", "@H05", "@C05", "@S06", "@S07", "@D13"];
  expect(best(hand, []).score).toBe(23);
  expect(best(hand, ["@H05"]).score).toBe(26);
  expect(best(hand, ["@H05", "@S06"]).score).toBe(Infinity);
  expect(options(hand, ["@H05"]).map((x) => x.c)).toEqual(["@D13", "@S07", "@S06"]);
});

const start = () =>
  setup({
    matchId: "payout",
    seed: "4".repeat(64),
    dealerIndex: 0,
    players: ["a", "b", "c"].map((playerId, seatIndex) => ({ playerId, seatIndex, displayName: playerId })),
    settings: { ...plugin.getRecommendedSettings(3), unit: 5 },
  });

it("settles a ten-card win and last discard independently", () => {
  const s = start();
  s.over = false;
  s.khan = false;
  s.players.forEach((p) => {
    p.net = 0;
    p.lines = [];
  });
  s.players[0]!.hand = "@H03 @H04 @H05 @S08 @C08 @D08 @D10 @D11 @D12".split(" ");
  s.top = "@D13";
  s.spent = [s.top];
  s.discard = false;
  s.players[2]!.drops = 4;
  apply(s, { turn: 1, type: "take" });
  expect(s.over).toBe(true);
  expect(s.players.map((p) => p.net)).toEqual([120, -50, -70]);
});

it("detects Ù khan accurately and grants Tái hạ when a lowered player's chốt card is eaten", () => {
  // 1. Ù khan detection
  const khanHand = "@S01 @S04 @S08 @S12 @H02 @H06 @H10 @C03 @C09 @D07".split(" ");
  expect(isKhan(khanHand)).toBe(true);
  expect(isKhan(["@S01", "@S03", "@H09"])).toBe(false); // suited gap of 2 is a cạp
  expect(isKhan(["@S05", "@D05", "@H09"])).toBe(false); // pair is a cạp

  // 2. Tái hạ flow: P0 lowers (4th discard), P1 eats P0's chốt card -> P0 gets a Tái turn!
  const s = start();
  s.over = false;
  s.khan = false;
  s.players.forEach((p) => {
    p.net = 0;
    p.lines = [];
    p.taken = [];
  });
  // P0 is at their 4th discard
  s.actor = 0;
  s.discard = true;
  s.players[0]!.drops = 3;
  s.players[0]!.hand = "@S02 @S03 @S04 @H07 @C09 @D11 @H13 @C02 @D05 @H08".split(" ");
  s.players[1]!.drops = 3;
  s.players[1]!.hand = "@H05 @C08 @S10 @C11 @D12 @S13 @H02 @C04 @D09".split(" ");
  s.players[2]!.drops = 3;
  s.players[2]!.hand = "@C01 @D02 @S06 @H09 @C10 @D10 @S11 @H12 @C13".split(" ");

  // P0 discards @H08 -> drops becomes 4, P0.lowered = true
  apply(s, { turn: 1, type: "discard", cards: ["@H08"] });
  expect(s.players[0]!.lowered).toBe(true);
  expect(s.actor).toBe(1);

  // Give P1 a meld with @H08 (@S08, @D08) so P1 eats P0's chốt card!
  s.players[1]!.hand = "@S08 @D08 @S10 @C11 @D12 @S13 @H02 @C04 @D09".split(" ");
  apply(s, { turn: 2, type: "take" });
  expect(s.players[0]!.redeal).toBe(true); // P0 earned Tái hạ!
  apply(s, { turn: 3, type: "discard", cards: ["@S13"] });

  // P2 draws and discards their 4th card -> instead of ending match, turn wraps back to P0 for Tái!
  apply(s, { turn: 4, type: "draw" });
  const p2Discard = options(s.players[2]!.hand, [])[0]!.c;
  apply(s, { turn: 5, type: "discard", cards: [p2Discard] });

  expect(s.over).toBe(false);
  expect(s.actor).toBe(0); // P0 is now taking their Tái turn!
});

import {view} from "./view";
it("separates private locks from public trays and appends sent cards to the receiving meld",()=>{
  const s=start();
  s.over=false;s.khan=false;s.send=true;s.actor=2;
  const [a,b,c]=s.players;
  a!.hand="@S03 @S04 @S05 @D01 @H02".split(" ");
  a!.table=[a!.hand.slice(0,3)];a!.lowered=true;
  b!.hand="@C08 @H08 @D08 @S06 @C02".split(" ");
  b!.taken=["@C08"];b!.table=[b!.hand.slice(0,3)];b!.lowered=true;
  c!.hand=["@C12","@S13"];c!.drops=3;
  expect(view(s,null).myPhomAnalysis).toBeUndefined();
  expect(view(s,"b").myPhomAnalysis).toMatchObject({
    lockedEatCards:["@C08","@H08","@D08"],deadwoodPoints:8,sendableCards:[{card:"@S06"}]
  });
  apply(s,{type:"discard",turn:1,cards:["@S13"]});
  expect(s.over).toBe(true);
  const v=view(s,null);
  expect(v.discardsBySeat?.c).toEqual(["@S13"]);
  expect(v.eatenBySeat?.b).toEqual(["@C08"]);
  expect(v.meldsBySeat?.a?.[0]).toContain("@S06");
  expect(s.finish[1]?.score).toBe(2);
  expect(view(s,"a").myPhomAnalysis?.melds.flat()).not.toContain("@S06");
});
