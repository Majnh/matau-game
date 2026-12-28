import { useEffect, useRef } from "react";
import { signedVnd, vnd, type PlayingView } from "../../../contracts/playing";
import { Card, Fan, Key, Stage, person, sound, useTable, type Props } from "../../kit";
import { playingInfo } from "../../PlayingTable";
import { DealerSeatOverlay } from "./DealerSeatOverlay";
import { copy, goal } from "./i18n";
import { LivePointBadge } from "./LivePointBadge";
import { evalXiRachHand, isDealerDetail } from "./score";
import "./xi-rach.css";

export function Board(p: Props) {
  const v = p.room.gameView as PlayingView;
  return <XiRachTurn key={v.turn} p={p} v={v} />;
}

function XiRachTurn({ p, v }: { p: Props; v: PlayingView }) {
  const { locale: l, me, live, canPlay, quiet } = useTable(p);
  const vi = l === "vi";
  const sent = useRef(false);

  const unit = Number(p.room.activeGameSettings.unit ?? 1);
  const bonus = Boolean(p.room.activeGameSettings.bonus);
  const mine = v.actor === me && canPlay;
  const dealerSeat = v.players.find((pl) => isDealerDetail(pl.detail));
  const dealerId = dealerSeat?.id;
  const dealerName = person(p, dealerId);
  const isMeDealer = dealerId === me;

  const myHandEval = v.hand.length ? evalXiRachHand(v.hand, isMeDealer ? 15 : 16, bonus) : null;
  const hitOpt = v.options.find((o) => o.type === "hit");
  const standOpt = v.options.find((o) => o.type === "stand");
  const checkOpts = v.options.filter((o) => o.type === "checkSeat" && o.targetPlayerId);
  const checkableIds = new Set(checkOpts.map((o) => o.targetPlayerId!));
  const uncheckedCount = v.players.filter((pl) => pl.id !== dealerId && !pl.checked).length;

  const dealerRevealedCards =
    v.board.length > 0
      ? v.board
      : dealerSeat?.shown && dealerSeat.shown.length > 0
        ? dealerSeat.shown
        : [];
  const dealerEval = dealerRevealedCards.length ? evalXiRachHand(dealerRevealedCards, 15, bonus) : null;

  useEffect(() => {
    if (live) sound.playCardSnap();
  }, [live]);

  function dispatch(type: string, targetPlayerId?: string) {
    if (sent.current) return;
    sent.current = true;
    p.play({ turn: v.turn, type, targetPlayerId });
  }

  const phaseHeadline =
    v.phase === "finished"
      ? copy.phaseFinished[l]
      : v.phase === "dealer"
        ? copy.phaseDealer[l]
        : copy.phasePlayers[l];

  const statusText = (() => {
    if (!live) return goal[l];
    if (mine && isMeDealer) {
      if (standOpt && checkOpts.length > 0) return copy.dealerCheckHint[l];
      if (!standOpt) return vi ? "Bạn là ♛ Nhà Cái — Chưa đủ 15đ, bắt buộc rút thêm!" : "You are ♛ Dealer — Under 15, must hit!";
      return vi ? "Bạn là ♛ Nhà Cái — Rút thêm hoặc Xét toàn bộ bàn!" : "You are ♛ Dealer — Hit or Reveal all!";
    }
    if (mine) {
      return standOpt
        ? vi ? "Tới lượt bạn — Chọn Rút thêm hoặc Dằn bài!" : "Your turn — Hit or Stand!"
        : vi ? "Tới lượt bạn — Bài còn Non (<16đ), bắt buộc Rút thêm!" : "Your turn — Under 16, must Hit!";
    }
    const actorName = person(p, v.actor);
    return v.phase === "dealer"
      ? vi ? `♛ Nhà Cái ${actorName} đang tính xét bài…` : `♛ Dealer ${actorName} is deciding checks…`
      : vi ? `Đang tới lượt ${actorName} rút bài…` : `${actorName} is drawing…`;
  })();

  const bannerText = mine
    ? isMeDealer
      ? vi ? "♛ LƯỢT NHÀ CÁI (BẠN)" : "♛ DEALER TURN (YOU)"
      : vi ? "🟢 TỚI LƯỢT BẠN" : "🟢 YOUR TURN"
    : v.phase === "dealer"
      ? vi ? `♛ NHÀ CÁI ${dealerName} XÉT BÀN` : `♛ DEALER ${dealerName}`
      : vi ? `LƯỢT ${person(p, v.actor)}` : `${person(p, v.actor)}’S TURN`;

  return (
    <Stage
      p={p}
      actor={live ? v.actor : undefined}
      status={statusText}
      header={
        <div className="mt-banner xr-topbar">
          <span className="xr-top-dealer">
            {copy.dealerBanner[l]}: <strong>{dealerName}</strong>
          </span>
          <span className="xr-top-stock">
            🃏 {copy.stock[l]}: <strong>{v.stock}</strong>
          </span>
          <span className="xr-top-unit">
            🪙 {copy.unit[l]}: <strong>{vnd(unit)}</strong>
            {bonus ? ` · ${copy.bonusOn[l]}` : ""}
          </span>
        </div>
      }
      seats={v.players.map((pl) => {
        const isDealer = pl.id === dealerId;
        const checkedTag =
          !isDealer && pl.checked && pl.net !== undefined
            ? pl.net === 0
              ? vi ? "Hòa" : "Push"
              : `${signedVnd(pl.net)} 🪙`
            : "";
        return {
          id: pl.id,
          balance: pl.balance,
          isDealer,
          count: pl.count,
          active: live && pl.id === v.actor,
          detail: isDealer
            ? `${copy.dealerRole[l]} · ${pl.count} ${copy.cards[l]}`
            : [
                `${pl.count} ${copy.cards[l]}`,
                checkedTag || (pl.checked ? (vi ? "Đã xét" : "Checked") : ""),
              ]
                .filter(Boolean)
                .join(" · "),
          isWinner: !live && (pl.net ?? 0) > 0,
        };
      })}
      effect={
        <>
          <DealerSeatOverlay
            p={p}
            view={v}
            dealerId={dealerId}
            myPlayerId={me}
            locale={l}
            bonus={bonus}
            quiet={quiet}
            canCheckSeat={mine && isMeDealer && checkOpts.length > 0}
            checkableIds={checkableIds}
            onCheckSeat={(targetId) => dispatch("checkSeat", targetId)}
          />
          {live && !quiet && (
            <div className="mt-turn-flash mt-short" aria-hidden="true">
              {bannerText}
            </div>
          )}
        </>
      }
      hand={
        v.hand.length > 0 ? (
          <div className="xr-hand-dock">
            <LivePointBadge hand={v.hand} isDealer={isMeDealer} bonus={bonus} locale={l} quiet={quiet} />
            <Fan count={v.hand.length}>
              {v.hand.map((code) => (
                <Card
                  key={code}
                  info={playingInfo(code)}
                  foil={myHandEval?.tier === "polychrome"}
                />
              ))}
            </Fan>
          </div>
        ) : null
      }
      controls={
        mine && live ? (
          <div className="xr-controls">
            <Key color="cyan" code="hit" disabled={!hitOpt} onClick={() => dispatch("hit")}>
              {copy.hitBtn[l]}
            </Key>
            {isMeDealer ? (
              <Key
                color="orange"
                code="stand"
                disabled={!standOpt}
                onClick={() => dispatch("stand")}
              >
                {standOpt ? copy.revealAllBtn[l] : copy.revealAllLocked[l]}
              </Key>
            ) : (
              <Key
                color="orange"
                code="stand"
                disabled={!standOpt}
                onClick={() => dispatch("stand")}
              >
                {standOpt ? copy.standBtn[l] : copy.standLocked(16)[l]}
              </Key>
            )}
          </div>
        ) : undefined
      }
    >
      <div className="xr-center">
        <div className="xr-dealer-plaque">
          <span className="xr-phase-chip">{phaseHeadline}</span>
          {v.phase === "dealer" && uncheckedCount > 0 ? (
            <span className="xr-pending-chip">{copy.uncheckedLeft(uncheckedCount)[l]}</span>
          ) : null}
        </div>

        <div className="xr-dealer-cards">
          {dealerRevealedCards.length > 0 ? (
            dealerRevealedCards.map((code) => (
              <Card
                key={code}
                info={playingInfo(code)}
                compact
                foil={dealerEval?.tier === "polychrome"}
              />
            ))
          ) : (
            Array.from({ length: Math.min(5, dealerSeat?.count ?? 2) }, (_, idx) => (
              <Card key={`bank-back-${idx}`} info={playingInfo("@S01")} compact back />
            ))
          )}
        </div>

        {dealerEval ? (
          <div className={`xr-center-score tier-${dealerEval.tier}`}>
            ♛ {dealerName}: {dealerEval.icon} {dealerEval.shortLabel[l]}
          </div>
        ) : (
          <small className="xr-center-sub">
            ♛ {dealerName} · {dealerSeat?.count ?? 2} {copy.cards[l]}
          </small>
        )}
      </div>
    </Stage>
  );
}
