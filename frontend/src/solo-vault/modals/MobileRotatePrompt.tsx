import { useEffect, useState } from "react";
import { balatroSfx } from "../audio/balatroSfx";
import type { SoloLocale } from "../i18n/solo-i18n";

const DISMISS_KEY = "matau_solo_portrait_ok_v1";

export function useMobileViewport() {
  const [state, setState] = useState(() => readViewport());

  useEffect(() => {
    const update = () => setState(readViewport());
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return state;
}

function readViewport() {
  if (typeof window === "undefined") {
    return { isMobileLandscape: false, isMobilePortrait: false, isTouch: false };
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const isTouch = coarse || "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const isMobileLandscape = w > h && h <= 540;
  const isMobilePortrait = h > w && w <= 640 && (isTouch || w <= 500);
  return { isMobileLandscape, isMobilePortrait, isTouch };
}

export async function requestLandscapeFullscreen(): Promise<boolean> {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      await el.requestFullscreen();
    }
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (orientation: "landscape" | "portrait" | "any") => Promise<void>;
    };
    if (orient?.lock) {
      await orient.lock("landscape");
    }
    return true;
  } catch {
    return false;
  }
}

export async function exitFullscreenMode(): Promise<void> {
  try {
    const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
    orient?.unlock?.();
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    // Ignore unsupported browser errors
  }
}

export function MobileRotatePrompt({ lang }: { lang: SoloLocale }) {
  const { isMobilePortrait } = useMobileViewport();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [rotateHint, setRotateHint] = useState(false);

  if (!isMobilePortrait || dismissed) return null;
  const vi = lang === "vi";

  const onEnterLandscape = async () => {
    balatroSfx.playButtonThock();
    const ok = await requestLandscapeFullscreen();
    if (!ok) setRotateHint(true);
  };

  const onKeepPortrait = () => {
    balatroSfx.playButtonThock();
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-90 flex items-center justify-center bg-[#0d1715]/92 p-5 backdrop-blur-sm"
    >
      <div className="solo-panel flex w-full max-w-xs flex-col items-center p-5 text-center text-white">
        <div className="solo-rotate-icon mb-3 flex h-16 w-11 items-center justify-center rounded-xl border-3 border-[#f3b958] bg-[#182224] shadow-lg">
          <div className="flex flex-col items-center gap-1">
            <span className="h-1 w-4 rounded-full bg-white/40" />
            <span className="text-lg leading-none text-[#009dff]">♠</span>
            <span className="h-1 w-2.5 rounded-full bg-[#f3b958]" />
          </div>
        </div>

        <h2 className="text-xl font-bold text-[#f3b958]">
          {vi ? "Xoay Ngang Điện Thoại" : "Rotate to Landscape"}
        </h2>
        <p className="mt-1.5 text-sm leading-snug text-slate-200">
          {vi
            ? "Balatro Mobile chơi ở màn hình ngang để thấy đủ cột điểm, Joker, bài trên tay và nút Play / Discard không cần cuộn."
            : "Balatro Mobile plays in landscape so HUD, Jokers, fanned hand, and Play / Discard fit on one screen with zero scrolling."}
        </p>

        {rotateHint && (
          <p className="mt-2 rounded-lg bg-amber-950/70 px-3 py-1.5 text-xs font-bold text-amber-200">
            {vi
              ? "Hãy mở khóa xoay màn hình rồi xoay ngang điện thoại thủ công (iOS Safari không cho web tự xoay)."
              : "Unlock screen rotation and turn your phone sideways (iOS Safari requires manual rotation)."}
          </p>
        )}

        <button
          type="button"
          onClick={() => void onEnterLandscape()}
          className="solo-btn solo-btn-blue mt-4 w-full py-2.5 text-base"
        >
          ⟳ {vi ? "Toàn màn hình & Xoay ngang" : "Fullscreen Landscape"}
        </button>

        <button
          type="button"
          onClick={onKeepPortrait}
          className="solo-btn solo-btn-slate mt-2.5 w-full py-2 text-xs"
        >
          {vi ? "Vẫn chơi màn hình dọc" : "Continue in Portrait"}
        </button>
      </div>
    </div>
  );
}
