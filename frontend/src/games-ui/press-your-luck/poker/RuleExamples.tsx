import type { LocaleCode } from "../../../contracts";
import { Card } from "../../kit";
import { playingInfo } from "../../PlayingTable";
import { copy, ranks } from "./i18n";
import "./poker.css";

function Sample({ cards, highlight = false }: { cards: string; highlight?: boolean }) {
  return <div className="pk-sample">{cards.split(" ").map(code =>
    <span key={code} className={highlight && code.startsWith("S") ? "pk-keep" : ""}>
      <Card compact info={playingInfo("@" + code)} />
    </span>)}</div>;
}

export function Rankings({ locale }: { locale: LocaleCode }) {
  return <ol className="pk-ranks">{ranks.map(([name, cards], i) =>
    <li key={name.en}><b>{i + 1}. {name[locale]}</b><Sample cards={cards} /></li>)}</ol>;
}

export function RuleExamples({ locale: l }: { locale: LocaleCode }) {
  return <div className="pk-guide">
    <p>{copy.best[l]}</p>
    <div className="pk-streets">
      {[[copy.hole[l], "S01 S13"], ["Flop", "S12 H04 S11"], ["Turn", "D02"], ["River", "S10"]]
        .map(([title, cards]) => <div key={title}>{title}<Sample cards={cards!} highlight /></div>)}
    </div>
    <p>{copy.result[l]}</p>
    <p>{copy.streets[l]}</p>
    <h3>📊 {copy.guide[l]}</h3>
    <Rankings locale={l} />
  </div>;
}