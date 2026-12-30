import { lazy, useEffect, useState } from "react";
import { AuroraHeader } from "../components/aurora/AuroraHeader";
import { SettingsModal } from "../components/balatro-ui/SettingsModal";
import { OnboardingTour } from "../components/onboarding/OnboardingTour";
import { ENV } from "../config/env";
import { useI18n, useUiPrefs } from "../i18n/use-i18n";
import { AuthModal } from "./AuthModal";
import { premiumGames } from "./premiumGames";
import { PremiumShelf } from "./PremiumShelf";
import { PremiumAccessProvider, usePremiumAccess } from "./store/usePremiumAccess";
import { useSoloAccessCheck } from "./store/useSoloAccessCheck";
import "./vault.css";

const Admin = lazy(() => import("./SoloAdminPanel").then((m) => ({ default: m.SoloAdminPanel })));
const adminRoute = /^\/(solo\/)?admin\/?$/.test(location.pathname);

export default function Gate() {
  return (
    <PremiumAccessProvider>
      {adminRoute ? <AdminRoute /> : <PremiumPortal />}
    </PremiumAccessProvider>
  );
}

function SessionCheck() {
  const { locale } = useI18n();
  const lowMotion = useUiPrefs((s) => s.lowMotion);
  const { failed, retry, signOut } = usePremiumAccess();
  const vi = locale === "vi";
  return (
    <div className="aurora-shell grid place-items-center" data-premium="true" data-low-motion={lowMotion}>
      <div role="status" className="glass-panel grid gap-4 p-6 text-center">
        {!failed ? (
          <span>{vi ? "Đang kiểm tra tài khoản…" : "Checking account…"}</span>
        ) : (
          <>
            <span>{vi ? "Không thể xác minh tài khoản." : "Couldn’t verify your account."}</span>
            <button type="button" className="mint-cta" onClick={retry}>
              {vi ? "Thử lại" : "Retry"}
            </button>
            <button type="button" className="glass-btn" onClick={signOut}>
              {vi ? "Đăng xuất" : "Sign out"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function AdminRoute() {
  const { locale } = useI18n();
  const { member, pending, signOut } = usePremiumAccess();
  const lowMotion = useUiPrefs((s) => s.lowMotion);
  useSoloAccessCheck(member, true);
  useEffect(() => {
    document.title = "Admin | " + ENV.BRAND_NAME;
  }, []);

  if (pending) return <SessionCheck />;
  if (member) {
    return (
      <div className="aurora-shell" data-premium="true" data-low-motion={lowMotion} data-lang={locale}>
        <AuroraHeader premium />
        <Admin key={member.token} session={member} lang={locale} onSignOut={signOut} />
        <OnboardingTour />
        <SettingsModal />
      </div>
    );
  }
  return (
    <div className="aurora-shell" data-premium="true" data-low-motion={lowMotion}>
      <AuthModal open initialTab="admin" onClose={() => location.replace("/solo")} />
    </div>
  );
}

function PremiumPortal() {
  const { locale } = useI18n();
  const lowMotion = useUiPrefs((s) => s.lowMotion);
  const { member, pending } = usePremiumAccess();
  const [slug, select] = useState(() =>
    /^\/balatro\/?$/.test(location.pathname)
      ? "balatro"
      : /^\/vampire-survivors\/?$/.test(location.pathname)
        ? "vampire-survivors"
        : new URLSearchParams(location.search).get("game")
  );
  const game = premiumGames.find((item) => item.slug === slug);
  const [login, setLogin] = useState(false);

  useEffect(() => {
    if (slug && !pending && (!member || !game)) {
      history.replaceState(null, "", "/solo");
      select(null);
      setLogin(!member);
    }
    const title = member && game ? game.title : locale === "vi" ? "Sảnh Game Cao Cấp" : "Premium Games";
    document.title = title + " | " + ENV.BRAND_NAME;
  }, [pending, member, slug, locale, game]);

  if (game && pending) return <SessionCheck />;
  if (game && member) return <game.App key={member.token} session={member} />;

  return (
    <div className="aurora-shell" data-premium="true" data-low-motion={lowMotion}>
      <AuroraHeader premium />
      <main>
        <PremiumShelf />
      </main>
      <AuthModal open={login && !member} onClose={() => setLogin(false)} />
      <OnboardingTour />
      <SettingsModal />
    </div>
  );
}
