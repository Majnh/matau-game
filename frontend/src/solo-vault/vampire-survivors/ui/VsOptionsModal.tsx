import type { VsPrefs } from "../../../contracts/vampire-survivors";
import { VS_COPY, type VsLang } from "./vs-i18n";

export interface VsOptionsModalProps {
  prefs: VsPrefs;
  onUpdate: (patch: Partial<VsPrefs>) => void;
  onClose: () => void;
  onLeaveMatch?: () => void;
}

export function VsOptionsModal({ prefs, onUpdate, onClose, onLeaveMatch }: VsOptionsModalProps) {
  const lang: VsLang = prefs.language;
  const t = VS_COPY[lang];

  return (
    <div className="vs-modal-backdrop" role="dialog" aria-modal="true" aria-label={t.options}>
      <div className="vs-panel vs-modal-card">
        <div className="vs-panel-title">⚙ {t.options}</div>
        <div className="vs-options" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14, overflowY: "auto" }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 13 }}>
              <span>{t.bgmVol}</span>
              <span>{prefs.bgmVolume}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={prefs.bgmVolume}
              onChange={(e) => onUpdate({ bgmVolume: Number(e.target.value) })}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 13 }}>
              <span>{t.sfxVol}</span>
              <span>{prefs.sfxVolume}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={prefs.sfxVolume}
              onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) })}
            />
          </label>

          <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 800, fontSize: 13 }}>
            <span>{t.dmgNums}</span>
            <input
              type="checkbox"
              checked={prefs.damageNumbers}
              onChange={(e) => onUpdate({ damageNumbers: e.target.checked })}
            />
          </label>

          <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 800, fontSize: 13 }}>
            <span>{t.shake}</span>
            <input
              type="checkbox"
              checked={prefs.screenShake}
              onChange={(e) => onUpdate({ screenShake: e.target.checked })}
            />
          </label>

          <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 800, fontSize: 13 }}>
            <span>{t.joystick}</span>
            <input
              type="checkbox"
              checked={prefs.showJoystick}
              onChange={(e) => onUpdate({ showJoystick: e.target.checked })}
            />
          </label>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 800, fontSize: 13 }}>
            <span>{t.language}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className={lang === "vi" ? "vs-btn vs-btn--gold vs-btn--sm" : "vs-btn vs-btn--slate vs-btn--sm"}
                onClick={() => onUpdate({ language: "vi" })}
              >
                Tiếng Việt
              </button>
              <button
                type="button"
                className={lang === "en" ? "vs-btn vs-btn--gold vs-btn--sm" : "vs-btn vs-btn--slate vs-btn--sm"}
                onClick={() => onUpdate({ language: "en" })}
              >
                English
              </button>
            </div>
          </div>
        </div>

        <div style={{ padding: "10px 16px", borderTop: "2px solid rgba(230,195,78,0.35)", display: "flex", justifyContent: onLeaveMatch ? "space-between" : "flex-end", gap: 8, flexWrap: "wrap" }}>
          {onLeaveMatch && (
            <button type="button" className="vs-btn vs-btn--red" onClick={onLeaveMatch}>
              {t.coopLeaveMatch}
            </button>
          )}
          <button type="button" className="vs-btn vs-btn--green" onClick={onClose}>
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
