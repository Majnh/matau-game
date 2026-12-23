import { useEffect } from "react";
import { CheckCircle2, Minus, Plus, Sliders, Sparkles, X } from "lucide-react";
import type { GameManifest, PlayerCountRecommendation } from "../../contracts";
import { useI18n } from "../../i18n/use-i18n";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";
import { RivetedPanel } from "../balatro-ui/RivetedPanel";

interface HostSettingsPanelProps {
  open: boolean;
  unitLocked?: boolean;
  manifest: GameManifest;
  playerCount: number;
  isHost: boolean;
  activeSettings: Record<string, boolean | number | string>;
  recommendation: PlayerCountRecommendation | null;
  onPatchSetting: (patch: Record<string, boolean | number | string>) => void;
  onApplyRecommended: () => void;
  onClose: () => void;
}

export function HostSettingsPanel({
  open, unitLocked,
  manifest,
  playerCount,
  isHost,
  activeSettings,
  recommendation,
  onPatchSetting,
  onApplyRecommended,
  onClose,
}: HostSettingsPanelProps) {
  const { t, pick } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const displayCount = Math.max(manifest.minPlayers, Math.min(manifest.maxPlayers, Math.max(3, playerCount)));
  const isMatchingRec =
    recommendation !== null &&
    Object.entries(recommendation.recommendedSettings).every(
      ([k, v]) => activeSettings[k] === v
    );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="host-settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overscroll-contain backdrop-blur-xs"
      onClick={onClose}
    >
      <RivetedPanel
        accentHex={manifest.theme.accentGlowHex}
        className="mt-arrive w-full max-w-lg max-h-[88vh] overflow-y-auto p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 id="host-settings-title" className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Sliders className="h-5 w-5 text-[#FFD600]" aria-hidden="true" />
              {t("settingsModalTitle")} — {pick(manifest.title)}
            </h2>
            {!isHost ? <p className="mt-0.5 text-xs text-[#00C2FF]">{t("hostOnlyHint")}</p> : null}
          </div>
          <button
            type="button"
            aria-label={t("close")}
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Highlighted Recommended Config Card Auto-Updating by Room Headcount [N] */}
        <div
          className="rounded-xl border-2 p-3.5 space-y-2.5 theme-morph"
          style={{
            borderColor: manifest.theme.accentGlowHex,
            background: `linear-gradient(135deg, ${manifest.theme.tablePrimaryHex}AA 0%, #0D142B 100%)`,
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FFD600] px-2 py-0.5 font-display text-[11px] font-bold text-[#1A1200]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {recommendation ? pick(recommendation.badge) : `${displayCount}P`}
              </span>
              {recommendation ? (
                <p className="mt-1 text-xs text-[#F5F2E8]/90">{pick(recommendation.summary)}</p>
              ) : null}
            </div>
          </div>

          {isHost ? (
            <ArcadeButton
              variant={isMatchingRec ? "emerald" : "gold"}
              size="md"
              fullWidth
              icon={
                isMatchingRec ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )
              }
              onClick={onApplyRecommended}
            >
              {isMatchingRec
                ? t("recommendActive")
                : t("applyRecommendBtn", { n: displayCount })}
            </ArcadeButton>
          ) : null}
        </div>

        {/* Dynamic Schema Controls */}
        <div className="space-y-3">
          {manifest.settingsSchema.map((field) => {
            const val = activeSettings[field.key] ?? field.defaultValue;

            return (
              <div
                key={field.key}
                className="rounded-xl border border-white/12 bg-[#0B1024]/90 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-bold text-white">{pick(field.label)}</p>
                    <p className="text-xs text-white/65">{pick(field.description)}</p>
                  </div>

                  {field.type === "boolean" ? (
                    <ArcadeButton
                      size="sm"
                      disabled={!isHost || playerCount < (field.minPlayersToEnable ?? 0)}
                      variant={val ? "emerald" : "slate"}
                      onClick={() => onPatchSetting({ [field.key]: !val })}
                    >
                      {val ? "ON" : "OFF"}
                    </ArcadeButton>
                  ) : null}

                  {field.type === "number" ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <ArcadeButton
                        size="sm"
                        variant="slate"
                        disabled={!isHost || Number(val) <= (field.min ?? -Infinity)}
                        aria-label={`Decrease ${pick(field.label)}`}
                        onClick={() =>
                          onPatchSetting({
                            [field.key]: Math.max(
                              field.min ?? -Infinity,
                              Number(val) - (field.step ?? 1)
                            ),
                          })
                        }
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </ArcadeButton>
                      <span className="min-w-[40px] text-center font-mono-num text-sm font-bold text-[#FFD600]">
                        {String(val)}
                      </span>
                      <ArcadeButton
                        size="sm"
                        variant="slate"
                        disabled={!isHost || Number(val) >= (field.max ?? Infinity)}
                        aria-label={`Increase ${pick(field.label)}`}
                        onClick={() =>
                          onPatchSetting({
                            [field.key]: Math.min(
                              field.max ?? Infinity,
                              Number(val) + (field.step ?? 1)
                            ),
                          })
                        }
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </ArcadeButton>
                    </div>
                  ) : null}
                </div>

                {field.type === "select" && field.options ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {field.options.map((opt) => {
                      const active = val === opt.value;
                      return (
                        <ArcadeButton
                          key={String(opt.value)}
                          size="sm"
                          disabled={!isHost || (field.key==="unit" && unitLocked) || playerCount < (opt.minPlayers ?? 0)}
                          variant={active ? "cyan" : "slate"}
                          onClick={() => onPatchSetting({ [field.key]: opt.value })}
                        >
                          {pick(opt.label)}
                        </ArcadeButton>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </RivetedPanel>
    </div>
  );
}
