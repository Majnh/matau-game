import type {LocaleCode} from "../../../contracts";
import {CardExample} from "../../PlayingTable";
import {example} from "./i18n";
export function RuleExamples({locale}:{locale:LocaleCode}){
  return <CardExample left="A♠ K♠" right="Q♠ J♠ 10♠" text={example[locale]}/>;
}
