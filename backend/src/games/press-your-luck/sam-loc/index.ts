import { plugin } from "../../french";
import { manifest } from "./config";
import { setup, apply, settle } from "./rules";
import { bot } from "./bot";
import { view } from "./view";

export const samLoc=plugin(manifest,setup,apply,bot,view,settle);
