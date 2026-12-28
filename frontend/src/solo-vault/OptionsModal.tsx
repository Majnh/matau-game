import { useEffect, useState } from "react";
import { balatroBgm } from "./audio/balatroBgm";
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
  const snapshot = useSoloStore((s) => s.snapshot);
  const updatePrefs = useSoloStore((s) => s.updatePrefs);
  const dispatchCommand = useSoloStore((s) => s.dispatchCommand);
  const signOut = useSoloStore((s) => s.signOut);
  const session = useSoloStore((s) => s.session);
  const busy = useSoloStore((s) => s.busy);
  const { isTouch } = useMobileViewport();
  const [volumeDraft, setVolumeDraft] = useState<number | null>(null);
  const [musicDraft, setMusicDraft] = useState<number | null>(null);
  const [confirmUnlock, setConfirmUnlock] = useState(false);
  const allUnlocked = Boolean(snapshot?.profile.unlockAll);
  const hasAlternateSave = Boolean(snapshot?.hasAlternateSave);

  useEffect(() => {
    setConfirmUnlock(false);
  }, [open, allUnlocked]);

  const switchCollectionMode = async () => {
    setConfirmUnlock(false);
    if (await dispatchCommand({ type: "profile", unlockAll: !allUnlocked })) balatroSfx.playWinFanfare();
  };

  const commitVolume = () => {
    if (volumeDraft !== null && volumeDraft !== prefs.volume) updatePrefs({ volume: volumeDraft });
    setVolumeDraft(null);
  };
  const commitMusic = () => {
    const cur = prefs.musicVolume ?? 50;
    if (musicDraft !== null && musicDraft !== cur) updatePrefs({ musicVolume: musicDraft });
    setMusicDraft(null);
  };

  if (!open) return null;
  const vi = lang === "vi";
  const musicVal = musicDraft ?? prefs.musicVolume ?? 50;
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-75 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-xs" onClick={onClose}>
      <div className="solo-panel flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden p-3.5 sm:p-5 text-white" onClick={(e) => e.stopPropagation()}>
        <div className="flex shrink-0 items-center justify-between border-b-2 border-[#455458] pb-2">
          <h2 className="text-xl sm:text-2xl font-bold tracking-wider text-[#ff9a00]">{vi ? "CÀI ĐẶT / OPTIONS" : "OPTIONS"}</h2>
          <button type="button" onClick={() => { balatroSfx.playButtonThock(); onClose(); }} className="solo-btn solo-btn-red px-3 py-1 text-sm">✕</button>
        </div>

        {/* Scrollable wrapper DIV around fieldset avoids Chromium/WebKit fieldset min-content overflow bug */}
        <div className="mt-2.5 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
          <fieldset disabled={busy} className="m-0 min-w-0 space-y-2 border-0 p-0">
          {/* Language VI / EN */}
          <div className="solo-inset flex items-center justify-between p-2.5">
            <span className="text-sm sm:text-base font-bold text-slate-200">{vi ? "Ngôn ngữ / Language" : "Language"}</span>
            <div className="flex gap-1.5">
              {(["vi", "en"] as const).map((code) => (
                <button key={code} type="button" onClick={() => { balatroSfx.playButtonThock(); onChangeLang(code); }}
                  className={`solo-btn px-3 py-1 text-sm ${lang === code ? "solo-btn-blue" : "solo-btn-slate"}`}>
                  {code === "vi" ? "Tiếng Việt" : "English"}
                </button>
              ))}
            </div>
          </div>

          {/* Game Speed 1x / 2x / 4x */}
          <div className="solo-inset flex items-center justify-between p-2.5">
            <span className="text-sm sm:text-base font-bold text-slate-200">{vi ? "Tốc độ game / Speed" : "Game Speed"}</span>
            <div className="flex gap-1.5">
              {([1, 2, 4] as const).map((spd) => (
                <button key={spd} type="button" onClick={() => { balatroSfx.playButtonThock(); updatePrefs({ gameSpeed: spd }); }}
                  className={`solo-btn px-3 py-1 text-sm ${prefs.gameSpeed === spd ? "solo-btn-orange" : "solo-btn-slate"}`}>
                  {spd}X
                </button>
              ))}
            </div>
          </div>

          {/* High Contrast Cards & CRT Scanlines */}
          <div className="grid grid-cols-2 gap-2">
            <div className="solo-inset flex items-center justify-between gap-2 p-2.5">
              <span className="text-xs sm:text-sm font-bold text-slate-200">{vi ? "Tương phản 4 chất" : "High Contrast"}</span>
              <button type="button" onClick={() => { balatroSfx.playButtonThock(); updatePrefs({ highContrastCards: !prefs.highContrastCards }); }}
                className={`solo-btn px-2.5 py-1 text-xs ${prefs.highContrastCards ? "solo-btn-green" : "solo-btn-slate"}`}>
                {prefs.highContrastCards ? "ON" : "OFF"}
              </button>
            </div>
            <div className="solo-inset flex items-center justify-between gap-2 p-2.5">
              <span className="text-xs sm:text-sm font-bold text-slate-200">CRT Scanlines</span>
              <button type="button" onClick={() => { balatroSfx.playButtonThock(); updatePrefs({ crtEnabled: !prefs.crtEnabled }); }}
                className={`solo-btn px-2.5 py-1 text-xs ${prefs.crtEnabled ? "solo-btn-green" : "solo-btn-slate"}`}>
                {prefs.crtEnabled ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          {isTouch && (
            <div className="solo-inset flex items-center justify-between p-2.5">
              <div>
                <div className="text-sm font-bold text-slate-200">{vi ? "Toàn màn hình Ngang" : "Fullscreen Landscape"}</div>
                <div className="text-[11px] text-slate-400">{vi ? "Ẩn thanh trình duyệt & xoay ngang" : "Hide browser bar & lock landscape"}</div>
              </div>
              <button type="button" onClick={() => { balatroSfx.playButtonThock(); void (document.fullscreenElement ? exitFullscreenMode() : requestLandscapeFullscreen()); }}
                className="solo-btn solo-btn-blue px-3 py-1 text-xs">
                {document.fullscreenElement ? (vi ? "Thoát" : "Exit") : (vi ? "Bật" : "Enable")}
              </button>
            </div>
          )}

          {/* Music Volume & SFX Volume */}
          <div className="solo-inset space-y-2 p-2.5">
            <div>
              <div className="flex items-center justify-between text-sm font-bold text-slate-200">
                <span>🎵 {vi ? "Nhạc nền / Music" : "Music Volume"}</span>
                <span className="text-[#4bc292]">{musicVal}%</span>
              </div>
              <input type="range" min={0} max={100} value={musicVal}
                onChange={(e) => { const v = Number(e.target.value); setMusicDraft(v); balatroBgm.setVolume(v); }}
                onPointerUp={commitMusic} onKeyUp={commitMusic} onBlur={commitMusic}
                className="mt-1 w-full accent-[#4bc292] cursor-pointer" />
            </div>
            <div>
              <div className="flex items-center justify-between text-sm font-bold text-slate-200">
                <span>🔊 {vi ? "Hiệu ứng / SFX" : "SFX Volume"}</span>
                <span className="text-[#f3b958]">{volumeDraft ?? prefs.volume}%</span>
              </div>
              <input type="range" min={0} max={100} value={volumeDraft ?? prefs.volume}
                onChange={(e) => { const v = Number(e.target.value); setVolumeDraft(v); balatroSfx.setVolume(v); }}
                onPointerUp={commitVolume} onKeyUp={commitVolume} onBlur={commitVolume}
                className="mt-1 w-full accent-[#009dff] cursor-pointer" />
            </div>
          </div>

          {session && snapshot && (
            <div className="solo-inset flex flex-wrap items-center justify-between gap-2 p-2.5">
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#f3b958]">
                  {allUnlocked ? (vi ? "Đang dùng Bộ sưu tập 100%" : "Using the 100% Collection")
                    : (vi ? "Đang dùng hồ sơ tiến độ" : "Using the progression profile")}
                </div>
                <div className="text-[11px] text-slate-400">
                  {allUnlocked && !hasAlternateSave
                    ? (vi ? "Hồ sơ này đã mở 100% trước khi có bản lưu riêng cho tiến độ." : "This profile was unlocked before separate progression saves were available.")
                    : (vi ? "Mỗi chế độ có hồ sơ và ván chơi riêng." : "Each mode keeps its own profile and run.")}
                </div>
              </div>
              {hasAlternateSave ? (
                <button type="button" onClick={() => void switchCollectionMode()} className="solo-btn solo-btn-gold px-3 py-1 text-xs">
                  {allUnlocked ? (vi ? "Về hồ sơ tiến độ" : "Switch to progression")
                    : (vi ? "Chuyển sang 100%" : "Switch to 100%")}
                </button>
              ) : allUnlocked ? null : confirmUnlock ? (
                <div className="flex w-full flex-wrap items-center gap-2">
                  <p className="w-full text-xs text-[#ffcf85]">
                    {vi ? "Bạn có chắc muốn mở chế độ 100%? Tiến độ và ván hiện tại sẽ được lưu riêng để quay lại."
                      : "Open 100% mode? Your current progress and run will be saved separately so you can return."}
                  </p>
                  <button type="button" className="solo-btn solo-btn-slate px-3 py-1 text-xs" onClick={() => setConfirmUnlock(false)}>
                    {vi ? "Hủy" : "Cancel"}
                  </button>
                  <button type="button" onClick={() => void switchCollectionMode()}
                    className="solo-btn solo-btn-green px-3 py-1 text-xs">
                    {vi ? "OK, mở 100%" : "OK, unlock 100%"}
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => { balatroSfx.playButtonThock(); setConfirmUnlock(true); }}
                  className="solo-btn solo-btn-gold shrink-0 px-3 py-1 text-xs">
                  🔓 Unlock All
                </button>
              )}
            </div>
          )}
          </fieldset>
        </div>

        <div className="mt-2.5 flex shrink-0 flex-wrap items-center justify-center gap-1.5 border-t-2 border-[#455458] pt-2.5">
          {onOpenNewRun && <button type="button" onClick={() => { balatroSfx.playButtonThock(); onClose(); onOpenNewRun(); }} className="solo-btn solo-btn-blue px-2.5 py-1.5 text-xs">↻ {vi ? "Ván Mới" : "New Run"}</button>}
          {onQuickRestart && <button type="button" onClick={() => { balatroSfx.playButtonThock(); onClose(); onQuickRestart(); }} className="solo-btn solo-btn-red px-2.5 py-1.5 text-xs">⚡ {vi ? "Chơi Lại" : "Restart"}</button>}
          {onGoMenu && <button type="button" onClick={() => { balatroSfx.playButtonThock(); onClose(); onGoMenu(); }} className="solo-btn solo-btn-blue px-2.5 py-1.5 text-xs">Menu</button>}
          {session && <ChangePassword session={session} lang={lang} compact />}
          {isAdmin && <a href="/admin" className="solo-btn solo-btn-gold px-2.5 py-1.5 text-xs no-underline">Admin</a>}
          {session && <button type="button" onClick={() => { onClose(); signOut(); }} className="solo-btn solo-btn-red px-2.5 py-1.5 text-xs">{vi ? "Đăng xuất" : "Sign Out"}</button>}
        </div>

        <button type="button" onClick={() => { balatroSfx.playButtonThock(); onClose(); }} className="solo-btn solo-btn-orange mt-2 w-full shrink-0 py-1.5 text-sm sm:text-base">
          {vi ? "Đóng / Back" : "Back"}
        </button>
      </div>
    </div>
  );
}
