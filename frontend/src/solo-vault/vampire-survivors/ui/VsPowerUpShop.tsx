import { useState } from "react";
import type { VsPowerUpKey, VsProfile } from "../../../contracts/vampire-survivors";
import {
  powerUpPrice,
  totalPowerUpRanks,
  VS_POWERUP_LIST,
  VS_POWERUP_MAP,
} from "../data/catalog-powerups";
import { VS_COPY, VS_POWERUP_NAMES, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface VsPowerUpShopProps {
  profile: VsProfile;
  lang: VsLang;
  busy: boolean;
  onBuy: (key: VsPowerUpKey) => void;
  onRefund: () => void;
  onBack: () => void;
}

export function VsPowerUpShop({
  profile,
  lang,
  busy,
  onBuy,
  onRefund,
  onBack,
}: VsPowerUpShopProps) {
  const t = VS_COPY[lang];
  const [selected, setSelected] = useState<VsPowerUpKey>("might");

  const totalRanks = totalPowerUpRanks(profile.powerUps);
  const def = VS_POWERUP_MAP[selected];
  const rank = profile.powerUps[selected] ?? 0;
  const isMax = rank >= def.maxRank;
  const price = isMax ? 0 : powerUpPrice(def.baseCost, rank, totalRanks);
  const canAfford = !isMax && profile.gold >= price;

  return (
    <>
      <header className="vs-topbar">
        <div className="vs-topbar-group">
          <button
            type="button"
            className="vs-btn vs-btn--sm"
            disabled={busy || profile.powerUpSpentGold <= 0}
            onClick={onRefund}
          >
            ↺ {t.refundAll} ({profile.powerUpSpentGold.toLocaleString()}g)
          </button>
        </div>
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
        <div className="vs-shop-layout">
          <div className="vs-panel" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            <div className="vs-panel-title">{t.powerupTitle}</div>
            <div className="vs-powerup-grid">
              {VS_POWERUP_LIST.map((item) => {
                const bought = profile.powerUps[item.key] ?? 0;
                const active = selected === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={active ? "vs-card-tile vs-card-tile--selected" : "vs-card-tile"}
                    onClick={() => setSelected(item.key)}
                  >
                    <span className="vs-card-name">{VS_POWERUP_NAMES[item.key][lang]}</span>
                    <span className="vs-icon-box" style={{ borderColor: item.accent }}>
                      <VsSpriteIcon spriteKey={`powerup_${item.key}`} size={34} fallback={item.icon} />
                    </span>
                    <div className="vs-rank-row" aria-label={`${bought}/${item.maxRank}`}>
                      {Array.from({ length: item.maxRank }, (_, i) => {
                        const filled = i < bought;
                        return (
                          <span
                            key={i}
                            className={filled ? "vs-rank-box vs-rank-box--filled" : "vs-rank-box"}
                          >
                            {filled ? "✓" : ""}
                          </span>
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="vs-panel vs-panel--dark vs-detail-bar">
            <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 220 }}>
              <span className="vs-icon-box" style={{ borderColor: def.accent, width: 52, height: 52, fontSize: 28 }}>
                <VsSpriteIcon spriteKey={`powerup_${def.key}`} size={40} fallback={def.icon} />
              </span>
              <div>
                <div style={{ fontWeight: 900, fontSize: 16, color: "#fff2a6" }}>
                  {VS_POWERUP_NAMES[selected][lang]}{" "}
                  <span style={{ fontSize: 12, color: "#9ec5ff" }}>
                    ({t.rankLabel} {rank}/{def.maxRank})
                  </span>
                </div>
                <div style={{ fontSize: 13, color: "#e5e9f5", marginTop: 2 }}>
                  {def.perRankLabel[lang]}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {isMax ? (
                <span className="vs-btn vs-btn--slate" style={{ pointerEvents: "none" }}>
                  ✓ {t.maxed}
                </span>
              ) : (
                <button
                  type="button"
                  className="vs-btn vs-btn--green"
                  disabled={busy || !canAfford}
                  onClick={() => onBuy(selected)}
                >
                  <span>{t.buy}</span>
                  <VsSpriteIcon spriteKey="coin_gold" size={18} />
                  <span>{price.toLocaleString()}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
