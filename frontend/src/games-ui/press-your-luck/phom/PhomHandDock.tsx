import { useEffect, useState } from "react";
import type { LocaleCode } from "../../../contracts";
import { Card, Fan, sound, vars } from "../../kit";
import { playingInfo } from "../../PlayingTable";
import { phomCopy } from "./i18n";
import {
  buildPhomHandEntries,
  type PhomAnalysis,
  type PhomSortMode,
} from "./phom-helpers";

interface PhomHandDockProps {
  hand: string[];
  analysis?: PhomAnalysis;
  eatenCards: string[];
  locale: LocaleCode;
  mine: boolean;
  canDiscard: boolean;
  picked: string | null;
  sortMode: PhomSortMode;
  quiet: boolean;
  onSelectCard: (code: string) => void;
  onToggleSort: () => void;
}

export function PhomHandDock({
  hand,
  analysis,
  eatenCards,
  locale,
  mine,
  canDiscard,
  picked,
  sortMode,
  quiet,
  onSelectCard,
  onToggleSort,
}: PhomHandDockProps) {
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [shakingCard, setShakingCard] = useState<string | null>(null);

  useEffect(() => {
    if (!lockNotice) return;
    const t = window.setTimeout(() => setLockNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [lockNotice]);

  useEffect(() => {
    if (!shakingCard) return;
    const t = window.setTimeout(() => setShakingCard(null), 460);
    return () => window.clearTimeout(t);
  }, [shakingCard]);

  const entries = buildPhomHandEntries(hand, analysis, eatenCards, sortMode);
  const pts = analysis?.deadwoodPoints ?? 0;
  const meldCount = analysis?.melds.length ?? 0;
  const waitCount = analysis?.waitingPairs.length ?? 0;
  const isUReady = Boolean(analysis && pts === 0);

  const selectedEntry = entries.find((e) => e.code === picked);

  function handleCardClick(entry: (typeof entries)[number]) {
    if (entry.isLocked) {
      sound.playClack(0.68);
      setLockNotice(phomCopy.lockToast[locale]);
      setShakingCard(entry.code);
      return;
    }
    if (!mine || !canDiscard) return;
    setLockNotice(null);
    onSelectCard(entry.code);
  }

  return (
    <div className="ph-hand-dock">
      <div className="ph-analysis-bar">
        {analysis ? (
          <div className={"ph-score-badge" + (isUReady ? " u-ready" : meldCount === 0 ? " no-meld" : "")}>
            <strong>
              {isUReady ? phomCopy.uReadyBadge[locale] : phomCopy.deadwoodTotal(pts)[locale]}
            </strong>
            {!isUReady ? (
              <span className="ph-score-meta">
                {meldCount > 0
                  ? `${meldCount} ${phomCopy.meldTag[locale]}`
                  : `⚠ ${phomCopy.noMeldWarn[locale]}`}
                {waitCount > 0 ? ` · ${waitCount} ${phomCopy.waitTag[locale]}` : ""}
              </span>
            ) : null}
          </div>
        ) : null}

        <button
          type="button"
          className="ph-sort-btn"
          onClick={() => {
            sound.playCardLift();
            onToggleSort();
          }}
        >
          ⇅ {sortMode === "group" ? phomCopy.sortRank[locale] : phomCopy.sortGroup[locale]}
        </button>
      </div>

      {lockNotice ? (
        <div className="ph-lock-toast" role="alert">
          {lockNotice}
        </div>
      ) : selectedEntry?.sendTarget && mine && canDiscard ? (
        <div className="ph-send-tip" role="status">
          {phomCopy.sendCardWarning[locale]} ({selectedEntry.sendTarget})
        </div>
      ) : null}

      <Fan count={entries.length}>
        {entries.map((entry) => {
          const ci = playingInfo(entry.code);
          const clickable = entry.isLocked || (mine && canDiscard);
          return (
            <div
              key={entry.code}
              className={
                "ph-card-slot" +
                ` role-${entry.role}` +
                (entry.meldStart ? " meld-start" : "") +
                (entry.meldEnd ? " meld-end" : "") +
                (entry.isLocked ? " is-locked" : "") +
                (entry.isEaten ? " is-eaten" : "") +
                (entry.sendTarget ? " is-sendable" : "") +
                (shakingCard === entry.code && !quiet ? " shake" : "")
              }
              style={vars({ "--meld-idx": entry.meldIndex })}
            >
              {entry.isLocked ? (
                <span className="ph-lock-pin" aria-hidden="true" title={phomCopy.lockToast[locale]}>
                  🔒
                </span>
              ) : null}
              {entry.isEaten ? (
                <span className="ph-eaten-pin" aria-hidden="true" title={phomCopy.eatenTag[locale]}>
                  🍽️
                </span>
              ) : null}
              {entry.sendTarget ? (
                <span className="ph-send-pin" aria-hidden="true" title={entry.sendTarget}>
                  📤 {phomCopy.sendTag[locale]}
                </span>
              ) : null}

              <Card
                info={entry.isLocked ? { ...ci, hint: phomCopy.lockToast[locale] } : ci}
                selected={picked === entry.code}
                foil={isUReady || entry.isEaten}
                disabled={!clickable}
                onClick={clickable ? () => handleCardClick(entry) : undefined}
              />

              {entry.role === "meld" ? (
                <span className="ph-meld-bar" aria-hidden="true">
                  {entry.meldStart ? phomCopy.meldTag[locale] : ""}
                </span>
              ) : entry.role === "wait" ? (
                <span className="ph-wait-dot" aria-hidden="true" title={phomCopy.waitTag[locale]} />
              ) : null}
            </div>
          );
        })}
      </Fan>
    </div>
  );
}
