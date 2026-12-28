import type { LocaleCode } from "../../../contracts";
import type { RoyalAction, RoyalRole, RoyalView } from "../../../contracts/games";
import { Key, sound } from "../../kit";
import { royal } from "./i18n";

export interface TargetChoice {
  id: string;
  name: string;
  coins: number;
  lives: number;
  guard: boolean;
}

interface Props {
  view: RoyalView;
  locale: LocaleCode;
  coins: number;
  role?: RoyalRole;
  target?: string;
  coup: boolean;
  targets: TargetChoice[];
  onSelectRole: (role: RoyalRole) => void;
  onSelectTarget: (targetId: string) => void;
  onSelectUnmaskMode: () => void;
  onPlay: (action: RoyalAction) => void;
}

export function ActionConsole({
  view,
  locale,
  coins,
  role,
  target,
  coup,
  targets,
  onSelectRole,
  onSelectTarget,
  onSelectUnmaskMode,
  onPlay,
}: Props) {
  const vi = locale === "vi";
  const { turn, price, forced } = view;
  const activeRole = role ? royal(role, locale) : null;
  const needsTarget = Boolean(coup || activeRole?.needsTarget);
  const chosenTarget = targets.find((t) => t.id === target);

  const confirm = () => {
    if (coup && target) onPlay({ type: "unmask", turn, target });
    else if (role) onPlay({ type: "claim", turn, role, target: needsTarget ? target : undefined });
  };

  const confirmLabel = coup
    ? chosenTarget
      ? vi ? `💥 Đảo chính ${chosenTarget.name}` : `💥 Coup ${chosenTarget.name}`
      : vi ? "Chọn mục tiêu Đảo chính" : "Pick Coup target"
    : activeRole
      ? needsTarget && !chosenTarget
        ? vi ? "Chọn mục tiêu bên trên" : "Pick target above"
        : chosenTarget
          ? `${activeRole.emoji} ${activeRole.label} ➜ ${chosenTarget.name}`
          : `${vi ? "Xưng" : "Claim"} ${activeRole.emoji} ${activeRole.label}`
      : vi ? "Chọn vai để xưng" : "Pick a role";

  return (
    <div className="mt-console lm-console">
      {!forced && (
        <div className="mt-roles lm-roles" role="group" aria-label={vi ? "Chọn vai để xưng" : "Choose role to claim"}>
          {view.roles.map((id) => {
            const r = royal(id, locale);
            const real = view.hand.some((c) => c.role === id);
            const cantAfford = id === "assassin" && coins < 3;
            return (
              <button
                key={id}
                type="button"
                className={"lm-role-btn" + (real ? " is-real" : " is-bluff")}
                data-role={id}
                aria-pressed={role === id}
                disabled={cantAfford}
                onClick={() => {
                  sound.playCardLift();
                  onSelectRole(id);
                }}
              >
                <span className="lm-role-head">
                  <span className="lm-role-ico" aria-hidden="true">{r.emoji}</span>
                  <b>{r.label}</b>
                </span>
                <span className="lm-role-effect">
                  {cantAfford ? (vi ? "Cần 3◉" : "Need 3◉") : r.actionTag}
                </span>
                <span className={"lm-truth-pill " + (real ? "real" : "bluff")}>
                  {real
                    ? vi ? "✓ CÓ THẬT (An toàn)" : "✓ REAL (Safe)"
                    : vi ? "⚠ NÓI DỐI (Rủi ro)" : "⚠ BLUFF (Risky)"}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {needsTarget && targets.length > 0 && (
        <div className="lm-target-bar" role="group" aria-label={vi ? "Chọn mục tiêu nhanh" : "Quick target picker"}>
          <span className="lm-target-label">
            🎯 {coup
              ? vi ? "Chọn mục tiêu Đảo chính:" : "Coup target:"
              : vi ? "Chạm chọn mục tiêu:" : "Tap target:"}
          </span>
          <div className="lm-target-chips">
            {targets.map((t) => {
              const selected = target === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={"lm-target-chip" + (selected ? " selected" : "")}
                  aria-pressed={selected}
                  onClick={() => {
                    sound.playCardLift();
                    onSelectTarget(t.id);
                  }}
                >
                  <strong>{t.name}</strong>
                  <span className="lm-target-meta">
                    {t.coins}◉ · {"♥".repeat(t.lives)}
                    {t.guard ? " 🛡" : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-moves lm-moves">
        {!forced && (
          <>
            <Key color="orange" code="income" onClick={() => onPlay({ type: "income", turn })}>
              {vi ? "Thu +1◉ (An toàn)" : "Take +1◉ (Safe)"}
            </Key>
            <Key color={coup ? "red" : "slate"} code="coup" disabled={coins < price} onClick={onSelectUnmaskMode}>
              {vi ? `Đảo chính −${price}◉` : `Coup −${price}◉`}
            </Key>
          </>
        )}
        <Key
          code={coup ? "unmask" : "claim"}
          color={coup ? "red" : "cyan"}
          disabled={coup ? !target || coins < price : !role || (needsTarget && !target)}
          onClick={confirm}
        >
          {confirmLabel}
        </Key>
      </div>
    </div>
  );
}
