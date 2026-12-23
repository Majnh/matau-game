import { clsx } from "clsx";
import { Bot, Crown, Edit3 } from "lucide-react";
import type { GameManifest, RoomPlayerSeat, RoomPublicState } from "../../contracts";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import { getAvatarPreset } from "../../themes/master-theme";
import { PlayerHandDock } from "./PlayerHandDock";

interface TableArena25DProps {
  room: RoomPublicState;
  manifest: GameManifest;
  myPlayerId: string;
  isHost: boolean;
  onOpenMyProfile: () => void;
  onApplyRecommended: () => void;
  onOpenRules: () => void;
  onAddBot: () => void;
  onStartMatch: () => void;
  onFinishDemoMatch?: () => void;
}

const SEAT_POSITIONS = [
  "top-0 left-1/2 -translate-x-1/2",
  "top-5 left-[10%]",
  "top-5 right-[10%]",
  "top-1/2 left-0 -translate-y-1/2",
  "top-1/2 right-0 -translate-y-1/2",
  "bottom-5 left-[10%]",
  "bottom-5 right-[10%]",
  "bottom-0 left-1/2 -translate-x-1/2",
] as const;

const OCTAGON_CLIP = "polygon(15% 0%, 85% 0%, 100% 28%, 100% 72%, 85% 100%, 15% 100%, 0% 72%, 0% 28%)";

/**
 * Isometric 2.5D 8-Sided Octagonal Tabletop + Perimeter Seat Pods with Mini Hand Fans +
 * Bottom Tactile Ivory `#F5F2E8` Fanned Hand (`tone_balatro_vivid_table.jpg`).
 */
export function TableArena25D({
  room,
  manifest,
  myPlayerId,
  isHost,
  onOpenMyProfile,
  onApplyRecommended,
  onOpenRules,
  onAddBot,
  onStartMatch,
  onFinishDemoMatch,
}: TableArena25DProps) {
  const { t, pick } = useI18n();
  const lowMotion = useUiPrefs((s) => s.lowMotion);

  const isWaiting = room.phase === "WAITING";
  const canStart =
    room.seats.length >= Math.max(3, manifest.minPlayers) &&
    room.seats.length <= manifest.maxPlayers;

  return (
    <div className="flex flex-col items-center justify-between gap-3">
      {/* 2.5D 8-SIDED OCTAGONAL TABLETOP ARENA */}
      <div
        style={{ perspective: lowMotion ? undefined : "1100px" }}
        className="relative w-full py-12 px-2 sm:px-10"
      >
        {/* Outer Neon-Lit 3D Octagonal Bumper Rail */}
        <div
          style={{
            clipPath: OCTAGON_CLIP,
            transform: lowMotion ? undefined : "rotateX(19deg)",
            background: `linear-gradient(135deg, #00C2FF 0%, ${manifest.theme.accentGlowHex} 50%, #EC4899 100%)`,
          }}
          className="mx-auto w-full max-w-3xl p-[5px] shadow-[0_22px_44px_rgba(0,0,0,0.75)] theme-morph"
        >
          {/* Inner Chamfered Felt Surface (cross-fades 450ms per game theme) */}
          <div
            style={{
              clipPath: OCTAGON_CLIP,
              backgroundColor: manifest.theme.tablePrimaryHex,
              boxShadow: `inset 0 0 54px ${manifest.theme.tableSecondaryHex}`,
            }}
            className={clsx(
              "relative flex min-h-[250px] w-full flex-col items-center justify-center px-8 py-6 theme-morph",
              `surface-${manifest.theme.surfaceStyle}`
            )}
          >
            {/* Center Recessed Felt Card Slots & Draw Deck */}
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-2.5">
                {[0, 1, 2, 3, 4].map((slot) => (
                  <div
                    key={slot}
                    style={{
                      borderColor: slot === 2 ? manifest.theme.accentGlowHex : "rgba(255,255,255,0.22)",
                      backgroundColor: slot === 2 ? manifest.theme.cardBackAccentHex : "rgba(0,0,0,0.22)",
                    }}
                    className="flex h-16 w-11 items-center justify-center rounded-lg border-2 theme-morph shadow-inner"
                  >
                    {slot === 2 ? (
                      <span translate="no" className="font-display text-[9px] font-extrabold text-[#0B1020]">
                        DECK
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="text-center space-y-1">
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-white drop-shadow">
                  {pick(manifest.title)}
                </h2>
                <p className="max-w-md text-xs text-[#F5F2E8]/85 line-clamp-1">{pick(manifest.tagline)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Perimeter Player Seat Pods with Mini Fanned Card-Backs */}
        {room.seats.map((seat: RoomPlayerSeat, idx) => {
          const isMe = seat.playerId === myPlayerId;
          const av = getAvatarPreset(seat.avatarId);
          const posClass = SEAT_POSITIONS[idx % SEAT_POSITIONS.length] ?? SEAT_POSITIONS[0];

          return (
            <button
              key={seat.playerId}
              type="button"
              disabled={!(isMe && isWaiting)}
              onClick={() => {
                if (isMe && isWaiting) onOpenMyProfile();
              }}
              title={isMe && isWaiting ? t("clickSeatToEdit") : seat.displayName}
              className={clsx(
                "absolute z-20 flex items-center gap-2 rounded-2xl border-2 px-2.5 py-1.5 text-left shadow-[0_8px_18px_rgba(0,0,0,0.65)] transition-transform",
                posClass,
                isMe
                  ? "border-[#FFD600] bg-[#16224C]/96 hover:scale-105 cursor-pointer"
                  : "border-[#33467F] bg-[#121A3A]/95 cursor-default"
              )}
            >
              <span
                style={{ backgroundColor: av.bgHex, borderColor: av.ringHex }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-lg shadow"
              >
                {av.emoji}
              </span>

              <div className="min-w-0">
                <div className="mb-0.5 flex items-center gap-0.5" aria-hidden="true">
                  {[0, 1, 2, 3].map((c) => (
                    <span
                      key={c}
                      style={{ backgroundColor: manifest.theme.cardBackAccentHex }}
                      className="h-3 w-2 rounded-[2px] border border-white/70 theme-morph"
                    />
                  ))}
                  {isMe && isWaiting ? <Edit3 className="ml-1 h-2.5 w-2.5 text-[#FFD600]" /> : null}
                </div>

                <p className="flex items-center gap-1 truncate font-mono-num text-xs font-extrabold text-white">
                  <span className="text-[#FFD600]">🪙 {seat.sessionScore}</span>
                  <span className="truncate max-w-[74px] text-[11px] font-sans">{seat.displayName}</span>
                </p>

                <span
                  className={`block font-display text-[9px] font-extrabold uppercase tracking-wider ${
                    seat.isHost ? "text-[#FFD600]" : seat.status === "CONNECTED" ? "text-[#4ADE80]" : "text-[#38BDF8]"
                  }`}
                >
                  {seat.isHost ? (
                    <span className="inline-flex items-center gap-0.5">
                      <Crown className="h-2.5 w-2.5 inline" /> {t("hostBadge")}
                    </span>
                  ) : seat.status === "BOT" ? (
                    <span className="inline-flex items-center gap-0.5">
                      <Bot className="h-2.5 w-2.5 inline" /> {t("botBadge")}
                    </span>
                  ) : (
                    "ACTIVE"
                  )}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <PlayerHandDock
        manifest={manifest}
        seatCount={room.seats.length}
        isWaiting={isWaiting}
        isHost={isHost}
        canStart={canStart}
        onAddBot={onAddBot}
        onStartMatch={onStartMatch}
        onApplyRecommended={onApplyRecommended}
        onOpenRules={onOpenRules}
        onFinishDemoMatch={onFinishDemoMatch}
      />
    </div>
  );
}
