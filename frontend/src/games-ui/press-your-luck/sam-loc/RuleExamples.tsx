import type {LocaleCode} from "../../../contracts";
import {CardExample} from "../../PlayingTable";
import {example} from "./i18n";
export function RuleExamples({locale}:{locale:LocaleCode}){
  return <CardExample left="3♠ 4♥ 5♣" right="4♣ 5♠ 6♦" text={example[locale]}/>;
}
