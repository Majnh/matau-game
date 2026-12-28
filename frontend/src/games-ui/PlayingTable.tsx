import { analyzeCombo } from "../contracts/sam-combo";
import { vnd } from "../contracts/playing";
import { useEffect, useRef, useState } from "react";
import type { BilingualText } from "../contracts";
import type { Option, PlayingView } from "../contracts/playing";
import { Card, Fan, Key, Stage, person, sound, useTable, type Props } from "./kit";
import "./playing.css";

export function playingInfo(c: string) {
  const suit = "♠♥♣♦"["SHCD".indexOf(c[1]!)]!;
  const r = " A23456789TJQK"[Number(c.slice(2))]!.replace("T", "10");
  return { code: c, id: r + suit, label: suit, tag: r + suit, ink: "♥♦".includes(suit) ? "#ce1841" : "#172447" };
}

export function CardExample({ left, right, text }: { left: string; right: string; text: string }) {
  const group = (s: string) =>
    s.split(" ").map((c) => (
      <span key={c} className={/[♥♦]/.test(c) ? "red" : ""}>
        {c}
      </span>
    ));
  return (
    <div className="mt-card-example">
      <div>{group(left)}<b>➜</b>{group(right)}</div>
      <p>{text}</p>
    </div>
  );
}

type Mode = { multi?: boolean; single?: boolean; community?: boolean; dealer?: boolean };

export function PlayingTable({ p, goal, ...mode }: { p: Props; goal: BilingualText } & Mode) {
  const v = p.room.gameView as PlayingView;
  return <Turn key={v.turn} v={v} p={p} goal={goal} {...mode} />;
}

function Turn({ p, v, goal, multi, single, community, dealer }: Mode & { p: Props; v: PlayingView; goal: BilingualText }) {
  const { locale: l, me, live, canPlay, quiet } = useTable(p);
  const vi = l === "vi";
  const mine = v.actor === me && canPlay;
  const actor = person(p, v.actor);
  const [picked, set] = useState<string[]>([]);
  const [amount, bet] = useState(v.options.find((o) => o.type === "raise")?.min ?? 0);
  const unit = Number(p.room.activeGameSettings.unit ?? 1);
  const [raising, open] = useState(false);
  const sent = useRef(false);

  useEffect(() => {
    if (live) sound.playCardSnap();
  }, [live]);

  const canPick = Boolean(v.picks?.length);
  const valid = v.picks?.some((a) => a.length === picked.length && picked.every((c) => a.includes(c)));

  function choose(c: string) {
    if (single) set([c]);
    else if (multi) set(picked.includes(c) ? picked.filter((x) => x !== c) : [...picked, c]);
  }

  function action(o: Option) {
    if (o.type === "raise" && !raising) {
      open(true);
      return;
    }
    if (sent.current) return;
    sent.current = true;
    p.play({
      turn: v.turn,
      type: o.type,
      targetPlayerId: o.targetPlayerId,
      cards: ["discard", "play"].includes(o.type) ? picked : undefined,
      amount: o.type === "raise" ? amount : undefined,
    });
  }

  const raise = v.options.find((o) => o.type === "raise");
  const banner = mine ? (vi ? "🟢 Tới lượt bạn" : "🟢 Your turn") : vi ? `Lượt ${actor}` : `${actor}’s turn`;
  const selected = v.hand.filter((c) => picked.includes(c));
  const shown = v.board.length ? v.board : selected;
  const handInfo = v.handBadge?.[l] ?? v.status[l];

  const winningDisplayIds = new Set((v.winningCards ?? []).map((code) => playingInfo(code).id));
  const isShowdown = !live && Boolean(v.showdownHeadline);

  const locked = single && picked.some(c=>v.myPhomAnalysis?.lockedEatCards.includes(c));
  const combo = mine && multi && picked.length ? analyzeCombo(picked,v.board,v.hand) : null;
  const note =
    isShowdown && v.showdownHeadline
      ? v.showdownHeadline[l]
      : mine && picked.length && !valid
        ? locked ? v.myPhomAnalysis!.lockReason[l] : vi ? "Bộ chưa hợp lệ" : "Invalid selection"
        : mine && multi && selected.length === v.hand.length && selected.every((c) => c.endsWith("02"))
          ? vi ? "Về 2 sẽ đền cả bàn" : "Finishing on two pays everyone"
          : mine && multi && canPick
            ? vi ? "Chọn bộ bài để đánh" : "Choose a play"
            : mine && dealer
              ? v.status[l]
              : mine && community
                ? v.status[l]
                : mine && single && !canPick
                  ? vi ? "Bốc nọc hoặc Ăn lá vừa đánh" : "Draw or take discard"
                  : mine && multi
                    ? vi ? "Báo Sâm hay Không báo?" : "Call Sam or skip?"
                    : v.status[l];

  return (
    <Stage
      p={p}
      actor={v.actor}
      status={combo && !(combo.valid && selected.length===v.hand.length && selected.every(c=>c.endsWith("02")))
        ? combo.label[l] : note}
      seats={v.players.map((x) => ({
        id: x.id,
        balance: x.balance,
        detail: [x.roleTag, typeof x.detail === "string" ? x.detail : x.detail[l],
          x.bet ? "🪙 "+vnd(x.bet) : "", x.checked ? String(x.net) : ""].filter(Boolean).join(" · "),
        count: x.count,
        out: x.out,
        active: x.id === v.actor,
        shownCards: x.shown && !x.out ? x.shown.map(playingInfo) : undefined,
        winningCardIds: winningDisplayIds,
        handRank: x.handRank ?? x.handBadge,
        isWinner: x.isWinner,
      }))}
      header={
        <div className="mt-banner mt-deck-title">
          <span>{v.stage[l]}</span>
          {community && v.totalPot !== undefined ? (
            <span>🪙 {vi ? "Tổng Pot" : "Total Pot"}: {vnd(v.totalPot)}</span>
          ) : (
            <span>{vi ? "Mức cược" : "Unit"}: {vnd(unit)}</span>
          )}
        </div>
      }
      effect={live && !quiet && <div className="mt-turn-flash mt-short" aria-hidden="true">{banner}</div>}
      hand={
        v.hand.length > 0 && !(isShowdown && community) ? (
          <Fan count={v.hand.length}>
            {v.hand.map((c) => {
              const ci = playingInfo(c);
              return (
                <Card
                  key={c}
                  info={v.myPhomAnalysis?.lockedEatCards.includes(c) ? {...ci,hint:v.myPhomAnalysis.lockReason[l]} : ci}
                  selected={picked.includes(c)}
                  liftedWin={winningDisplayIds.has(ci.id)}
                  disabled={!mine || !canPick}
                  onClick={canPick ? () => choose(c) : undefined}
                />
              );
            })}
          </Fan>
        ) : null
      }
      controls={
        mine &&
        (raising && raise ? (
          <>
            <Key color="red" onClick={() => open(false)}>{vi ? "Hủy" : "Back"}</Key>
            {v.quickRaises?.map(q=><Key key={q.label.en} color="cyan" onClick={()=>bet(q.amount)}>
              {q.label[l]} {vnd(q.amount*unit)}
            </Key>)}
            <input
              type="range"
              aria-label={vi ? "Mức tố" : "Raise to"}
              min={raise.min}
              max={raise.max}
              value={amount}
              onChange={(e) => bet(Number(e.target.value))}
            />
            <Key code="confirm" color="orange" onClick={() => action(raise)}>
              {amount === raise.max ? "ALL-IN" : raise.label[l]} 🪙 {vnd(amount * unit)}
            </Key>
          </>
        ) : (
          <>
            {v.hint && (
              <Key color="orange" code="hint" onClick={() => set(v.hint!)}>
                {vi ? "Chọn nhanh" : "Quick pick"}
              </Key>
            )}
            {v.options.map((o) => (
              <Key
                key={o.type + (o.targetPlayerId ?? "")}
                code={o.type}
                disabled={["discard", "play"].includes(o.type) && !valid}
                color={["pass", "fold", "skip"].includes(o.type) ? "red" : o.type === "raise" ? "orange" : "cyan"}
                onClick={() => action(o)}
              >
                {o.label[l]}
              </Key>
            ))}
          </>
        ))
      }
    >
      <div className={"mt-trick" + (dealer ? " dealer" : community ? " community" : "")}>
        {/* POT & SIDE-POTS HEADER RIGHT ABOVE THE 5 COMMUNITY CARDS */}
        {community ? (
          <div className="mt-pot-rack">
            {v.showdownHeadline ? (
              <div className="mt-showdown-banner">{v.showdownHeadline[l]}</div>
            ) : null}
            <div className="mt-pot-pills">
              <span className="mt-pot-main">
                🪙 {vi ? "TỔNG POT" : "TOTAL POT"}: <strong>{vnd(v.totalPot ?? 0)}</strong>
              </span>
              {v.pots && v.pots.length > 1
                ? v.pots.map((sl, idx) => (
                    <span key={idx} className="mt-pot-side">
                      {sl.label[l]}: <strong>{vnd(sl.amount)}</strong>
                      <em>({sl.eligibleIds.length})</em>
                    </span>
                  ))
                : null}
            </div>
          </div>
        ) : (
          <b>{live ? banner : goal[l]}</b>
        )}

        {/* LARGER BOARD CARDS WITH WINNING 5-CARD LIFT */}
        <div className="mt-board-cards">
          {community
            ? Array.from({ length: 5 }, (_, idx) => {
                const code = v.board[idx];
                if (!code) {
                  return <Card key={`back-${idx}`} info={playingInfo("@S01")} compact back />;
                }
                const ci = playingInfo(code);
                return (
                  <Card
                    key={code}
                    info={ci}
                    compact
                    liftedWin={winningDisplayIds.has(ci.id)}
                  />
                );
              })
            : shown.length
              ? shown.map((c) => <Card key={c} info={playingInfo(c)} compact />)
              : Array.from({ length: dealer ? 2 : 1 }, (_, i) => (
                  <Card key={i} info={playingInfo("@S01")} compact back />
                ))}
        </div>

        <small>{single ? (vi ? "Nọc còn " : "Stock ") + v.stock : handInfo}</small>
      </div>
    </Stage>
  );
}
