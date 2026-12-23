import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { runZeroTokenGameAudit, formatAuditMarkdown } from "../../../core/audit-harness";
import { xiRach as plugin } from "./index";

it("audits 600 matches",()=>{
  const res=runZeroTokenGameAudit(plugin,200);
  expect(res.passed,JSON.stringify(res.failurePinpoint)).toBe(true);
  expect(res.totalMatches).toBe(600);
  const dir=new URL("../../../../../docs/audits/",import.meta.url);
  mkdirSync(dir,{recursive:true});
  const notes="- Mặc định bật Nhân điểm bài đặc biệt. Chủ phòng có thể tắt trước khi chia.\n- Đủ 16 được dằn. Nhà cái đi cuối, đủ 15 được xét.";
  writeFileSync(new URL("xi-rach-audit.md",dir),formatAuditMarkdown(plugin,res,notes));
},90000);

import {value} from "./cards";
it("compares natural hands, five cards, flexible aces and busts",()=>{
  expect(value(["@H01","@D01"]).power).toBeGreaterThan(value(["@C01","@S13"]).power);
  expect(value(["@D02","@S03","@S04","@H05","@S02"]).power).toBeGreaterThan(21);
  expect(value(["@C01","@H06","@C05"]).total).toBe(21);
  expect(value(["@D13","@H10","@S02"]).power).toBe(0);
});

it("ends a busted hand immediately",()=>{
  const players=[0,1,2].map(i=>({playerId:"p"+i,seatIndex:i,displayName:"P"+i}));
  const s=plugin.setupMatch({seed:"b".repeat(64),matchId:"bust",players,settings:{},dealerIndex:0});
  s.actor=1;s.over=false;
  s.players[0]!.hand=["@S09","@S08"];
  s.players[1]!.hand=["@C10","@H10"];
  s.players[2]!.hand=["@S03","@H04"];
  s.deck.pile.push("@C05");
  plugin.applyAction(s,"p1",{type:"hit",turn:1});
  expect(s.actor).toBe(2);
  expect(()=>plugin.applyAction(s,"p1",{type:"hit",turn:2})).toThrow();
});
