import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {transformSync} from "esbuild";
import {it,expect} from "vitest";
import * as rules from "../../../../frontend/src/solo-vault/vampire-survivors/engine/stats";

function failures(r:typeof rules){
  const failed:string[]=[];
  if(r.cooldownMultiplier(1)!==0.1)failed.push("cooldown");
  if(r.evolutionEligible(599)||!r.evolutionEligible(600))failed.push("evolution");
  if(r.xpRequired(1)!==5)failed.push("xp");
  return failed;
}
it.each([
  ["cooldown","0.10","0.15"],
  ["evolution",">=600",">=601"],
  ["xp","10*level-5","10*level-4"]
])("detects only the %s mutation",(name,before,after)=>{
  expect(failures(rules)).toEqual([]);
  const source=readFileSync("../frontend/src/solo-vault/vampire-survivors/engine/stats.ts","utf8");
  expect(source.split(before)).toHaveLength(2);
  const {code}=transformSync(source.replace(before,after),{loader:"ts",format:"cjs"});
  const mod={exports:{}};
  runInNewContext(code,{module:mod});
  expect(failures(mod.exports as typeof rules)).toEqual([name]);
});
