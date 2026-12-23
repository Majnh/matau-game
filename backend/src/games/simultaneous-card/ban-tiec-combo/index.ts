import type { MaTauGamePlugin } from "../../../contracts";
import type { FeastAction } from "../../../contracts/games";
import { manifest, getRecommendedConfig } from "./config";
import { setupMatch, applyAction, getPendingActorIds, isMatchOver, settleMatch, checkInvariant, type State } from "./rules";
import { getBotAction } from "./bot";
import { getPlayerView, getSpectatorView, getForbiddenTokensForViewer } from "./view";

export const banTiecCombo: MaTauGamePlugin<State, FeastAction, ReturnType<typeof getPlayerView>> = {
  manifest, getRecommendedSettings: getRecommendedConfig, setupMatch, getPendingActorIds,
  applyAction, getBotAction, isMatchOver, getPlayerView, getSpectatorView,
  getForbiddenTokensForViewer, checkInvariant, settleMatch
};