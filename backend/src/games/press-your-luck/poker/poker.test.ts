import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { runZeroTokenGameAudit, formatAuditMarkdown } from "../../../core/audit-harness";
import { poker as plugin } from "./index";

it("audits 600 matches",()=>{
  const res=runZeroTokenGameAudit(plugin,200);
  expect(res.passed,JSON.stringify(res.failurePinpoint)).toBe(true);
  expect(res.totalMatches).toBe(600);
  const dir=new URL("../../../../../docs/audits/",import.meta.url);
  mkdirSync(dir,{recursive:true});
  const notes="- Mặc định tắt Góp trước 1 đơn vị. Chủ phòng có thể bật trước khi chia.\n- Mù nhỏ 1, mù lớn 2. Theo, tố hoặc bỏ bài.";
  writeFileSync(new URL("poker-audit.md",dir),formatAuditMarkdown(plugin,res,notes));
},90000);

import {strength} from "./cards";
import {buildPotSlices,payout} from "./rules";
import {view} from "./view";
it("handles the wheel, chooses the best full house, and returns exact 5 winning cards + side pots",()=>{
  expect(strength(["@S01","@S02","@S03","@S04","@S05"]).kind).toBe(8);
  const trips=["@H08","@C08","@S08","@S04","@H04","@C04","@H01"];
  const ev=strength(trips);
  expect(ev.score).toBe(strength(trips.slice(0,5)).score);
  expect(ev.bestFive).toHaveLength(5);

  const players=[0,1,2].map(i=>({playerId:"p"+i,seatIndex:i,displayName:"P"+i}));
  const s=plugin.setupMatch({seed:"a".repeat(64),matchId:"side",players,settings:{}});
  s.board=["@S10","@H11","@D12","@C02","@S03"];
  s.players[0]!.hand=["@S13","@H14"]; // Broadway Straight (10-J-Q-K-A: 3 board + 2 hand!)
  s.players[1]!.hand=["@D10","@C10"];
  s.players[2]!.hand=["@H02","@D02"];
  s.players[0]!.paid=50; s.players[0]!.stack=0;
  s.players[1]!.paid=120; s.players[2]!.paid=120;
  payout(s);
  const pots=buildPotSlices(s);
  expect(pots.map(p=>p.amount)).toEqual([150,140]);
  const v=view(s,"p0");
  expect(v.winningCards).toHaveLength(5);
  expect(v.showdownHeadline?.vi).toContain("SẢNH");
});
it("awards short stack the main pot and second pair the side pot",()=>{
  const players=[0,1,2].map(i=>({playerId:"p"+i,seatIndex:i,displayName:"P"+i}));
  const s=plugin.setupMatch({seed:"f".repeat(64),matchId:"pots",players,settings:{}});
  s.board=["@S02","@C04","@D06","@S09","@H10"];
  s.players.forEach((p,i)=>{
    const r=["01","13","12"][i];
    p.hand=["@H"+r,"@C"+r];
    p.paid=i===0?10:30;
  });
  payout(s);
  expect(s.players.map(p=>p.net)).toEqual([20,10,-30]);
});
