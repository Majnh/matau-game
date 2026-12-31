import { vsError } from "./ui/vs-errors";
import { useI18n } from "../../i18n/use-i18n";
import { useState } from "react";
import type { VsStageModifiers } from "../../contracts/vampire-survivors";
import type { SoloSession } from "../api/soloClient";
import { useVsProfile } from "./api/useVsProfile";
import { vsAudio } from "./audio/vs-audio";
import type { VsStageKey } from "./render/types";
import { VsCharSelect } from "./ui/VsCharSelect";
import { VsCompendiumModal } from "./ui/VsCompendiumModal";
import { VsMainMenu } from "./ui/VsMainMenu";
import { VsOptionsModal } from "./ui/VsOptionsModal";
import { VsPowerUpShop } from "./ui/VsPowerUpShop";
import { VsStageSelect } from "./ui/VsStageSelect";
import { VS_COPY } from "./ui/vs-i18n";
import "./ui/vs-theme.css";
import "./ui/vs-selection.css";
import "./ui/vs-dialogs.css";
import "./ui/vs-loadout.css";
import "./ui/vs-coop.css";
import "./ui/vs-coop-hud.css";
import "./ui/vs-mobile.css";
import { VsCoopSession } from "./VsCoopSession";
import { VsGameSession } from "./VsGameSession";

type VsScreen = "MENU" | "POWERUPS" | "CHAR_SELECT" | "STAGE_SELECT" | "PLAYING" | "COOP";

function readInitialCoopCode(): string | null {
  const code = new URLSearchParams(window.location.search).get("coop");
  return code && /^[A-Z0-9]{6}$/i.test(code) ? code.toUpperCase() : null;
}

const DEFAULT_MODS: VsStageModifiers = {
  hyper: false, hurry: false, arcanas: false, inverse: false, endless: false, limitBreak: false,
};

export default function VampireSurvivorsApp({ session }: { session: SoloSession }) {
  const {
    snap, loadErr, busy, actionErr, clearActionErr,
    loadProfile, dispatchCommand, updatePrefs, submitRun,
  } = useVsProfile(session.token);

  const [initialCoopCode, setInitialCoopCode] = useState<string | null>(() => readInitialCoopCode());
  const [screen, setScreen] = useState<VsScreen>(() => (readInitialCoopCode() ? "COOP" : "MENU"));
  const [selectedChar, setSelectedChar] = useState("antonio");
  const [selectedStage, setSelectedStage] = useState<VsStageKey>("mad_forest");
  const [selectedMods, setSelectedMods] = useState<VsStageModifiers>(DEFAULT_MODS);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [compendiumTab, setCompendiumTab] = useState<"collection" | "unlocks" | "bestiary" | null>(null);
  const [runNonce, setRunNonce] = useState(0);

  const { locale } = useI18n();
  if (!snap) {
    return (
      <div className="vs-root" style={{ alignItems: "center", justifyContent: "center", padding: 20 }}>
        <div className="vs-panel" style={{ padding: 24, textAlign: "center", maxWidth: 420 }}>
          <div className="vs-pixel-title" style={{ fontSize: 22, marginBottom: 10 }}>
            VAMPIRE SURVIVORS
          </div>
          {loadErr ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ color: "#fca5a5", fontSize: 13 }}>{vsError(loadErr, locale)}</div>
              <button type="button" className="vs-btn vs-btn--green" onClick={() => void loadProfile()}>
                {VS_COPY[locale].retry}
              </button>
              <a href="/solo" className="vs-btn vs-btn--slate">{VS_COPY[locale].backToVault}</a>
            </div>
          ) : (
            <div style={{ fontSize: 14, color: "#fde68a" }}>{VS_COPY[locale].loadingSave}</div>
          )}
        </div>
      </div>
    );
  }

  const profile = snap.profile;
  const lang = profile.prefs.language;

  return (
    <div className="vs-root">
      {actionErr && screen !== "PLAYING" && screen !== "COOP" && (
        <div
          style={{
            position: "fixed", bottom: 12, right: 12, zIndex: 80,
            background: "#7f1d1d", border: "2px solid #fca5a5", color: "#fff",
            padding: "6px 12px", fontSize: 12, fontWeight: 800, cursor: "pointer",
          }}
          onClick={clearActionErr}
        >
          ⚠ {vsError(actionErr, lang)}
        </div>
      )}

      {screen === "MENU" && (
        <VsMainMenu
          profile={profile}
          role={session.role}
          lang={lang}
          busy={busy}
          onLanguage={(language) => updatePrefs({ language })}
          onStartSolo={() => { vsAudio.playUiClick(); setScreen("CHAR_SELECT"); }}
          onOpenCoop={() => { vsAudio.playUiClick(); setInitialCoopCode(null); setScreen("COOP"); }}
          onOpenPowerUps={() => { vsAudio.playUiClick(); setScreen("POWERUPS"); }}
          onOpenOptions={() => { vsAudio.playUiClick(); setOptionsOpen(true); }}
          onOpenCompendium={(tab) => { vsAudio.playUiClick(); setCompendiumTab(tab); }}
          onToggleMaster={() => {
            vsAudio.playUiClick();
            void dispatchCommand({ type: "masterUnlock", enabled: !profile.unlockAll }).catch(() => {});
          }}
        />
      )}

      {screen === "POWERUPS" && (
        <VsPowerUpShop
          profile={profile}
          lang={lang}
          busy={busy}
          onBuy={(key) => { vsAudio.playUiClick(); void dispatchCommand({ type: "buyPowerUp", key }).catch(() => {}); }}
          onRefund={() => { vsAudio.playUiClick(); void dispatchCommand({ type: "refundPowerUps" }).catch(() => {}); }}
          onBack={() => { vsAudio.playUiClick(); setScreen("MENU"); }}
        />
      )}

      {screen === "CHAR_SELECT" && (
        <VsCharSelect
          profile={profile}
          lang={lang}
          busy={busy}
          initialCharKey={selectedChar}
          onBuyCharacter={(charKey) => { vsAudio.playUiClick(); void dispatchCommand({ type: "buyCharacter", charKey }).catch(() => {}); }}
          onConfirm={(charKey) => { vsAudio.playUiClick(); setSelectedChar(charKey); setScreen("STAGE_SELECT"); }}
          onBack={() => { vsAudio.playUiClick(); setScreen("MENU"); }}
        />
      )}

      {screen === "STAGE_SELECT" && (
        <VsStageSelect
          profile={profile}
          lang={lang}
          charKey={selectedChar}
          onStart={(stageKey, mods) => {
            vsAudio.playUiClick();
            setSelectedStage(stageKey);
            setSelectedMods(mods);
            setRunNonce((n) => n + 1);
            setScreen("PLAYING");
          }}
          onBack={() => { vsAudio.playUiClick(); setScreen("CHAR_SELECT"); }}
        />
      )}

      {screen === "PLAYING" && (
        <VsGameSession
          key={runNonce}
          profile={profile}
          charKey={selectedChar}
          stageKey={selectedStage}
          modifiers={selectedMods}
          prefs={profile.prefs}
          onUpdatePrefs={updatePrefs}
          onSubmitRun={submitRun}
          onExitToMenu={() => { vsAudio.stopBgm(); setScreen("MENU"); }}
        />
      )}

      {screen === "COOP" && (
        <VsCoopSession
          session={session}
          profile={profile}
          prefs={profile.prefs}
          initialCode={initialCoopCode}
          onUpdatePrefs={updatePrefs}
          onSubmitRun={submitRun}
          onExitToMenu={() => {
            vsAudio.stopBgm();
            setInitialCoopCode(null);
            if (new URLSearchParams(window.location.search).has("coop")) {
              window.history.replaceState(null, "", window.location.pathname);
            }
            setScreen("MENU");
          }}
        />
      )}

      {optionsOpen && screen !== "PLAYING" && screen !== "COOP" && (
        <VsOptionsModal prefs={profile.prefs} onUpdate={updatePrefs} onClose={() => setOptionsOpen(false)} />
      )}

      {compendiumTab && screen !== "PLAYING" && screen !== "COOP" && (
        <VsCompendiumModal profile={profile} lang={lang} initialTab={compendiumTab} onClose={() => setCompendiumTab(null)} />
      )}
    </div>
  );
}
