import type { LocaleCode } from "../../../contracts";
import { Example } from "../../kit";
import { copy, royal } from "./i18n";

export function RuleExamples({ locale }: {locale:LocaleCode}) {
  return <Example links={["+", "≠"]} locale={locale} legend={copy.example} cards={[royal("captain",locale),royal("envoy",locale),royal("duke",locale)]}/>;
}