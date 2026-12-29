import { signedVnd } from "../../contracts/playing";
import { useState } from "react";
import { BookOpen, Bot, Check, Copy, Crown, Edit3, LogOut, Sliders, Users } from "lucide-react";
import type { GameManifest, RoomPublicState } from "../../contracts";
import { useI18n } from "../../i18n/use-i18n";
import { getAvatarPreset } from "../../themes/master-theme";
import { SeatModerationActions } from "../anti-grief-ui/RoomGuardBar";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";
import { ScoreBoxFlames } from "../balatro-ui/CardArtwork";

interface RoomLeftHudProps {
  room: RoomPublicState;
  manifest: GameManifest;
  myPlayerId: string;
  isHost: boolean;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onOpenMyProfile: () => void;
  onAddBot?: () => void;
  onKick: (playerId: string) => void;
  onBan: (playerId: string) => void;
  onLeave: () => void;
}

export function RoomLeftHud({
  room, manifest, myPlayerId, isHost,
  onOpenRules, onOpenSettings, onOpenMyProfile, onAddBot, onKick, onBan, onLeave,
}: RoomLeftHudProps) {
  const { t, locale } = useI18n();
  const vi = locale === "vi";
  const [copied, setCopied] = useState(false);

  const mySeat = room.seats.find((s) => s.playerId === myPlayerId);
  const myBalance = room.manifest?.pointTable
    ? signedVnd(room.book?.accounts.find((a) => a.id === myPlayerId)?.net ?? 0)
    : mySeat?.sessionScore ?? 0;

  const copyRoomCode = () => {
    void navigator.clipboard?.writeText(room.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (room.phase === "WAITING") {
    return (
      <aside className="wr-glass-panel mt-waiting-hud">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#121c2c]/65 px-3 py-2">
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#B8C7D9]">{t("roomCode")}</span>
            <span translate="no" className="font-mono-num text-sm font-extrabold tracking-wide text-[#88F5CC]">
              {room.roomCode}
            </span>
          </div>
          <button type="button" className="wr-btn px-2.5 text-xs" onClick={copyRoomCode}>
            {copied ? <Check className="h-3.5 w-3.5 text-[#88F5CC]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? t("copied") : t("copyCode")}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-white/12 bg-[#121c2c]/55 px-2 py-2">
            <span className="block text-[10px] font-semibold text-[#B8C7D9]">{vi ? "Ghế" : "Seats"}</span>
            <strong className="font-mono-num text-base text-[#88F5CC]">{room.seats.length}/{manifest.maxPlayers}</strong>
          </div>
          <div className="rounded-xl border border-white/12 bg-[#121c2c]/55 px-2 py-2">
            <span className="block text-[10px] font-semibold text-[#B8C7D9]">{vi ? "Lượt" : "Turn"}</span>
            <strong className="font-mono-num text-base text-[#F4F8FC]">{String(room.activeGameSettings.turnSeconds ?? 25)}s</strong>
          </div>
          <div className="rounded-xl border border-white/12 bg-[#121c2c]/55 px-2 py-2">
            <span className="block text-[10px] font-semibold text-[#B8C7D9]">{vi ? "Điểm" : "Score"}</span>
            <strong className="font-mono-num text-sm text-[#F6DC94] break-all">{myBalance}</strong>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <h2 className="flex items-center gap-1.5 text-xs font-extrabold text-[#F4F8FC]">
            <Users className="h-3.5 w-3.5 text-[#88F5CC]" aria-hidden="true" />
            {vi ? `Người chơi (${room.seats.length}/${manifest.maxPlayers})` : `Players (${room.seats.length}/${manifest.maxPlayers})`}
          </h2>
          {isHost && onAddBot && room.seats.length < manifest.maxPlayers ? (
            <button type="button" className="wr-btn min-h-0 px-2.5 py-1 text-[11.5px]" onClick={onAddBot}>
              <Bot className="h-3.5 w-3.5 text-[#88F5CC]" aria-hidden="true" />
              + {t("addBotBtn")}
            </button>
          ) : null}
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
          {room.seats.length === 0 ? (
            <div className="py-4 text-center text-xs font-semibold text-[#B8C7D9] animate-pulse">
              {vi ? "Đang kết nối vào bàn..." : "Joining table..."}
            </div>
          ) : null}
          {room.seats.map((seat) => {
            const av = getAvatarPreset(seat.avatarId);
            const isMe = seat.playerId === myPlayerId;
            const ready = seat.isHost || seat.status === "BOT" || seat.isReady;
            const subtitle = seat.isHost
              ? t("hostBadge")
              : seat.status === "BOT"
                ? "Bot AI"
                : seat.status === "DISCONNECTED_GRACE"
                  ? t("graceBadge")
                  : `${vi ? "Ghế" : "Seat"} #${seat.seatIndex + 1}`;

            return (
              <div key={seat.playerId} className="wr-seat-card" data-ready={ready || undefined}>
                <button
                  type="button"
                  disabled={!isMe}
                  onClick={isMe ? onOpenMyProfile : undefined}
                  className={`flex min-w-0 flex-1 items-center gap-2.5 text-left ${isMe ? "cursor-pointer" : "cursor-default"}`}
                >
                  <span
                    style={{ backgroundColor: av.bgHex, borderColor: ready ? "#88F5CC" : "rgba(255,255,255,0.28)" }}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-lg ${!ready ? "grayscale opacity-75" : ""}`}
                  >
                    {av.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 truncate text-xs font-extrabold text-[#F4F8FC]">
                      <span className="truncate">{seat.displayName}</span>
                      {seat.isHost ? <Crown className="h-3 w-3 shrink-0 text-[#F6DC94]" aria-hidden="true" /> : null}
                      {isMe ? <Edit3 className="h-3 w-3 shrink-0 text-[#88F5CC]" aria-hidden="true" /> : null}
                    </p>
                    <p className="truncate text-[11px] text-[#B8C7D9]">{subtitle}</p>
                  </div>
                </button>
                <span className="wr-seat-pill" data-ready={ready || undefined}>
                  {ready ? (vi ? "Sẵn sàng" : "Ready") : (vi ? "Chờ" : "Wait")}
                </span>
                {isHost && !isMe ? (
                  <SeatModerationActions playerName={seat.displayName} onKick={() => onKick(seat.playerId)} onBan={() => onBan(seat.playerId)} />
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button type="button" className="wr-btn" onClick={onOpenSettings}>
            <Sliders className="h-3.5 w-3.5 text-[#88F5CC]" aria-hidden="true" />
            {vi ? "Cài đặt bàn" : "Table rules"}
          </button>
          <button type="button" className="wr-btn" onClick={onOpenRules}>
            <BookOpen className="h-3.5 w-3.5 text-[#F6DC94]" aria-hidden="true" />
            {vi ? "Luật 10s" : "10s Rules"}
          </button>
        </div>

        <button type="button" className="wr-btn wr-btn-danger w-full" onClick={onLeave}>
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          {t("leaveRoom")}
        </button>
      </aside>
    );
  }

  return (
    <aside className="relative flex flex-col justify-between rounded-2xl border-4 border-[#3B82F6] bg-gradient-to-b from-[#1B52D4] to-[#13389E] p-4 shadow-[0_10px_0_#0A1E5E,0_20px_38px_rgba(0,0,0,0.68)] space-y-3.5 h-fit">
      <span aria-hidden="true" className="absolute top-2.5 left-2.5 h-2.5 w-2.5 rounded-full bg-[#60A5FA] shadow-[0_1px_1px_#081747]" />
      <span aria-hidden="true" className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full bg-[#60A5FA] shadow-[0_1px_1px_#081747]" />
      <span aria-hidden="true" className="absolute bottom-2.5 left-2.5 h-2.5 w-2.5 rounded-full bg-[#60A5FA] shadow-[0_1px_1px_#081747]" />
      <span aria-hidden="true" className="absolute bottom-2.5 right-2.5 h-2.5 w-2.5 rounded-full bg-[#60A5FA] shadow-[0_1px_1px_#081747]" />

      <div className="flex items-center justify-between gap-1 rounded-xl border-2 border-[#0E2973] bg-[#0B1945]/90 px-3 py-1.5">
        <div>
          <span className="block text-[9px] font-bold uppercase tracking-wider text-[#93C5FD]">{t("roomCode")}</span>
          <span translate="no" className="font-mono-num text-sm font-extrabold tracking-wide text-[#FFD600]">{room.roomCode}</span>
        </div>
        <ArcadeButton variant="cyan" size="sm" icon={<Copy className="h-3 w-3" aria-hidden="true" />} onClick={copyRoomCode}>
          {copied ? t("copied") : t("copyCode")}
        </ArcadeButton>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5 pt-1">
        <div>
          <ScoreBoxFlames tone="cyan" />
          <div className="rounded-xl border-[3px] border-[#00C2FF] bg-[#081A38] px-2 py-2 text-center shadow-[0_0_18px_rgba(0,194,255,0.45)]">
            <span className="block font-display text-[10px] font-extrabold uppercase tracking-wider text-[#7CE3FF]">{t("seatsCount")}</span>
            <p className="font-mono-num text-2xl font-extrabold leading-tight text-[#67E8F9]">{room.seats.length}/{manifest.maxPlayers}</p>
          </div>
        </div>
        <span className="pb-3 font-display text-xl font-extrabold text-[#FF4747] drop-shadow-[0_2px_0_#08122E]">X</span>
        <div>
          <ScoreBoxFlames tone="fire" />
          <div className="rounded-xl border-[3px] border-[#FF4747] bg-[#2D0D18] px-2 py-2 text-center shadow-[0_0_18px_rgba(255,71,71,0.42)]">
            <span className="block font-display text-[10px] font-extrabold uppercase tracking-wider text-[#FFB366]">{vi ? "LƯỢT" : "TURN"}</span>
            <p className="font-mono-num text-2xl font-extrabold leading-tight text-[#FF6B6B]">{String(room.activeGameSettings.turnSeconds ?? 25)}s</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[1.05fr_1fr] gap-2.5 items-stretch">
        <div className="flex items-center justify-center gap-2 rounded-xl border-[3px] border-[#FFD600] bg-[#1E1C1A] px-3 py-2.5 shadow-[0_4px_0_#926C00]">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFD600] font-display text-base font-extrabold text-[#5C3D00] shadow-inner">🪙</span>
          <span className="font-mono-num text-sm break-all font-extrabold text-[#FFD600]">{myBalance}</span>
        </div>
        <div className="flex flex-col justify-between gap-2">
          <ArcadeButton variant="red" size="sm" fullWidth onClick={onOpenSettings}>{t("hostSettingsBtn")}</ArcadeButton>
          <ArcadeButton variant="orange" size="sm" fullWidth onClick={onOpenRules}>{t("quickRulesBtn")}</ArcadeButton>
        </div>
      </div>

      <div className="rounded-xl border-2 border-[#0D2366] bg-[#101C47]/95 p-2.5 space-y-2 max-h-96 overflow-y-auto shadow-[inset_0_4px_12px_rgba(0,0,0,0.55)]">
        {room.seats.map((seat) => {
          const av = getAvatarPreset(seat.avatarId);
          const isMe = seat.playerId === myPlayerId;
          const between = room.phase === "SETTLEMENT";
          const ready = seat.isHost || seat.status === "BOT" || seat.isReady;
          return (
            <div key={seat.playerId} className={`flex items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 ${
              between ? (ready ? "border-[#22C55E]/80 bg-[#0D2B22]/85" : "border-[#64748B]/70 bg-[#1B2133]/75 opacity-85")
                : isMe ? "border-[#FFD600] bg-[#192A66]" : "border-white/10 bg-[#0D173B]/85"
            }`}>
              <div className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                <span style={{ backgroundColor: av.bgHex, borderColor: between ? (ready ? "#22C55E" : "#64748B") : av.ringHex }}
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-lg shadow ${between && !ready ? "grayscale" : ""}`}>
                  {av.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p style={{ color: between && !ready ? "#94A3B8" : av.ringHex }} className="flex items-center gap-1 truncate font-display text-xs font-extrabold uppercase tracking-wide">
                    <span>P{seat.seatIndex + 1}:</span><span className="truncate">{seat.displayName}</span>
                    {seat.isHost ? <Crown className="h-3 w-3 shrink-0 text-[#FFD600]" /> : null}
                  </p>
                  <p className={`truncate text-[10px] font-semibold ${between ? (ready ? "text-[#86EFAC]" : "text-[#94A3B8]") : "text-white/70"}`}>
                    {seat.status === "BOT" ? t("botBadge") : seat.status === "AFK_BOT_CONTROLLED" ? t("afkBotBadge") : seat.status === "DISCONNECTED_GRACE" ? t("graceBadge")
                      : between ? (ready ? (vi ? "✓ Sẵn sàng" : "✓ Ready") : (vi ? "Chưa sẵn sàng" : "Not ready"))
                        : `🪙 ${room.manifest?.pointTable ? signedVnd(room.book?.accounts.find((a) => a.id === seat.playerId)?.net ?? 0) : seat.sessionScore}`}
                  </p>
                </div>
              </div>
              {isHost && !isMe ? (
                <SeatModerationActions playerName={seat.displayName} onKick={() => onKick(seat.playerId)} onBan={() => onBan(seat.playerId)} />
              ) : null}
            </div>
          );
        })}
      </div>

      <ArcadeButton variant="slate" size="sm" fullWidth icon={<LogOut className="h-3.5 w-3.5" aria-hidden="true" />} onClick={onLeave}>
        {t("leaveRoom")}
      </ArcadeButton>
    </aside>
  );
}
