import { CheckCircle2, Minus, Play, Plus, Sparkles } from "lucide-react";
import type { GameManifest, PlayerCountRecommendation } from "../../contracts";
import { useI18n } from "../../i18n/use-i18n";
import { AuroraDialog } from "../aurora/AuroraDialog";

interface HostSettingsPanelProps {
  open: boolean;
  unitLocked?: boolean;
  manifest: GameManifest;
  playerCount: number;
  isHost: boolean;
  canStart?: boolean;
  activeSettings: Record<string, boolean | number | string>;
  recommendation: PlayerCountRecommendation | null;
  onPatchSetting: (patch: Record<string, boolean | number | string>) => void;
  onApplyRecommended: () => void;
  onStartMatch?: () => void;
  onClose: () => void;
}

export function HostSettingsPanel({
  open,
  unitLocked,
  manifest,
  playerCount,
  isHost,
  canStart = false,
  activeSettings,
  recommendation,
  onPatchSetting,
  onApplyRecommended,
  onStartMatch,
  onClose,
}: HostSettingsPanelProps) {
  const { t, pick, locale } = useI18n();
  const vi = locale === "vi";

  if (!open) return null;

  const displayCount = Math.max(manifest.minPlayers, Math.min(manifest.maxPlayers, Math.max(3, playerCount)));
  const isMatchingRec =
    recommendation !== null &&
    Object.entries(recommendation.recommendedSettings).every(([k, v]) => activeSettings[k] === v);

  return (
    <AuroraDialog title={`⚙️ ${t("settingsModalTitle")} — ${pick(manifest.title)}`} wide onClose={onClose}>
      <div className="space-y-4">
        {!isHost ? (
          <p className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#88F5CC]">
            {t("hostOnlyHint")}
          </p>
        ) : null}

        {/* Highlighted Recommended Config Card Auto-Updating by Room Headcount [N] */}
        <div className="host-rec-card space-y-2.5">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F6DC94]/45 bg-[#F6DC94]/16 px-2.5 py-0.5 text-[11px] font-extrabold text-[#F6DC94]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {recommendation ? pick(recommendation.badge) : `${displayCount}P`}
            </span>
            {recommendation ? (
              <p className="text-xs leading-relaxed text-[#F4F8FC]/90">{pick(recommendation.summary)}</p>
            ) : null}
          </div>

          {isHost ? (
            <button
              type="button"
              onClick={onApplyRecommended}
              className={isMatchingRec ? "glass-btn w-full border-[#88F5CC]/55 text-[#88F5CC]" : "glass-btn w-full border-[#F6DC94]/50 text-[#F6DC94]"}
            >
              {isMatchingRec ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
              {isMatchingRec ? t("recommendActive") : t("applyRecommendBtn", { n: displayCount })}
            </button>
          ) : null}
        </div>

        {/* Dynamic Schema Controls */}
        <div className="space-y-2.5">
          {manifest.settingsSchema.map((field) => {
            const val = activeSettings[field.key] ?? field.defaultValue;

            return (
              <div key={field.key} className="host-setting-card space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#F4F8FC]">{pick(field.label)}</p>
                    {pick(field.description) !== pick(field.label) && (
                      <p className="text-xs text-[#B8C7D9]">{pick(field.description)}</p>
                    )}
                  </div>

                  {field.type === "boolean" ? (
                    <button
                      type="button"
                      disabled={!isHost || playerCount < (field.minPlayersToEnable ?? 0)}
                      aria-pressed={Boolean(val)}
                      className="host-chip-btn shrink-0"
                      onClick={() => onPatchSetting({ [field.key]: !val })}
                    >
                      {val ? (vi ? "Đang bật" : "ON") : (vi ? "Đang tắt" : "OFF")}
                    </button>
                  ) : null}

                  {field.type === "number" ? (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        className="glass-btn min-h-0 h-8 w-8 p-0"
                        disabled={!isHost || Number(val) <= (field.min ?? -Infinity)}
                        aria-label={`${vi ? "Giảm" : "Decrease"} ${pick(field.label)}`}
                        onClick={() =>
                          onPatchSetting({
                            [field.key]: Math.max(field.min ?? -Infinity, Number(val) - (field.step ?? 1)),
                          })
                        }
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-[42px] text-center font-mono-num text-sm font-extrabold text-[#88F5CC]">
                        {String(val)}
                      </span>
                      <button
                        type="button"
                        className="glass-btn min-h-0 h-8 w-8 p-0"
                        disabled={!isHost || Number(val) >= (field.max ?? Infinity)}
                        aria-label={`${vi ? "Tăng" : "Increase"} ${pick(field.label)}`}
                        onClick={() =>
                          onPatchSetting({
                            [field.key]: Math.min(field.max ?? Infinity, Number(val) + (field.step ?? 1)),
                          })
                        }
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>

                {field.type === "select" && field.options ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {field.options.map((opt) => {
                      const active = val === opt.value;
                      return (
                        <button
                          key={String(opt.value)}
                          type="button"
                          aria-pressed={active}
                          disabled={!isHost || (field.key === "unit" && unitLocked) || playerCount < (opt.minPlayers ?? 0)}
                          className="host-chip-btn"
                          onClick={() => onPatchSetting({ [field.key]: opt.value })}
                        >
                          {pick(opt.label)}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Action Row: Mint Start Match CTA for Host when waiting */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          {isHost && onStartMatch ? (
            <button
              type="button"
              disabled={!canStart}
              className="mint-cta flex-1 min-h-[44px]"
              onClick={() => {
                onClose();
                onStartMatch();
              }}
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {canStart
                ? (vi ? "Bắt đầu ván ngay" : "Start match now")
                : playerCount < manifest.minPlayers
                  ? t("needMinPlayers", { min: manifest.minPlayers })
                  : (vi ? "Chờ mọi người sẵn sàng" : "Waiting for players to get ready")}
            </button>
          ) : null}
          <button type="button" className="glass-btn" onClick={onClose}>
            {t("close")}
          </button>
        </div>
      </div>
    </AuroraDialog>
  );
}
