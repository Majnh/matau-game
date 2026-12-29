import { useEffect, useState } from "react";
import { useI18n } from "../i18n/use-i18n";
import { balatroBgm } from "./audio/balatroBgm";
import { BalatroTable } from "./BalatroTable";
import type { SoloLocale } from "./i18n/solo-i18n";
import { CollectionModal } from "./modals/CollectionModal";
import { UnlockAlertModal } from "./modals/EndRunOverlay";
import { JIMBO_TUTORIAL_KEY, JimboTutorial } from "./modals/JimboTutorial";
import { MobileRotatePrompt } from "./modals/MobileRotatePrompt";
import { RunSetupModal } from "./modals/RunSetupModal";
import { OptionsModal } from "./OptionsModal";
import { BalatroCrtBackdrop, type SwirlMood } from "./shaders/BalatroCrtBackdrop";
import { DiamondWipe } from "./shaders/DiamondWipe";
import { SoloAdminPanel } from "./SoloAdminPanel";
import { SoloGate } from "./SoloGate";
import { SoloMenu } from "./SoloMenu";
import { useSoloAccessCheck } from "./store/useSoloAccessCheck";
import { useSoloStore } from "./store/soloStore";
import "./vault.css";
import "./vault-mobile.css";

const isLegacySoloAdmin = /^\/solo\/admin\/?$/.test(window.location.pathname);
if (isLegacySoloAdmin && typeof window !== "undefined") {
  window.history.replaceState(null, "", "/admin");
}
const isAdminRoute = /^\/(admin|solo\/admin)\/?$/.test(window.location.pathname);

export default function SoloVaultApp() {
  const { locale, setLocale } = useI18n();
  const session = useSoloStore((s) => s.session);
  const snapshot = useSoloStore((s) => s.snapshot);
  const catalog = useSoloStore((s) => s.catalog);
  const busy = useSoloStore((s) => s.busy);
  const error = useSoloStore((s) => s.error);
  const screen = useSoloStore((s) => s.screen);
  const prefs = useSoloStore((s) => s.prefs);
  const wipeCount = useSoloStore((s) => s.wipeCount);
  const unlockAlerts = useSoloStore((s) => s.unlockAlerts);
  const dismissUnlock = useSoloStore((s) => s.dismissUnlock);
  const setScreen = useSoloStore((s) => s.setScreen);
  const signOut = useSoloStore((s) => s.signOut);
  const remoteRevision = useSoloStore((s) => s.remoteRevision);
  const dispatchCommand = useSoloStore((s) => s.dispatchCommand);
  const clearError = useSoloStore((s) => s.clearError);

  const [optionsOpen, setOptionsOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [jimboOpen, setJimboOpen] = useState(false);
  const [newRunModalOpen, setNewRunModalOpen] = useState(false);
  useSoloAccessCheck(session, isAdminRoute);

  // Import device preferences once for accounts created before cloud settings.
  useEffect(() => {
    if (!session || isAdminRoute || !snapshot || busy) return;
    const language = snapshot.revision === 0 ? locale : undefined;
    if (!snapshot.profile.prefs || (language && snapshot.profile.language !== language)) {
      void dispatchCommand({ type: "profile", language, prefs: snapshot.profile.prefs ?? prefs });
    }
  }, [session?.token, snapshot?.revision]);

  // Show Jimbo Tutorial automatically on first run for new accounts unless skipped
  useEffect(() => {
    if (!session || isAdminRoute || !snapshot || screen !== "GAME") return;
    if (snapshot.profile.tutorialSkipped) return;
    try {
      if (!localStorage.getItem(JIMBO_TUTORIAL_KEY)) {
        setJimboOpen(true);
      }
    } catch {
      setJimboOpen(true);
    }
  }, [session?.token, Boolean(snapshot), screen]);

  const handleFinishJimbo = () => {
    setJimboOpen(false);
    try { localStorage.setItem(JIMBO_TUTORIAL_KEY, "1"); } catch { /* ignore */ }
    if (snapshot && !snapshot.profile.tutorialSkipped) void dispatchCommand({ type: "profile", tutorialSkipped: true });
  };

  const lang: SoloLocale = snapshot?.profile.language ?? locale;
  const isAdmin = Boolean(session && session.role === "OWNER");
  const handleChangeLang = (nextLang: SoloLocale) => {
    setLocale(nextLang);
    if (session && snapshot && snapshot.profile.language !== nextLang) void dispatchCommand({ type: "profile", language: nextLang });
  };

  const run = snapshot?.run;
  const mood: SwirlMood = !session || isAdminRoute || screen === "MENU" || !run ? "gate"
    : run.phase === "GAME_OVER" ? "gameover"
    : run.phase === "PACK_OPEN" ? (run.activePack?.packType === "arcana" ? "arcana" : run.activePack?.packType === "spectral" ? "spectral" : "celestial")
    : run.phase === "SHOP" ? "shop"
    : run.blindSlot === "BOSS" && (run.phase === "PLAYING_ROUND" || run.phase === "CASH_OUT") ? "boss"
    : "felt";

  const bossColor = catalog?.bosses.find((b) => b.key === run?.bossKey)?.color;
  useEffect(() => { balatroBgm.mount(); return () => balatroBgm.unmount(); }, []);
  useEffect(() => { balatroBgm.setMood(mood); }, [mood]);

  const handleQuickRestart = () => {
    if (!run) return;
    if (run.challengeId !== undefined) {
      void dispatchCommand({ type: "startRun", challengeId: run.challengeId, master: isAdmin && run.master ? true : undefined });
      return;
    }
    void dispatchCommand({
      type: "startRun",
      deckKey: run.deckKey,
      stakeKey: run.stakeKey,
      master: isAdmin && run.master ? true : undefined,
    });
  };

  return (
    <div
      data-lang={lang}
      data-sprites={import.meta.env.VITE_SOLO_SPRITES !== "false"}
      className="solo-vault-root relative min-h-screen overflow-x-hidden antialiased"
    >
      <BalatroCrtBackdrop
        mood={mood}
        bossColor={bossColor}
        crtEnabled={prefs.crtEnabled}
      />

      <DiamondWipe
        triggerKey={wipeCount}
        highContrast={prefs.highContrastCards}
      />

      {error && (
        <div
          role="alert"
          onClick={clearError}
          className="fixed right-4 top-4 z-95 cursor-pointer rounded-xl border-2 border-[#FE5F55] bg-[#1e1418]/95 px-4 py-2.5 text-sm font-bold text-red-200 shadow-xl"
        >
          ⚠ {error}
        </div>
      )}

      {!session ? (
        <SoloGate
          lang={lang}
          adminOnly={isAdminRoute}
          onChangeLang={handleChangeLang}
          onOpenOptions={() => setOptionsOpen(true)}
        />
      ) : isAdminRoute ? (
        <SoloAdminPanel session={session} lang={lang} onSignOut={signOut} />
      ) : !snapshot || !catalog ? (
        <div className="flex min-h-screen items-center justify-center text-white">
          <div className="solo-panel px-8 py-6 text-2xl font-bold tracking-wider text-[#f3b958]">
            {lang === "vi" ? "ĐANG ĐỒNG BỘ BALATRO VAULT..." : "LOADING BALATRO VAULT..."}
          </div>
        </div>
      ) : screen === "MENU" || !snapshot.run ? (
        <SoloMenu
          snapshot={snapshot}
          catalog={catalog}
          lang={lang}
          isAdmin={isAdmin}
          username={session.username}
          busy={busy}
          onDispatch={dispatchCommand}
          onChangeLang={handleChangeLang}
          onResumeRun={() => setScreen("GAME", true)}
          onOpenOptions={() => setOptionsOpen(true)}
          onOpenGuide={() => setJimboOpen(true)}
          onOpenCollection={() => setCollectionOpen(true)}
        />
      ) : (
        <BalatroTable
          key={remoteRevision}
          snapshot={snapshot}
          catalog={catalog}
          lang={lang}
          busy={busy}
          onDispatch={dispatchCommand}
          onOpenOptions={() => setOptionsOpen(true)}
          onOpenGuide={() => setJimboOpen(true)}
          onOpenCollection={() => setCollectionOpen(true)}
          onOpenNewRunModal={() => setNewRunModalOpen(true)}
          onOpenNewRunMenu={() => setScreen("MENU", true)}
        />
      )}

      {snapshot && catalog && (
        <>
          <CollectionModal
            open={collectionOpen}
            onClose={() => setCollectionOpen(false)}
            catalog={catalog}
            profile={snapshot.profile}
            lang={lang}
          />
          <RunSetupModal
            open={newRunModalOpen}
            defaultTab="new"
            onClose={() => setNewRunModalOpen(false)}
            snapshot={snapshot}
            catalog={catalog}
            lang={lang}
            isAdmin={isAdmin}
            busy={busy}
            onDispatch={dispatchCommand}
            onResumeRun={() => setScreen("GAME", true)}
          />
        </>
      )}

      <JimboTutorial
        open={jimboOpen}
        lang={lang}
        onFinishOrSkip={handleFinishJimbo}
      />

      {session && !isAdminRoute && screen === "GAME" && <MobileRotatePrompt lang={lang} />}

      <UnlockAlertModal
        alert={unlockAlerts[0]}
        catalog={catalog}
        lang={lang}
        onContinue={dismissUnlock}
      />

      <OptionsModal
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        lang={lang}
        onChangeLang={handleChangeLang}
        onOpenNewRun={
          session && !isAdminRoute && screen === "GAME"
            ? () => setNewRunModalOpen(true)
            : undefined
        }
        onQuickRestart={
          session && !isAdminRoute && screen === "GAME" && run
            ? handleQuickRestart
            : undefined
        }
        onGoMenu={
          session && !isAdminRoute && screen === "GAME"
            ? () => setScreen("MENU", true)
            : undefined
        }
        isAdmin={isAdmin}
      />
    </div>
  );
}
