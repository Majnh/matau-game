import type { MaTauGamePlugin } from "../../contracts";
import { manifest, getRecommendedConfig } from "./config";
import { getBotAction } from "./bot";
import * as rules from "./rules";
import * as views from "./view";

type View = ReturnType<typeof views.getPlayerView>;
export const template: MaTauGamePlugin<rules.State, rules.Action, View> = {
  manifest, getRecommendedSettings: getRecommendedConfig, getBotAction, ...rules, ...views,
  checkInvariant: s => new Set(Object.values(s.cards)).size === s.players.length ? null : "Missing card"
};