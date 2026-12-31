import { useEffect, useState } from "react";
import type { VsHeroStats } from "../data/catalog-characters";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import type { VsHudSlotItem, VsLevelUpOption } from "../engine/sim-types";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { findEvoMatch, VsHeroLoadoutCard } from "./VsLoadoutBar";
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
  ownedWeapons?: readonly VsHudSlotItem[];
  ownedPassives?: readonly VsHudSlotItem[];
  maxSlots?: number;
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
  timeoutSec, turnLabel, heroSpriteKey, heroName, stats,
  ownedWeapons = [], ownedPassives = [], showCoopRibbons,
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
            <VsHeroLoadoutCard
              lang={lang}
              heroSpriteKey={heroSpriteKey}
              heroName={heroName}
              level={level}
              weapons={ownedWeapons}
              passives={ownedPassives}
            />
            {stats && <VsStatSidebar stats={stats} lang={lang} />}
          </aside>
        )}

        <div className="vs-lvl-center-wrap">
          {ribbon}
          <div className="vs-panel vs-modal-card" style={{ width: "min(540px, 100%)" }}>
            <div className={banishMode ? "vs-panel-title vs-banish-title" : "vs-panel-title"}>
              {banishMode ? <>🚫 {t.banishModeOn}</> : (
                <>
                  {turnLabel ?? t.levelUpTitle}{" "}
                  <span style={{ color: "#ffef62", fontSize: "0.82em" }}>{lang === "vi" ? "Cấp" : "LV"} {level}</span>
                </>
              )}
            </div>

            {typeof timeoutSec === "number" && (
              <div className="vs-turn-timer-track">
                <div className="vs-turn-timer-fill" style={{ width: `${Math.max(0, Math.min(100, (timeoutSec / 20) * 100)).toFixed(1)}%` }} />
                <span className="vs-turn-timer-text">⏳ {Math.ceil(Math.max(0, timeoutSec))}s</span>
              </div>
            )}

            {/* Mobile-only compact hero+loadout strip when left sidebar is hidden */}
            <div className="vs-hl-mobile-only">
              <VsHeroLoadoutCard
                lang={lang}
                heroSpriteKey={heroSpriteKey}
                heroName={heroName}
                level={level}
                weapons={ownedWeapons}
                passives={ownedPassives}
                compact
              />
            </div>

            <div className="vs-lvl-list">
              {choices.map((opt, idx) => {
                const meta = getChoiceMeta(opt, lang);
                const evo = findEvoMatch(opt.kind, opt.key, opt.nextLevel, ownedWeapons, ownedPassives);
                const isReady = Boolean(opt.evoReady || evo?.readyNow);
                const isSynergy = Boolean(evo?.partnerOwned);
                const cardCls = banishMode
                  ? "vs-lvl-card vs-lvl-card--banish"
                  : isReady
                    ? "vs-lvl-card vs-lvl-card--evo-ready"
                    : isSynergy
                      ? "vs-lvl-card vs-lvl-card--evo-match"
                      : "vs-lvl-card";

                return (
                  <button
                    key={`${opt.kind}-${opt.key}-${idx}`}
                    type="button"
                    className={cardCls}
                    onClick={() => { if (banishMode) { setBanishMode(false); onBanish(idx); } else onPick(idx); }}
                  >
                    <span className="vs-icon-box" style={{ width: 46, height: 46 }}>
                      <VsSpriteIcon spriteKey={meta.spriteKey} size={36} fallback={meta.icon} />
                    </span>

                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 800, fontSize: 14.5, color: "#ffffff" }}>{meta.name}</span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          {opt.isNew ? <span className="vs-tag vs-tag--new">{t.newTag}</span> : opt.kind === "weapon" || opt.kind === "passive" ? <span className="vs-tag vs-tag--lv">{lang === "vi" ? "Cấp" : "LV"} {opt.nextLevel}</span> : null}
                          {isReady && <span className="vs-tag vs-tag--evo" aria-label={t.evoReady}>⚡ <span>{t.evoReady}</span></span>}
                        </span>
                      </div>

                      <div style={{ fontSize: 12.5, color: "#f8fafc", marginTop: 3 }}>{meta.desc}</div>

                      {evo && (
                        <div className="vs-evo-inline">
                          <span style={{ color: "#ffef62" }}>{lang === "vi" ? "Tiến hóa" : "Evo"}</span>
                          {evo.ingredients.map((ing, i) => (
                            <span key={ing.key} title={ing.name} className={ing.owned ? "vs-evo-part vs-evo-owned" : "vs-evo-part"}>
                              {i > 0 && <span className="vs-evo-op">+</span>}
                              <VsSpriteIcon spriteKey={`item_${ing.key}`} size={16} />
                              <span>{ing.name}</span>
                            </span>
                          ))}
                          <span className="vs-evo-op">→</span>
                          <span className="vs-evo-part vs-evo-target">
                            <VsSpriteIcon spriteKey={`item_${evo.evolvedKey}`} size={16} />
                            <span>{evo.evolvedName}</span>
                          </span>
                        </div>
                      )}
                    </div>

                    <span style={{ fontSize: 11, fontWeight: 800, color: "#fff8dc", opacity: 0.78 }}>[{idx + 1}]</span>
                  </button>
                );
              })}
              <div style={{ textAlign: "center", fontSize: 11.5, color: "#e5e8f8", marginTop: 2, opacity: 0.9 }}>
                {lang === "vi" ? "Tăng May mắn để có cơ hội nhận 4 lựa chọn." : "Increase your Luck for a chance to get 4 choices."}
              </div>
            </div>

            <div style={{ padding: "8px 12px", borderTop: "2px solid rgba(240,206,86,0.45)", display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="vs-btn vs-btn--sm" disabled={rerollsLeft <= 0} onClick={() => { setBanishMode(false); onReroll(); }}>
                {t.reroll} ({rerollsLeft})
              </button>
              <button type="button" className="vs-btn vs-btn--slate vs-btn--sm" disabled={skipsLeft <= 0} onClick={() => { setBanishMode(false); onSkip(); }}>
                {t.skip} ({skipsLeft})
              </button>
              <button type="button" className={banishMode ? "vs-btn vs-btn--red vs-btn--sm" : "vs-btn vs-btn--gold vs-btn--sm"} disabled={banishesLeft <= 0} onClick={() => setBanishMode((v) => !v)}>
                {t.banish} ({banishesLeft})
              </button>
            </div>
          </div>
          {ribbon}
        </div>
      </div>
    </div>
  );
}
