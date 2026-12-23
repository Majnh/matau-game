import type {State} from "./rules";
import {value} from "./cards";
export function bot(s:State){
  const n=value(s.players[s.actor]!.hand).total;
  return {turn:s.turn,type:n<17?"hit":"stand"};
}
