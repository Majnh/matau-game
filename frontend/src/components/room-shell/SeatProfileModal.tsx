import { useEffect, useState } from "react";
import { Check, UserCircle2, X } from "lucide-react";
import type { RoomProfile } from "../../contracts";
import { useI18n } from "../../i18n/use-i18n";
import { AVATAR_CATALOG } from "../../themes/master-theme";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";
import { RivetedPanel } from "../balatro-ui/RivetedPanel";

interface SeatProfileModalProps {
  open: boolean;
  current: RoomProfile;
  onSave: (next: RoomProfile) => void;
  onClose: () => void;
}

export function SeatProfileModal({ open, current, onSave, onClose }: SeatProfileModalProps) {
  const { t, pick } = useI18n();
  const [name, setName] = useState(current.displayName);
  const [avatarId, setAvatarId] = useState(current.avatarId);

  useEffect(() => {
    if (open) {
      setName(current.displayName);
      setAvatarId(current.avatarId);
    }
  }, [open, current.displayName, current.avatarId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({ displayName: trimmed, avatarId });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="seat-profile-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overscroll-contain backdrop-blur-xs"
      onClick={onClose}
    >
      <RivetedPanel
        accentHex="#FFD600"
        className="w-full max-w-md p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 id="seat-profile-title" className="font-display text-lg font-bold text-white flex items-center gap-2">
            <UserCircle2 className="h-5 w-5 text-[#FFD600]" aria-hidden="true" />
            {t("editSeatTitle")}
          </h2>
          <button
            type="button"
            aria-label={t("close")}
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="seat-rename-input" className="block text-xs font-bold text-[#FFD600]">
              {t("displayName")}
            </label>
            <input
              id="seat-rename-input"
              name="seatDisplayName"
              type="text"
              autoComplete="off"
              spellCheck={false}
              maxLength={36}
              value={name}
              placeholder={t("namePlaceholder")}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border-2 border-[#3A4D8F] bg-[#0B1023] px-3 py-2 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2FF]"
            />
          </div>

          <div>
            <span className="block text-xs font-bold text-[#F5F2E8]/85 mb-2">{t("pickAvatar")}</span>
            <div className="grid grid-cols-4 gap-2">
              {AVATAR_CATALOG.map((av) => {
                const selected = av.id === avatarId;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    style={{ backgroundColor: `${av.bgHex}33`, borderColor: selected ? "#FFD600" : `${av.ringHex}55` }}
                    className="flex flex-col items-center gap-1 rounded-xl border-2 p-2 text-center hover:bg-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
                  >
                    <span className="text-2xl">{av.emoji}</span>
                    <span className="truncate w-full text-[10px] font-semibold text-white/90">
                      {pick(av.name)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <ArcadeButton
            type="submit"
            variant="gold"
            size="md"
            fullWidth
            disabled={!name.trim()}
            icon={<Check className="h-4 w-4" aria-hidden="true" />}
          >
            {t("saveProfile")}
          </ArcadeButton>
        </form>
      </RivetedPanel>
    </div>
  );
}
