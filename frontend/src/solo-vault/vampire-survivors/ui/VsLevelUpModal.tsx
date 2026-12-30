import { useEffect, useState } from "react";
import type { VsHeroStats } from "../data/catalog-characters";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import type { VsLevelUpOption } from "../engine/sim-types";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";
import { VsStatSidebar } from "./VsStatSidebar";

export interface VsLevelUpModalProps {
  level: number;
  choices: readonly VsLevelUpOption[];
  rerollsLeft: number;
  skipsLeft: number;
  banishesLeft: number;
  lang: VsLang;
  timeoutSec?: number;
  turnLabel?: string;
  heroSpriteKey?: string;
  heroName?: string;
  stats?: VsHeroStats;
  showCoopRibbons?: boolean;
  onPick: (index: number) => void;
  onReroll: () => void;
  onSkip: () => void;
  onBanish: (index: number) => void;
}

function getChoiceMeta(opt: VsLevelUpOption, lang: VsLang) {
  const t = VS_COPY[lang];
  if (opt.kind === "amulet") return { spriteKey: "pickup_amulet", icon: "🧿", name: t.coopAmuletName, desc: t.coopAmuletDesc };
  if (opt.kind === "weapon") {
    const def = VS_WEAPONS[opt.key];
    const spec = def?.levels[Math.min(opt.nextLevel - 1, (def?.levels.length ?? 1) - 1)];
    return { spriteKey: `item_${opt.key}`, icon: def?.icon ?? "⚔", name: def?.name ?? opt.key, desc: spec?.desc[lang] ?? "" };
  }
  if (opt.kind === "passive") {
    const def = VS_PASSIVES[opt.key];
    return { spriteKey: `item_${opt.key}`, icon: def?.icon ?? "✦", name: def?.name ?? opt.key, desc: def?.perLevelDesc[lang] ?? "" };
  }
  if (opt.kind === "gold") return { spriteKey: "coin_gold", icon: "🪙", name: lang === "vi" ? "Túi Vàng" : "Coin Bag", desc: t.goldBagDesc };
  return { spriteKey: "pickup_chicken", icon: "🍗", name: lang === "vi" ? "Đùi Gà Sàn" : "Floor Chicken", desc: t.chickenDesc };
}

export function VsLevelUpModal({
  level, choices, rerollsLeft, skipsLeft, banishesLeft, lang,
  timeoutSec, turnLabel, heroSpriteKey, heroName, stats, showCoopRibbons,
  onPick, onReroll, onSkip, onBanish,
}: VsLevelUpModalProps) {
  const t = VS_COPY[lang];
  const [banishMode, setBanishMode] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < choices.length) {
        e.preventDefault();
        if (banishMode) { setBanishMode(false); onBanish(idx); }
        else onPick(idx);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choices.length, banishMode, onBanish, onPick]);

  const ribbon = showCoopRibbons && heroSpriteKey ? (
    <div className="vs-lvl-ribbon" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => <VsSpriteIcon key={i} spriteKey={heroSpriteKey} size={34} />)}
    </div>
  ) : null;

  return (
    <div className="vs-modal-backdrop vs-modal-backdrop--live" role="dialog" aria-modal="true" aria-label={t.levelUpTitle}>
      <div className="vs-lvl-shell">
        {(heroSpriteKey || stats) && (
          <aside className="vs-lvl-left">
            {heroSpriteKey && (
              <div className="vs-lvl-hero-box">
                <VsSpriteIcon spriteKey={heroSpriteKey} size={48} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 900, fontSize: 13.5, color: "#fff8dc", textShadow: "1px 1px 0 #000" }}>
                    {heroName ?? "Hero"}
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: "#ffef62", textShadow: "1px 1px 0 #000" }}>
                    LV {level}
                  </div>
                </div>
              </div>
            )}
            {stats && <VsStatSidebar stats={stats} lang={lang} title={`LV ${level}`} />}
          </aside>
        )}

        <div className="vs-lvl-center-wrap">
          {ribbon}
          <div className="vs-panel vs-modal-card" style={{ width: "min(520px, 100%)" }}>
            <div className="vs-panel-title">
              {turnLabel ?? t.levelUpTitle} <span style={{ color: "#ffef62", fontSize: "0.8em" }}>LV {level}</span>
            </div>

            {typeof timeoutSec === "number" && (
              <div className="vs-turn-timer-track">
                <div className="vs-turn-timer-fill" style={{ width: `${Math.max(0, Math.min(100, (timeoutSec / 20) * 100)).toFixed(1)}%` }} />
                <span className="vs-turn-timer-text">⏳ {Math.ceil(Math.max(0, timeoutSec))}s</span>
              </div>
            )}

            {banishMode && (
              <div style={{ background: "#7f1d1d", color: "#fecaca", padding: "6px 12px", fontSize: 12, fontWeight: 800, textAlign: "center" }}>
                🚫 {t.banishModeOn}
              </div>
            )}

            <div className="vs-lvl-list">
              {choices.map((opt, idx) => {
                const meta = getChoiceMeta(opt, lang);
                const pairIcon = opt.evoPairKey ? (VS_PASSIVES[opt.evoPairKey]?.icon ?? VS_WEAPONS[opt.evoPairKey]?.icon ?? "✦") : null;
                const pairName = opt.evoPairKey ? (VS_PASSIVES[opt.evoPairKey]?.name ?? VS_WEAPONS[opt.evoPairKey]?.name ?? opt.evoPairKey) : null;
                const evoName = opt.evoResultKey ? VS_WEAPONS[opt.evoResultKey]?.name : null;
                return (
                  <button
                    key={`${opt.kind}-${opt.key}-${idx}`}
                    type="button"
                    className={banishMode ? "vs-lvl-card vs-lvl-card--banish" : "vs-lvl-card"}
                    onClick={() => { if (banishMode) { setBanishMode(false); onBanish(idx); } else onPick(idx); }}
                  >
                    <span className="vs-icon-box" style={{ width: 46, height: 46 }}>
                      <VsSpriteIcon spriteKey={meta.spriteKey} size={36} fallback={meta.icon} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 900, fontSize: 14.5, color: "#ffffff" }}>{meta.name}</span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          {opt.isNew ? <span className="vs-tag vs-tag--new">{t.newTag}</span> : opt.kind === "weapon" || opt.kind === "passive" ? <span className="vs-tag vs-tag--lv">LV {opt.nextLevel}</span> : null}
                          {opt.evoReady && <span className="vs-tag vs-tag--evo">⚡ {t.evoReady}</span>}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: "#f8fafc", marginTop: 4 }}>{meta.desc}</div>
                      {pairIcon && pairName && (
                        <div style={{ fontSize: 11.5, color: "#ffef78", marginTop: 4, fontWeight: 800, display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                          <span>evo:</span>
                          <VsSpriteIcon spriteKey={`item_${opt.evoPairKey}`} size={16} fallback={pairIcon} />
                          <span>{pairName}</span>
                          {evoName && opt.evoResultKey && (
                            <>
                              <span>→</span>
                              <VsSpriteIcon spriteKey={`item_${opt.evoResultKey}`} size={16} fallback="✨" />
                              <span>{evoName}</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 900, color: "#fff8dc", opacity: 0.78 }}>[{idx + 1}]</span>
                  </button>
                );
              })}
              <div style={{ textAlign: "center", fontSize: 11.5, color: "#e5e8f8", marginTop: 4, opacity: 0.9 }}>
                {lang === "vi" ? "Tăng May mắn (Luck) để có cơ hội nhận 4 lựa chọn." : "Increase your Luck for a chance to get 4 choices."}
              </div>
            </div>

            <div style={{ padding: "8px 12px", borderTop: "2px solid rgba(240,206,86,0.45)", display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="vs-btn vs-btn--sm" disabled={rerollsLeft <= 0} onClick={() => { setBanishMode(false); onReroll(); }}>
                🎲 {t.reroll} ({rerollsLeft})
              </button>
              <button type="button" className="vs-btn vs-btn--slate vs-btn--sm" disabled={skipsLeft <= 0} onClick={() => { setBanishMode(false); onSkip(); }}>
                ⏭ {t.skip} ({skipsLeft})
              </button>
              <button type="button" className={banishMode ? "vs-btn vs-btn--red vs-btn--sm" : "vs-btn vs-btn--gold vs-btn--sm"} disabled={banishesLeft <= 0} onClick={() => setBanishMode((v) => !v)}>
                🚫 {t.banish} ({banishesLeft})
              </button>
            </div>
          </div>
          {ribbon}
        </div>
      </div>
    </div>
  );
}
