import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import type { RoomProfile } from "../../contracts";
import { useI18n } from "../../i18n/use-i18n";
import { AVATAR_CATALOG } from "../../themes/master-theme";
import { AuroraDialog } from "../aurora/AuroraDialog";

interface SeatProfileModalProps {
  open: boolean;
  current: RoomProfile;
  onSave: (next: RoomProfile) => void;
  onClose: () => void;
}

export function SeatProfileModal({ open, current, onSave, onClose }: SeatProfileModalProps) {
  const { locale, t, pick } = useI18n();
  const [name, setName] = useState(current.displayName);
  const [avatarId, setAvatarId] = useState(current.avatarId);
  const vi = locale === "vi";

  useEffect(() => {
    if (open) {
      setName(current.displayName);
      setAvatarId(current.avatarId);
    }
  }, [open, current.displayName, current.avatarId]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({ displayName: trimmed, avatarId });
    onClose();
  };

  return (
    <AuroraDialog
      title={`🎭 ${vi ? "Hồ Sơ Bàn Chơi" : "Table Profile"}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#B8C7D9]">
            {vi ? "Chọn Avatar & Tên hiển thị:" : "Choose Avatar & Display Name:"}
          </span>
          <div className="aurora-avatar-grid">
            {AVATAR_CATALOG.map((av) => {
              const selected = av.id === avatarId;
              return (
                <button
                  key={av.id}
                  type="button"
                  aria-pressed={selected}
                  className="aurora-avatar-btn"
                  onClick={() => setAvatarId(av.id)}
                >
                  <span className="text-2xl leading-none">{av.emoji}</span>
                  <span className="w-full truncate text-center text-[10.5px] font-semibold text-[#F4F8FC]/90">
                    {pick(av.name)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="seat-rename-input" className="block text-xs font-semibold text-[#B8C7D9]">
            {vi ? "Tên hiển thị trên bàn" : "Table display name"}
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
            className="mt-1.5 w-full"
          />
        </div>

        <button type="submit" className="mint-cta w-full" disabled={!name.trim()}>
          <Check size={16} />
          {t("saveProfile")}
        </button>
      </form>
    </AuroraDialog>
  );
}
