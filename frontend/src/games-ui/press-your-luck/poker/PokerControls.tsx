import { useRef, useState } from "react";
import type { LocaleCode } from "../../../contracts";
import { vnd, type PlayingView } from "../../../contracts/playing";
import { Key, sound, type Props } from "../../kit";
import { copy } from "./i18n";
import { Rankings } from "./RuleExamples";

export function LivePokerHandMeter({ v, l }: { v: PlayingView; l: LocaleCode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <div className="pk-meter">
    {v.myHandStrength && <strong aria-live="polite">{copy.now[l]} · {v.myHandStrength[l]}</strong>}
    <button type="button" aria-haspopup="dialog" onClick={() => {
      sound.playClack();
      dialog.current?.showModal();
    }}>📊 {copy.guide[l]}</button>
    <dialog ref={dialog} className="pk-guide" aria-label={copy.guide[l]}>
      <form method="dialog"><h3>{copy.guide[l]}</h3>
        <button aria-label={copy.close[l]}>✕</button></form>
      <Rankings locale={l} />
    </dialog>
  </div>;
}

export function PokerControls({ p, v, l, unit }: { p: Props; v: PlayingView; l: LocaleCode; unit: number }) {
  const raise = v.options.find(o => o.type === "raise");
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(raise?.min ?? 0);
  const sent = useRef(false);
  function send(type: string) {
    if (sent.current) return;
    sent.current = true;
    p.play({ turn: v.turn, type, amount: type === "raise" ? amount : undefined });
  }
  if (!open || !raise) return <>{v.options.map(o =>
    <Key key={o.type} code={o.type} color={o.type === "fold" ? "red" : o.type === "raise" ? "orange" : "cyan"}
      onClick={() => o.type === "raise" ? setOpen(true) : send(o.type)}>
      {o.type === "raise" ? copy.raise[l] : o.label[l]}
    </Key>)}</>;

  return <div className="pk-raise">
    <div>{v.quickRaises?.map((q, i) =>
      <Key key={q.label.en} color={i === 4 ? "red" : "cyan"} onClick={() => setAmount(q.amount)}>
        {i === 4 ? "🔥 ALL-IN" : i === 0 ? "Min" : q.label[l]}
        <strong>{vnd(q.amount * unit)}</strong>
      </Key>)}</div>
    <input type="range" aria-label={raise.label[l]} min={raise.min} max={raise.max}
      value={amount} aria-valuetext={vnd(amount * unit)} onChange={e => setAmount(e.target.valueAsNumber)} />
    <div>
      <Key color="red" onClick={() => setOpen(false)}>{copy.back[l]}</Key>
      <Key color="orange" code="confirm" onClick={() => send("raise")}>
        {amount === raise.max ? "ALL-IN" : raise.label[l]} · {vnd(amount * unit)}
      </Key>
    </div>
  </div>;
}