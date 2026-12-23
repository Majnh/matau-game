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
  const notes="- Mặc định bật Báo Sâm. Chủ phòng có thể tắt trước khi chia.\n- Chặn cùng bộ lớn hơn. Tứ quý chặt một con 2.";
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
