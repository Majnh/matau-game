import { signedVnd, vnd } from "../contracts/playing";
import { getAvatarPreset } from "../themes/master-theme";
import { useI18n } from "../i18n/use-i18n";
import { Card, vars, type Props, type SeatInfo } from "./kit";

interface StageSeatsProps {
  p: Props;
  seats: SeatInfo[];
  actor?: string;
  target?: string | null;
  aim?: (id: string) => void;
  pos: (index: number) => readonly [number, number];
  onOpenReaction: (playerId: string) => void;
}

export function StageSeats({
  p, seats, actor, target, aim, pos, onOpenReaction,
}: StageSeatsProps) {
  const { locale, pick, t } = useI18n();
  const { room: r, myPlayerId: me, manifest: g } = p;
  const waiting = r.phase === "WAITING";
  const podium = r.phase === "SETTLEMENT";
  const observer = !r.seats.some((s) => s.playerId === me && s.status !== "BOT");
  const startStack = Number(r.activeGameSettings.buyIn ?? 100) * Number(r.activeGameSettings.unit ?? 1);

  return (
    <>
      {r.seats.map((s, i) => {
        const [x, y] = pos(i);
        const my = s.playerId === me;
        const info = seats.find((a) => a.id === s.playerId);
        const av = getAvatarPreset(s.avatarId);
        const selectable = aim && !my && !info?.out;
        const react = !my && !observer && !waiting && !selectable;
        const award = r.settlement?.entries.find((e) => e.playerId === s.playerId);
        const account = r.book?.accounts.find((a) => a.id === s.playerId);
        const balance = account && (!r.book?.closedAt || podium) ? account.balance : startStack;
        const canEdit = my && waiting;
        const isSeatReady = s.isHost || s.status === "BOT" || s.isReady;
        const readyClass = waiting || podium ? (isSeatReady ? " ready-green" : " unready-gray") : "";
        const readyLabel = s.isHost
          ? t("hostBadge")
          : s.status === "BOT"
            ? t("botBadge")
            : isSeatReady
              ? locale === "vi" ? "✓ Sẵn sàng" : "✓ Ready"
              : locale === "vi" ? "Chờ sẵn sàng" : "Not ready";

        // Position revealed Showdown cards cleanly right on the felt in front of each player's seat!
        const showX = 50 + (x - 50) * 0.62;
        const showY = 50 + (y - 50) * 0.58;

        return (
          <div key={s.playerId} className="contents">
            <button
              data-seat={s.playerId}
              data-win={award?.isWinner || undefined}
              data-side={x < 40 ? "left" : x > 60 ? "right" : undefined}
              type="button"
              title={s.displayName}
              aria-current={actor === s.playerId ? "step" : undefined}
              aria-pressed={selectable ? target === s.playerId : undefined}
              className={
                "mt-seat" +
                (my ? " self" : "") +
                (info?.active ? " active" : "") +
                (info?.isDealer ? " dealer" : "") +
                (target === s.playerId ? " mark" : "") +
                (info?.out ? " out" : "") +
                readyClass
              }
              disabled={!canEdit && !selectable && !react}
              onClick={() => (react ? onOpenReaction(s.playerId) : canEdit ? p.onOpenMyProfile() : aim?.(s.playerId))}
              style={{ left: x + "%", top: y + "%", ...vars({ "--x": x + "%", "--ring": av.ringHex, "--badge": av.bgHex }) }}
            >
              {award?.isWinner && <span className="mt-victor">👑</span>}
              {award && (
                <span className={"mt-gain" + (award.sessionScoreDelta < 0 ? " loss" : "")}>
                  {g.pointTable ? signedVnd(award.sessionScoreDelta) : (award.sessionScoreDelta >= 0 ? "+" : "") + award.sessionScoreDelta}
                </span>
              )}
              <em>{av.emoji}{info && <sup data-cards={info.count}>{info.count}</sup>}</em>
              <span>
                <b>{s.displayName}</b>
                <small>{waiting || podium ? readyLabel : info?.detail ?? readyLabel}</small>
                {g.pointTable && <strong className="mt-cash">🪙 {vnd(info?.balance ?? balance)}</strong>}
              </span>
              <i>{Array.from({ length: Math.min(5, info?.count ?? 3) }, (_, j) => <u key={j} />)}</i>
            </button>

            {info?.shownCards && info.shownCards.length > 0 && !info.out ? (
              <div
                className={"mt-seat-showdown" + (info.isWinner ? " winner" : "")}
                style={{ left: showX + "%", top: showY + "%" }}
              >
                <div className="mt-seat-cards">
                  {info.shownCards.map((ci, cIdx) => (
                    <Card
                      key={ci.id + cIdx}
                      info={ci}
                      compact
                      liftedWin={info.isWinner && info.winningCardIds?.has(ci.id)}
                    />
                  ))}
                </div>
                {info.handRank ? <span className="mt-seat-rank">{pick(info.handRank)}</span> : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
