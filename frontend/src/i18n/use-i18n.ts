import { create } from "zustand";
import type { BilingualText, LocaleCode } from "../contracts";
import { soundEngine } from "../audio/sound-engine";
import { UI_DICTIONARY, type TranslationKey } from "./translations";

const PREFS_KEY = "matau_ui_prefs_v1";
export const ONBOARDED_STORAGE_KEY = "matau_onboarded_v1";

interface PersistedPrefs {
  locale: LocaleCode;
  soundEnabled: boolean;
  volume: number;
  lowMotion: boolean;
}

function readInitialPrefs(): PersistedPrefs {
  const browserVi = typeof navigator !== "undefined" &&
    (navigator.language?.toLowerCase().startsWith("vi") ?? true);
  const fallback: PersistedPrefs = {
    locale: browserVi ? "vi" : "en",
    soundEnabled: true,
    volume: 0.72,
    lowMotion: false,
  };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedPrefs>;
    return {
      locale: parsed.locale === "en" ? "en" : "vi",
      soundEnabled: typeof parsed.soundEnabled === "boolean" ? parsed.soundEnabled : true,
      volume: typeof parsed.volume === "number" ? parsed.volume : 0.72,
      lowMotion: typeof parsed.lowMotion === "boolean" ? parsed.lowMotion : false,
    };
  } catch {
    return fallback;
  }
}

function readOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function persistPrefs(next: PersistedPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    // Ignore private-mode storage quota errors
  }
}

interface UiPrefsState extends PersistedPrefs {
  tourOpen: boolean;
  settingsOpen: boolean;
  setLocale: (locale: LocaleCode) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setVolume: (volume: number) => void;
  setLowMotion: (lowMotion: boolean) => void;
  openTour: () => void;
  dismissTourPermanently: () => void;
  setSettingsOpen: (open: boolean) => void;
}

const initial = readInitialPrefs();
soundEngine.configure(initial.soundEnabled, initial.volume);
if (typeof document !== "undefined") {
  document.documentElement.lang = initial.locale;
}

export const useUiPrefs = create<UiPrefsState>((set, get) => ({
  ...initial,
  tourOpen: !readOnboarded() && (typeof location === "undefined" || location.pathname === "/"),
  settingsOpen: false,
  setLocale: (locale) => {
    if (typeof document !== "undefined") document.documentElement.lang = locale;
    set({ locale });
    const s = get();
    persistPrefs({ locale, soundEnabled: s.soundEnabled, volume: s.volume, lowMotion: s.lowMotion });
  },
  setSoundEnabled: (soundEnabled) => {
    const s = get();
    soundEngine.configure(soundEnabled, s.volume);
    set({ soundEnabled });
    persistPrefs({ locale: s.locale, soundEnabled, volume: s.volume, lowMotion: s.lowMotion });
  },
  setVolume: (volume) => {
    const s = get();
    soundEngine.configure(s.soundEnabled, volume);
    set({ volume });
    persistPrefs({ locale: s.locale, soundEnabled: s.soundEnabled, volume, lowMotion: s.lowMotion });
  },
  setLowMotion: (lowMotion) => {
    const s = get();
    set({ lowMotion });
    persistPrefs({ locale: s.locale, soundEnabled: s.soundEnabled, volume: s.volume, lowMotion });
  },
  openTour: () => set({ tourOpen: true, settingsOpen: false }),
  dismissTourPermanently: () => {
    try {
      localStorage.setItem(ONBOARDED_STORAGE_KEY, "1");
    } catch {
      // Ignore storage error
    }
    set({ tourOpen: false });
  },
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
}));

export function pickText(text: BilingualText | undefined | null, locale: LocaleCode): string {
  if (!text) return "";
  return locale === "en" ? text.en : text.vi;
}

export function useI18n() {
  const locale = useUiPrefs((s) => s.locale);
  const setLocale = useUiPrefs((s) => s.setLocale);

  const t = (key: TranslationKey, vars?: Record<string, string | number>): string => {
    let out: string = UI_DICTIONARY[locale][key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        out = out.replace(`{${k}}`, String(v));
      }
    }
    return out;
  };

  return { locale, setLocale, t, pick: (b?: BilingualText | null) => pickText(b, locale) };
}
