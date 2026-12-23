import type {LocaleCode} from "../../../contracts";
import {CardExample} from "../../PlayingTable";
import {example} from "./i18n";
export function RuleExamples({locale}:{locale:LocaleCode}){
  return <CardExample left="7♠ 8♠" right="9♠" text={example[locale]}/>;
}
