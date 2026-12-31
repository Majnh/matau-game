import { VsPages } from "./VsPages";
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
        <div className="vs-gold-pill">
          <VsSpriteIcon spriteKey="coin_gold" size={24} fallback="🪙" />
          <span>{Math.floor(profile.gold).toLocaleString()}</span>
        </div>
        <button type="button" className="vs-btn vs-btn--red vs-btn--sm" onClick={onBack}>
          {t.back}
        </button>
      </header>

      <div className="vs-screen-body">
        <div className="vs-char-layout">
          <VsStatSidebar stats={previewStats} lang={lang} />

          <div className="vs-char-main">
            <div className="vs-panel" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
              <div className="vs-panel-title">{t.charSelectTitle}</div>

              <VsPages lang={lang} cellWidth={135} rowHeight={82} className="vs-char-grid">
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
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", gap: 4 }}>
                        <span className="vs-card-name" style={{ textAlign: "left" }}>{char.name}</span>
                        {!isOwned && isUnlocked && (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 2, fontSize: 10.5, fontWeight: 900, color: "#ffef66", textShadow: "1px 1px 0 #000" }}>
                            <VsSpriteIcon spriteKey="coin_gold" size={12} />
                            {cPrice.toLocaleString()}
                          </span>
                        )}
                      </div>

                      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", width: "100%", padding: "4px 2px 0" }}>
                        <VsSpriteIcon spriteKey={char.spriteKey} palette={char.palette} size={50} silhouette={!isUnlocked} />
                        {wDef && (
                          <VsSpriteIcon spriteKey={`item_${wDef.key}`} size={26} fallback={wDef.icon} />
                        )}
                      </div>
                    </button>
                  );
                })}
              </VsPages>

              {/* Embedded Character Info Strip inside the Character Selection Window (Screenshot #2) */}
              <div className="vs-embed-desc">
                <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 220 }}>
                  <div style={{ fontWeight: 800, fontSize: 15, color: "#ffffff" }}>
                    {unlocked ? `${def.name} ${def.surname}` : def.name}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <VsSpriteIcon spriteKey={def.spriteKey} palette={def.palette} size={48} silhouette={!unlocked} />
                    {startWeapon && (
                      <span className="vs-icon-box" style={{ width: 40, height: 40 }} title={startWeapon.name}>
                        <VsSpriteIcon spriteKey={`item_${startWeapon.key}`} size={30} fallback={startWeapon.icon} />
                      </span>
                    )}
                    <div style={{ fontSize: 13, lineHeight: 1.35, color: "#ffffff", flex: 1 }}>
                      {unlocked ? def.passiveDesc[lang] : def.unlockHint[lang]}
                      {unlocked && def.key === "pugnala" && (
                        <span style={{ display: "block", fontSize: 11.5, color: "#ffef66" }}>
                          + {VS_WEAPONS.eight_sparrow!.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="vs-char-footer">
              {owned ? (
                <button type="button" className="vs-btn vs-btn--green vs-btn--lg" style={{ minWidth: 190 }} onClick={() => onConfirm(def.key)}>
                  {t.confirm}
                </button>
              ) : unlocked ? (
                <button
                  type="button"
                  className="vs-btn vs-btn--gold vs-btn--lg"
                  style={{ minWidth: 190 }}
                  disabled={busy || !canAfford}
                  onClick={() => onBuyCharacter(def.key)}
                >
                  <span>{t.buyChar}</span>
                  <VsSpriteIcon spriteKey="coin_gold" size={18} />
                  <span>{price.toLocaleString()}</span>
                </button>
              ) : (
                <span className="vs-btn vs-btn--slate vs-btn--lg" style={{ minWidth: 190, pointerEvents: "none" }}>
                  {t.locked}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
