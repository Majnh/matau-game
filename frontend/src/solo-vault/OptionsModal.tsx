import { useState } from "react";
import { balatroSfx } from "./audio/balatroSfx";
import { ChangePassword } from "./ChangePassword";
import type { SoloLocale } from "./i18n/solo-i18n";
import { exitFullscreenMode, requestLandscapeFullscreen, useMobileViewport } from "./modals/MobileRotatePrompt";
import { useSoloStore } from "./store/soloStore";

interface OptionsModalProps {
  open: boolean;
  onClose: () => void;
  lang: SoloLocale;
  onChangeLang: (lang: SoloLocale) => void;
  onOpenNewRun?: () => void;
  onQuickRestart?: () => void;
  onGoMenu?: () => void;
  isAdmin?: boolean;
}

export function OptionsModal({
  open,
  onClose,
  lang,
  onChangeLang,
  onOpenNewRun,
  onQuickRestart,
  onGoMenu,
  isAdmin = false,
}: OptionsModalProps) {
  const prefs = useSoloStore((s) => s.prefs);
  const updatePrefs = useSoloStore((s) => s.updatePrefs);
  const signOut = useSoloStore((s) => s.signOut);
  const session = useSoloStore((s) => s.session);
  const busy = useSoloStore((s) => s.busy);
  const { isTouch } = useMobileViewport();
  const [volumeDraft, setVolumeDraft] = useState<number | null>(null);
  const commitVolume = () => {
    if (volumeDraft !== null && volumeDraft !== prefs.volume) updatePrefs({ volume: volumeDraft });
    setVolumeDraft(null);
  };

  if (!open) return null;
  const vi = lang === "vi";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-75 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="solo-panel flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col p-5 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b-2 border-[#455458] pb-3">
          <h2 className="text-2xl font-bold tracking-wider text-[#ff9a00]">
            {vi ? "CÀI ĐẶT / OPTIONS" : "OPTIONS"}
          </h2>
          <button type="button" onClick={() => { balatroSfx.playButtonThock(); onClose(); }} className="solo-btn solo-btn-red px-3 py-1 text-sm">
            ✕
          </button>
        </div>

        <fieldset disabled={busy} className="mt-4 min-h-0 space-y-3 overflow-y-auto overscroll-contain">
          {/* Language VI / EN */}
          <div className="solo-inset flex items-center justify-between p-3">
            <span className="text-base font-bold text-slate-200">
              {vi ? "Ngôn ngữ / Language" : "Language"}
            </span>
            <div className="flex gap-2">
              {(["vi", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    balatroSfx.playButtonThock();
                    onChangeLang(code);
                  }}
                  className={`solo-btn px-3 py-1.5 text-sm ${
                    lang === code ? "solo-btn-blue" : "solo-btn-slate"
                  }`}
                >
                  {code === "vi" ? "Tiếng Việt" : "English"}
                </button>
              ))}
            </div>
          </div>

          {/* Game Speed 1x / 2x / 4x */}
          <div className="solo-inset flex items-center justify-between p-3">
            <span className="text-base font-bold text-slate-200">
              {vi ? "Tốc độ game / Speed" : "Game Speed"}
            </span>
            <div className="flex gap-1.5">
              {([1, 2, 4] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => {
                    balatroSfx.playButtonThock();
                    updatePrefs({ gameSpeed: spd });
                  }}
                  className={`solo-btn px-3.5 py-1.5 text-sm ${
                    prefs.gameSpeed === spd ? "solo-btn-orange" : "solo-btn-slate"
                  }`}
                >
                  {spd}X
                </button>
              ))}
            </div>
          </div>

          {/* High Contrast Cards (8BitDeck_opt2.png) */}
          <div className="solo-inset flex items-center justify-between p-3">
            <div>
              <div className="text-base font-bold text-slate-200">
                {vi ? "Bài Tương Phản Cao" : "High Contrast Cards"}
              </div>
              <div className="text-xs text-slate-400">
                {vi ? "Phân biệt rõ 4 chất ♠ ♥ ♣ ♦" : "Distinct 4-color suits (8BitDeck_opt2)"}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                balatroSfx.playButtonThock();
                updatePrefs({ highContrastCards: !prefs.highContrastCards });
              }}
              className={`solo-btn px-4 py-1.5 text-sm ${
                prefs.highContrastCards ? "solo-btn-green" : "solo-btn-slate"
              }`}
            >
              {prefs.highContrastCards ? "ON" : "OFF"}
            </button>
          </div>

          {/* CRT Scanlines */}
          <div className="solo-inset flex items-center justify-between p-3">
            <span className="text-base font-bold text-slate-200">CRT Scanlines</span>
            <button
              type="button"
              onClick={() => {
                balatroSfx.playButtonThock();
                updatePrefs({ crtEnabled: !prefs.crtEnabled });
              }}
              className={`solo-btn px-4 py-1.5 text-sm ${
                prefs.crtEnabled ? "solo-btn-green" : "solo-btn-slate"
              }`}
            >
              {prefs.crtEnabled ? "ON" : "OFF"}
            </button>
          </div>

          {/* Mobile Fullscreen Landscape */}
          {isTouch && (
            <div className="solo-inset flex items-center justify-between p-3">
              <div>
                <div className="text-base font-bold text-slate-200">{vi ? "Chế độ Toàn màn hình Ngang" : "Fullscreen Landscape"}</div>
                <div className="text-xs text-slate-400">{vi ? "Ẩn thanh địa chỉ & khóa xoay ngang (Android)" : "Hide browser bar & lock landscape"}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  balatroSfx.playButtonThock();
                  void (document.fullscreenElement ? exitFullscreenMode() : requestLandscapeFullscreen());
                }}
                className="solo-btn solo-btn-blue px-3.5 py-1.5 text-xs"
              >
                {document.fullscreenElement ? (vi ? "Thoát" : "Exit") : (vi ? "Bật" : "Enable")}
              </button>
            </div>
          )}

          {/* SFX Volume */}
          <div className="solo-inset p-3">
            <div className="flex items-center justify-between text-base font-bold text-slate-200">
              <span>{vi ? "Âm lượng / SFX Volume" : "SFX Volume"}</span>
              <span className="text-[#f3b958]">{volumeDraft ?? prefs.volume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={volumeDraft ?? prefs.volume}
              onChange={(e) => setVolumeDraft(Number(e.target.value))}
              onPointerUp={commitVolume}
              onKeyUp={commitVolume}
              onBlur={commitVolume}
              className="mt-2 w-full accent-[#009dff] cursor-pointer"
            />
          </div>
        </fieldset>

        {(onOpenNewRun || onQuickRestart) && (
          <div className="mt-4 grid shrink-0 grid-cols-2 gap-2 border-t-2 border-[#455458] pt-3.5">
            {onOpenNewRun && (
              <button type="button" onClick={() => { balatroSfx.playButtonThock(); onClose(); onOpenNewRun(); }} className="solo-btn solo-btn-blue py-2.5 text-sm">
                ↻ {vi ? "Ván Mới (Chọn Deck)" : "New Run"}
              </button>
            )}
            {onQuickRestart && (
              <button type="button" onClick={() => { balatroSfx.playButtonThock(); onClose(); onQuickRestart(); }} className="solo-btn solo-btn-red py-2.5 text-sm">
                ⚡ {vi ? "Chơi Lại Nhanh" : "Quick Restart"}
              </button>
            )}
          </div>
        )}

        <div className="mt-3 flex shrink-0 flex-wrap justify-between gap-2 border-t-2 border-[#455458] pt-3.5">
          {onGoMenu && (
            <button
              type="button"
              onClick={() => {
                balatroSfx.playButtonThock();
                onClose();
                onGoMenu();
              }}
              className="solo-btn solo-btn-blue px-3.5 py-2 text-sm"
            >
              Main Menu
            </button>
          )}
          {session && <ChangePassword session={session} lang={lang} />}
          {isAdmin && (
            <a
              href="/admin"
              className="solo-btn solo-btn-gold px-3.5 py-2 text-sm no-underline"
            >
              Admin ({session?.username})
            </a>
          )}
          {session && (
            <button
              type="button"
              onClick={() => {
                onClose();
                signOut();
              }}
              className="solo-btn solo-btn-red px-3.5 py-2 text-sm"
            >
              {vi ? "Đăng xuất" : "Sign Out"}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            balatroSfx.playButtonThock();
            onClose();
          }}
          className="solo-btn solo-btn-orange mt-3 w-full shrink-0 py-2 text-base"
        >
          {vi ? "Đóng / Back" : "Back"}
        </button>
      </div>
    </div>
  );
}
