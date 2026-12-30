import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronDown, Settings } from "lucide-react";
import { ENV } from "../../config/env";
import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import { AuthModal, type AuthTab } from "../../solo-vault/AuthModal";
import { usePremiumAccess } from "../../solo-vault/store/usePremiumAccess";
import "../../styles/aurora-shell.css";

interface HeaderProps {
  premium?: boolean;
  debugQuad?: boolean;
  onExitDebug?: () => void;
}

export function AuroraHeader({ premium, debugQuad, onExitDebug }: HeaderProps) {
  const { locale, setLocale, t } = useI18n();
  const vi = locale === "vi";
  const openTour = useUiPrefs((s) => s.openTour);
  const setSettingsOpen = useUiPrefs((s) => s.setSettingsOpen);
  const help = vi ? "Cách chơi" : "How to play";
  const [brandLead, ...brandRest] = ENV.BRAND_NAME.split(" ");

  return (
    <header className="aurora-header glass-bar">
      <a className="aurora-brand" translate="no" href="/">
        <span>✦</span>
        {brandLead}
        {brandRest.length > 0 && <em className="aurora-brand-sub not-italic"> {brandRest.join(" ")}</em>}
      </a>
      <nav className="aurora-tabs" aria-label={vi ? "Chuyển sảnh" : "Lobbies"}>
        <a href="/" aria-current={!premium ? "page" : undefined}>
          {vi ? "Sảnh Chính" : "Main Lobby"}
        </a>
        {ENV.SOLO_ENABLED && (
          <a href="/solo" aria-current={premium ? "page" : undefined}>
            👑 {vi ? "Game Cao Cấp" : "Premium VIP"}
          </a>
        )}
      </nav>
      <div className="aurora-tools">
        {debugQuad && <button type="button" onClick={onExitDebug}>{t("exitDebug")}</button>}
        <button type="button" data-tour-btn onClick={openTour} aria-label={help} title={help}>
          <BookOpen size={16} />
          <span className="aurora-help">{help}</span>
        </button>
        <button type="button" onClick={() => setLocale(vi ? "en" : "vi")} title={t("language")}>
          {vi ? "🇻🇳 VI" : "🇬🇧 EN"}
        </button>
        <button type="button" aria-label={t("settings")} title={t("settings")} onClick={() => setSettingsOpen(true)}>
          <Settings size={17} />
        </button>
        {ENV.SOLO_ENABLED && <Account />}
      </div>
    </header>
  );
}

function Account() {
  const { locale } = useI18n();
  const vi = locale === "vi";
  const { member, pending, failed, retry, signOut } = usePremiumAccess();
  const [tab, setTab] = useState<AuthTab | null>(null);
  const [expanded, expand] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!member) expand(false);
    else if (tab === "login") setTab(null);
  }, [member, tab]);

  useEffect(() => {
    if (!expanded) return;
    function outside(event: Event) {
      if (!container.current?.contains(event.target as Node)) expand(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        expand(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [expanded]);

  return (
    <div className="aurora-account" ref={container}>
      {member ? (
        <>
          <button type="button" className="aurora-chip" ref={trigger} aria-expanded={expanded} onClick={() => expand(!expanded)}>
            👑 <span translate="no" title={member.username}>{member.username}</span>
            {(member.role === "OWNER" || member.role === "ADMIN") && <small>{member.role}</small>}
            <ChevronDown size={14} />
          </button>
          {expanded && (
            <div className="aurora-menu glass-panel">
              {(member.role === "OWNER" || member.role === "ADMIN") && (
                <a href="/admin">🛡️ {vi ? "Trang Quản Trị Admin" : "Admin panel"}</a>
              )}
              <button type="button" onClick={() => { expand(false); setTab("change"); }}>
                🔑 {vi ? "Đổi mật khẩu" : "Change password"}
              </button>
              <button type="button" onClick={() => { expand(false); signOut(); }}>
                {vi ? "Đăng xuất" : "Sign out"}
              </button>
            </div>
          )}
        </>
      ) : pending ? (
        <button type="button" disabled={!failed} onClick={retry}>
          {failed ? (vi ? "Thử lại" : "Retry") : "…"}
        </button>
      ) : (
        <button type="button" className="mint-cta" onClick={() => setTab("login")}>
          🔑 {vi ? "Đăng nhập" : "Sign in"}
        </button>
      )}
      <AuthModal
        open={!!tab && (tab !== "login" || !member)}
        initialTab={tab ?? undefined}
        onClose={() => setTab(null)}
      />
    </div>
  );
}
