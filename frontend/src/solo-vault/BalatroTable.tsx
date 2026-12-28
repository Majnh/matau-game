import { useEffect, useMemo, useState } from "react";
import type { ScoreStepEvent, SoloCommand } from "../contracts/solo";
import { balatroSfx } from "./audio/balatroSfx";
import { BalatroPlayingCard } from "./cards/BalatroPlayingCard";
import { useCardInspect, useCardInspectDismiss } from "./cards/useCardInspect";
import { previewSelectedHand } from "./engine/handPreview";
import { ActionFeedbackToast, useActionFeedbackToast } from "./hud/ActionFeedbackToast";
import { LeftScoreHud } from "./hud/LeftScoreHud";
import { DeckPeekModal } from "./modals/DeckPeekModal";
import { EndRunOverlay } from "./modals/EndRunOverlay";
import { RunInfoModal } from "./modals/RunInfoModal";
import type { TableProps } from "./SoloMenu";
import { useSoloStore } from "./store/soloStore";
import { BlindSelectColumns } from "./table/BlindSelectColumns";
import { BossWarningBanner } from "./table/BossWarningBanner";
import { CashOutReceipt } from "./table/CashOutReceipt";
import { HandBottomDock } from "./table/HandBottomDock";
import { PackOpeningOverlay } from "./table/PackOpeningOverlay";
import { ShopPanel } from "./table/ShopPanel";
import { TopJokerConsumableBar } from "./table/TopJokerConsumableBar";

const BADGE_COLORS: Record<ScoreStepEvent["badgeKind"], string> = {
  chips: "#009dff", mult: "#FE5F55", xmult: "#FE5F55", money: "#d99b1e",
  retrigger: "#ff9a00", level: "#8867a5", shatter: "#38bdf8",
  debuff: "#FE5F55", blocked: "#FE5F55", balance: "#8867a5",
};

export function BalatroTable({
  snapshot,
  catalog,
  lang,
  busy,
  onDispatch,
  onOpenOptions,
  onOpenNewRunModal,
  onOpenNewRunMenu,
}: TableProps & { onOpenNewRunModal: () => void; onOpenNewRunMenu: () => void }) {
  const run = snapshot.run!;
  const speed = useSoloStore((s) => s.prefs.gameSpeed);
  const lastPlayedCards = useSoloStore((s) => s.lastPlayedCards);

  const [chosenIds, setChosenIds] = useState<number[]>([]);
  const [runInfoOpen, setRunInfoOpen] = useState(false);
  const [deckPeekOpen, setDeckPeekOpen] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [preReplayScore, setPreReplayScore] = useState<number | string | undefined>(undefined);
  const [activeStep, setActiveStep] = useState<ScoreStepEvent | undefined>(undefined);
  const [shatteredIds, setShatteredIds] = useState<number[]>([]);
  const { toast, notify } = useActionFeedbackToast();
  useCardInspectDismiss(`${run.phase}-${run.round}-${run.activePack?.packType ?? ""}`);
  useEffect(() => {
    document.documentElement.classList.add("solo-table-locked");
    return () => document.documentElement.classList.remove("solo-table-locked");
  }, []);

  const selectedIds = useMemo(() => {
    const valid = run.hand.filter((c) => chosenIds.includes(c.id)).map((c) => c.id);
    if (run.forcedCardId !== undefined && run.hand.some((c) => c.id === run.forcedCardId) && !valid.includes(run.forcedCardId)) {
      return [run.forcedCardId, ...valid].slice(0, 5);
    }
    return valid;
  }, [chosenIds, run.hand, run.forcedCardId]);
  const selectedCards = useMemo(() => run.hand.filter((c) => selectedIds.includes(c.id)), [run.hand, selectedIds]);
  const flintActive = run.blindSlot === "BOSS" && !run.bossDisabled && run.bossKey === "flint";
  const preview = useMemo(() => previewSelectedHand(selectedCards, run.jokers, run.handLevels, flintActive), [selectedCards, run.jokers, run.handLevels, flintActive]);

  useEffect(() => {
    if (!replaying) return;
    if (!run.lastScoreSteps.length) { setReplaying(false); return; }
    let idx = 0;
    let timer = 0;
    setShatteredIds([]);
    const stepDelay = Math.max(70, Math.min(240, 3800 / run.lastScoreSteps.length) / speed);

    const tick = () => {
      const ev = run.lastScoreSteps[idx];
      if (!ev) {
        timer = window.setTimeout(() => {
          setActiveStep(undefined);
          setPreReplayScore(undefined);
          setReplaying(false);
        }, 320 / speed);
        return;
      }
      setActiveStep(ev);
      if (ev.badgeKind === "shatter" && typeof ev.sourceId === "number") {
        setShatteredIds((prev) => [...prev, ev.sourceId as number]);
      }
      balatroSfx.playScoreStep(idx, ev.badgeKind, speed);
      idx += 1;
      timer = window.setTimeout(tick, stepDelay);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [replaying, run.lastScoreSteps, speed]);

  const sendCommand = async (cmd: SoloCommand) => {
    const prevRun = run;
    const scoreBefore = run.roundScore;
    setReplaying(false);
    setPreReplayScore(undefined);
    setActiveStep(undefined);
    const ok = await onDispatch(cmd);
    if (ok) {
      notify(prevRun, cmd, lang, useSoloStore.getState().snapshot?.run);
      if (cmd.type === "playHand") {
        setPreReplayScore(scoreBefore);
        setReplaying(true);
      }
      if (!["sortHand", "reorderHand", "reorderJokers"].includes(cmd.type)) setChosenIds([]);
    }
    return ok;
  };

  const toggleHandCard = (cardId: number) => {
    if (cardId === run.forcedCardId) return;
    setChosenIds((prev) => {
      const handIds = new Set(run.hand.map((c) => c.id));
      const valid = prev.filter((id) => handIds.has(id));
      const forced = run.forcedCardId !== undefined && handIds.has(run.forcedCardId) ? run.forcedCardId : undefined;
      const cur = forced !== undefined && !valid.includes(forced) ? [forced, ...valid].slice(0, 5) : valid;
      if (cur.includes(cardId)) {
        balatroSfx.playCardSnap(false);
        return cur.filter((id) => id !== cardId);
      }
      if (cur.length < 5) {
        balatroSfx.playCardSnap(true);
        return [...cur, cardId];
      }
      return cur;
    });
  };

  const handStepName = run.lastScoreSteps.find((s) => s.sourceType === "hand")?.sourceId;
  const lastHandLevel = typeof handStepName === "string" ? run.handLevels.find((h) => h.name === handStepName)?.level : undefined;
  const stagePhase = replaying ? "PLAYING_ROUND" : run.phase;

  return (
    <div
      onContextMenu={(e) => {
        if (chosenIds.length || useCardInspect.getState().activeKey) {
          e.preventDefault(); setChosenIds([]); useCardInspect.getState().clear();
        }
      }}
      className="solo-table-shell relative flex min-h-screen flex-col lg:flex-row overflow-x-hidden"
    >
      <ActionFeedbackToast toast={toast} />
      <LeftScoreHud
        run={run}
        catalog={catalog}
        lang={lang}
        preview={stagePhase === "PLAYING_ROUND" && !replaying ? preview : null}
        replaying={replaying}
        displayRoundScore={replaying && preReplayScore !== undefined ? preReplayScore : run.roundScore}
        activeStep={activeStep}
        lastPlayedHandName={typeof handStepName === "string" ? handStepName : undefined}
        lastPlayedHandLevel={lastHandLevel}
        onOpenRunInfo={() => setRunInfoOpen(true)}
        onOpenOptions={onOpenOptions}
        onOpenNewRun={onOpenNewRunModal}
      />

      <main className="solo-main-board relative flex flex-1 flex-col justify-between gap-2.5 lg:gap-3 p-2.5 sm:p-4 pb-4 lg:pb-5">
        <TopJokerConsumableBar
          run={run}
          profile={snapshot.profile}
          lang={lang}
          busy={busy}
          selectedHandIds={selectedIds}
          activeStep={activeStep}
          onDispatch={sendCommand}
        />

        <section data-phase={stagePhase} className="solo-stage-section relative flex flex-1 flex-col justify-center sm:pr-24 lg:pr-28 xl:pr-32">
          {stagePhase === "BLIND_SELECT" && (
            <BlindSelectColumns run={run} catalog={catalog} lang={lang} busy={busy} onDispatch={sendCommand} />
          )}
          {stagePhase === "CASH_OUT" && (
            <CashOutReceipt run={run} catalog={catalog} lang={lang} busy={busy} onDispatch={sendCommand} />
          )}
          {stagePhase === "SHOP" && (
            <ShopPanel run={run} profile={snapshot.profile} lang={lang} busy={busy} onDispatch={sendCommand} />
          )}
          {stagePhase === "PACK_OPEN" && run.activePack && (
            <PackOpeningOverlay
              run={run}
              profile={snapshot.profile}
              lang={lang}
              busy={busy}
              selectedHandIds={selectedIds}
              onToggleHandCard={toggleHandCard}
              onReorderHand={(ids) => void sendCommand({ type: "reorderHand", ids })}
              onDispatch={sendCommand}
            />
          )}

          {stagePhase === "PLAYING_ROUND" && (
            <div className="solo-played-wrap my-auto flex min-h-[74px] sm:min-h-[140px] flex-col items-center justify-center gap-2 sm:gap-3">
              <BossWarningBanner run={run} catalog={catalog} selectedCards={selectedCards} lang={lang} />
              {activeStep && (
                <div className="solo-played-step text-center text-2xl sm:text-3xl font-black tracking-wide text-white drop-shadow-[0_3px_0_rgba(0,0,0,0.85)]">
                  {activeStep.badgeText}
                </div>
              )}
              {replaying && lastPlayedCards.length > 0 && (
                <div className="solo-played-row flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 py-2">
                  {lastPlayedCards.map((c) => {
                    const isHit = activeStep?.sourceType === "card" && activeStep.sourceId === c.id;
                    return (
                      <BalatroPlayingCard
                        key={c.id}
                        card={c}
                        deckKey={run.deckKey}
                        lang={lang}
                        size="lg"
                        scoringHit={isHit}
                        shattered={shatteredIds.includes(c.id)}
                        popBadge={isHit && activeStep ? { text: activeStep.badgeText, color: BADGE_COLORS[activeStep.badgeKind] } : null}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        <HandBottomDock
          run={run}
          lang={lang}
          busy={busy}
          showHand={stagePhase === "PLAYING_ROUND"}
          selectedIds={selectedIds}
          scoringIds={preview?.involvedIds}
          activeStep={activeStep}
          onToggleHandCard={toggleHandCard}
          onClearSelection={() => setChosenIds([])}
          onSendCommand={sendCommand}
          onOpenDeckPeek={() => setDeckPeekOpen(true)}
        />
      </main>

      <RunInfoModal open={runInfoOpen} onClose={() => setRunInfoOpen(false)} run={run} catalog={catalog} lang={lang} />
      <DeckPeekModal open={deckPeekOpen} onClose={() => setDeckPeekOpen(false)} run={run} lang={lang} />

      {(run.phase === "GAME_OVER" || run.phase === "VICTORY") && !replaying && (
        <EndRunOverlay run={run} catalog={catalog} lang={lang} busy={busy} onDispatch={sendCommand} onNewRun={onOpenNewRunModal} onMainMenu={onOpenNewRunMenu} />
      )}
    </div>
  );
}
