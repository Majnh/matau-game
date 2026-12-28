import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { vnd, type PlayingView } from "../../../contracts/playing";
import { Burst, Card, Fan, Stage, person, sound, useTable, type Props } from "../../kit";
import { playingInfo } from "../../PlayingTable";
import { copy } from "./i18n";
import { LivePokerHandMeter, PokerControls } from "./PokerControls";
import "./poker.css";

type Player = PlayingView["players"][number];

function SeatChips({ player, seat, pot, unit, live, street, quiet }: {
  player: Player; seat: HTMLElement; pot: HTMLElement; unit: number;
  live: boolean; street: number; quiet: boolean;
}) {
  const bet = live ? (player.streetBet ?? 0) * unit : 0;
  const previous = useRef({ street, bet, live });
  const chip = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = { street, bet, live };
    if (quiet || !last.live || !last.bet || (live && last.street === street) || !chip.current) return;
    const from = chip.current.getBoundingClientRect();
    const to = pot.getBoundingClientRect();
    const x = to.left + to.width / 2 - from.left - from.width / 2;
    const y = to.top + to.height / 2 - from.top - from.height / 2;
    chip.current.animate([{ opacity: 1 }, {
      transform: `translate(${x}px,${y}px) scale(.45)`, opacity: 0
    }], { duration: 440, easing: "ease-in" });
  }, [bet, live, pot, quiet, street]);

  return createPortal(<>
    {player.roleTag && <span className="pk-role" data-role={player.roleTag}>{player.roleTag}</span>}
    <span className="pk-chip" ref={chip} data-empty={!bet} data-above={parseFloat(seat.style.top) > 55}>
      {bet ? vnd(bet) : ""}
    </span>
  </>, seat);
}

export function Board(p: Props) {
  const v = p.room.gameView as PlayingView;
  const { locale: l, me, live, canPlay, quiet } = useTable(p);
  const unit = Number(p.room.activeGameSettings.unit ?? 1);
  const mine = canPlay && v.actor === me;
  const pot = useRef<HTMLDivElement>(null);
  const [seats, setSeats] = useState(() => new Map<string, HTMLElement>());
  const seatIds = p.room.seats.map(s => s.playerId).join(",");
  useLayoutEffect(() => {
    // Scope portals to this table, including when four debug rooms share a document.
    const nodes = pot.current?.closest(".mt-table")?.querySelectorAll<HTMLElement>("[data-seat]");
    setSeats(new Map(Array.from(nodes ?? [], el => [el.dataset.seat!, el])));
  }, [p.room.matchId, seatIds]);

  const winner = new Set(v.winningCards);
  // Until a stack is exhausted, unequal contributions are pending calls, not side pots.
  const pots = live && !v.players.some(x => !x.out && x.balance === 0) && v.pots?.length
    ? [{ label: v.pots[0]!.label, amount: v.totalPot ?? 0 }]
    : v.pots;
  const shown = v.players.filter(x => x.shown?.length && !x.out);
  const banner = mine ? copy.mine[l] : copy.turn[l] + " · " + person(p, v.actor);
  return <Stage p={p} actor={live ? v.actor : undefined} status={banner}
    seats={v.players.map(x => ({
      id: x.id, count: x.count, balance: x.balance, out: x.out, active: live && x.id === v.actor,
      detail: typeof x.detail === "string" ? x.detail : x.detail[l],
    }))}
    header={<div className="pk-heading">
      <span>{v.stage[l]}</span><strong>{copy.total[l]} · {vnd(v.totalPot ?? 0)}</strong>
    </div>}
    effect={pot.current && v.players.map(player => {
      const seat = seats.get(player.id);
      return seat && <SeatChips key={player.id} player={player} seat={seat} pot={pot.current!}
        unit={unit} live={live} street={v.board.length} quiet={quiet} />;
    })}
    hand={live ? <>
      <LivePokerHandMeter v={v} l={l} />
      {!!v.hand.length && <Fan count={v.hand.length}>{v.hand.map(code =>
        <Card key={code} info={playingInfo(code)} />)}</Fan>}
    </> : <div className="pk-results">
      {!p.room.settlement && <strong>{v.showdownHeadline?.[l]}</strong>}
      <div>{shown.map(x => <div key={x.id}>
        <b>{person(p, x.id)}</b>
        <div>{x.shown!.map(c => <Card key={c} compact info={playingInfo(c)} liftedWin={winner.has(c)} />)}</div>
        {x.handRank?.[l]}
      </div>)}</div>
    </div>}
    controls={mine ? <PokerControls key={v.turn} p={p} v={v} l={l} unit={unit} /> : undefined}>
    <div className="pk-pots" ref={pot}>{pots?.map((slice, i) =>
      <span key={i}>{slice.label[l]} · <b>{vnd(slice.amount)}</b></span>)}</div>
    <div className="pk-board">
      {Array.from({ length: 5 }, (_, i) => {
        const c = v.board[i];
        return <div key={c ?? i} className={c ? "pk-open" : ""}
          onAnimationStart={e => {
            if (e.animationName === "pk-flip") sound.playCardSnap();
          }}>
          <Card compact back={!c} info={c ? playingInfo(c) : { id: "back", label: "", tag: "✦" }}
            liftedWin={!!c && winner.has(c)} />
        </div>;
      })}
      <small>Flop</small><small>Turn</small><small>River</small>
    </div>
    {!quiet && winner.size > 0 && <Burst />}
  </Stage>;
}
