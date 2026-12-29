import { useState } from "react";
import type { SoloCatalog, SoloCommand, SoloSnapshot } from "../contracts/solo";
import { balatroSfx } from "./audio/balatroSfx";
import { ChangePassword } from "./ChangePassword";
import type { SoloLocale } from "./i18n/solo-i18n";
import { RunSetupModal } from "./modals/RunSetupModal";
import { BalatroLogoHeader } from "./SoloGateParts";
import { useSoloStore } from "./store/soloStore";

export interface TableProps {
  snapshot: SoloSnapshot;
  catalog: SoloCatalog;
  lang: SoloLocale;
  busy: boolean;
  onDispatch: (a: SoloCommand) => Promise<boolean>;
  onOpenOptions: () => void;
  onOpenGuide: () => void;
  onOpenCollection: () => void;
}

interface SoloMenuProps extends TableProps {
  isAdmin: boolean;
  username: string;
  onChangeLang: (lang: SoloLocale) => void;
  onResumeRun: () => void;
}

export function SoloMenu({
  snapshot,
  catalog,
  lang,
  isAdmin,
  username,
  busy,
  onDispatch,
  onChangeLang,
  onResumeRun,
  onOpenOptions,
  onOpenCollection,
}: SoloMenuProps) {
  const signOut = useSoloStore((s) => s.signOut);
  const session = useSoloStore((s) => s.session);
  const [playModalOpen, setPlayModalOpen] = useState(false);
  const hasSavedRun = Boolean(snapshot.run && snapshot.run.phase !== "GAME_OVER");
  const vi = lang === "vi";

  return (
    <main className="solo-menu-shell relative flex min-h-screen flex-col items-center justify-between px-4 py-6 text-white">
      <div className="my-auto flex flex-col items-center">
        <BalatroLogoHeader />
        {hasSavedRun && !playModalOpen && (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              balatroSfx.playButtonThock();
              if (await onDispatch({ type: "resumeRun" })) onResumeRun();
            }}
            className="solo-btn solo-btn-green mt-1 px-7 py-2 text-lg shadow-xl"
          >
            ▶ {vi ? `TIẾP TỤC RUN (ANTE ${snapshot.run!.ante}/8)` : `CONTINUE RUN (ANTE ${snapshot.run!.ante}/8)`}
          </button>
        )}
      </div>

      {/* Authentic Balatro Bottom Menu Dock (Ref 07) */}
      <nav className="solo-menu-dock w-full max-w-6xl items-end gap-3">
        <div className="solo-panel flex flex-wrap items-center gap-2.5 px-3.5 py-2">
          <div>
            <div className="text-[11px] uppercase text-slate-300">{vi ? "Tài khoản" : "Account"}</div>
            <div className="max-w-32 truncate text-base font-bold text-[#f3b958]" title={username}>{username}</div>
          </div>
          {session?.role === "PLAYER" && <ChangePassword session={session} lang={lang} compact />}
          <button type="button" onClick={signOut} className="solo-btn solo-btn-slate px-2.5 py-1 text-xs">
            {vi ? "Đăng xuất" : "Sign out"}
          </button>
          {(isAdmin || session?.role === "ADMIN") && (
            <a href="/admin" className="solo-btn solo-btn-gold px-2.5 py-1 text-xs no-underline">
              {isAdmin ? "OWNER" : "ADMIN"}
            </a>
          )}
        </div>

        <div className="solo-menu-actions solo-panel flex flex-wrap items-center justify-center gap-2.5 px-4 py-2.5">
          <button
            type="button"
            onClick={() => { balatroSfx.playButtonThock(); setPlayModalOpen(true); }}
            className="solo-btn solo-btn-blue min-w-32 px-7 py-2.5 text-xl sm:text-2xl"
          >
            {vi ? "VÁN MỚI" : "NEW RUN"}
          </button>
          <button
            type="button"
            onClick={() => { balatroSfx.playButtonThock(); onOpenOptions(); }}
            className="solo-btn solo-btn-orange px-4 py-2.5 text-base"
          >
            {vi ? "CÀI ĐẶT" : "OPTIONS"}
          </button>
          <a href="/solo" className="solo-btn solo-btn-red px-4 py-2.5 text-base no-underline">
            {vi ? "THƯ VIỆN" : "LIBRARY"}
          </a>
          <button
            type="button"
            onClick={() => { balatroSfx.playButtonThock(); onOpenCollection(); }}
            className="solo-btn solo-btn-green px-4 py-2.5 text-base"
          >
            {vi ? "BỘ SƯU TẬP" : "COLLECTION"} ({snapshot.profile.discoveryPercent}%)
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            balatroSfx.playButtonThock();
            onChangeLang(lang === "vi" ? "en" : "vi");
          }}
          className="solo-panel solo-btn solo-btn-slate px-3.5 py-2.5 text-sm"
        >
          🌐 {lang === "vi" ? "Tiếng Việt" : "English"}
        </button>
      </nav>

      <RunSetupModal
        open={playModalOpen}
        defaultTab="new"
        onClose={() => setPlayModalOpen(false)}
        snapshot={snapshot}
        catalog={catalog}
        lang={lang}
        isAdmin={isAdmin}
        busy={busy}
        onDispatch={onDispatch}
        onResumeRun={onResumeRun}
      />
    </main>
  );
}
