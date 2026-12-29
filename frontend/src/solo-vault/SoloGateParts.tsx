import { balatroSfx } from "./audio/balatroSfx";
import { ENV } from "../config/env";
import { BalatroPlayingCard } from "./cards/BalatroPlayingCard";
import { BALATRO_SPRITE_PATH } from "./cards/sprites";
import type { SoloLocale } from "./i18n/solo-i18n";

/**
 * Balatro logo floating over the red-blue CRT vortex.
 * Matches docs/references/solo-balatro/01_main_menu_vault_gate.jpg & 07_yt_intro_menu_jimbo.jpg.
 */
export function BalatroLogoHeader({ compact = false }: { compact?: boolean }) {
  if (!ENV.SOLO_SPRITES) {
    return (
      <h1 className={`text-center font-display font-black tracking-tight text-amber-200 ${compact ? "mb-3 text-3xl" : "mb-5 text-5xl"}`}>
        Balatro
      </h1>
    );
  }
  return (
    <div className={`relative flex flex-col items-center justify-center select-none ${compact ? "mb-3" : "mb-5"}`}>
      <img
        src={`${BALATRO_SPRITE_PATH}/Balatro-logo.png`}
        alt="BALATRO"
        className={`solo-idle-float object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.82)] ${
          compact ? "w-64 sm:w-80" : "w-72 sm:w-[410px]"
        }`}
      />
    </div>
  );
}

export function GateShowcasePanel({
  lang,
  onBack,
}: {
  lang: SoloLocale;
  onBack: () => void;
}) {
  const vi = lang === "vi";
  return (
    <div className="space-y-3 pt-1">
      <div className="text-center text-base font-bold text-[#f3b958]">
        {vi ? "4 hiệu ứng bài" : "4 card editions"}
      </div>
      <div className="flex flex-wrap justify-center gap-2.5 py-2">
        <BalatroPlayingCard
          size="md"
          lang={lang}
          card={{ id: 1, rank: 14, suit: 3, edition: "foil", extraChips: 0, debuffed: false, faceDown: false }}
        />
        <BalatroPlayingCard
          size="md"
          lang={lang}
          card={{ id: 2, rank: 14, suit: 0, edition: "holo", seal: "red", extraChips: 0, debuffed: false, faceDown: false }}
        />
        <BalatroPlayingCard
          size="md"
          lang={lang}
          card={{ id: 3, rank: 13, suit: 2, edition: "polychrome", enhancement: "mult", extraChips: 0, debuffed: false, faceDown: false }}
        />
        <BalatroPlayingCard
          size="md"
          lang={lang}
          card={{ id: 4, rank: 14, suit: 1, edition: "negative", seal: "gold", extraChips: 0, debuffed: false, faceDown: false }}
        />
      </div>
      <button type="button" onClick={onBack} className="solo-btn solo-btn-blue w-full py-2.5 text-base">
        {vi ? "Quay lại Đăng Nhập" : "Back to Sign In"}
      </button>
    </div>
  );
}

export function GateBottomDock({
  lang,
  onChangeLang,
  onToggleShowcase,
  onOpenOptions,
}: {
  lang: SoloLocale;
  onChangeLang: (l: SoloLocale) => void;
  onToggleShowcase: () => void;
  onOpenOptions: () => void;
}) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
      <div className="solo-panel flex flex-wrap items-center justify-center gap-2.5 px-4 py-2.5">
        <button
          type="button"
          onClick={() => {
            balatroSfx.playButtonThock();
            onToggleShowcase();
          }}
          className="solo-btn solo-btn-green min-w-28 px-4 py-2 text-sm sm:text-base"
        >
          COLLECTION
        </button>
        <button
          type="button"
          onClick={() => {
            balatroSfx.playButtonThock();
            onOpenOptions();
          }}
          className="solo-btn solo-btn-orange min-w-28 px-4 py-2 text-sm sm:text-base"
        >
          OPTIONS
        </button>
        <a
          href="/"
          className="solo-btn solo-btn-red min-w-24 px-4 py-2 text-sm sm:text-base no-underline"
        >
          QUIT
        </a>
      </div>

      <button
        type="button"
        onClick={() => {
          balatroSfx.playButtonThock();
          onChangeLang(lang === "vi" ? "en" : "vi");
        }}
        className="solo-panel solo-btn solo-btn-slate px-4 py-2.5 text-sm"
      >
        🌐 {lang === "vi" ? "Tiếng Việt" : "English"}
      </button>
    </div>
  );
}

export function PremiumHeader({ vi }: { vi: boolean }) {
  return (
        <header className="mb-8 text-center">
          <div className="text-sm font-black tracking-widest text-amber-300">MATAU</div>
          <h1 className="my-2 text-3xl font-black">{vi ? "Game cao cấp" : "Premium games"}</h1>
          <p className="text-sm text-slate-200">{vi ? "Đăng nhập để xem toàn bộ thư viện." : "Sign in to see the full library."}</p>
        </header>
  );
}

export function PremiumLinks({ vi, onChangeLang }: { vi: boolean; onChangeLang: (lang: SoloLocale) => void }) {
  return (
        <div className="mt-8 flex gap-8 font-bold">
          <a href="/">{vi ? "← Sảnh chính" : "← Main lobby"}</a>
          <button type="button" onClick={() => onChangeLang(vi ? "en" : "vi")}>{vi ? "English" : "Tiếng Việt"}</button>
        </div>
  );
}
