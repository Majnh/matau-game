import type {LocaleCode} from "../../../contracts";
import {CardExample} from "../../PlayingTable";
import {example} from "./i18n";
export function RuleExamples({locale}:{locale:LocaleCode}){
  return <CardExample left="A♥ J♣" right="21" text={example[locale]}/>;
}
