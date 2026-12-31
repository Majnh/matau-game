import type { VsCoopCameraMode, VsCoopLobbyState, VsProfile, VsStageModifiers } from "../../../contracts/vampire-survivors";
import { VS_STAGES } from "../data/catalog-stages";
import { VS_COPY, VS_MODIFIER_COPY, type VsLang } from "./vs-i18n";

const MOD_KEYS: readonly (keyof VsStageModifiers)[] = ["hyper", "hurry", "arcanas", "endless", "limitBreak", "inverse"];

export interface VsCoopHostPanelProps {
  lobby: VsCoopLobbyState;
  profile: VsProfile;
  lang: VsLang;
  isHost: boolean;
  onChangeStage: (stageKey: string) => void;
  onToggleModifier: (key: keyof VsStageModifiers, value: boolean) => void;
  onChangeCamera: (mode: VsCoopCameraMode) => void;
}

export function VsCoopHostPanel({
  lobby,
  profile,
  lang,
  isHost,
  onChangeStage,
  onToggleModifier,
  onChangeCamera,
}: VsCoopHostPanelProps) {
  const t = VS_COPY[lang];
  return (
    <section className="vs-panel vs-panel--dark" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div className="vs-panel-title" style={{ fontSize: 15, padding: "6px 10px" }}>
        👑 {t.coopHostSettings}
      </div>
      <div className="vs-coop-settings-body">
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: "#fde68a", marginBottom: 4 }}>{t.stageSelectTitle}</div>
          <select
            className="vs-coop-input"
            style={{ width: "100%", padding: "6px 8px", fontSize: 13, letterSpacing: 0, textTransform: "none" }}
            disabled={!isHost}
            value={lobby.stageKey}
            onChange={(e) => onChangeStage(e.target.value)}
          >
            {VS_STAGES.map((st) => {
              const canPick = Boolean(profile.unlockAll || profile.unlockedStages.includes(st.key));
              return (
                <option key={st.key} value={st.key} disabled={isHost && !canPick}>
                  {profile.stageRecords?.[st.key]?.clears ? "✓ " : ""}{st.name[lang]} {isHost && !canPick ? "🔒" : ""}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: "#fde68a", marginBottom: 4 }}>{t.coopCameraMode}</div>
          <div className="vs-coop-cam-row">
            <button
              type="button"
              disabled={!isHost}
              className={lobby.cameraMode === "tether" ? "vs-coop-cam-btn vs-coop-cam-btn--on" : "vs-coop-cam-btn"}
              onClick={() => onChangeCamera("tether")}
            >
              {t.coopCamTether}
            </button>
            <button
              type="button"
              disabled={!isHost}
              className={lobby.cameraMode === "free" ? "vs-coop-cam-btn vs-coop-cam-btn--on" : "vs-coop-cam-btn"}
              onClick={() => onChangeCamera("free")}
            >
              {t.coopCamFree}
            </button>
          </div>
        </div>

        <div>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: "#fde68a", marginBottom: 4 }}>{lang === "vi" ? "Chế độ bổ sung" : "Modifiers"}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {MOD_KEYS.map((mk) => {
              const unlocked = Boolean(profile.unlockAll || profile.unlockedModifiers.includes(mk));
              const on = lobby.modifiers[mk];
              return (
                <button
                  key={mk}
                  type="button"
                  disabled={!isHost || !unlocked}
                  className={on ? "vs-mod-toggle vs-mod-toggle--on" : "vs-mod-toggle"}
                  style={{ padding: "4px 8px", fontSize: 11.5 }}
                  title={VS_MODIFIER_COPY[mk].desc[lang]}
                  onClick={() => onToggleModifier(mk, !on)}
                >
                  <span>{on ? "☑" : isHost && !unlocked ? "🔒" : "☐"}</span>
                  <span>{VS_MODIFIER_COPY[mk].name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
