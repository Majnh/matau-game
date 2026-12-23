import { useState } from "react";
import { LogIn, Plus, Users } from "lucide-react";
import type { RoomProfile } from "../../contracts";
import { useI18n } from "../../i18n/use-i18n";
import { AVATAR_CATALOG, getAvatarPreset } from "../../themes/master-theme";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";
import { MaTauFlameCrest } from "../balatro-ui/CardArtwork";

interface LobbyControlTowerProps {
  backendOnline: boolean;
  profile: RoomProfile;
  onChangeProfile: (next: RoomProfile) => void;
  onCreateRoom: (forceSandbox: boolean) => void;
  onJoinCode: (code: string, spectator: boolean) => void;
}

export function LobbyControlTower({
  backendOnline,
  profile,
  onChangeProfile,
  onCreateRoom,
  onJoinCode,
}: LobbyControlTowerProps) {
  const { locale, t, pick } = useI18n();
  const [joinCode, setJoinCode] = useState("");
  const [spectator, setSpectator] = useState(false);
  const [avatarDrawerOpen, setAvatarDrawerOpen] = useState(false);
  const currentAvatar = getAvatarPreset(profile.avatarId);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.replace(/[^0-9A-Za-z]/g, "").toUpperCase().slice(0, 16);
    if (cleaned.length < 4) return;
    onJoinCode(cleaned, spectator);
  };

  return (
    <aside className="relative rounded-2xl border-4 border-[#2563EB] bg-[#141D38]/96 p-5 shadow-[0_10px_0_#0A1024,0_20px_40px_rgba(0,0,0,0.7)] space-y-4 h-fit">
      <span aria-hidden="true" className="absolute top-2.5 left-2.5 h-2.5 w-2.5 rounded-xs bg-[#3B82F6] shadow-[0_2px_0_#090D1E]" />
      <span aria-hidden="true" className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-xs bg-[#3B82F6] shadow-[0_2px_0_#090D1E]" />
      <span aria-hidden="true" className="absolute bottom-2.5 left-2.5 h-2.5 w-2.5 rounded-xs bg-[#3B82F6] shadow-[0_2px_0_#090D1E]" />
      <span aria-hidden="true" className="absolute bottom-2.5 right-2.5 h-2.5 w-2.5 rounded-xs bg-[#3B82F6] shadow-[0_2px_0_#090D1E]" />

      <div className="flex flex-col items-center space-y-2">
        <MaTauFlameCrest subtitle={t("brandSubtitle")} />

        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0B1124] px-3 py-1 font-display text-[11px] font-bold text-white shadow-inner">
          <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E] shadow-[0_0_8px_#22C55E]" />
          {backendOnline
            ? locale === "vi" ? "Máy chủ Online sẵn sàng · 3–8 người" : "Online Server Ready · 3–8P"
            : t("onlineReady")}
        </span>
      </div>

      {/* Step 1: Set Nickname & Avatar */}
      <div className="rounded-xl border-2 border-[#233261] bg-[#0C1329] p-3 space-y-2.5 shadow-inner">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label={t("pickAvatar")}
            onClick={() => setAvatarDrawerOpen((o) => !o)}
            style={{ backgroundColor: currentAvatar.bgHex, borderColor: currentAvatar.ringHex }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 text-xl shadow-md hover:scale-105 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
          >
            {currentAvatar.emoji}
          </button>
          <div className="min-w-0 flex-1">
            <label htmlFor="lobby-display-name" className="block text-[10px] font-bold uppercase tracking-wider text-[#FFD600]">
              {locale === "vi" ? "1. Đặt tên của bạn trên bàn" : "1. Your Table Nickname"}
            </label>
            <input
              id="lobby-display-name"
              name="displayName"
              type="text"
              autoComplete="off"
              spellCheck={false}
              maxLength={32}
              value={profile.displayName}
              placeholder={t("namePlaceholder")}
              onChange={(e) => onChangeProfile({ ...profile, displayName: e.target.value })}
              className="mt-0.5 w-full rounded-lg border border-white/15 bg-[#152044] px-2.5 py-1 text-sm font-bold text-white placeholder:text-white/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2FF]"
            />
          </div>
        </div>

        {avatarDrawerOpen ? (
          <div className="grid grid-cols-6 gap-1.5 pt-1">
            {AVATAR_CATALOG.map((av) => (
              <button
                key={av.id}
                type="button"
                aria-label={pick(av.name)}
                onClick={() => {
                  onChangeProfile({ ...profile, avatarId: av.id });
                  setAvatarDrawerOpen(false);
                }}
                style={{ backgroundColor: av.bgHex }}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-base cursor-pointer ${
                  av.id === profile.avatarId ? "ring-2 ring-[#FFD600] scale-105" : "opacity-80 hover:opacity-100"
                }`}
              >
                {av.emoji}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Step 2: Create Online Room for Friends OR Practice with Bots */}
      <div className="space-y-2.5 pt-0.5">
        <ArcadeButton
          variant="red"
          size="lg"
          fullWidth
          icon={<Plus className="h-5 w-5" aria-hidden="true" />}
          onClick={() => onCreateRoom(false)}
        >
          {locale === "vi" ? "TẠO PHÒNG MỜI BẠN BÈ" : "CREATE ONLINE ROOM"}
        </ArcadeButton>

        <ArcadeButton
          variant="orange"
          size="md"
          fullWidth
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
          onClick={() => onCreateRoom(false)}
        >
          {locale === "vi" ? "TẬP CHƠI CÙNG BOT AI" : "PRACTICE WITH AI BOTS"}
        </ArcadeButton>
      </div>

      {/* Step 3: Join Friend's Room by Numeric Code */}
      <form onSubmit={handleJoin} className="space-y-2 border-t border-white/10 pt-3">
        <label htmlFor="join-room-code" className="block text-[11px] font-bold text-[#F5F2E8]/90">
          {locale === "vi" ? "2. Hoặc nhập Mã Phòng (6 chữ số) bạn gửi:" : "2. Or enter 6-digit Room Code:"}
        </label>
        <div className="flex gap-2">
          <input
            id="join-room-code"
            name="roomCode"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            maxLength={10}
            value={joinCode}
            placeholder={locale === "vi" ? "VD: 482915…" : "e.g. 482915…"}
            onChange={(e) => setJoinCode(e.target.value.replace(/[^0-9A-Za-z]/g, "").toUpperCase())}
            className="min-w-0 flex-1 rounded-xl border-2 border-[#33467F] bg-[#0B1126] px-3 py-2 font-mono-num text-base font-bold tracking-widest text-[#FFD600] placeholder:text-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2FF]"
          />
          <ArcadeButton
            type="submit"
            variant="cyan"
            size="md"
            disabled={joinCode.trim().length < 4}
            icon={<LogIn className="h-4 w-4" aria-hidden="true" />}
          >
            {t("joinRoom")}
          </ArcadeButton>
        </div>

        <label className="flex items-center gap-2 pt-0.5 text-xs text-white/75 cursor-pointer">
          <input
            type="checkbox"
            name="joinSpectator"
            checked={spectator}
            onChange={(e) => setSpectator(e.target.checked)}
            className="h-4 w-4 rounded accent-[#00C2FF] cursor-pointer"
          />
          <span>{t("joinAsSpectator")}</span>
        </label>
      </form>
    </aside>
  );
}
