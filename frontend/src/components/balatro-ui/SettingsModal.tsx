import { Compass, Volume2, VolumeX } from "lucide-react";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import { AuroraDialog } from "../aurora/AuroraDialog";

export function SettingsModal() {
  const settingsOpen = useUiPrefs((s) => s.settingsOpen);
  const setSettingsOpen = useUiPrefs((s) => s.setSettingsOpen);
  const soundEnabled = useUiPrefs((s) => s.soundEnabled);
  const setSoundEnabled = useUiPrefs((s) => s.setSoundEnabled);
  const volume = useUiPrefs((s) => s.volume);
  const setVolume = useUiPrefs((s) => s.setVolume);
  const lowMotion = useUiPrefs((s) => s.lowMotion);
  const setLowMotion = useUiPrefs((s) => s.setLowMotion);
  const openTour = useUiPrefs((s) => s.openTour);
  const { locale, setLocale, t } = useI18n();

  if (!settingsOpen) return null;
  const vi = locale === "vi";
  const volPct = Math.round(volume * 100);

  return (
    <AuroraDialog
      title={`⚙️ ${vi ? "Cài Đặt Hệ Thống" : "System Settings"}`}
      onClose={() => setSettingsOpen(false)}
    >
      <div className="space-y-1">
        {/* Bilingual VI / EN Switch */}
        <div className="aurora-row flex-wrap">
          <span className="aurora-row-label">{vi ? "Ngôn ngữ giao diện" : "Interface language"}</span>
          <div className="aurora-tabs !mb-0 !p-1">
            <button
              type="button"
              aria-pressed={vi}
              className="!px-3 !py-1.5 !text-xs"
              onClick={() => setLocale("vi")}
            >
              🇻🇳 Tiếng Việt
            </button>
            <button
              type="button"
              aria-pressed={!vi}
              className="!px-3 !py-1.5 !text-xs"
              onClick={() => setLocale("en")}
            >
              🇬🇧 English
            </button>
          </div>
        </div>

        {/* Sound SFX + Volume */}
        <div className="aurora-row flex-col items-stretch gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="aurora-row-label flex items-center gap-2">
              {soundEnabled ? <Volume2 size={15} className="aurora-mint-text" /> : <VolumeX size={15} />}
              {vi ? "Âm thanh hiệu ứng (SFX)" : "Sound effects (SFX)"}
            </span>
            <button
              type="button"
              className="aurora-pill cursor-pointer"
              data-mint={soundEnabled}
              onClick={() => setSoundEnabled(!soundEnabled)}
            >
              {soundEnabled
                ? (vi ? `Đang bật · ${volPct}%` : `On · ${volPct}%`)
                : (vi ? "Đang tắt" : "Muted")}
            </button>
          </div>
          <label className="flex items-center gap-3 text-xs text-[#B8C7D9]">
            <span className="w-16 shrink-0">{t("volume")}</span>
            <input
              type="range"
              name="master-volume"
              min={0}
              max={100}
              value={volPct}
              disabled={!soundEnabled}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              className="w-full accent-[#88F5CC] cursor-pointer"
            />
            <span className="w-9 text-right font-mono-num">{volPct}%</span>
          </label>
        </div>

        {/* Frosted Glass & Aurora Eco Mode */}
        <div className="aurora-row">
          <div className="space-y-0.5">
            <span className="aurora-row-label block">
              {vi ? "Hiệu ứng kính mờ & Cực quang" : "Frosted Glass & Aurora"}
            </span>
            <span className="block text-xs text-[#B8C7D9]/75">{t("lowMotionHint")}</span>
          </div>
          <button
            type="button"
            className="aurora-pill shrink-0 cursor-pointer"
            data-mint={!lowMotion}
            onClick={() => setLowMotion(!lowMotion)}
          >
            {lowMotion
              ? (vi ? "Eco tiết kiệm pin" : "Eco battery saver")
              : (vi ? "Bật (Cao cấp)" : "High quality")}
          </button>
        </div>

        {/* Replay 4-Step Tour */}
        <div className="aurora-row">
          <span className="aurora-row-label">
            {vi ? "Hướng dẫn lần đầu (Onboarding)" : "First-time Onboarding"}
          </span>
          <button
            type="button"
            className="glass-btn !min-h-9 !px-3 !text-xs"
            onClick={openTour}
          >
            <Compass size={14} />
            {vi ? "Xem lại Tour 4 bước" : "Replay 4-step tour"}
          </button>
        </div>
      </div>

      <button
        type="button"
        className="mint-cta mt-5 w-full"
        onClick={() => setSettingsOpen(false)}
      >
        {vi ? "Lưu cài đặt" : "Save settings"}
      </button>
    </AuroraDialog>
  );
}
