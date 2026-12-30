import { limitAvailable } from "./engine/upgrades";
import { useCallback, useEffect, useRef, useState } from "react";
import type { VsPrefs, VsProfile, VsRunSummary, VsStageModifiers } from "../../contracts/vampire-survivors";
import { vsAudio } from "./audio/vs-audio";
import { VsInputController } from "./engine/input";
import { createSoloSim, stepSoloSim, toHudSnapshot, toRenderState } from "./engine/sim-core";
import { buildLevelUpChoices, buildRunSummary } from "./engine/sim-progression";
import type { VsModalState, VsSimState } from "./engine/sim-types";
import { FIXED_DT } from "./engine/step";
import { loadVsAtlas, type VsSpriteAtlas } from "./render/atlas";
import { VsCanvasRenderer } from "./render/canvas-renderer";
import type { VsStageKey } from "./render/types";
import { useVsHudSnapshot, VsHud } from "./ui/VsHud";
import { VsSessionModals } from "./ui/VsSessionModals";
import { VsVirtualJoystick } from "./ui/VsVirtualJoystick";

export interface VsGameSessionProps {
  profile: VsProfile;
  charKey: string;
  stageKey: VsStageKey;
  modifiers: VsStageModifiers;
  prefs: VsPrefs;
  onUpdatePrefs: (patch: Partial<VsPrefs>) => void;
  onSubmitRun: (summary: VsRunSummary) => Promise<{ newlyUnlockedChars: string[] }>;
  onExitToMenu: () => void;
}

export function VsGameSession({
  profile,
  charKey,
  stageKey,
  modifiers,
  prefs,
  onUpdatePrefs,
  onSubmitRun,
  onExitToMenu,
}: VsGameSessionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<VsCanvasRenderer | null>(null);
  const inputRef = useRef<VsInputController | null>(null);
  const atlasRef = useRef<VsSpriteAtlas | null>(null);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  const simRef = useRef<VsSimState | null>(null);
  if (!simRef.current) {
    const seedArr = new Uint32Array(1);
    crypto.getRandomValues(seedArr);
    const renderer = new VsCanvasRenderer();
    rendererRef.current = renderer;
    simRef.current = createSoloSim(profile, charKey, stageKey, modifiers, seedArr[0] || 1337, {
      onGem: () => vsAudio.playGemPickup(),
      onCoin: () => vsAudio.playCoinPickup(),
      onHit: (crit) => vsAudio.playHitTick(crit),
      onHurt: () => vsAudio.playPlayerHurt(),
      onTorch: () => vsAudio.playTorchBreak(),
      onLevelUp: () => vsAudio.playLevelUp(),
      onChest: (tier) => vsAudio.playChestFanfare(tier),
      onRevival: () => vsAudio.playRevival(),
      onRosary: () => vsAudio.playRosary(),
      onOrologion: () => vsAudio.playOrologion(),
      onTrauma: (amt) => renderer.addTrauma(amt),
    });
  }

  const [modal, setModal] = useState<VsModalState>(simRef.current.modal);
  const [modalTick, setModalTick] = useState(0);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [runSummary, setRunSummary] = useState<VsRunSummary | null>(null);
  const [saveStatus, setSaveStatus] = useState<"saving" | "saved" | "error">("saving");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [newlyUnlocked, setNewlyUnlocked] = useState<string[]>([]);
  const submittedRef = useRef(false);

  const syncModal = useCallback(() => {
    setModal(simRef.current?.modal ?? "NONE");
    setModalTick((n) => n + 1);
  }, []);

  const triggerSave = useCallback(
    async (summary: VsRunSummary) => {
      setSaveStatus("saving");
      setSaveError(null);
      try {
        const res = await onSubmitRun(summary);
        setNewlyUnlocked(res.newlyUnlockedChars);
        setSaveStatus("saved");
      } catch (err) {
        setSaveStatus("error");
        setSaveError(err instanceof Error ? err.message : "Sync error");
      }
    },
    [onSubmitRun],
  );

  const finishRun = useCallback(
    (victory: boolean) => {
      const sim = simRef.current;
      if (!sim || submittedRef.current) return;
      submittedRef.current = true;
      sim.modal = victory ? "VICTORY" : "GAME_OVER";
      const summary = buildRunSummary(sim, victory);
      setRunSummary(summary);
      setModal(sim.modal);
      void triggerSave(summary);
    },
    [triggerSave],
  );

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (sim.modal === "NONE") {
      sim.modal = "PAUSE";
      inputRef.current?.clearAll();
      syncModal();
    } else if (sim.modal === "PAUSE") {
      setOptionsOpen(false);
      sim.modal = "NONE";
      syncModal();
    }
  }, [syncModal]);

  useEffect(() => {
    let alive = true;
    void loadVsAtlas().then((atlas) => { if (alive) atlasRef.current = atlas; }).catch(() => {});
    vsAudio.resetStreaks();
    vsAudio.mountBgm();

    const input = new VsInputController({ onPauseToggle: togglePause });
    inputRef.current = input;
    input.attach(canvasRef.current);

    let rafId = 0;
    let lastTs = performance.now();
    let acc = 0;
    const moveVec = { dx: 0, dy: 0 };

    const loop = (now: number) => {
      const dtReal = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      const sim = simRef.current!;
      const canvas = canvasRef.current;

      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = window.innerWidth;
        const h = window.innerHeight;
        const zoom = w >= 1600 ? 1.9 : w >= 1024 ? 1.78 : 1.12;
        const vw = w / zoom;
        const vh = h / zoom;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        sim.viewW = vw;
        sim.viewH = vh;

        if (sim.modal === "NONE") {
          acc += dtReal;
          input.getMoveVector(moveVec);
          while (acc >= FIXED_DT && sim.modal === "NONE") {
            stepSoloSim(sim, moveVec, FIXED_DT);
            acc -= FIXED_DT;
          }
          if (sim.modal !== "NONE") {
            input.clearAll();
            if (sim.modal === "GAME_OVER" || sim.modal === "VICTORY") finishRun(sim.modal === "VICTORY");
            else syncModal();
          }
        } else {
          acc = 0;
        }

        const ctx = canvas.getContext("2d");
        if (ctx && rendererRef.current) {
          ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
          rendererRef.current.render(ctx, atlasRef.current, toRenderState(sim), vw, vh, dtReal, {
            showDamageNumbers: prefsRef.current.damageNumbers,
            screenShake: prefsRef.current.screenShake,
          });
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      input.detach();
    };
  }, [finishRun, syncModal, togglePause]);

  const hudSnap = useVsHudSnapshot(() => toHudSnapshot(simRef.current!), true, 10);
  const sim = simRef.current!;

  const resumeAfterModal = () => {
    if (sim.pendingLevelUps > 0) {
      sim.pendingLevelUps--;
      sim.levelUpChoices = buildLevelUpChoices(sim);
      sim.modal = limitAvailable(sim)?"LIMIT":"LEVEL_UP";
      vsAudio.playLevelUp();
    } else {
      sim.modal = "NONE";
    }
    syncModal();
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: "#090b12" }}>
      <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />
      <VsHud snapshot={hudSnap} lang={prefs.language} onPause={modal === "NONE" ? togglePause : undefined} />
      <VsVirtualJoystick
        enabled={modal === "NONE"}
        showVisual={prefs.showJoystick}
        onChange={(dx, dy, active) => inputRef.current?.setTouchVector(dx, dy, active)}
      />
      <VsSessionModals
        sim={sim}
        modal={modal}
        modalTick={modalTick}
        prefs={prefs}
        optionsOpen={optionsOpen}
        runSummary={runSummary}
        saveStatus={saveStatus}
        saveError={saveError}
        newlyUnlocked={newlyUnlocked}
        onSyncModal={syncModal}
        onResumeAfterModal={resumeAfterModal}
        onTogglePause={togglePause}
        onSetOptionsOpen={setOptionsOpen}
        onUpdatePrefs={onUpdatePrefs}
        onQuitRun={() => finishRun(sim.runTime >= 1800)}
        onRetrySave={() => { if (runSummary) void triggerSave(runSummary); }}
        onExitToMenu={onExitToMenu}
      />
    </div>
  );
}
