import { BookOpen, LayoutGrid, Lock, Settings, Sparkles, Volume2, VolumeX } from "lucide-react";
import { ENV } from "../../config/env";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";

interface TopHeaderBarProps {
  debugQuad: boolean;
  onToggleDebugQuad: () => void;
  onGoHome: () => void;
}

export function TopHeaderBar({
  debugQuad,
  onToggleDebugQuad,
  onGoHome,
}: TopHeaderBarProps) {
  const { locale, setLocale, t } = useI18n();
  const lowMotion = useUiPrefs((s) => s.lowMotion);
  const setLowMotion = useUiPrefs((s) => s.setLowMotion);
  const soundEnabled = useUiPrefs((s) => s.soundEnabled);
  const setSoundEnabled = useUiPrefs((s) => s.setSoundEnabled);
  const openTour = useUiPrefs((s) => s.openTour);
  const setSettingsOpen = useUiPrefs((s) => s.setSettingsOpen);

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080D1D]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] rounded-lg px-1"
        >
          <span
            translate="no"
            className="font-display text-lg font-bold tracking-wider bg-gradient-to-r from-[#00C2FF] via-[#FFD600] to-[#FF4747] bg-clip-text text-transparent"
          >
            {ENV.BRAND_NAME}
          </span>
          <span className="hidden sm:inline-block rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-white/75">
            {t("onlineReady")}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Show Exit Debug ONLY when developer explicitly opened ?debug=1 in URL */}
          {debugQuad ? (
            <button
              type="button"
              onClick={onToggleDebugQuad}
              className="inline-flex items-center gap-1 rounded-xl border border-[#00C2FF] bg-[#00C2FF]/20 px-2.5 py-1.5 text-xs font-bold text-[#00C2FF] cursor-pointer"
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("exitDebug")}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={openTour}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFD600]/60 bg-[#FFD600]/15 px-3 py-1.5 font-display text-xs font-bold text-[#FFD600] hover:bg-[#FFD600]/28 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{locale === "vi" ? "Cách chơi" : "How to Play"}</span>
          </button>

          <button
            type="button"
            onClick={() => setLocale(locale === "vi" ? "en" : "vi")}
            className="rounded-xl border border-white/20 bg-[#141E3E] px-2.5 py-1.5 font-display text-xs font-bold text-white hover:border-[#00C2FF] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
          >
            {locale === "vi" ? "🇻🇳 VI" : "🇬🇧 EN"}
          </button>

          <button
            type="button"
            aria-label={t("soundSfx")}
            title={t("soundSfx")}
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="rounded-xl border border-white/20 bg-[#141E3E] p-1.5 text-white hover:border-[#FFD600] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-[#FFD600]" /> : <VolumeX className="h-4 w-4 text-white/50" />}
          </button>

          <button
            type="button"
            aria-label={t("lowMotion")}
            title={t("lowMotion")}
            onClick={() => setLowMotion(!lowMotion)}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] ${
              lowMotion
                ? "border-[#FF9900] bg-[#FF9900]/20 text-[#FFD080]"
                : "border-white/20 bg-[#141E3E] text-white/85 hover:border-white/40"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">{lowMotion ? "Eco" : "3D"}</span>
          </button>

          <button
            type="button"
            aria-label={t("settings")}
            title={t("settings")}
            onClick={() => setSettingsOpen(true)}
            className="rounded-xl border border-white/20 bg-[#141E3E] p-1.5 text-white hover:border-[#00C2FF] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>

          {ENV.SOLO_ENABLED && (
            <a
              href="/solo"
              aria-label={locale === "vi" ? "Game cao cấp" : "Premium games"}
              title={locale === "vi" ? "Game cao cấp" : "Premium games"}
              className="rounded-xl border border-white/12 bg-[#101832]/80 p-1.5 text-white/55 hover:border-[#FFD600]/60 hover:text-[#FFD600] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
