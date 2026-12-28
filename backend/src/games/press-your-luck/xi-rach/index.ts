import { plugin } from "../../french";
import { manifest } from "./config";
import { setup, apply, settle } from "./rules";
import { bot } from "./bot";
import { view } from "./view";

export const xiRach=plugin(manifest,setup,apply,bot,view,settle,(s,i)=>s.checked[i]?s.players[i]!.hand:[]);
