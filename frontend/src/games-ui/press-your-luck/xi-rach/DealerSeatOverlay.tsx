import { useEffect, useRef, useState } from "react";
import type { LocaleCode } from "../../../contracts";
import { signedVnd, type PlayingView } from "../../../contracts/playing";
import { Card, sound, vars, type Props } from "../../kit";
import { playingInfo } from "../../PlayingTable";
import { evalXiRachHand } from "./score";

interface DealerSeatOverlayProps {
  p: Props;
  view: PlayingView;
  dealerId?: string;
  myPlayerId: string;
  locale: LocaleCode;
  bonus: boolean;
  quiet: boolean;
  canCheckSeat: boolean;
  checkableIds: ReadonlySet<string>;
  onCheckSeat: (targetPlayerId: string) => void;
}

export function DealerSeatOverlay({
  p,
  view,
  dealerId,
  myPlayerId,
  locale,
  bonus,
  quiet,
  canCheckSeat,
  checkableIds,
  onCheckSeat,
}: DealerSeatOverlayProps) {
  const vi = locale === "vi";
  const seats = p.room.seats;
  const n = seats.length;
  const home = Math.max(0, seats.findIndex((s) => s.playerId === myPlayerId));
  const actor = view.actor;

  const prevCheckedRef = useRef<Set<string>>(new Set());
  const [freshIds, setFreshIds] = useState<string[]>([]);

  const checkedKey = view.players
    .filter((pl) => pl.checked || view.phase === "finished")
    .map((pl) => `${pl.id}:${pl.shown?.length ?? 0}:${pl.net ?? 0}`)
    .join("|");

  useEffect(() => {
    const newly: string[] = [];
    for (const pl of view.players) {
      if ((pl.checked || view.phase === "finished") && pl.shown?.length && !prevCheckedRef.current.has(pl.id)) {
        prevCheckedRef.current.add(pl.id);
        newly.push(pl.id);
      }
    }
    if (!newly.length) return;
    setFreshIds(newly);
    const hasWin = newly.some((id) => {
      const pl = view.players.find((x) => x.id === id);
      return (pl?.net ?? 0) > 0;
    });
    sound.playAlert(hasWin);
    const timer = window.setTimeout(() => setFreshIds([]), 1500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedKey]);

  function seatPos(index: number) {
    const a = ((index - home) * 2 * Math.PI) / Math.max(1, n);
    const y = 50 + 44 * Math.cos(a);
    return [50 - 43 * Math.sin(a), actor && index !== home ? Math.min(y, 74) : y] as const;
  }

  return (
    <>
      {seats.map((s, idx) => {
        const pl = view.players.find((x) => x.id === s.playerId);
        if (!pl) return null;
        const [x, y] = seatPos(idx);
        const isDealer = s.playerId === dealerId;
        const isMe = s.playerId === myPlayerId;
        const showX = 50 + (x - 50) * 0.6;
        const showY = 50 + (y - 50) * 0.56;
        const canCheckThis = canCheckSeat && checkableIds.has(s.playerId);
        const revealed = Boolean((pl.checked || view.phase === "finished") && pl.shown && pl.shown.length > 0);
        const isFresh = freshIds.includes(s.playerId);
        const handEval = revealed && pl.shown ? evalXiRachHand(pl.shown, isDealer ? 15 : 16, bonus) : null;
        const net = pl.net ?? 0;

        return (
          <div key={s.playerId} className="contents">
            {isDealer ? (
              <div
                className="xr-dealer-crown"
                style={{ left: `clamp(12%, ${x}%, 88%)`, top: `${y}%` }}
                aria-hidden="true"
              >
                ♛ {vi ? "CÁI" : "DEALER"} · {pl.count} {vi ? "lá" : "c"}
              </div>
            ) : null}

            {canCheckThis ? (
              <button
                type="button"
                className={"xr-check-btn" + (quiet ? " still" : "")}
                style={{ left: `clamp(16%, ${showX}%, 84%)`, top: `${showY}%` }}
                onClick={() => {
                  sound.playClack(1.18);
                  onCheckSeat(s.playerId);
                }}
              >
                <span>🔍 {vi ? `Xét nhà này (${pl.count} lá)` : `Check (${pl.count} cards)`}</span>
              </button>
            ) : isMe && pl.checked && view.phase !== "finished" ? (
              <div
                className="xr-reveal-pod fresh"
                style={{ left: `clamp(15%, ${showX}%, 85%)`, top: `${showY}%` }}
              >
                <span
                  className={
                    "xr-coin-pop" +
                    (net > 0 ? " pos" : net < 0 ? " neg" : " even") +
                    (isFresh && !quiet ? " burst" : "")
                  }
                >
                  {vi ? "Đã xét · " : "Checked · "}
                  {net === 0 ? (vi ? "Hòa 0" : "Push 0") : `${signedVnd(net)} 🪙`}
                </span>
              </div>
            ) : revealed && pl.shown && !isDealer && !(isMe && view.phase !== "finished") ? (
              <div
                className={
                  "xr-reveal-pod" +
                  (isFresh && !quiet ? " fresh" : "") +
                  (net > 0 ? " win" : net < 0 ? " lose" : " push")
                }
                style={{ left: `clamp(15%, ${showX}%, 85%)`, top: `${showY}%` }}
              >
                <div className="xr-reveal-cards">
                  {pl.shown.map((code, cIdx) => (
                    <span
                      key={code}
                      className={"xr-flip-slot" + (isFresh && !quiet ? " flipping" : "")}
                      style={vars({ "--delay": `${cIdx * 70}ms` })}
                    >
                      <Card info={playingInfo(code)} compact foil={handEval?.tier === "polychrome"} />
                    </span>
                  ))}
                </div>
                {handEval ? (
                  <span className={`xr-seat-pill tier-${handEval.tier}`}>
                    {handEval.icon} {handEval.shortLabel[locale]}
                  </span>
                ) : null}
                {!isDealer && (pl.checked || view.phase === "finished") ? (
                  <span
                    className={
                      "xr-coin-pop" +
                      (net > 0 ? " pos" : net < 0 ? " neg" : " even") +
                      (isFresh && !quiet ? " burst" : "")
                    }
                  >
                    {net === 0 ? (vi ? "Hòa 0" : "Push 0") : `${signedVnd(net)} 🪙`}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
