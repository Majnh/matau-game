import { useEffect, useMemo, useRef, useState } from "react";
import { analyzeCombo } from "../../../contracts/sam-combo";
import { vnd, type PlayingView } from "../../../contracts/playing";
import { Card, Fan, Key, Stage, person, sound, useTable, type Props } from "../../kit";
import { playingInfo } from "../../PlayingTable";
import { goal, samCopy } from "./i18n";
import {
  buildComboChips,
  describeSelection,
  detectSamBurst,
  isBoardTwo,
  isFinishingOnTwo,
  sortSamHand,
  type SamSortMode,
} from "./sam-helpers";
import { SamOverlays } from "./SamOverlays";
import { SmartComboBar } from "./SmartComboBar";
import "./sam-loc.css";

export function Board(p: Props) {
  const v = p.room.gameView as PlayingView;
  const [sortMode, setSortMode] = useState<SamSortMode>("rank");
  return (
    <SamLocTurn
      key={v.turn}
      p={p}
      v={v}
      sortMode={sortMode}
      onToggleSort={() => setSortMode((m) => (m === "rank" ? "combo" : "rank"))}
    />
  );
}

function SamLocTurn({
  p,
  v,
  sortMode,
  onToggleSort,
}: {
  p: Props;
  v: PlayingView;
  sortMode: SamSortMode;
  onToggleSort: () => void;
}) {
  const { locale: l, me, live, canPlay, quiet } = useTable(p);
  const mine = v.actor === me && canPlay;
  const actorName = person(p, v.actor);
  const unit = Number(p.room.activeGameSettings.unit ?? 1);
  const isCalling = v.stage.en.toLowerCase().includes("call sam");
  const [picked, setPicked] = useState<string[]>([]);
  const sent = useRef(false);

  useEffect(() => {
    if (live) sound.playCardSnap();
  }, [live]);

  const sortedHand = useMemo(() => sortSamHand(v.hand, sortMode), [v.hand, sortMode]);
  const canPick = Boolean(v.picks?.length) && !isCalling;
  const validPick = Boolean(
    v.picks?.some((a) => a.length === picked.length && picked.every((c) => a.includes(c)))
  );
  const selectionStatus = useMemo(() => describeSelection(picked, v.board, v.hand, l), [picked, v.board, v.hand, l]);
  const chips = useMemo(() => buildComboChips(v.comboSuggestions, v.board, l), [v.comboSuggestions, v.board, l]);
  const burstEvent = useMemo(
    () => detectSamBurst(v.turn, live, v.status, v.board, p.room.settlement, l),
    [v.turn, live, v.status, v.board, p.room.settlement, l]
  );
  const boardComboLabel = useMemo(() => {
    if (!v.board.length) return "";
    return isBoardTwo(v.board) ? samCopy.heoLabel(v.board.length)[l] : analyzeCombo(v.board).label[l];
  }, [v.board, l]);

  const anySeatBao1 = live && v.players.some((pl) => pl.count === 1);
  const hasOpt = (type: string) => v.options.some((o) => o.type === type);
  const warnFinishTwo = mine && validPick && isFinishingOnTwo(picked, v.hand);

  function toggleCard(code: string) {
    setPicked((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  }

  function dispatch(type: string) {
    if (sent.current) return;
    sent.current = true;
    p.play({ turn: v.turn, type, cards: type === "play" ? picked : undefined });
  }

  const banner = mine ? samCopy.yourTurn[l] : samCopy.otherTurn(actorName)[l];
  const captionText = !live
    ? goal[l]
    : isCalling
      ? (mine ? samCopy.callSamBadge[l] : samCopy.waitingSam(actorName)[l])
      : mine
        ? selectionStatus.text
        : v.status[l];

  return (
    <Stage
      p={p}
      actor={live ? v.actor : undefined}
      status={captionText}
      header={
        <div className="mt-banner sl-topbar">
          <span className="sl-top-stage">{isCalling ? samCopy.callSamBadge[l] : v.stage[l]}</span>
          <span className="sl-top-unit">
            🪙 {samCopy.unit[l]}: <strong>{vnd(unit)}</strong>
          </span>
          {anySeatBao1 ? <span className="sl-top-alert">{samCopy.bao1Badge[l]}</span> : null}
        </div>
      }
      seats={v.players.map((pl) => {
        const raw = typeof pl.detail === "string" ? pl.detail : pl.detail[l];
        const passed = raw === "—";
        const isCaller = raw.includes("★");
        return {
          id: pl.id,
          balance: pl.balance,
          count: pl.count,
          out: passed,
          active: live && pl.id === v.actor,
          detail: [passed ? samCopy.passedTag[l] : samCopy.cardsLeft(pl.count)[l], isCaller ? "★ Sâm" : ""]
            .filter(Boolean)
            .join(" · "),
        };
      })}
      effect={
        <>
          <SamOverlays p={p} view={v} myPlayerId={me} locale={l} live={live} quiet={quiet} burstEvent={burstEvent} />
          {live && !quiet && !burstEvent ? (
            <div className="mt-turn-flash mt-short" aria-hidden="true">
              {banner}
            </div>
          ) : null}
        </>
      }
      hand={
        v.hand.length > 0 ? (
          <div className="sl-hand-section">
            <SmartComboBar
              locale={l}
              mine={mine}
              isCalling={isCalling}
              status={selectionStatus}
              chips={chips}
              picked={picked}
              sortMode={sortMode}
              boardHasCards={v.board.length > 0}
              nextSeatWarning={Boolean(mine && v.nextSeatLastCardWarning)}
              onSelectCards={setPicked}
              onClear={() => setPicked([])}
              onToggleSort={onToggleSort}
            />
            <Fan count={sortedHand.length}>
              {sortedHand.map((code) => (
                <Card
                  key={code}
                  info={playingInfo(code)}
                  selected={picked.includes(code)}
                  foil={Number(code.slice(2)) === 2}
                  disabled={!mine || !canPick}
                  onClick={canPick ? () => toggleCard(code) : undefined}
                />
              ))}
            </Fan>
          </div>
        ) : null
      }
      controls={
        mine && live ? (
          <div className="sl-controls">
            {isCalling ? (
              <>
                {hasOpt("skip") ? <Key color="red" code="skip" onClick={() => dispatch("skip")}>{samCopy.skipSamBtn[l]}</Key> : null}
                {hasOpt("sam") ? <Key color="orange" code="sam" onClick={() => dispatch("sam")}>{samCopy.callSamBtn[l]}</Key> : null}
              </>
            ) : (
              <>
                {hasOpt("pass") ? <Key color="red" code="pass" onClick={() => dispatch("pass")}>{samCopy.passBtn[l]}</Key> : null}
                {hasOpt("play") ? (
                  <Key
                    color={warnFinishTwo ? "red" : selectionStatus.tone === "cut" ? "orange" : "cyan"}
                    code="play"
                    disabled={!validPick}
                    onClick={() => dispatch("play")}
                  >
                    {selectionStatus.tone === "cut" ? `🔥 ${samCopy.playBtn[l]}` : samCopy.playBtn[l]}
                  </Key>
                ) : null}
              </>
            )}
          </div>
        ) : undefined
      }
    >
      <div className={"sl-center" + (burstEvent?.tone === "fire" && !quiet ? " shake" : "")}>
        {isCalling ? (
          <div className="sl-call-card">
            <span className="sl-call-badge">{samCopy.callSamBadge[l]}</span>
            <p className="sl-call-text">{samCopy.callSamExplainer[l]}</p>
            <small className="sl-call-sub">{mine ? samCopy.yourTurn[l] : samCopy.waitingSam(actorName)[l]}</small>
          </div>
        ) : (
          <>
            <div className="sl-trick-head">
              {v.board.length > 0 ? (
                <span className={"sl-board-badge" + (isBoardTwo(v.board) ? " heo" : "")}>
                  {isBoardTwo(v.board) ? "🔥 " : ""}
                  {boardComboLabel}
                </span>
              ) : (
                <span className="sl-board-badge open">{samCopy.tableEmpty[l]}</span>
              )}
            </div>
            <div className="sl-board-cards">
              {v.board.length > 0 ? (
                v.board.map((code) => (
                  <Card key={code} info={playingInfo(code)} compact foil={Number(code.slice(2)) === 2} />
                ))
              ) : (
                <Card info={playingInfo("@S01")} compact back />
              )}
            </div>
            <small className="sl-center-note">{live ? v.status[l] : goal[l]}</small>
          </>
        )}
      </div>
    </Stage>
  );
}
