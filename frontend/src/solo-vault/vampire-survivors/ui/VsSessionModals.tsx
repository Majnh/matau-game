import { VS_CHARACTER_MAP } from "../data/catalog-characters";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import { VsUpgradeModal } from "./VsUpgradeModal";
import type { VsPrefs, VsRunSummary } from "../../../contracts/vampire-survivors";
import { vsAudio } from "../audio/vs-audio";
import { applyLevelUpOption, buildLevelUpChoices } from "../engine/sim-progression";
import type { VsModalState, VsSimState } from "../engine/sim-types";
import { VsChestModal } from "./VsChestModal";
import { VsLevelUpModal } from "./VsLevelUpModal";
import { VsOptionsModal } from "./VsOptionsModal";
import { VsPauseModal } from "./VsPauseModal";
import { VsResultModal } from "./VsResultModal";

export interface VsSessionModalsProps {
  sim: VsSimState;
  modal: VsModalState;
  modalTick: number;
  prefs: VsPrefs;
  optionsOpen: boolean;
  runSummary: VsRunSummary | null;
  saveStatus: "saving" | "saved" | "error";
  saveError: string | null;
  newlyUnlocked: string[];
  onSyncModal: () => void;
  onResumeAfterModal: () => void;
  onTogglePause: () => void;
  onSetOptionsOpen: (open: boolean) => void;
  onUpdatePrefs: (patch: Partial<VsPrefs>) => void;
  onQuitRun: () => void;
  onRetrySave: () => void;
  onExitToMenu: () => void;
}

export function VsSessionModals({
  sim,
  modal,
  modalTick,
  prefs,
  optionsOpen,
  runSummary,
  saveStatus,
  saveError,
  newlyUnlocked,
  onSyncModal,
  onResumeAfterModal,
  onTogglePause,
  onSetOptionsOpen,
  onUpdatePrefs,
  onQuitRun,
  onRetrySave,
  onExitToMenu,
}: VsSessionModalsProps) {
  return (
    <>
      {(modal === "ARCANA" || modal === "LIMIT") && (
        <VsUpgradeModal sim={sim} lang={prefs.language} resume={onResumeAfterModal} sync={onSyncModal} />
      )}
      {modal === "LEVEL_UP" && (
        <VsLevelUpModal
          key={modalTick}
          level={sim.level}
          choices={sim.levelUpChoices}
          rerollsLeft={sim.rerollsLeft}
          skipsLeft={sim.skipsLeft}
          banishesLeft={sim.banishesLeft}
          lang={prefs.language}
          heroSpriteKey={sim.player.spriteKey}
          heroName={VS_CHARACTER_MAP[sim.charKey]?.name ?? sim.charKey}
          stats={sim.stats}
          maxSlots={sim.maxSlots}
          ownedWeapons={sim.weapons.map((w) => ({
            key: w.key, level: w.level, maxLevel: w.evolved ? 1 : VS_WEAPONS[w.key]?.levels.length ?? 8, evolved: w.evolved,
          }))}
          ownedPassives={sim.passives.map((p) => ({
            key: p.key, level: p.level, maxLevel: VS_PASSIVES[p.key]?.maxLevel ?? 5,
          }))}
          onPick={(idx) => {
            const opt = sim.levelUpChoices[idx];
            if (opt) applyLevelUpOption(sim, opt);
            vsAudio.playUiClick();
            onResumeAfterModal();
          }}
          onReroll={() => {
            if (sim.rerollsLeft <= 0) return;
            sim.rerollsLeft--;
            sim.levelUpChoices = buildLevelUpChoices(sim);
            vsAudio.playUiClick();
            onSyncModal();
          }}
          onSkip={() => {
            if (sim.skipsLeft <= 0) return;
            sim.skipsLeft--;
            vsAudio.playUiClick();
            onResumeAfterModal();
          }}
          onBanish={(idx) => {
            const opt = sim.levelUpChoices[idx];
            if (sim.banishesLeft <= 0 || !opt) return;
            sim.banishesLeft--;
            if (opt.kind === "weapon" || opt.kind === "passive") sim.banishedItems.push(opt.key);
            vsAudio.playUiClick();
            onResumeAfterModal();
          }}
        />
      )}

      {modal === "CHEST" && sim.pendingChest && (
        <VsChestModal
          chest={sim.pendingChest}
          lang={prefs.language}
          openerSpriteKey={sim.player.spriteKey}
          openerName={VS_CHARACTER_MAP[sim.charKey]?.name ?? sim.charKey}
          onDone={() => {
            sim.pendingChest = null;
            vsAudio.playUiClick();
            onResumeAfterModal();
          }}
        />
      )}

      {modal === "PAUSE" && !optionsOpen && (
        <VsPauseModal
          sim={sim}
          lang={prefs.language}
          onResume={onTogglePause}
          onOpenOptions={() => onSetOptionsOpen(true)}
          onQuit={onQuitRun}
        />
      )}

      {optionsOpen && <VsOptionsModal prefs={prefs} onUpdate={onUpdatePrefs} onClose={() => onSetOptionsOpen(false)} />}

      {(modal === "GAME_OVER" || modal === "VICTORY") && runSummary && (
        <VsResultModal
          summary={runSummary}
          lang={prefs.language}
          saveStatus={saveStatus}
          saveError={saveError}
          newlyUnlockedChars={newlyUnlocked}
          onRetrySave={onRetrySave}
          onDone={onExitToMenu}
        />
      )}
    </>
  );
}
