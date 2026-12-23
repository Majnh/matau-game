import {it,expect} from "vitest";
import {runZeroTokenGameAudit} from "../../core/audit-harness";
import {audit} from "./audit";
it("audits 600 solo runs through the shared harness",()=>{
  const res=runZeroTokenGameAudit(audit,600);
  expect(res.passed,JSON.stringify(res.failurePinpoint)).toBe(true);
  expect(res.totalMatches).toBe(600);
},90000);
