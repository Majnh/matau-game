import type { VsProfile } from "../../../contracts/vampire-survivors";
import type { SoloRole } from "../../../contracts/solo";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface VsMainMenuProps {
  profile: VsProfile;
  role: SoloRole;
  lang: VsLang;
  busy: boolean;
  onLanguage: (language: VsLang) => void;
  onStartSolo: () => void;
  onOpenCoop: () => void;
  onOpenPowerUps: () => void;
  onOpenOptions: () => void;
  onOpenCompendium: (tab: "collection" | "unlocks" | "bestiary") => void;
  onToggleMaster: () => void;
}

export function VsMainMenu({
  profile,
  role,
  lang,
  busy,
  onLanguage,
  onStartSolo,
  onOpenCoop,
  onOpenPowerUps,
  onOpenOptions,
  onOpenCompendium,
  onToggleMaster,
}: VsMainMenuProps) {
  const t = VS_COPY[lang];

  return (
    <>
      {/* Exact 1:1 Centered Top Trio: [QUIT] [GOLD BAG | 557] [OPTIONS] */}
      <header className="vs-topbar">
        <a href="/solo" className="vs-btn vs-btn--red vs-btn--sm">
          {lang === "vi" ? "THOÁT" : "QUIT"}
        </a>
        <div className="vs-gold-pill" title={lang === "vi" ? "Vàng" : "Gold"}>
          <VsSpriteIcon spriteKey="coin_gold" size={24} fallback="🪙" />
          <span>{Math.floor(profile.gold).toLocaleString()}</span>
        </div>
        <button type="button" className="vs-btn vs-btn--sm" onClick={onOpenOptions}>
          {t.options}
        </button>
      </header>

      <main className="vs-menu-stage">
        <div className="vs-logo-wrap">
          <h1 className="vs-pixel-title vs-logo-main">
            VAMPIRE
            <br />
            SURVIVORS
          </h1>
        </div>

        {/* Exact 1:1 Center Pyramid: - [ START ] - above [COLLECTION] [POWER UP] [UNLOCKS] */}
        <div className="vs-menu-center">
          <div className="vs-start-wrap">
            <span className="vs-start-tick" aria-hidden="true" />
            <button type="button" className="vs-btn vs-start-btn" onClick={onStartSolo}>
              {lang === "vi" ? "BẮT ĐẦU" : "START"}
            </button>
            <span className="vs-start-tick" aria-hidden="true" />
          </div>

          <button type="button" className="vs-btn vs-btn--purple vs-btn--sm" onClick={onOpenCoop}>
            <span>{t.coopOnline}</span>
            <span className="vs-coop-badge">{t.coopLiveBadge}</span>
          </button>

          <nav className="vs-menu-pyramid" aria-label={lang === "vi" ? "Trình đơn" : "Menu"}>
            <button type="button" className="vs-btn vs-menu-side-btn" onClick={() => onOpenCompendium("collection")}>
              {t.collection}
            </button>
            <button type="button" className="vs-btn vs-btn--green vs-powerup-cta" onClick={onOpenPowerUps}>
              {t.powerup}
            </button>
            <button type="button" className="vs-btn vs-menu-side-btn" onClick={() => onOpenCompendium("unlocks")}>
              {t.unlocks}
            </button>
          </nav>

          <div className="vs-menu-pills">
            <button type="button" className="vs-btn vs-btn--pill" disabled={busy} onClick={() => onLanguage(lang === "vi" ? "en" : "vi")}>
              {lang === "vi" ? "English" : "Tiếng Việt"}
            </button>
            <button type="button" className="vs-btn vs-btn--pill" onClick={() => onOpenCompendium("bestiary")}>
              {t.bestiary}
            </button>
            {role === "OWNER" && (
              <button
                type="button"
                className={profile.unlockAll ? "vs-btn vs-btn--purple vs-btn--pill" : "vs-btn vs-btn--red vs-btn--pill"}
                disabled={busy}
                title={t.masterTip}
                onClick={onToggleMaster}
              >
                {profile.unlockAll ? t.masterOn : t.masterOff}
              </button>
            )}
          </div>
        </div>

        <span className="vs-version-tag">v1.12 · MaTau</span>
      </main>
    </>
  );
}
