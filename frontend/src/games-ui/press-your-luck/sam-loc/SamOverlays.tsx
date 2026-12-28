import { useEffect, useState } from "react";
import type { LocaleCode } from "../../../contracts";
import type { PlayingView } from "../../../contracts/playing";
import { Burst, sound, type Props } from "../../kit";
import { samCopy } from "./i18n";
import type { SamBurstEvent } from "./sam-helpers";

interface SamOverlaysProps {
  p: Props;
  view: PlayingView;
  myPlayerId: string;
  locale: LocaleCode;
  live: boolean;
  quiet: boolean;
  burstEvent: SamBurstEvent | null;
}

export function SamOverlays({
  p,
  view,
  myPlayerId,
  locale,
  live,
  quiet,
  burstEvent,
}: SamOverlaysProps) {
  const [shownBurst, setShownBurst] = useState<SamBurstEvent | null>(null);
  const seats = p.room.seats;
  const n = seats.length;
  const home = Math.max(0, seats.findIndex((s) => s.playerId === myPlayerId));

  useEffect(() => {
    if (!burstEvent) return;
    setShownBurst(burstEvent);
    sound.playAlert(burstEvent.tone !== "danger");
    if (burstEvent.tone === "fire") sound.playClack(0.72);
    const timer = window.setTimeout(() => setShownBurst(null), 1900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [burstEvent?.key]);

  function seatPos(index: number) {
    const a = ((index - home) * 2 * Math.PI) / Math.max(1, n);
    const y = 50 + 44 * Math.cos(a);
    return [50 - 43 * Math.sin(a), view.actor && index !== home ? Math.min(y, 74) : y] as const;
  }

  return (
    <>
      {seats.map((s, idx) => {
        const pl = view.players.find((x) => x.id === s.playerId);
        if (!pl) return null;
        const [x, y] = seatPos(idx);
        const detailStr = typeof pl.detail === "string" ? pl.detail : pl.detail[locale];
        const isBao1 = live && pl.count === 1;
        const isSamCaller = detailStr.includes("★");
        const isPassed = live && detailStr === "—";

        if (!isBao1 && !isSamCaller && !isPassed) return null;

        return (
          <div
            key={s.playerId}
            className="sl-seat-flags"
            style={{ left: `clamp(13%, ${x}%, 87%)`, top: `${y}%` }}
            aria-hidden="true"
          >
            {isBao1 ? (
              <span className={"sl-bao1-tag" + (quiet ? " still" : "")}>
                {samCopy.bao1Badge[locale]}
              </span>
            ) : null}
            {isSamCaller ? (
              <span className="sl-caller-tag">{samCopy.samCallerTag[locale]}</span>
            ) : null}
            {isPassed ? (
              <span className="sl-pass-tag">{samCopy.passedTag[locale]}</span>
            ) : null}
          </div>
        );
      })}

      {shownBurst ? (
        <div
          key={shownBurst.key}
          className={`sl-burst-overlay tone-${shownBurst.tone}${quiet ? " still" : ""}`}
          role="status"
          aria-live="assertive"
        >
          {!quiet ? <Burst /> : null}
          <div className="sl-burst-plaque">{shownBurst.headline}</div>
        </div>
      ) : null}
    </>
  );
}
