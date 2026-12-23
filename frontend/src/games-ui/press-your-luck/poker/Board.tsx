import type {Props} from "../../kit";
import {PlayingTable} from "../../PlayingTable";
import {goal} from "./i18n";
export function Board(p:Props){
  return <PlayingTable p={p} goal={goal} community/>;
}
