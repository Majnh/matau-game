import type { Action, State } from "./rules";

export function getBotAction(_state: State, _playerId: string): Action {
  return { type: "pass" };
}