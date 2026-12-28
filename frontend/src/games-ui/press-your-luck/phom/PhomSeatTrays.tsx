import type { LocaleCode } from "../../../contracts";
import type { PlayingView } from "../../../contracts/playing";
import type { Props } from "../../kit";
import { phomCopy } from "./i18n";
import { formatCardFace, isRedCard } from "./phom-helpers";

interface PhomSeatTraysProps {
  p: Props;
  view: PlayingView;
  myPlayerId: string;
  locale: LocaleCode;
}

export function PhomSeatTrays({ p, view, myPlayerId, locale }: PhomSeatTraysProps) {
  const seats = p.room.seats;
  const n = seats.length;
  const home = Math.max(0, seats.findIndex((s) => s.playerId === myPlayerId));

  const allEatenSet = new Set<string>();
  for (const list of Object.values(view.eatenBySeat ?? {})) {
    for (const c of list) allEatenSet.add(c);
  }

  function seatPos(index: number) {
    const a = ((index - home) * 2 * Math.PI) / Math.max(1, n);
    const y = 50 + 44 * Math.cos(a);
    return [50 - 43 * Math.sin(a), view.actor && index !== home ? Math.min(y, 74) : y] as const;
  }

  return (
    <>
      {seats.map((s, idx) => {
        const [x, y] = seatPos(idx);
        const isMe = s.playerId === myPlayerId;
        const discards = view.discardsBySeat?.[s.playerId] ?? [];
        const eaten = view.eatenBySeat?.[s.playerId] ?? [];
        const melds = view.meldsBySeat?.[s.playerId] ?? [];

        if (!discards.length && !eaten.length && !melds.length) return null;

        // Place each seat's discard/eaten/meld tray cleanly on the felt right in front of the seat
        const trayX = isMe ? 50 : 50 + (x - 50) * 0.62;
        const trayY = isMe ? 76 : y < 35 ? 25 : 50 + (y - 50) * 0.48;
        const side = x < 38 ? "left" : x > 62 ? "right" : "center";

        return (
          <div
            key={s.playerId}
            className={`ph-tray side-${side}${isMe ? " self" : ""}`}
            style={{ left: `clamp(16%, ${trayX}%, 84%)`, top: `${trayY}%` }}
          >
            {discards.length > 0 ? (
              <div className="ph-discard-row" aria-label={phomCopy.discardsTag[locale]}>
                {discards.map((code, cIdx) => {
                  const isChot = cIdx === 3;
                  const wasEaten = allEatenSet.has(code);
                  return (
                    <span
                      key={code + cIdx}
                      className={
                        "ph-tray-card" +
                        (isRedCard(code) ? " red" : "") +
                        (isChot ? " chot" : "") +
                        (wasEaten ? " eaten-away" : "")
                      }
                      title={`${cIdx + 1}/4 · ${formatCardFace(code)}`}
                    >
                      <em className="ph-round-dot">{cIdx + 1}</em>
                      <b>{formatCardFace(code)}</b>
                      {isChot ? <u className="ph-chot-chip">{phomCopy.chotMini[locale]}</u> : null}
                    </span>
                  );
                })}
              </div>
            ) : null}

            {eaten.length > 0 ? (
              <div className="ph-eaten-row" aria-label={phomCopy.eatenTag[locale]}>
                <span className="ph-row-tag eaten">🍽️</span>
                {eaten.map((code) => (
                  <span
                    key={code}
                    className={"ph-tray-card gold" + (isRedCard(code) ? " red" : "")}
                    title={phomCopy.eatenTag[locale]}
                  >
                    <b>{formatCardFace(code)}</b>
                  </span>
                ))}
              </div>
            ) : null}

            {melds.length > 0 ? (
              <div className="ph-melds-row" aria-label={phomCopy.meldsTag[locale]}>
                {melds.map((group, gIdx) => (
                  <div key={gIdx} className="ph-meld-cluster">
                    {group.map((code) => (
                      <span
                        key={code}
                        className={"ph-tray-card meld" + (isRedCard(code) ? " red" : "")}
                      >
                        <b>{formatCardFace(code)}</b>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
