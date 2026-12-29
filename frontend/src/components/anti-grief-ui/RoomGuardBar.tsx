import { useState } from "react";
import { Ban, Bot, Eye, Lock, LockOpen, Trophy, UserMinus, UserPlus } from "lucide-react";
import { useI18n } from "../../i18n/use-i18n";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";

interface RoomGuardBarProps {
  isHost: boolean;
  isWaiting: boolean;
  isLocked: boolean;
  spectatorCount: number;
  isSpectatorSelf: boolean;
  seatCount: number;
  isSandboxMode: boolean;
  onToggleLock: (locked: boolean) => void;
  onAddBot?: () => void;
  onSimulateRejoin?: () => void;
  onSimulateSettlement?: () => void;
}

export function RoomGuardBar({
  isHost,
  isWaiting,
  isLocked,
  spectatorCount,
  isSpectatorSelf,
  seatCount,
  isSandboxMode,
  onToggleLock,
  onAddBot,
  onSimulateRejoin,
  onSimulateSettlement,
}: RoomGuardBarProps) {
  const { t } = useI18n();

  if (isWaiting) {
    return (
      <div className="mt-guard-bar" data-waiting="true">
        <span className="mt-guard-chip">
          <Eye className="h-3.5 w-3.5 text-[#88F5CC]" aria-hidden="true" />
          {t("spectators")}: <strong className="font-mono-num text-[#88F5CC]">{spectatorCount}</strong>
          {isSpectatorSelf ? (
            <span className="ml-1 rounded-full bg-[#88F5CC]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#88F5CC]">
              {t("youBadge")}
            </span>
          ) : null}
        </span>

        {isHost ? (
          <button
            type="button"
            className={isLocked ? "wr-btn wr-btn-gold" : "wr-btn"}
            onClick={() => onToggleLock(!isLocked)}
          >
            {isLocked ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <LockOpen className="h-3.5 w-3.5 text-[#88F5CC]" aria-hidden="true" />}
            {isLocked ? t("unlockRoom") : t("lockRoom")}
          </button>
        ) : (
          <span className="mt-guard-chip" data-gold={isLocked || undefined}>
            {isLocked ? <Lock className="h-3.5 w-3.5 text-[#F6DC94]" aria-hidden="true" /> : <LockOpen className="h-3.5 w-3.5 text-[#88F5CC]" aria-hidden="true" />}
            {isLocked ? t("locked") : t("unlocked")}
          </span>
        )}

        {onAddBot && isHost && seatCount < 8 ? (
          <button type="button" className="wr-btn" onClick={onAddBot}>
            <Bot className="h-3.5 w-3.5 text-[#88F5CC]" aria-hidden="true" />
            {t("addBotBtn")}
          </button>
        ) : null}

        {isHost && isSandboxMode && onSimulateRejoin ? (
          <button type="button" className="wr-btn wr-btn-gold" onClick={onSimulateRejoin}>
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            {t("simulateRejoinBtn")}
          </button>
        ) : null}

        {isHost && isSandboxMode && onSimulateSettlement ? (
          <button type="button" className="wr-btn" onClick={onSimulateSettlement}>
            <Trophy className="h-3.5 w-3.5 text-[#F6DC94]" aria-hidden="true" />
            {t("simulateSettleBtn")}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0D142C]/85 px-2.5 py-1.5 text-xs font-semibold text-[#F5F2E8]/90">
        <Eye className="h-3.5 w-3.5 text-[#00C2FF]" aria-hidden="true" />
        {t("spectators")}: <strong className="font-mono-num text-[#00C2FF]">{spectatorCount}</strong>
        {isSpectatorSelf ? (
          <span className="ml-1 rounded bg-[#00C2FF]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#00C2FF]">
            {t("youBadge")}
          </span>
        ) : null}
      </span>

      {isHost ? (
        <ArcadeButton
          variant={isLocked ? "orange" : "slate"}
          size="sm"
          icon={isLocked ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <LockOpen className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() => onToggleLock(!isLocked)}
        >
          {isLocked ? t("unlockRoom") : t("lockRoom")}
        </ArcadeButton>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-black/35 px-2.5 py-1.5 text-xs font-semibold">
          {isLocked ? <Lock className="h-3.5 w-3.5 text-[#FF9900]" /> : <LockOpen className="h-3.5 w-3.5 text-[#10B981]" />}
          {isLocked ? t("locked") : t("unlocked")}
        </span>
      )}

      {isHost && isSandboxMode && onSimulateRejoin ? (
        <ArcadeButton variant="slate" size="sm" icon={<UserPlus className="h-3.5 w-3.5 text-[#FFD600]" aria-hidden="true" />} onClick={onSimulateRejoin}>
          {t("simulateRejoinBtn")}
        </ArcadeButton>
      ) : null}

      {isHost && isSandboxMode && onSimulateSettlement ? (
        <ArcadeButton variant="slate" size="sm" icon={<Trophy className="h-3.5 w-3.5 text-[#FFD600]" aria-hidden="true" />} onClick={onSimulateSettlement}>
          {t("simulateSettleBtn")}
        </ArcadeButton>
      ) : null}
    </div>
  );
}

interface SeatModerationMenuProps {
  playerName: string;
  onKick: () => void;
  onBan: () => void;
}

/** Layer 3: Kick & IP/Token Ban actions with 2-step confirmation on Ban */
export function SeatModerationActions({ playerName, onKick, onBan }: SeatModerationMenuProps) {
  const { t } = useI18n();
  const [confirmingBan, setConfirmingBan] = useState(false);

  return (
    <div className="flex shrink-0 items-center gap-1" aria-label={`Moderate ${playerName}`}>
      <button
        type="button"
        title={t("kickPlayer")}
        aria-label={`${t("kickPlayer")} ${playerName}`}
        onClick={onKick}
        className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-white/10 text-white hover:bg-[#F6DC94] hover:text-[#1A1200] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#88F5CC] cursor-pointer"
      >
        <UserMinus className="h-3 w-3" aria-hidden="true" />
      </button>

      {confirmingBan ? (
        <button
          type="button"
          onClick={() => {
            setConfirmingBan(false);
            onBan();
          }}
          className="rounded-md bg-[#FF6B7B] px-1.5 py-0.5 text-[10px] font-bold text-[#1A0508] animate-pulse cursor-pointer"
        >
          {t("confirmBan")}
        </button>
      ) : (
        <button
          type="button"
          title={t("banPlayer")}
          aria-label={`${t("banPlayer")} ${playerName}`}
          onClick={() => setConfirmingBan(true)}
          className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#FF8594]/40 bg-[#FF8594]/15 text-[#FF9EAA] hover:bg-[#FF6B7B] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#88F5CC] cursor-pointer"
        >
          <Ban className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
