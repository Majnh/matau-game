import { useMemo, useState } from "react";
import type { VsProfile } from "../../../contracts/vampire-survivors";
import { characterPrice, computeHeroStats, VS_CHARACTER_MAP, VS_CHARACTERS } from "../data/catalog-characters";
import { VS_WEAPONS } from "../data/catalog-weapons";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";
import { VsStatSidebar } from "./VsStatSidebar";

export interface VsCharSelectProps {
  profile: VsProfile;
  lang: VsLang;
  busy: boolean;
  initialCharKey: string;
  onBuyCharacter: (charKey: string) => void;
  onConfirm: (charKey: string) => void;
  onBack: () => void;
}

export function VsCharSelect({
  profile,
  lang,
  busy,
  initialCharKey,
  onBuyCharacter,
  onConfirm,
  onBack,
}: VsCharSelectProps) {
  const t = VS_COPY[lang];
  const [selected, setSelected] = useState(VS_CHARACTER_MAP[initialCharKey] ? initialCharKey : "antonio");

  const def = VS_CHARACTER_MAP[selected] ?? VS_CHARACTERS[0]!;
  const unlocked = profile.unlockedChars.includes(def.key);
  const owned = profile.purchasedChars.includes(def.key);
  const ownedExtraCount = Math.max(0, profile.purchasedChars.length - 1);
  const price = characterPrice(def.baseCost, ownedExtraCount);
  const canAfford = unlocked && !owned && profile.gold >= price;
  const startWeapon = VS_WEAPONS[def.startingWeapon];

  const previewStats = useMemo(() => computeHeroStats(def.key, 1, profile.powerUps, []), [def.key, profile.powerUps]);

  return (
    <>
      <header className="vs-topbar">
        <div className="vs-topbar-group" />
        <div className="vs-topbar-group vs-topbar-group--center">
          <div className="vs-gold-pill">
            <VsSpriteIcon spriteKey="coin_gold" size={22} fallback="🪙" />
            <span>{Math.floor(profile.gold).toLocaleString()}</span>
          </div>
        </div>
        <div className="vs-topbar-group vs-topbar-group--right">
          <button type="button" className="vs-btn vs-btn--red vs-btn--sm" onClick={onBack}>
            {t.back}
          </button>
        </div>
      </header>

      <div className="vs-screen-body">
        <div className="vs-char-layout">
          <VsStatSidebar stats={previewStats} lang={lang} title={`${def.name} · Lv.1`} />

          <div style={{ display: "flex", flexDirection: "column", gap: 10, minHeight: 0 }}>
            <div className="vs-panel" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              <div className="vs-panel-title">{t.charSelectTitle}</div>
              <div className="vs-char-grid">
                {VS_CHARACTERS.map((char) => {
                  const isUnlocked = profile.unlockedChars.includes(char.key);
                  const isOwned = profile.purchasedChars.includes(char.key);
                  const isSelected = selected === char.key;
                  const cPrice = characterPrice(char.baseCost, ownedExtraCount);
                  const wDef = VS_WEAPONS[char.startingWeapon];
                  return (
                    <button
                      key={char.key}
                      type="button"
                      className={
                        isSelected
                          ? "vs-card-tile vs-card-tile--selected"
                          : !isUnlocked
                            ? "vs-card-tile vs-card-tile--locked"
                            : "vs-card-tile"
                      }
                      onClick={() => setSelected(char.key)}
                    >
                      <span className="vs-card-name" style={{ alignSelf: "flex-start" }}>{isUnlocked ? char.name : "???"}</span>
                      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", width: "100%", padding: "2px 4px" }}>
                        <VsSpriteIcon
                          spriteKey={char.spriteKey}
                          palette={char.palette}
                          size={46}
                          silhouette={!isUnlocked}
                        />
                        {isUnlocked && wDef && (
                          <span
                            title={wDef.name}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              background: "#161c28",
                              border: "1px solid #d4b85e",
                              padding: 2,
                              borderRadius: 2,
                            }}
                          >
                            <VsSpriteIcon spriteKey={`item_${wDef.key}`} size={20} fallback={wDef.icon} />
                          </span>
                        )}
                      </div>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 900,
                          color: isOwned ? "#d9ffe0" : isUnlocked ? "#ffef66" : "#d1d5db",
                          textShadow: "1px 1px 0 #000",
                        }}
                      >
                        {isOwned ? `✓ ${t.owned}` : isUnlocked ? (<><VsSpriteIcon spriteKey="coin_gold" size={14} /><span>{cPrice.toLocaleString()}</span></>) : t.locked}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="vs-panel vs-panel--dark vs-detail-bar">
              <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 230 }}>
                <VsSpriteIcon spriteKey={def.spriteKey} palette={def.palette} size={52} silhouette={!unlocked} />
                <div>
                  <div style={{ fontWeight: 900, fontSize: 16, color: "#fff3b0" }}>
                    {unlocked ? `${def.name} ${def.surname}` : "???"}
                    {unlocked && startWeapon && (
                      <span style={{ marginLeft: 8, fontSize: 12, color: "#93c5fd", display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <VsSpriteIcon spriteKey={`item_${startWeapon.key}`} size={18} fallback={startWeapon.icon} />
                        {startWeapon.name}
                        {def.key === "pugnala" ? " + " + VS_WEAPONS.eight_sparrow!.name : ""}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: "#e5e9f5", marginTop: 3 }}>
                    {unlocked ? def.passiveDesc[lang] : `🔒 ${def.unlockHint[lang]}`}
                  </div>
                </div>
              </div>

              <div>
                {owned ? (
                  <button type="button" className="vs-btn vs-btn--green vs-btn--lg" onClick={() => onConfirm(def.key)}>
                    {t.confirm} →
                  </button>
                ) : unlocked ? (
                  <button
                    type="button"
                    className="vs-btn vs-btn--gold vs-btn--lg"
                    disabled={busy || !canAfford}
                    onClick={() => onBuyCharacter(def.key)}
                  >
                    <span>{t.buyChar}</span>
                    <VsSpriteIcon spriteKey="coin_gold" size={18} />
                    <span>{price.toLocaleString()}</span>
                  </button>
                ) : (
                  <span className="vs-btn vs-btn--slate" style={{ pointerEvents: "none" }}>
                    🔒 {t.locked}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
