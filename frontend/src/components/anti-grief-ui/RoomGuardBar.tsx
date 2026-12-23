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

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Spectator Seat Counter */}
      <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0D142C]/85 px-2.5 py-1.5 text-xs font-semibold text-[#F5F2E8]/90">
        <Eye className="h-3.5 w-3.5 text-[#00C2FF]" aria-hidden="true" />
        {t("spectators")}: <strong className="font-mono-num text-[#00C2FF]">{spectatorCount}</strong>
        {isSpectatorSelf ? (
          <span className="ml-1 rounded bg-[#00C2FF]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#00C2FF]">
            {t("youBadge")}
          </span>
        ) : null}
      </span>

      {/* Layer 2: 1-Tap Private Room Lock (Host) */}
      {isHost ? (
        <ArcadeButton
          variant={isLocked ? "orange" : "slate"}
          size="sm"
          icon={
            isLocked ? (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <LockOpen className="h-3.5 w-3.5" aria-hidden="true" />
            )
          }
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

      {/* Add AI Bot Seat */}
      {onAddBot && isHost && isWaiting && seatCount < 8 ? (
        <ArcadeButton
          variant="purple"
          size="sm"
          icon={<Bot className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={onAddBot}
        >
          {t("addBotBtn")}
        </ArcadeButton>
      ) : null}

      {/* Interactive Demo Triggers for testing Rejoin Approval & Settlement anytime */}
      {isHost && isSandboxMode && onSimulateRejoin ? (
        <ArcadeButton
          variant="slate"
          size="sm"
          icon={<UserPlus className="h-3.5 w-3.5 text-[#FFD600]" aria-hidden="true" />}
          onClick={onSimulateRejoin}
        >
          {t("simulateRejoinBtn")}
        </ArcadeButton>
      ) : null}

      {isHost && isSandboxMode && onSimulateSettlement ? (
        <ArcadeButton
          variant="slate"
          size="sm"
          icon={<Trophy className="h-3.5 w-3.5 text-[#FFD600]" aria-hidden="true" />}
          onClick={onSimulateSettlement}
        >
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
        className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-white/15 bg-white/10 text-white hover:bg-[#FF9900] hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] cursor-pointer"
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
          className="rounded-md bg-[#FF4747] px-1.5 py-0.5 text-[10px] font-bold text-white animate-pulse cursor-pointer"
        >
          {t("confirmBan")}
        </button>
      ) : (
        <button
          type="button"
          title={t("banPlayer")}
          aria-label={`${t("banPlayer")} ${playerName}`}
          onClick={() => setConfirmingBan(true)}
          className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#FF4747]/40 bg-[#FF4747]/15 text-[#FF9999] hover:bg-[#FF4747] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] cursor-pointer"
        >
          <Ban className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
