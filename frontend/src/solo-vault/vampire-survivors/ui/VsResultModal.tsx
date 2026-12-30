import { vsError } from "./vs-errors";
import type { VsRunSummary } from "../../../contracts/vampire-survivors";
import { VS_CHARACTER_MAP } from "../data/catalog-characters";
import { VS_WEAPONS } from "../data/catalog-weapons";
import { formatRunClock } from "./VsHud";
import { VS_COPY, type VsLang } from "./vs-i18n";

export interface VsResultModalProps {
  summary: VsRunSummary;
  lang: VsLang;
  saveStatus: "saving" | "saved" | "error";
  saveError?: string | null;
  newlyUnlockedChars: string[];
  onRetrySave: () => void;
  onDone: () => void;
}

export function VsResultModal({
  summary,
  lang,
  saveStatus,
  saveError,
  newlyUnlockedChars,
  onRetrySave,
  onDone,
}: VsResultModalProps) {
  const t = VS_COPY[lang];
  const hero = VS_CHARACTER_MAP[summary.charKey];

  return (
    <div className="vs-modal-backdrop" role="dialog" aria-modal="true">
      <div className="vs-panel vs-modal-card vs-modal-card--wide">
        <div
          className="vs-panel-title"
          style={{
            color: summary.victory ? "#86efac" : "#fca5a5",
            fontSize: 24,
          }}
        >
          {summary.victory ? `🏆 ${t.stageCompleted}` : `💀 ${t.gameOver}`}
        </div>

        <div style={{ padding: 14, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
            <div className="vs-panel vs-panel--dark" style={{ padding: "8px 10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>{t.survived}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#fff" }}>{formatRunClock(summary.survivedSeconds)}</div>
            </div>
            <div className="vs-panel vs-panel--dark" style={{ padding: "8px 10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>{t.levelReached}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#7dd3fc" }}>LV {summary.levelReached}</div>
            </div>
            <div className="vs-panel vs-panel--dark" style={{ padding: "8px 10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>{t.totalKills}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#fca5a5" }}>💀 {summary.kills.toLocaleString()}</div>
            </div>
            <div className="vs-panel vs-panel--dark" style={{ padding: "8px 10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>{t.goldEarned}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#ffe87a" }}>🪙 +{summary.goldEarned.toLocaleString()}</div>
            </div>
          </div>

          <div className="vs-panel vs-panel--dark" style={{ padding: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#fde68a", marginBottom: 6 }}>
              {hero ? `${hero.name} ${hero.surname}` : summary.charKey}
            </div>
            <table className="vs-table">
              <thead>
                <tr>
                  <th>{t.weaponCol}</th>
                  <th>{t.lvCol}</th>
                  <th>{t.dmgCol}</th>
                  <th>{t.timeCol}</th>
                  <th>{t.dpsCol}</th>
                </tr>
              </thead>
              <tbody>
                {summary.weapons.map((w) => {
                  const def = VS_WEAPONS[w.key];
                  return (
                    <tr key={w.key}>
                      <td style={{ fontWeight: 800 }}>
                        {def?.icon ?? "⚔"} {def?.name ?? w.key}
                      </td>
                      <td>{def?.evolved ? "EVO" : w.level}</td>
                      <td>{Math.round(w.totalDamage).toLocaleString()}</td>
                      <td>{formatRunClock(w.heldSeconds)}</td>
                      <td style={{ color: "#86efac", fontWeight: 800 }}>{w.dps.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {newlyUnlockedChars.length > 0 && (
            <div
              className="vs-panel vs-panel--dark"
              style={{ padding: "8px 12px", borderColor: "#4ade80", color: "#bbf7d0", fontSize: 13, fontWeight: 800 }}
            >
              🎉 {t.newUnlocks}{" "}
              {newlyUnlockedChars.map((k) => VS_CHARACTER_MAP[k]?.name ?? k).join(", ")}
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, fontSize: 12.5 }}>
            <span style={{ color: saveStatus === "saved" ? "#86efac" : saveStatus === "error" ? "#fca5a5" : "#fde68a", fontWeight: 800 }}>
              {saveStatus === "saving"
                ? t.savingD1
                : saveStatus === "saved"
                  ? t.savedD1
                  : `${t.saveErr}${saveError ? `: ${vsError(saveError, lang)}` : ""}`}
            </span>
            {saveStatus === "error" && (
              <button type="button" className="vs-btn vs-btn--gold vs-btn--sm" onClick={onRetrySave}>
                {t.retrySave}
              </button>
            )}
          </div>
        </div>

        <div style={{ padding: "10px 14px", borderTop: "2px solid rgba(230,195,78,0.35)", display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            className="vs-btn vs-btn--green vs-btn--lg"
            disabled={saveStatus === "saving"}
            onClick={onDone}
          >
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
