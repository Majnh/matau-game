import { lazy, useEffect, useState } from "react";
import { useI18n } from "../i18n/use-i18n";
import { premiumGames } from "./premiumGames";
import { PremiumShelf } from "./PremiumShelf";
import { SoloGate } from "./SoloGate";
import { BalatroCrtBackdrop } from "./shaders/BalatroCrtBackdrop";
import { useSoloStore } from "./store/soloStore";
import "./premium.css";
import { usePremiumAccess } from "./store/usePremiumAccess";
import "./vault.css";

const Admin = lazy(() => import("./SoloVaultApp"));

export default function Gate() {
  if (/^\/(solo\/)?admin\/?$/.test(location.pathname)) return <Admin/>;
  return <PremiumPortal/>;
}

function PremiumPortal() {
  const { locale, setLocale } = useI18n();
  const vi = locale === "vi";
  const crtEnabled = useSoloStore(s => s.prefs.crtEnabled);
  const access = usePremiumAccess();
  const [filter, setFilter] = useState("");
  const genres = new Map(premiumGames.map(g => [g.genre.en, g.genre[locale]]));
  const games = premiumGames.filter(g => !filter || g.genre.en === filter);
  const [slug, select] = useState(() => /^\/balatro\/?$/.test(location.pathname)
    ? "balatro" : new URLSearchParams(location.search).get("game"));
  const game = premiumGames.find(item => item.slug === slug);
  useEffect(() => {
    if (!access.pending && !access.member && slug) {
      history.replaceState(null, "", "/solo");
      select(null);
    }
    document.title = (access.member && game ? game.title : vi ? "Game cao cấp" : "Premium games") + " | MaTau";
  }, [access.pending, access.member, slug, vi, game]);

  if (access.member && game) return <game.App key={access.member.token} session={access.member}/>;
  if (!access.member && !access.pending) {
    return (
      <main className="solo-vault-root isolate relative min-h-dvh overflow-x-hidden antialiased" data-lang={locale}>
        <BalatroCrtBackdrop mood="gate" crtEnabled={crtEnabled} />
        <SoloGate lang={locale} onChangeLang={setLocale} />
      </main>
    );
  }
  return (
    <main className="sea-portal">
      <nav className="sea-nav">
        <a href="/">← {vi ? "Sảnh chính" : "Main lobby"}</a>
        <button onClick={() => setLocale(vi ? "en" : "vi")}>{vi ? "English" : "Tiếng Việt"}</button>
      </nav>
      <div className="sea-library">
        <span className="sea-brand">MATAU PREMIUM</span>
        <h1>{vi ? "Sảnh game cao cấp" : "Premium arcade"}</h1>
        {access.member && <div className="sea-filters">
          {[[ "", vi ? "Tất cả" : "All" ] as const, ...genres].map(([id, label]) => (
            <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>}
        <PremiumShelf access={access} games={games}/>
      </div>
    </main>
  );
}
