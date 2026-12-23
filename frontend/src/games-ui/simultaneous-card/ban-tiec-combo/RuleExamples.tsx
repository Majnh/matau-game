import type { LocaleCode } from "../../../contracts";
import { Example } from "../../kit";
import { copy, dish } from "./i18n";

export function RuleExamples({ locale }: {locale:LocaleCode}) {
  return <Example links={["+", "="]} locale={locale} legend={copy.example} cards={[dish("wasabi",locale),dish("wagyu",locale),{...dish("wagyu",locale),tag:"×3",label:"+9 ★"}]}/>;
}