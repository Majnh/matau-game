import { useEffect } from "react";
import { Compass, Globe, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import { ArcadeButton } from "./ArcadeButton";
import { RivetedPanel } from "./RivetedPanel";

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

  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSettingsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settingsOpen, setSettingsOpen]);

  if (!settingsOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overscroll-contain backdrop-blur-xs"
      onClick={() => setSettingsOpen(false)}
    >
      <RivetedPanel
        accentHex="#00C2FF"
        className="w-full max-w-md p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 id="settings-modal-title" className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Globe className="h-5 w-5 text-[#00C2FF]" aria-hidden="true" />
            {t("settings")}
          </h2>
          <button
            type="button"
            aria-label={t("close")}
            onClick={() => setSettingsOpen(false)}
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Instant VI / EN Bilingual Switch */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[#F5F2E8]/80">{t("language")}</span>
          <div className="grid grid-cols-2 gap-3">
            <ArcadeButton
              variant={locale === "vi" ? "cyan" : "slate"}
              size="md"
              onClick={() => setLocale("vi")}
            >
              🇻🇳 Tiếng Việt
            </ArcadeButton>
            <ArcadeButton
              variant={locale === "en" ? "cyan" : "slate"}
              size="md"
              onClick={() => setLocale("en")}
            >
              🇬🇧 English
            </ArcadeButton>
          </div>
        </div>

        {/* Sound SFX & Volume */}
        <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#0B1022]/80 p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold">
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#FFD600]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-white/50" aria-hidden="true" />
              )}
              {t("soundSfx")}
            </span>
            <ArcadeButton
              size="sm"
              variant={soundEnabled ? "emerald" : "slate"}
              onClick={() => setSoundEnabled(!soundEnabled)}
            >
              {soundEnabled ? "ON" : "OFF"}
            </ArcadeButton>
          </div>
          <label className="flex items-center gap-3 text-xs text-white/75">
            <span className="w-20 shrink-0">{t("volume")}</span>
            <input
              type="range"
              name="master-volume"
              min={0}
              max={100}
              value={Math.round(volume * 100)}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              className="w-full accent-[#00C2FF] cursor-pointer"
            />
            <span className="w-9 text-right font-mono-num">{Math.round(volume * 100)}%</span>
          </label>
        </div>

        {/* Low Motion / Battery Saver for Low-End Devices */}
        <label className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-[#0B1022]/80 p-3.5 cursor-pointer">
          <div className="space-y-0.5">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
              <Sparkles className="h-4 w-4 text-[#FF9900]" aria-hidden="true" />
              {t("lowMotion")}
            </span>
            <p className="text-xs text-white/65">{t("lowMotionHint")}</p>
          </div>
          <input
            type="checkbox"
            name="low-motion"
            checked={lowMotion}
            onChange={(e) => setLowMotion(e.target.checked)}
            className="mt-1 h-5 w-5 rounded accent-[#FF9900] cursor-pointer"
          />
        </label>

        {/* Re-open 4-Step Tour */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <ArcadeButton
            variant="purple"
            size="md"
            icon={<Compass className="h-4 w-4" aria-hidden="true" />}
            onClick={openTour}
            fullWidth
          >
            {t("replayTour")}
          </ArcadeButton>
        </div>
      </RivetedPanel>
    </div>
  );
}
