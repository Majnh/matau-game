import type { VsProfile } from "../../../contracts/vampire-survivors";
import type { SoloRole } from "../../../contracts/solo";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface VsMainMenuProps {
  profile: VsProfile;
  role: SoloRole;
  lang: VsLang;
  busy: boolean;
  onStartSolo: () => void;
  onOpenCoop: () => void;
  onOpenPowerUps: () => void;
  onOpenOptions: () => void;
  onOpenCompendium: (tab: "collection" | "unlocks" | "bestiary") => void;
  onToggleMaster: () => void;
}

const SHOWCASE_HEROES = [
  "hero_antonio",
  "hero_imelda",
  "hero_pasqualina",
  "hero_gennaro",
  "hero_arca",
  "hero_porta",
  "hero_poe",
  "hero_krochi",
];

export function VsMainMenu({
  profile,
  role,
  lang,
  busy,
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
      <header className="vs-topbar">
        <div className="vs-topbar-group">
          <button type="button" className="vs-btn vs-btn--slate vs-btn--sm" onClick={onOpenOptions}>
            {t.options}
          </button>
        </div>
        <div className="vs-topbar-group vs-topbar-group--center">
          <div className="vs-gold-pill" title={lang === "vi" ? "Vàng" : "Gold"}>
            <VsSpriteIcon spriteKey="coin_gold" size={22} fallback="🪙" />
            <span>{Math.floor(profile.gold).toLocaleString()}</span>
          </div>
        </div>
        <div className="vs-topbar-group vs-topbar-group--right">
          <a href="/solo" className="vs-btn vs-btn--red vs-btn--sm">
            {t.backToVault}
          </a>
        </div>
      </header>

      <main className="vs-menu-stage">
        <div className="vs-logo-wrap">
          <h1 className="vs-pixel-title vs-logo-main">VAMPIRE<br />SURVIVORS</h1>
          <p className="vs-logo-sub">MaTau Vault · {lang === "vi" ? "Phiên bản Gothic" : "Gothic Edition"}</p>
        </div>

        <div className="vs-menu-heroes" aria-hidden="true">
          {SHOWCASE_HEROES.map((key, idx) => (
            <div key={key} style={{ transform: `translateY(${idx % 2 === 0 ? 0 : -5}px)` }}>
              <VsSpriteIcon spriteKey={key} size={46} />
            </div>
          ))}
        </div>

        <div className="vs-menu-cta-row">
          <button type="button" className="vs-btn vs-btn--green vs-btn--lg" onClick={onStartSolo}>
            {t.startSolo}
          </button>
          <button type="button" className="vs-btn vs-btn--purple vs-btn--lg" onClick={onOpenCoop}>
            <span>{t.coopOnline}</span>
            <span className="vs-coop-badge">{t.coopLiveBadge}</span>
          </button>
        </div>

        <nav className="vs-menu-bottom" aria-label={lang === "vi" ? "Trình đơn" : "Menu"}>
          <button type="button" className="vs-btn vs-btn--gold" onClick={onOpenPowerUps}>
            <VsSpriteIcon spriteKey="powerup_might" size={20} />
            <span>{t.powerup}</span>
          </button>
          <button type="button" className="vs-btn" onClick={() => onOpenCompendium("collection")}>
            <VsSpriteIcon spriteKey="item_king_bible" size={20} />
            <span>{t.collection}</span>
          </button>
          <button type="button" className="vs-btn" onClick={() => onOpenCompendium("unlocks")}>
            <VsSpriteIcon spriteKey="item_crown" size={20} />
            <span>{t.unlocks}</span>
          </button>
          <button type="button" className="vs-btn" onClick={() => onOpenCompendium("bestiary")}>
            <VsSpriteIcon spriteKey="item_skull_omaniac" size={20} />
            <span>{t.bestiary}</span>
          </button>
          {role === "OWNER" && (
            <button
              type="button"
              className={profile.unlockAll ? "vs-btn vs-btn--purple" : "vs-btn vs-btn--red"}
              disabled={busy}
              title={t.masterTip}
              onClick={onToggleMaster}
            >
              {profile.unlockAll ? t.masterOn : t.masterOff}
            </button>
          )}
        </nav>
      </main>
    </>
  );
}
