import { LayoutGroup } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import type { RoyalRole, RoyalView } from "../../../contracts/games";
import { Burst, Card, Stage, person, sound, useTable, type Props } from "../../kit";
import { ActionConsole, type TargetChoice } from "./ActionConsole";
import { copy, royal } from "./i18n";
import { PhaseResponseBox } from "./PhaseResponseBox";
import { PrivateHandBar } from "./PrivateHandBar";
import { RoleCheatSheet } from "./RoleCheatSheet";
import { TurnOrderTracker } from "./TurnOrderTracker";
import "./lat-mat.css";

export function Board(p: Props) {
  const v = p.room.gameView as RoyalView;
  const { locale: l, me, canPlay, quiet } = useTable(p);
  const scope = useId();
  const vi = l === "vi";

  const [choice, setChoice] = useState<{
    turn: number;
    mode: "role" | "unmask" | null;
    role?: RoyalRole;
    target?: string;
    card?: string;
  }>({ turn: 0, mode: null });
  const [pause, setPause] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const releaseRef = useRef<number>(0);

  const act = canPlay && v.pending.includes(me);
  const { turn, phase, last } = v;
  const current = choice.turn === turn ? choice : { turn, mode: null as "role" | "unmask" | null };

  const info = (r: RoyalRole) => royal(r, l);
  const result = last?.challenger ? (last.truthful ? copy.proof[l] : copy.caught[l]) : null;
  const loss = last?.lost.at(-1);
  const move = v.claim?.role ?? last?.move;
  const face =
    v.inspected ??
    v.claim?.role ??
    loss?.role ??
    (move && move !== "income" && move !== "unmask" ? move : undefined);

  const headline = v.claim
    ? `${person(p, v.actor)} · ${info(v.claim.role).label}`
    : result ??
      (last
        ? `${person(p, last.actor)} · ${
            last.move === "income"
              ? copy.income[l]
              : last.move === "unmask"
                ? copy.unmask[l]
                : info(last.move).label
          }`
        : "♛ Coup");

  const eventKey = [last?.actor, last?.move, last?.challenger, last?.lost.length, loss?.id].join("-");
  const prevEventRef = useRef("");

  useEffect(() => {
    if (!last || prevEventRef.current === eventKey) return;
    prevEventRef.current = eventKey;
    if (result || loss) sound.playAlert(Boolean(last.truthful));
    else sound.playCardSnap();

    const actorName = person(p, last.actor);
    const moveText =
      last.move === "income"
        ? vi ? "thu +1 xu an toàn" : "took +1 safe coin"
        : last.move === "unmask"
          ? vi ? `chi xu Đảo chính ${person(p, last.target)}` : `Couped ${person(p, last.target)}`
          : vi ? `xưng ${info(last.move).label}` : `claimed ${info(last.move).label}`;
    const challengeText = last.challenger
      ? last.truthful
        ? vi ? ` — ${person(p, last.challenger)} bắt nhầm người nói thật!` : ` — ${person(p, last.challenger)} challenged wrong!`
        : vi ? ` — ${person(p, last.challenger)} bắt trúng nói dối!` : ` — ${person(p, last.challenger)} caught the bluff!`
      : "";
    const lostText = loss
      ? vi ? ` (${person(p, loss.id)} mất lá ${info(loss.role).label})` : ` (${person(p, loss.id)} lost ${info(loss.role).label})`
      : "";

    setHistory((prev) => [...prev.slice(-3), `${actorName} ${moveText}${challengeText}${lostText}`]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventKey]);

  useEffect(() => () => clearTimeout(releaseRef.current), []);

  const challengeNow = () => {
    if (pause) return;
    setPause(true);
    releaseRef.current = window.setTimeout(() => setPause(false), 400);
    p.play({ type: "respond", turn, challenge: true });
  };

  const acting = act && phase === "act";
  const role = current.mode === "role" ? current.role : undefined;
  const coup = v.forced || current.mode === "unmask";
  const aiming = acting && (coup || Boolean(role && info(role).needsTarget));
  const target = aiming ? current.target : undefined;
  const self = v.players.find((x) => x.id === me);

  const targets: TargetChoice[] = v.players
    .filter((x) => x.id !== me && x.lives > 0)
    .map((x) => ({ id: x.id, name: person(p, x.id), coins: x.coins, lives: x.lives, guard: x.guard }));

  const hand = (
    <PrivateHandBar
      view={v}
      locale={l}
      compact={acting}
      selectable={act && (phase === "lose" || phase === "exchange")}
      selected={current.card}
      onSelect={(card) => setChoice({ ...current, card })}
    />
  );

  const step = () => {
    if (pause) return copy.thinking[l];
    if (!self?.lives) return copy.fallen[l];
    if (!act) {
      if (phase === "respond") return copy.wait[l];
      const other = person(p, v.pending[0]);
      return phase === "act"
        ? vi ? `${other} đang chọn nước đi` : `${other} is choosing a move`
        : (vi ? "Chờ " : "Waiting for ") + other;
    }
    if (phase === "lose") return vi ? "Chọn lá bạn phải lật bỏ" : "Pick a card to reveal";
    if (phase === "exchange") return vi ? "Chọn lá bạn muốn đổi" : "Pick a card to swap";
    if (phase === "inspect") return vi ? "Giữ hay ép đối thủ đổi lá?" : "Keep or replace the rival’s card?";
    if (phase === "respond" && v.claim) return info(v.claim.role).hint;
    if (aiming && !target) {
      if (v.forced) return copy.forced[l];
      const prompt = vi ? "Chạm ghế đối thủ hoặc chọn tên bên dưới" : "Tap a rival seat or name chip below";
      return role ? `${prompt} · ${info(role).actionTag}` : prompt;
    }
    if (target) return `${coup ? (vi ? "Đảo chính" : "Coup") : info(role!).label} ➜ ${person(p, target)}`;
    return role ? `${info(role).label}: ${info(role).hint}` : vi ? "Thu xu hoặc chọn vai để xưng" : "Take income or pick a role";
  };

  const live = p.room.phase === "IN_MATCH";

  return (
    <LayoutGroup id={scope}>
      <Stage
        p={p}
        status={step()}
        actor={live ? v.actor : undefined}
        header={live && <TurnOrderTracker view={v} seats={p.room.seats} myPlayerId={me} locale={l} history={history} />}
        aim={aiming ? (id) => setChoice({ ...current, target: id }) : undefined}
        target={acting ? target : v.claim?.target ?? (phase === "lose" ? v.pending[0] : null)}
        seats={v.players.map((x) => ({
          id: x.id,
          detail: `${x.coins} ◉ ${"♥".repeat(x.lives)}${x.guard ? " 🛡" : ""}`,
          count: x.lives,
          active: live && v.pending.includes(x.id),
          out: !x.lives,
        }))}
        effect={
          <>
            {live && <RoleCheatSheet view={v} locale={l} />}
            {acting && hand}
            {live && !quiet && (
              <div key={turn} className="mt-turn-flash" aria-hidden="true">
                <b>♛</b>
                {v.actor === me
                  ? vi ? "Lượt của bạn" : "Your turn"
                  : vi ? `Lượt ${person(p, v.actor)}` : `${person(p, v.actor)}’s turn`}
                <b>♛</b>
              </div>
            )}
          </>
        }
        hand={!acting && hand}
        controls={
          act && !pause && (acting ? (
            <ActionConsole
              view={v}
              locale={l}
              coins={self?.coins ?? 0}
              role={role}
              target={target}
              coup={coup}
              targets={targets}
              onSelectRole={(id) => setChoice({ turn, mode: role === id ? null : "role", role: id, target: current.target })}
              onSelectTarget={(id) => setChoice({ ...current, mode: coup ? "unmask" : current.mode, target: id })}
              onSelectUnmaskMode={() => setChoice({ turn, mode: coup ? null : "unmask", target: current.target })}
              onPlay={p.play}
            />
          ) : (
            <PhaseResponseBox
              view={v}
              locale={l}
              actorName={person(p, v.actor)}
              targetName={v.claim?.target ? person(p, v.claim.target) : null}
              turnDeadlineEpochMs={p.room.turnDeadlineEpochMs}
              selectedCardId={current.card}
              onChallengeNow={challengeNow}
              onPlay={p.play}
            />
          ))
        }
      >
        <div className="mt-verdict" key={pause ? "pending" : eventKey + (v.claim?.role ?? "")}>
          <div className={(result || loss) && !pause && !v.claim ? "mt-impact" : ""}>
            <b>{pause ? copy.thinking[l] : headline}</b>
            <div className={"mt-flip" + (!pause && face ? " reveal" : "")}>
              <Card info={info("duke")} back />
              {face ? <Card info={info(face)} foil /> : null}
            </div>
            {Boolean(result || loss) && !quiet && !pause && !v.claim ? <Burst /> : null}
            <small>
              {!pause
                ? v.inspected
                  ? info(v.inspected).label
                  : v.claim?.target
                    ? `➜ ${person(p, v.claim.target)}`
                    : loss
                      ? `${person(p, loss.id)} − ${info(loss.role).label}`
                      : v.claim
                        ? info(v.claim.role).hint
                        : person(p, v.actor)
                : null}
            </small>
          </div>
        </div>
      </Stage>
    </LayoutGroup>
  );
}
