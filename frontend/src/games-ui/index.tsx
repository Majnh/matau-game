import {TableMotion} from "./TableMotion";
import * as samLoc from "./press-your-luck/sam-loc/theme";
import {Board as Board0} from "./press-your-luck/sam-loc/Board";
import {RuleExamples as Example0} from "./press-your-luck/sam-loc/RuleExamples";
import * as phom from "./press-your-luck/phom/theme";
import {Board as Board1} from "./press-your-luck/phom/Board";
import {RuleExamples as Example1} from "./press-your-luck/phom/RuleExamples";
import * as poker from "./press-your-luck/poker/theme";
import {Board as Board2} from "./press-your-luck/poker/Board";
import {RuleExamples as Example2} from "./press-your-luck/poker/RuleExamples";
import * as xiRach from "./press-your-luck/xi-rach/theme";
import {Board as Board3} from "./press-your-luck/xi-rach/Board";
import {RuleExamples as Example3} from "./press-your-luck/xi-rach/RuleExamples";
import {playingInfo} from "./PlayingTable";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useI18n } from "../i18n/use-i18n";
import { Card, Fan, Stage, sound, useQuiet, vars, type Info, type Props } from "./kit";
import { Board as Court } from "./bluff-hidden-role/lat-mat/Board";
import { Board as Rows } from "./simultaneous-card/xep-so/Board";
import { Board as Feast } from "./simultaneous-card/ban-tiec-combo/Board";
import { RuleExamples as CourtRules } from "./bluff-hidden-role/lat-mat/RuleExamples";
import { RuleExamples as RowRules } from "./simultaneous-card/xep-so/RuleExamples";
import { RuleExamples as FeastRules } from "./simultaneous-card/ban-tiec-combo/RuleExamples";
import * as red from "./bluff-hidden-role/lat-mat/theme";
import * as green from "./simultaneous-card/xep-so/theme";
import * as wood from "./simultaneous-card/ban-tiec-combo/theme";
import { royal } from "./bluff-hidden-role/lat-mat/i18n";
import { numeral } from "./simultaneous-card/xep-so/i18n";
import { dish } from "./simultaneous-card/ban-tiec-combo/i18n";
import type { RoyalRole, Dish } from "../contracts/games";

export const tables = {
  "sam-loc": {...samLoc,Board:Board0,Example:Example0},
  "phom": {...phom,Board:Board1,Example:Example1},
  "poker": {...poker,Board:Board2,Example:Example2},
  "xi-rach": {...xiRach,Board:Board3,Example:Example3},
  "lat-mat": { ...red, Board: Court, Example: CourtRules },
  "xep-so": { ...green, Board: Rows, Example: RowRules },
  "ban-tiec-combo": { ...wood, Board: Feast, Example: FeastRules },
};
export const tableFor = (slug: string) =>
  Object.hasOwn(tables, slug) ? tables[slug as keyof typeof tables] : undefined;

function Preview({ p, sigil }: { p: Props; sigil: string }) {
  const { locale: l, pick } = useI18n();
  const [selected, set] = useState(0);
  const { slug, title } = p.manifest;
  const settings = p.room.activeGameSettings;
  const roles: RoyalRole[] = ["duke", "assassin", "captain", "envoy", "contessa"];
  if (settings.enableInquisitor) roles.push("inquisitor");
  const menu: Dish[] = [
    "wasabi",
    "wagyu",
    "dumpling",
    "tea",
    settings.menuPreset === "banquet" ? "hotpot" : settings.menuPreset === "spicy" ? "chili" : "dessert",
  ];
  const cards: Info[] =
    p.manifest.pointTable ? ["@S01","@H13","@D12","@C11","@S10"].map(playingInfo) :
    slug === "lat-mat"
      ? roles.map((r) => royal(r, l))
      : slug === "xep-so"
        ? [3, 14, 22, 30, 55].map(numeral)
        : menu.map((d) => dish(d, l));
  const card = cards[selected] ?? cards[0];

  return (
    <Stage
      p={p}
      status={card?.hint ? card.label+" · "+card.hint : undefined}
      hand={!p.manifest.pointTable &&
        <div className="space-y-1">
          <Fan count={cards.length}>
            {cards.map((c, i) => (
              <Card
                key={c.id}
                info={c}
                foil
                selected={i === selected}
                onClick={() => set(i)}
              />
            ))}
          </Fan>
        </div>
      }
    >
      <div className="mt-crown">{sigil}</div>
      <h2 className="mt-title">{pick(title)}</h2>
      <div className="mt-deal">
        {[-2, -1, 0, 1, 2].map((i) => (
          <span key={i} style={{ transform: `rotate(${i * 6}deg) translateY(${Math.abs(i) * 4}px)` }}>
            <Card info={(i === 0 && card) || cards[Math.abs(i)]!} back={i !== 0 || !card} />
          </span>
        ))}
      </div>
    </Stage>
  );
}

export function GameStage(p: Props) {
  const { slug } = p.manifest;
  const table = tableFor(slug)!;
  const last = useRef(slug);
  const quiet = useQuiet();
  useEffect(() => {
    if (last.current !== slug) sound.playThemeMorph();
    last.current = slug;
  }, [slug]);
  return (
    <div className="mt-stage">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={slug}
          style={vars({ "--grain": table.grain })}
          initial={{ opacity: 0, y: quiet ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, pointerEvents: "none" }}
          transition={{ duration: quiet ? 0 : 0.45 }}
        >
          {p.room.phase!=="WAITING" && <TableMotion key={"fx"+p.room.matchId} {...p}/>}
          {p.room.phase === "WAITING" ? (
            <Preview p={p} sigil={table.sigil} />
          ) : (
            <table.Board {...p} key={p.room.matchId} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
