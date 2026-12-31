import { stageTimeLimit } from "../../../contracts/catalog-vs-progress";
import { useState } from "react";
import { VsPages } from "./VsPages";
import { vsError } from "./vs-errors";
import type { VsRunSummary } from "../../../contracts/vampire-survivors";
import { VS_CHARACTER_MAP } from "../data/catalog-characters";
import { VS_WEAPONS } from "../data/catalog-weapons";
import { formatRunClock } from "./VsHud";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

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
  const [details, setDetails] = useState(false);
  const cleared = summary.survivedSeconds >= stageTimeLimit(summary.stageKey);
  const hero = VS_CHARACTER_MAP[summary.charKey];

  return (
    <div className="vs-modal-backdrop" role="dialog" aria-modal="true">
      <div className="vs-panel vs-modal-card vs-modal-card--wide">
        <div
          className="vs-panel-title"
          style={{
            color: cleared ? "#86efac" : "#fca5a5",
            fontSize: 24,
          }}
        >
          {cleared ? `🏆 ${t.stageCompleted}` : `💀 ${t.gameOver}`}
        </div>

        <div className="vs-results" data-details={details} style={{ padding: 14, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
            <div className="vs-panel vs-panel--dark" style={{ padding: "8px 10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>{t.survived}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#fff" }}>{formatRunClock(summary.survivedSeconds)}</div>
            </div>
            <div className="vs-panel vs-panel--dark" style={{ padding: "8px 10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>{t.levelReached}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#7dd3fc" }}>{lang === "vi" ? "Cấp" : "LV"} {summary.levelReached}</div>
            </div>
            <div className="vs-panel vs-panel--dark" style={{ padding: "8px 10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>{t.totalKills}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#fca5a5", display: "inline-flex", alignItems: "center", gap: 5 }}>
                <VsSpriteIcon spriteKey="item_skull_omaniac" size={18} />
                <span>{summary.kills.toLocaleString()}</span>
              </div>
            </div>
            <div className="vs-panel vs-panel--dark" style={{ padding: "8px 10px", textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>{t.goldEarned}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#ffe87a", display: "inline-flex", alignItems: "center", gap: 5 }}>
                <VsSpriteIcon spriteKey="coin_gold" size={18} />
                <span>+{summary.goldEarned.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="vs-panel vs-panel--dark" style={{ padding: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 900, color: "#fde68a", marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
              {hero && <VsSpriteIcon spriteKey={hero.spriteKey} size={28} />}
              <span>{hero ? `${hero.name} ${hero.surname}` : summary.charKey}</span>
            </div>
            <VsPages lang={lang} cellWidth={330} rowHeight={42} tableHead={
              <thead>
                <tr>
                  <th>{t.weaponCol}</th>
                  <th>{t.lvCol}</th>
                  <th>{lang === "vi" ? "Sát thương" : t.dmgCol}</th>
                  <th>{t.timeCol}</th>
                  <th>{t.dpsCol}</th>
                </tr>
              </thead>}>
                {(() => {
                  const maxDmg = Math.max(1, ...summary.weapons.map((x) => x.totalDamage));
                  return summary.weapons.map((w) => {
                    const def = VS_WEAPONS[w.key];
                    const pct = Math.min(100, Math.round((w.totalDamage / maxDmg) * 100));
                    return (
                      <tr key={w.key}>
                        <td style={{ fontWeight: 800 }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <VsSpriteIcon spriteKey={`item_${w.key}`} size={20} fallback={def?.icon ?? "⚔"} />
                            <span>{def?.name ?? w.key}</span>
                          </span>
                        </td>
                        <td>{def?.evolved ? "EVO" : w.level}</td>
                        <td>
                          <div>{Math.round(w.totalDamage).toLocaleString()}</div>
                          <div style={{ height: 4, background: "#141826", marginTop: 2 }}>
                            <div style={{ height: "100%", width: `${pct}%`, background: def?.evolved ? "#ff5c7c" : "#f0ce56" }} />
                          </div>
                        </td>
                        <td>{formatRunClock(w.heldSeconds)}</td>
                        <td style={{ color: "#86efac", fontWeight: 800 }}>{w.dps.toLocaleString()}</td>
                      </tr>
                    );
                  });
                })()}
              </VsPages>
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
          <button type="button" className="vs-btn vs-results-switch" onClick={() => setDetails(!details)}>
            {details ? (lang === "vi" ? "Tổng kết" : "Summary") : (lang === "vi" ? "Sát thương" : "Damage")}
          </button>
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
