import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { runZeroTokenGameAudit, formatAuditMarkdown } from "../../../core/audit-harness";
import { samLoc as plugin } from "./index";

it("audits 600 matches",()=>{
  const res=runZeroTokenGameAudit(plugin,200);
  expect(res.passed,JSON.stringify(res.failurePinpoint)).toBe(true);
  expect(res.totalMatches).toBe(600);
  const dir=new URL("../../../../../docs/audits/",import.meta.url);
  mkdirSync(dir,{recursive:true});
  const notes="- Mặc định bật Báo Sâm. Chủ phòng có thể tắt trước khi chia.\n- Chặn cùng bộ lớn hơn. Tứ quý chặt một Heo, hai tứ quý chặt đôi Heo. Phạt 5 mỗi Heo. Báo 1 chỉ cảnh báo.";
  writeFileSync(new URL("sam-loc-audit.md",dir),formatAuditMarkdown(plugin,res,notes));
},90000);

import {beats,shape} from "./cards";
it("ignores suits, matches run length and cuts a two only with quads",()=>{
  expect(beats(["@S08"],["@C08"])).toBe(false);
  expect(shape(["@H01","@S02","@S03"])?.top).toBe(3);
  expect(shape(["@S13","@S01","@S02"])).toBeNull();
  expect(beats(["@S06","@C06","@D06","@H06"],["@H02"])).toBe(true);
  expect(beats(["@S07","@S08","@H09"],["@H03","@H04","@H05","@H06"])).toBe(false);
});

import {apply,setup} from "./rules";
const start=()=>setup({matchId:"payout",seed:"4".repeat(64),dealerIndex:0,
  players:["a","b","c"].map((playerId,seatIndex)=>({playerId,seatIndex,displayName:playerId})),
  settings:{...plugin.getRecommendedSettings(3),unit:5}});

import {instant} from "./cards";
it("recognizes all-red instant hands and charges a blocked caller per opponent",()=>{
  expect(instant("@H01 @H03 @H04 @D04 @D05 @H06 @D08 @H09 @H11 @H12".split(" "))).toBe(true);
  const s=start();
  s.players[0]!.hand=["@S03","@C07"];
  s.players[1]!.hand=["@H04"];
  apply(s,{turn:1,type:"sam"});
  apply(s,{turn:2,type:"play",cards:["@S03"]});
  apply(s,{turn:3,type:"play",cards:["@H04"]});
  expect(s.players.map(p=>p.net)).toEqual([-200,100,100]);
});

import {analyzeCombo,plays} from "./cards";
import {view} from "./view";
it("charges five per two, suggests both quads and rejects a single quad",()=>{
  const s=start(),a="@S03 @H03 @D03 @C03".split(" "),b=a.map(c=>c.replace("03","07"));
  s.calling=false;s.leader=2;s.board=["@C02","@S02"];
  s.players[0]!.hand=[...a,...b,"@D12"];
  s.players[1]!.hand=["@S04"];
  expect(beats(b,a)).toBe(true);
  expect(beats(a,s.board)).toBe(false);
  expect(plays(s.players[0]!.hand,s.board)).toEqual([[...a,...b]]);
  expect(view(s,"a")).toMatchObject({nextSeatLastCardWarning:true,comboSuggestions:[{cards:[...a,...b]}]});
  expect(view(s,null).comboSuggestions).toBeUndefined();
  apply(s,{turn:1,type:"play",cards:[...a,...b]});
  expect(s.players.map(p=>p.net)).toEqual([50,0,-50]);
  expect(analyzeCombo("@S06 @C07 @H08 @D09 @C10".split(" ")).label.vi).toBe("Sảnh 5 lá (6→10)");
});

import {bot} from "./bot";
it("calls on a high long run with a pair left and blocks a one-card neighbor",()=>{
  const s=start();
  s.players[0]!.hand="@C06 @C07 @C08 @C09 @C10 @C11 @C12 @C13 @S04 @H04".split(" ");
  expect(bot(s).type).toBe("sam");
  s.calling=false;
  s.players[1]!.hand=["@D05"];
  s.players[0]!.hand=["@S04","@H13"];
  expect(bot(s).cards).toEqual(["@H13"]);
});
