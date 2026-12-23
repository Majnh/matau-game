import type { SoloCatalog } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { BalatroJokerCard } from "../cards/BalatroJokerCard";
import { DECK_BACK_POS, enhancerSliceStyle } from "../cards/sprites";
import { DECK_INFO, pickText, type SoloLocale } from "../i18n/solo-i18n";
import type { UnlockAlert } from "../store/soloStore";

/** 1:1 `Joker Unlocked!` / `Deck Unlocked!` Popup (Ref 12 top-center) */
export function UnlockAlertModal({
  alert,
  catalog,
  lang,
  onContinue,
}: {
  alert: UnlockAlert | undefined;
  catalog: SoloCatalog | null;
  lang: SoloLocale;
  onContinue: () => void;
}) {
  if (!alert || !catalog) return null;
  const joker =
    alert.kind === "joker"
      ? catalog.jokers.find((j) => j.order === alert.order)
      : undefined;
  const deckMeta =
    alert.kind === "deck" ? DECK_INFO[alert.key] ?? DECK_INFO.red! : undefined;

  return (
    <div className="fixed inset-0 z-85 flex items-center justify-center bg-black/70 p-4">
      <div className="solo-panel flex w-full max-w-xs flex-col items-center p-5 text-center text-white">
        <div className="text-3xl font-bold text-[#009dff]">
          {alert.kind === "joker" ? "Joker" : "Deck"}
        </div>
        <div className="text-2xl font-bold text-[#FE5F55]">{lang === "vi" ? "Đã Mở Khóa!" : "Unlocked!"}</div>

        <div className="my-4">
          {joker ? (
            <BalatroJokerCard joker={joker} lang={lang} size="lg" tooltipPlacement="top" />
          ) : (
            <div
              className="h-[95px] w-[71px] rounded-[5px] shadow-xl"
              style={enhancerSliceStyle(DECK_BACK_POS[alert.key] ?? [0, 0])}
            />
          )}
        </div>

        <div className="solo-tooltip-desc w-full text-sm font-bold">
          {joker
            ? joker.name
            : deckMeta
            ? `${deckMeta.title} — ${pickText(deckMeta.desc, lang)}`
            : alert.key}
        </div>

        <button
          type="button"
          onClick={() => {
            balatroSfx.playWinFanfare();
            onContinue();
          }}
          className="solo-btn solo-btn-orange mt-4 w-full py-2 text-lg"
        >
          {lang === "vi" ? "Tiếp tục" : "Continue"}
        </button>
      </div>
    </div>
  );
}
