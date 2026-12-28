import type { LocaleCode } from "../../../contracts";
import { sound } from "../../kit";
import { samCopy } from "./i18n";
import type { QuickChip, SamSortMode, SelectionStatus } from "./sam-helpers";

interface SmartComboBarProps {
  locale: LocaleCode;
  mine: boolean;
  isCalling: boolean;
  status: SelectionStatus;
  chips: QuickChip[];
  picked: string[];
  sortMode: SamSortMode;
  boardHasCards: boolean;
  nextSeatWarning: boolean;
  onSelectCards: (cards: string[]) => void;
  onClear: () => void;
  onToggleSort: () => void;
}

function sameCards(a: string[], b: string[]) {
  return a.length === b.length && a.every((c) => b.includes(c));
}

export function SmartComboBar({
  locale,
  mine,
  isCalling,
  status,
  chips,
  picked,
  sortMode,
  boardHasCards,
  nextSeatWarning,
  onSelectCards,
  onClear,
  onToggleSort,
}: SmartComboBarProps) {
  return (
    <div className="sl-smart-dock">
      {nextSeatWarning && !isCalling ? (
        <div className="sl-bao1-banner" role="alert">
          {samCopy.bao1Warning[locale]}
        </div>
      ) : null}

      <div className="sl-smart-row">
        {!isCalling ? (
          <div className={`sl-combo-pill tone-${mine ? status.tone : "idle"}`} aria-live="polite">
            {mine ? status.text : samCopy.leadNewTrick[locale]}
          </div>
        ) : null}

        <div className="sl-dock-tools">
          {picked.length > 0 && mine ? (
            <button
              type="button"
              className="sl-tool-btn clear"
              onClick={() => {
                sound.playClack(0.9);
                onClear();
              }}
            >
              ✕ {samCopy.clearPick[locale]}
            </button>
          ) : null}
          <button
            type="button"
            className="sl-tool-btn sort"
            onClick={() => {
              sound.playCardLift();
              onToggleSort();
            }}
          >
            ⇅ {sortMode === "rank" ? samCopy.sortCombo[locale] : samCopy.sortRank[locale]}
          </button>
        </div>
      </div>

      {mine && !isCalling && chips.length > 0 ? (
        <div className="sl-chips-strip" role="group" aria-label={samCopy.quickBeatLabel[locale]}>
          <span className="sl-chips-head">
            {boardHasCards ? samCopy.quickBeatLabel[locale] : samCopy.quickLeadLabel[locale]}
          </span>
          {chips.map((chip) => {
            const active = sameCards(picked, chip.cards);
            return (
              <button
                key={chip.key}
                type="button"
                className={
                  "sl-chip" +
                  (chip.isCutTwo ? " cut-two" : "") +
                  (active ? " active" : "")
                }
                onClick={() => {
                  sound.playCardLift();
                  onSelectCards(chip.cards);
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
