import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Layers, ShieldCheck, Sliders, Sparkles, X } from "lucide-react";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";
import { RivetedPanel } from "../balatro-ui/RivetedPanel";

const STEP_META = [
  {
    titleKey: "tour1Title" as const,
    bodyKey: "tour1Body" as const,
    accentHex: "#00C2FF",
    icon: Layers,
    visualColors: ["#2563EB", "#6B0F1A", "#0F4C3A", "#7C2D12"],
  },
  {
    titleKey: "tour2Title" as const,
    bodyKey: "tour2Body" as const,
    accentHex: "#FFD600",
    icon: Sliders,
    visualColors: ["#FFD600", "#FF9900"],
  },
  {
    titleKey: "tour3Title" as const,
    bodyKey: "tour3Body" as const,
    accentHex: "#10B981",
    icon: ShieldCheck,
    visualColors: ["#10B981", "#0284C7"],
  },
  {
    titleKey: "tour4Title" as const,
    bodyKey: "tour4Body" as const,
    accentHex: "#9333EA",
    icon: Sparkles,
    visualColors: ["#9333EA", "#FF4747", "#00C2FF"],
  },
] as const;

/**
 * First-time 4-Step Interactive Onboarding Tour (`matau_onboarded_v1` in localStorage).
 * Includes prominent Skip button right from Step 1; once skipped or finished,
 * persists permanently and never auto-opens again (re-openable via `?` button).
 */
export function OnboardingTour() {
  const tourOpen = useUiPrefs((s) => s.tourOpen);
  const dismissTourPermanently = useUiPrefs((s) => s.dismissTourPermanently);
  const { locale, setLocale, t } = useI18n();
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (tourOpen) setStepIdx(0);
  }, [tourOpen]);

  useEffect(() => {
    if (!tourOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismissTourPermanently();
      if (e.key === "ArrowRight" && stepIdx < 3) setStepIdx((i) => i + 1);
      if (e.key === "ArrowLeft" && stepIdx > 0) setStepIdx((i) => i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tourOpen, stepIdx, dismissTourPermanently]);

  if (!tourOpen) return null;

  const step = STEP_META[stepIdx] ?? STEP_META[0];
  const Icon = step.icon;
  const isLast = stepIdx === STEP_META.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-step-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overscroll-contain backdrop-blur-xs"
    >
      <RivetedPanel accentHex={step.accentHex} className="w-full max-w-lg p-6 space-y-5">
        {/* Top bar: Tour badge + Quick Language Pill + Prominent Skip from Step 1 */}
        <div className="flex items-center justify-between gap-2">
          <span
            className="rounded-lg px-2.5 py-1 font-display text-xs font-bold text-[#081024]"
            style={{ backgroundColor: step.accentHex }}
          >
            {t("tourBadge")} · {stepIdx + 1}/4
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocale(locale === "vi" ? "en" : "vi")}
              className="rounded-lg border border-white/20 bg-white/5 px-2.5 py-1 text-xs font-bold text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] cursor-pointer"
            >
              {locale === "vi" ? "🇻🇳 VI ⇄ EN" : "🇬🇧 EN ⇄ VI"}
            </button>
            <button
              type="button"
              onClick={dismissTourPermanently}
              className="inline-flex items-center gap-1 rounded-lg border border-[#FF4747]/50 bg-[#FF4747]/15 px-3 py-1 font-display text-xs font-bold text-[#FF9E9E] hover:bg-[#FF4747]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              {t("skip")}
            </button>
          </div>
        </div>

        {/* Visual Mini-Stage Illustration */}
        <div
          className="relative flex h-32 items-center justify-center overflow-hidden rounded-xl border-2 border-white/15 p-4 theme-morph"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${step.accentHex}38 0%, #090E21 88%)`,
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-white/30 shadow-lg"
              style={{ backgroundColor: `${step.accentHex}33` }}
            >
              <Icon className="h-8 w-8 text-white" aria-hidden="true" />
            </div>
            <div className="flex gap-1.5">
              {step.visualColors.map((hex) => (
                <div
                  key={hex}
                  className="h-14 w-10 rounded-lg border-2 border-[#F5F2E8]/85 shadow-md flex items-center justify-center font-display text-xs font-bold"
                  style={{ backgroundColor: hex }}
                >
                  ✦
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Step Copy */}
        <div className="space-y-2">
          <h2 id="onboarding-step-title" className="font-display text-xl font-bold text-white text-balance">
            {t(step.titleKey)}
          </h2>
          <p className="text-sm leading-relaxed text-[#F5F2E8]/88">
            {t(step.bodyKey)}
          </p>
        </div>

        {/* Progress Dots + Navigation Controls */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
          <div className="flex items-center gap-1.5">
            {STEP_META.map((s, idx) => (
              <button
                key={s.titleKey}
                type="button"
                aria-label={`Step ${idx + 1}`}
                onClick={() => setStepIdx(idx)}
                className={`h-2.5 rounded-full transition-[width,background-color] duration-200 cursor-pointer ${
                  idx === stepIdx ? "w-7 bg-[#FFD600]" : "w-2.5 bg-white/25 hover:bg-white/45"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            {stepIdx > 0 ? (
              <ArcadeButton
                variant="slate"
                size="sm"
                icon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
                onClick={() => setStepIdx((i) => i - 1)}
              >
                {t("prev")}
              </ArcadeButton>
            ) : null}

            {isLast ? (
              <ArcadeButton variant="gold" size="md" onClick={dismissTourPermanently}>
                {t("startPlaying")}
              </ArcadeButton>
            ) : (
              <ArcadeButton
                variant="cyan"
                size="md"
                icon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
                onClick={() => setStepIdx((i) => i + 1)}
              >
                {t("next")}
              </ArcadeButton>
            )}
          </div>
        </div>
      </RivetedPanel>
    </div>
  );
}
