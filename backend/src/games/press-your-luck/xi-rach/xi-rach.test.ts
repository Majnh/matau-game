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
  const notes="- Mặc định bật Nhân điểm bài đặc biệt. Chủ phòng có thể tắt trước khi chia.\n- Đủ 16 được dằn. Nhà cái đi cuối, đủ 15 có thể xét từng nhà rồi rút thêm. Chỉ tính tiền một lần mỗi nhà.";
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

it("pays once, hides unchecked seats and loses the remaining comparison on bust",()=>{
  const players=[0,1,2].map(i=>({playerId:"p"+i,seatIndex:i,displayName:"P"+i}));
  const s=plugin.setupMatch({seed:"b".repeat(64),matchId:"check",players,settings:{},dealerIndex:0});
  s.over=false;s.actor=0;s.checked.fill(false);s.stood=[false,true,true];
  s.players.forEach((p,i)=>{
    p.hand=[["@H10","@S08"],["@H09","@C07"],["@D10","@C09"]][i]!;
    p.net=0;p.lines=[];
  });
  const move={turn:1,type:"checkSeat",targetPlayerId:"p1"};
  const probe=structuredClone(s);
  probe.players[0]!.hand=["@D10","@H04"];
  expect(()=>plugin.applyAction(probe,"p0",move)).toThrow();
  probe.players[0]!.hand=["@D10","@H05"];
  probe.players[1]!.hand=["@H03","@C04","@C05","@C06"];
  expect(plugin.getBotAction(probe,"p0")).toMatchObject(move);
  plugin.applyAction(probe,"p0",move);
  expect(plugin.getBotAction(probe,"p0")).toMatchObject({type:"hit"});
  expect(plugin.getPlayerView(s,"p0").options.filter(x=>x.type==="checkSeat")).toHaveLength(2);
  expect(()=>plugin.applyAction(s,"p0",{...move,targetPlayerId:"p0"})).toThrow();
  plugin.applyAction(s,"p0",move);
  const v=plugin.getSpectatorView(s);
  expect(v.players[1]?.shown).toEqual(s.players[1]!.hand);
  expect(v.players[2]?.handBadge).toBeUndefined();
  expect(v.players[0]?.shown).toBeUndefined();
  expect(s.players.map(p=>p.net)).toEqual([1,-1,0]);
  expect(()=>plugin.applyAction(s,"p0",{...move,turn:2})).toThrow();
  s.deck.pile.push("@D06");
  plugin.applyAction(s,"p0",{turn:2,type:"hit"});
  expect(s.over).toBe(true);
  expect(s.players.map(p=>p.net)).toEqual([0,-1,1]);
});
import {badge} from "./cards";
it("distinguishes all six statuses",()=>{
  const hands=["S01 H01","H01 D13","C02 D03 S04 H04 C04","C10 S06","C10 H05","S01 H10 C10 D02"];
  expect(hands.map(h=>badge(h.split(" ").map(c=>"@"+c)).en.split(" ")[0]))
    .toEqual(["Pair","Blackjack","Five","May","Under","Bust"]);
});
