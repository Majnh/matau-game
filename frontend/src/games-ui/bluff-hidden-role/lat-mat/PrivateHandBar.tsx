import { motion } from "motion/react";
import type { LocaleCode } from "../../../contracts";
import type { RoyalView } from "../../../contracts/games";
import { Card, useQuiet } from "../../kit";
import { royal } from "./i18n";

type Props = {
  view: RoyalView;
  locale: LocaleCode;
  compact: boolean;
  selectable: boolean;
  selected?: string;
  onSelect: (id: string) => void;
};

export function PrivateHandBar({ view, locale, compact, selectable, selected, onSelect }: Props) {
  const quiet = useQuiet();
  if (!view.hand.length) return null;
  return <div className={compact ? "mt-pocket" : "mt-private"} role="group"
    aria-label={locale==="vi" ? "Bài kín của bạn" : "Your private hand"}>
    {view.hand.map(c=>{
      const info = royal(c.role,locale);
      return <motion.div key={c.id} layoutId={quiet ? undefined : c.id}
        transition={{type:"spring", stiffness:350, damping:30}}>
        <Card info={info} foil selected={selectable && c.id===selected}
          onClick={selectable ? ()=>onSelect(c.id) : undefined}/>
        <div><b>{info.label}</b>{!compact && <small>{info.hint}</small>}</div>
      </motion.div>;
    })}
  </div>;
}
