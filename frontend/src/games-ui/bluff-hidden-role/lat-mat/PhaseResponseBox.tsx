import { useEffect, useState } from "react";
import type { LocaleCode } from "../../../contracts";
import type { RoyalAction, RoyalView } from "../../../contracts/games";
import { Key } from "../../kit";
import { royal } from "./i18n";

interface PhaseResponseBoxProps {
  view: RoyalView;
  locale: LocaleCode;
  actorName: string;
  targetName?: string | null;
  turnDeadlineEpochMs: number | null;
  selectedCardId?: string;
  onChallengeNow: () => void;
  onPlay: (action: RoyalAction) => void;
}

function useSecondsLeft(deadline: number | null, active: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active || !deadline) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [active, deadline]);
  if (!deadline) return null;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function PhaseResponseBox({
  view,
  locale,
  actorName,
  targetName,
  turnDeadlineEpochMs,
  selectedCardId,
  onChallengeNow,
  onPlay,
}: PhaseResponseBoxProps) {
  const vi = locale === "vi";
  const { phase, turn, claim, challenge } = view;
  const secs = useSecondsLeft(turnDeadlineEpochMs, phase === "respond");

  if (phase === "respond" && claim) {
    const r = royal(claim.role, locale);
    const passHint =
      secs !== null
        ? vi ? `Cho phép thực hiện (còn ${secs}s)` : `Allow action (${secs}s left)`
        : vi ? "Cho phép thực hiện" : "Allow action";

    return (
      <div className="lm-response-wrap">
        <div className="lm-response-summary" role="status" aria-live="polite">
          <div className="lm-response-headline">
            <span className="lm-response-actor">{actorName}</span>{" "}
            {vi ? "xưng" : "claims"}{" "}
            <strong className="lm-response-role">
              {r.emoji} {r.label}
            </strong>{" "}
            <span className="lm-response-effect">({r.actionTag} · {r.hint})</span>
            {targetName ? (
              <span className="lm-response-target">
                {" "}➜ <b>{targetName}</b>
              </span>
            ) : null}
          </div>
          {challenge?.shielded ? (
            <p className="lm-response-shield">
              🛡️ {vi
                ? `${targetName ?? "Mục tiêu"} đang có Khiên Phu Nhân — chỉ vỡ Khiên, không mất mạng.`
                : `${targetName ?? "Target"} has Contessa Shield — breaks Shield instead of losing a life.`}
            </p>
          ) : null}
        </div>

        <div className="lm-response-btns">
          <Key color="red" code="challenge" onClick={onChallengeNow}>
            <span className="lm-key-stack">
              <strong className="lm-key-main">{vi ? "🚨 BẮT BÀI!" : "🚨 CHALLENGE!"}</strong>
              <small className="lm-key-sub">
                {vi ? "Đúng: họ mất 1♥ · Sai: bạn mất 1♥" : "Right: they lose 1♥ · Wrong: you lose 1♥"}
              </small>
            </span>
          </Key>
          <Key color="green" code="pass" onClick={() => onPlay({ type: "respond", turn, challenge: false })}>
            <span className="lm-key-stack">
              <strong className="lm-key-main">{vi ? "👍 CHO QUA" : "👍 PASS"}</strong>
              <small className="lm-key-sub">{passHint}</small>
            </span>
          </Key>
        </div>
      </div>
    );
  }

  if (phase === "lose" || phase === "exchange") {
    const valid = view.hand.find((c) => c.id === selectedCardId);
    return (
      <div className="lm-response-wrap">
        <div className="lm-response-btns single">
          <Key
            code={phase}
            color={phase === "lose" ? "red" : "cyan"}
            disabled={!valid}
            onClick={() => valid && onPlay({ type: phase, turn, card: valid.id })}
          >
            {phase === "lose"
              ? vi ? "💔 Xác nhận lật bỏ lá đã chọn" : "💔 Reveal selected card"
              : vi ? "📜 Xác nhận đổi lá đã chọn" : "📜 Swap selected card"}
          </Key>
        </div>
      </div>
    );
  }

  return (
    <div className="lm-response-wrap">
      <div className="lm-response-btns">
        <Key color="green" code="keep" onClick={() => onPlay({ type: "inspect", turn, replace: false })}>
          <span className="lm-key-stack">
            <strong className="lm-key-main">{vi ? "👍 Giữ nguyên" : "👍 Keep card"}</strong>
            <small className="lm-key-sub">{vi ? "Để đối thủ cầm lại lá này" : "Let rival keep this card"}</small>
          </span>
        </Key>
        <Key color="red" code="inspect" onClick={() => onPlay({ type: "inspect", turn, replace: true })}>
          <span className="lm-key-stack">
            <strong className="lm-key-main">{vi ? "🔄 Ép đổi lá" : "🔄 Force swap"}</strong>
            <small className="lm-key-sub">{vi ? "Trả về nọc & rút lá mới" : "Shuffle back & draw new"}</small>
          </span>
        </Key>
      </div>
    </div>
  );
}
