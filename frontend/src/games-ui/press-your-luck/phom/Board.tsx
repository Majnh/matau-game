import { useEffect, useMemo, useRef, useState } from "react";
import { vnd, type PlayingView } from "../../../contracts/playing";
import { Card, Key, Stage, person, sound, useTable, type Props } from "../../kit";
import { playingInfo } from "../../PlayingTable";
import { goal, phomCopy } from "./i18n";
import {
  cardPoints,
  formatCardFace,
  pickBestNonSendableDiscard,
  uniqueSendableCards,
  type PhomSortMode,
} from "./phom-helpers";
import { PhomHandDock } from "./PhomHandDock";
import { PhomSeatTrays } from "./PhomSeatTrays";
import "./phom.css";

export function Board(p: Props) {
  const v = p.room.gameView as PlayingView;
  const [sortMode, setSortMode] = useState<PhomSortMode>("group");
  return (
    <PhomTurn
      key={v.turn}
      p={p}
      v={v}
      sortMode={sortMode}
      onToggleSort={() => setSortMode((m) => (m === "group" ? "rank" : "group"))}
    />
  );
}

function PhomTurn({
  p,
  v,
  sortMode,
  onToggleSort,
}: {
  p: Props;
  v: PlayingView;
  sortMode: PhomSortMode;
  onToggleSort: () => void;
}) {
  const { locale: l, me, live, canPlay, quiet } = useTable(p);
  const mine = v.actor === me && canPlay;
  const actorName = person(p, v.actor);
  const unit = Number(p.room.activeGameSettings.unit ?? 1);
  const [picked, setPicked] = useState<string | null>(null);
  const [showSendPreview, setShowSendPreview] = useState(false);
  const sent = useRef(false);

  useEffect(() => {
    if (live) sound.playCardSnap();
  }, [live]);

  const drawOpt = v.options.find((o) => o.type === "draw");
  const takeOpt = v.options.find((o) => o.type === "take");
  const discardOpt = v.options.find((o) => o.type === "discard");
  const canDiscard = Boolean(discardOpt && v.picks?.length);
  const isLowerRound = Boolean(discardOpt?.label.en.toLowerCase().includes("lower"));
  const isTaiDraw = Boolean(drawOpt?.label.vi.includes("Tái"));
  const isChotTake = Boolean(takeOpt?.label.vi.toLowerCase().includes("chốt"));
  const latestCard = v.board[0] ?? "";
  const latestFace = latestCard ? formatCardFace(latestCard) : "";

  const legalDiscardSet = useMemo(() => new Set((v.picks ?? []).map((a) => a[0]!).filter(Boolean)), [v.picks]);
  const validDiscard = Boolean(picked && legalDiscardSet.has(picked));
  const sendables = useMemo(() => uniqueSendableCards(v.myPhomAnalysis), [v.myPhomAnalysis]);
  const totalSendPts = useMemo(() => sendables.reduce((acc, s) => acc + cardPoints(s.card), 0), [sendables]);
  const sendSummary = useMemo(
    () => sendables.map((s) => `${formatCardFace(s.card)} → ${s.targetMeldLabel}`).join(" · "),
    [sendables]
  );

  function dispatch(type: string, card?: string) {
    if (sent.current) return;
    sent.current = true;
    p.play({ turn: v.turn, type, cards: type === "discard" && card ? [card] : undefined });
  }

  function handleSendClick() {
    const safeCard = pickBestNonSendableDiscard(v.picks, v.myPhomAnalysis, v.hint);
    const sendSet = new Set(sendables.map((s) => s.card));
    if (showSendPreview && validDiscard && picked && !sendSet.has(picked)) {
      dispatch("discard", picked);
      return;
    }
    setShowSendPreview(true);
    if (safeCard) setPicked(safeCard);
  }

  const banner = mine ? phomCopy.yourTurn[l] : phomCopy.otherTurn(actorName)[l];
  const captionText = !live
    ? goal[l]
    : !mine
      ? v.status[l]
      : canDiscard
        ? (isLowerRound ? phomCopy.chooseLowerDiscard[l] : phomCopy.chooseDiscard[l])
        : phomCopy.chooseDrawOrEat(latestFace, Boolean(takeOpt), isChotTake)[l];

  return (
    <Stage
      p={p}
      actor={live ? v.actor : undefined}
      status={captionText}
      header={
        <div className="mt-banner ph-topbar">
          <span className="ph-top-title">{v.stage[l]}</span>
          <span className="ph-top-stock">🃏 {phomCopy.stock[l]}: <strong>{v.stock}</strong></span>
          <span className="ph-top-unit">🪙 {phomCopy.unit[l]}: <strong>{vnd(unit)}</strong></span>
        </div>
      }
      seats={v.players.map((pl) => {
        const raw = typeof pl.detail === "string" ? pl.detail : pl.detail[l];
        const isTai = raw.includes("Tái") || raw.includes("Extra");
        return {
          id: pl.id,
          balance: pl.balance,
          count: pl.count,
          active: live && pl.id === v.actor,
          detail: isTai ? `⚡ ${raw}` : raw,
        };
      })}
      effect={
        <>
          <PhomSeatTrays p={p} view={v} myPlayerId={me} locale={l} />
          {live && !quiet ? <div className="mt-turn-flash mt-short" aria-hidden="true">{banner}</div> : null}
        </>
      }
      hand={
        v.hand.length > 0 ? (
          <PhomHandDock
            hand={v.hand}
            analysis={v.myPhomAnalysis}
            eatenCards={v.eatenBySeat?.[me] ?? []}
            locale={l}
            mine={mine}
            canDiscard={canDiscard}
            picked={picked}
            sortMode={sortMode}
            quiet={quiet}
            onSelectCard={(code) => setPicked((cur) => (cur === code ? null : code))}
            onToggleSort={onToggleSort}
          />
        ) : null
      }
      notice={
        showSendPreview && sendables.length > 0 && mine ? (
          <div className="ph-send-preview" role="status">
            {phomCopy.sendPreview(sendSummary, totalSendPts)[l]}
          </div>
        ) : null
      }
      controls={
        mine && live ? (
          <div className="ph-controls">
            {canDiscard ? (
              <>
                {sendables.length > 0 ? (
                  <Key color="green" code="send" onClick={handleSendClick}>
                    {showSendPreview && validDiscard
                      ? phomCopy.sendConfirmBtn(totalSendPts)[l]
                      : phomCopy.sendBtn(sendables.length)[l]}
                  </Key>
                ) : null}
                <Key
                  color={isLowerRound ? "orange" : "cyan"}
                  code="discard"
                  disabled={!validDiscard}
                  onClick={() => picked && dispatch("discard", picked)}
                >
                  {isLowerRound ? phomCopy.lowerDiscardBtn[l] : phomCopy.discardBtn[l]}
                  {picked ? ` (${formatCardFace(picked)})` : ""}
                </Key>
              </>
            ) : (
              <>
                {drawOpt ? (
                  <Key color="cyan" code="draw" onClick={() => dispatch("draw")}>
                    {isTaiDraw ? phomCopy.drawTaiBtn[l] : phomCopy.drawBtn[l]}
                  </Key>
                ) : null}
                {takeOpt ? (
                  <Key color="orange" code="take" onClick={() => dispatch("take")}>
                    {isChotTake ? phomCopy.eatChotBtn(latestFace)[l] : phomCopy.eatBtn(latestFace)[l]}
                  </Key>
                ) : null}
              </>
            )}
          </div>
        ) : undefined
      }
    >
      <div className="ph-center">
        <div className="ph-center-pods">
          <button
            type="button"
            className={"ph-stock-pod" + (mine && drawOpt ? " clickable" : "")}
            disabled={!(mine && drawOpt)}
            onClick={() => drawOpt && dispatch("draw")}
          >
            <div className="ph-deck-stack" aria-hidden="true">
              <span className="ph-stack-layer" />
              <Card info={playingInfo("@S01")} compact back />
            </div>
            <span className="ph-pod-label">
              {phomCopy.stock[l]} <strong>{v.stock}</strong>
            </span>
          </button>

          <div className={"ph-latest-pod" + (takeOpt && mine ? " eatable" : "") + (isChotTake ? " chot" : "")}>
            <span className="ph-pod-head">{isChotTake ? phomCopy.chotBadge[l] : phomCopy.latestDiscard[l]}</span>
            {latestCard ? (
              <Card
                info={playingInfo(latestCard)}
                compact
                foil={Boolean(mine && takeOpt)}
                disabled={!(mine && takeOpt)}
                onClick={mine && takeOpt ? () => dispatch("take") : undefined}
              />
            ) : (
              <div className="ph-empty-slot">{phomCopy.tableOpen[l]}</div>
            )}
            {mine && !canDiscard && latestCard && !takeOpt ? (
              <small className="ph-no-eat">{phomCopy.noMeldMatch[l]}</small>
            ) : null}
          </div>
        </div>
      </div>
    </Stage>
  );
}
