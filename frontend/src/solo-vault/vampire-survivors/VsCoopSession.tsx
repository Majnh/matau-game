import { useCallback, useEffect, useRef, useState } from "react";
import type {
  VsCoopCameraMode, VsCoopLobbyState, VsCoopServerPacket, VsPrefs, VsProfile, VsRunSummary, VsStageModifiers,
} from "../../contracts/vampire-survivors";
import type { SoloSession } from "../api/soloClient";
import { vsAudio } from "./audio/vs-audio";
import { CoopClient, roomCode } from "./coop/coop-client";
import { buildGuestSummary, makeCoopAudioEvents, readCoopView } from "./coop/coop-view";
import { computeHeroStats, VS_CHARACTERS } from "./data/catalog-characters";
import { VsInputController } from "./engine/input";
import type { PickAction } from "./engine/picker";
import { buildRunSummary } from "./engine/sim-progression";
import { loadVsAtlas, type VsSpriteAtlas } from "./render/atlas";
import { VsCanvasRenderer } from "./render/canvas-renderer";
import { VsCoopHud, type VsCoopHudSnapshot } from "./ui/VsCoopHud";
import { VsCoopLobby } from "./ui/VsCoopLobby";
import { VsCoopOverlays, type VsCoopOverlayView } from "./ui/VsCoopOverlays";
import { VsOptionsModal } from "./ui/VsOptionsModal";
import { VsResultModal } from "./ui/VsResultModal";
import { VsVirtualJoystick } from "./ui/VsVirtualJoystick";
import { VS_COPY } from "./ui/vs-i18n";

export interface VsCoopSessionProps {
  session: SoloSession;
  profile: VsProfile;
  prefs: VsPrefs;
  initialCode?: string | null;
  onUpdatePrefs: (patch: Partial<VsPrefs>) => void;
  onSubmitRun: (summary: VsRunSummary) => Promise<{ newlyUnlockedChars: string[] }>;
  onExitToMenu: () => void;
}

export function VsCoopSession(props: VsCoopSessionProps) {
  const { session, profile, prefs, initialCode, onUpdatePrefs, onSubmitRun, onExitToMenu } = props;
  const clientRef = useRef<CoopClient | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<VsCanvasRenderer | null>(null);
  const inputRef = useRef<VsInputController | null>(null);
  const atlasRef = useRef<VsSpriteAtlas | null>(null);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const submittedRef = useRef(false);
  const autoPickedRef = useRef(false);

  const [lobby, setLobby] = useState<VsCoopLobbyState | null>(null);
  const [selfSlot, setSelfSlot] = useState(-1);
  const [connecting, setConnecting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [live, setLive] = useState<{ hud: VsCoopHudSnapshot; overlay: VsCoopOverlayView } | null>(null);
  const [guestQuota, setGuestQuota] = useState({ reroll: 0, skip: 0, banish: 0 });
  const [runSummary, setRunSummary] = useState<VsRunSummary | null>(null);
  const [saveStatus, setSaveStatus] = useState<"saving" | "saved" | "error">("saving");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [newlyUnlocked, setNewlyUnlocked] = useState<string[]>([]);

  const triggerSave = useCallback(async (summary: VsRunSummary) => {
    setSaveStatus("saving");
    setSaveError(null);
    try {
      const res = await onSubmitRun(summary);
      setNewlyUnlocked(res.newlyUnlockedChars);
      setSaveStatus("saved");
    } catch (e) {
      setSaveStatus("error");
      setSaveError(e instanceof Error ? e.message : "Sync error");
    }
  }, [onSubmitRun]);

  const disconnect = useCallback(() => {
    clientRef.current?.close();
    clientRef.current = null;
    vsAudio.stopBgm();
    setLobby(null);
    setSelfSlot(-1);
    setLive(null);
    setConnecting(false);
    autoPickedRef.current = false;
  }, []);

  const connectRoom = useCallback((code: string) => {
    disconnect();
    setErr(null);
    setConnecting(true);
    submittedRef.current = false;
    const renderer = (rendererRef.current = new VsCanvasRenderer());
    const client = new CoopClient(
      session,
      code.toUpperCase(),
      profile,
      (pkt: VsCoopServerPacket) => {
        if (pkt.type === "lobby") {
          setConnecting(false); setErr(null); setLobby(pkt.state); setSelfSlot(pkt.selfSlot);
          const me = pkt.state.members.find((m) => m.slot === pkt.selfSlot);
          if (pkt.state.phase === "LOBBY" && me && !me.charKey && !autoPickedRef.current) {
            autoPickedRef.current = true;
            const taken = new Set(pkt.state.members.map((m) => m.charKey));
            const firstFree = VS_CHARACTERS.find((c) => (profile.unlockAll || profile.purchasedChars.includes(c.key)) && !taken.has(c.key));
            if (firstFree) client.send({ type: "lobby_update", charKey: firstFree.key });
          }
          if (pkt.state.phase === "PLAYING" && me) {
            const st = computeHeroStats(me.charKey || "antonio", 1, profile.powerUps, []);
            setGuestQuota({ reroll: st.reroll, skip: st.skip, banish: st.banish });
          }
        } else if (pkt.type === "promote_host") {
          setBanner(VS_COPY[prefsRef.current.language].coopHostMigrated);
          window.setTimeout(() => setBanner(null), 3200);
        } else if (pkt.type === "error") {
          setConnecting(false); setErr(pkt.message);
        }
      },
      makeCoopAudioEvents(renderer),
    );
    clientRef.current = client;
    client.connect();
  }, [disconnect, profile, session]);

  useEffect(() => {
    if (initialCode && /^[A-Z0-9]{6}$/i.test(initialCode)) connectRoom(initialCode);
    return () => { clientRef.current?.close(); vsAudio.stopBgm(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playing = lobby?.phase === "PLAYING" || lobby?.phase === "ENDED";
  useEffect(() => {
    if (!playing || !clientRef.current) return;
    let alive = true;
    void loadVsAtlas().then((a) => { if (alive) atlasRef.current = a; }).catch(() => {});
    vsAudio.resetStreaks();
    vsAudio.mountBgm();

    const input = new VsInputController();
    inputRef.current = input;
    input.attach(canvasRef.current);

    let rafId = 0;
    let lastTs = performance.now();
    const moveVec = { dx: 0, dy: 0 };

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      const client = clientRef.current, canvas = canvasRef.current;
      if (client && canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1), w = window.innerWidth, h = window.innerHeight;
        const zoom = w >= 1600 ? 1.82 : w >= 1024 ? 1.7 : 1.1, vw = w / zoom, vh = h / zoom;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
        }
        if (client.host) { client.host.state.viewW = Math.max(360, vw); client.host.state.viewH = Math.max(320, vh); }
        input.getMoveVector(moveVec);
        const renderState = client.frame(dt, moveVec, vw, vh);
        const ctx = canvas.getContext("2d");
        if (ctx && renderState && rendererRef.current) {
          ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
          rendererRef.current.render(ctx, atlasRef.current, renderState, vw, vh, dt, {
            showDamageNumbers: prefsRef.current.damageNumbers, screenShake: prefsRef.current.screenShake,
          });
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    const pollId = window.setInterval(() => {
      const c = clientRef.current;
      if (!c) return;
      const snap = readCoopView(c);
      if (!snap) return;
      setLive(snap);
      if (!submittedRef.current && (snap.overlay.modal === "VICTORY" || snap.overlay.modal === "GAME_OVER")) {
        submittedRef.current = true;
        const summary = c.host
          ? (() => {
              c.host.state.player = c.host.state.players[c.slot] ?? c.host.state.players[0]!;
              return buildRunSummary(c.host.state, snap.overlay.modal === "VICTORY");
            })()
          : buildGuestSummary(c.lobby!, c.slot, c.guest!.latest);
        setRunSummary(summary);
        void triggerSave(summary);
      }
    }, 100);

    return () => { alive = false; cancelAnimationFrame(rafId); window.clearInterval(pollId); input.detach(); };
  }, [playing, triggerSave]);

  if (!playing) {
    return (
      <VsCoopLobby
        profile={profile} lang={prefs.language} lobby={lobby} selfSlot={selfSlot} connecting={connecting} error={err}
        onCreateRoom={() => { vsAudio.playUiClick(); connectRoom(roomCode()); }}
        onJoinRoom={(c) => { vsAudio.playUiClick(); connectRoom(c); }}
        onSelectHero={(charKey) => { vsAudio.playUiClick(); clientRef.current?.send({ type: "lobby_update", charKey }); }}
        onToggleReady={(ready) => { vsAudio.playUiClick(); clientRef.current?.send({ type: "lobby_update", ready }); }}
        onChangeStage={(stageKey) => clientRef.current?.send({ type: "lobby_update", stageKey })}
        onToggleModifier={(k: keyof VsStageModifiers, v: boolean) => clientRef.current?.send({ type: "lobby_update", modifiers: { [k]: v } })}
        onChangeCamera={(cameraMode: VsCoopCameraMode) => { vsAudio.playUiClick(); clientRef.current?.send({ type: "lobby_update", cameraMode }); }}
        onStartMatch={() => { vsAudio.playUiClick(); clientRef.current?.send({ type: "start_match" }); }}
        onLeave={() => { vsAudio.playUiClick(); disconnect(); onExitToMenu(); }}
      />
    );
  }

  const hostPlayer = clientRef.current?.host?.state.players[selfSlot];
  const modalActive = Boolean(live && live.overlay.modal !== "NONE");
  const handleChoose = (idx: number, action: PickAction = "pick") => {
    vsAudio.playUiClick();
    if (!clientRef.current?.host) {
      if (action === "reroll") setGuestQuota((q) => ({ ...q, reroll: Math.max(0, q.reroll - 1) }));
      if (action === "skip") setGuestQuota((q) => ({ ...q, skip: Math.max(0, q.skip - 1) }));
      if (action === "banish") setGuestQuota((q) => ({ ...q, banish: Math.max(0, q.banish - 1) }));
    }
    clientRef.current?.choose(idx, action);
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: "#090b12" }}>
      <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />
      {live && <VsCoopHud snapshot={live.hud} lang={prefs.language} onOpenOptions={() => setOptionsOpen(true)} />}
      <VsVirtualJoystick
        enabled={!modalActive && !optionsOpen}
        showVisual={prefs.showJoystick}
        onChange={(dx, dy, active) => inputRef.current?.setTouchVector(dx, dy, active)}
      />
      {banner && (
        <div style={{ position: "fixed", top: 64, left: "50%", transform: "translateX(-50%)", zIndex: 70, background: "#1e3a8a", border: "2px solid #93c5fd", padding: "6px 14px", fontSize: 12.5, fontWeight: 900 }}>
          👑 {banner}
        </div>
      )}
      {live && lobby && (
        <VsCoopOverlays
          view={live.overlay} lobby={lobby} selfSlot={selfSlot} lang={prefs.language}
          rerollsLeft={hostPlayer ? hostPlayer.rerollsLeft : guestQuota.reroll}
          skipsLeft={hostPlayer ? hostPlayer.skipsLeft : guestQuota.skip}
          banishesLeft={hostPlayer ? hostPlayer.banishesLeft : guestQuota.banish}
          onChoose={handleChoose}
          onClaimChest={() => { vsAudio.playUiClick(); clientRef.current?.claim(); }}
        />
      )}
      {optionsOpen && (
        <VsOptionsModal
          prefs={prefs} onUpdate={onUpdatePrefs} onClose={() => setOptionsOpen(false)}
          onLeaveMatch={() => { setOptionsOpen(false); disconnect(); onExitToMenu(); }}
        />
      )}
      {runSummary && (
        <VsResultModal
          summary={runSummary} lang={prefs.language} saveStatus={saveStatus} saveError={saveError}
          newlyUnlockedChars={newlyUnlocked}
          onRetrySave={() => { void triggerSave(runSummary); }}
          onDone={() => { disconnect(); onExitToMenu(); }}
        />
      )}
    </div>
  );
}
