import { plugin } from "../../french";
import { manifest } from "./config";
import { setup, apply, settle } from "./rules";
import { bot } from "./bot";
import { view } from "./view";

export const phom=plugin(manifest,setup,apply,bot,view,settle,(s,i)=>{
  const p=s.players[i]!;
  return [...p.taken,...p.table.flat()];
});
