import type { LocaleCode } from "../../../contracts";
import { Example } from "../../kit";
import { copy, numeral } from "./i18n";

export function RuleExamples({ locale }: {locale:LocaleCode}) {
  return <Example locale={locale} legend={copy.example} cards={[12,19,24,31,40,42].map(numeral)}/>;
}