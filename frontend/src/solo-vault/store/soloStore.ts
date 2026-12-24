import { create } from "zustand";
import type {
  PlayingCard,
  SoloCatalog,
  SoloCommand,
  SoloSnapshot,
} from "../../contracts/solo";
import {
  loadSoloSession,
  returnToLobbyIfBlocked,
  saveSoloSession,
  SoloApiError,
  soloFetchCatalog,
  soloFetchSave,
  soloSendAction,
  type SoloSession,
} from "../api/soloClient";
import { balatroSfx } from "../audio/balatroSfx";

const PREFS_KEY = "matau_solo_prefs_v2";

export interface SoloPrefs {
  gameSpeed: 1 | 2 | 4;
  volume: number;
  crtEnabled: boolean;
  highContrastCards: boolean;
}

export interface UnlockAlert {
  kind: "joker" | "deck";
  key: string;
  order?: number;
  deckIndex?: number;
}

function loadPrefs(): SoloPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<SoloPrefs>;
      return {
        gameSpeed: p.gameSpeed === 2 || p.gameSpeed === 4 ? p.gameSpeed : 1,
        volume: typeof p.volume === "number" ? p.volume : 75,
        crtEnabled: p.crtEnabled !== false,
        highContrastCards: Boolean(p.highContrastCards),
      };
    }
  } catch {
    // ignore
  }
  return { gameSpeed: 1, volume: 75, crtEnabled: true, highContrastCards: false };
}

interface SoloVaultState {
  session: SoloSession | null;
  snapshot: SoloSnapshot | null;
  catalog: SoloCatalog | null;
  busy: boolean;
  error: string;
  screen: "MENU" | "GAME";
  prefs: SoloPrefs;
  wipeCount: number;
  lastPlayedCards: PlayingCard[];
  unlockAlerts: UnlockAlert[];
  setSession: (s: SoloSession | null) => void;
  signOut: () => void;
  setScreen: (screen: "MENU" | "GAME", withWipe?: boolean) => void;
  triggerWipe: () => void;
  dismissUnlock: () => void;
  updatePrefs: (patch: Partial<SoloPrefs>) => void;
  clearError: () => void;
  hydrateAuthenticated: () => Promise<void>;
  dispatchCommand: (command: SoloCommand) => Promise<boolean>;
}

const initialPrefs = loadPrefs();
balatroSfx.setVolume(initialPrefs.volume);

function diffUnlocks(
  prev: SoloSnapshot | null,
  next: SoloSnapshot,
  catalog: SoloCatalog | null
): UnlockAlert[] {
  if (!prev) return [];
  const alerts: UnlockAlert[] = [];
  for (const d of next.profile.decks) {
    if (!prev.profile.decks.includes(d)) {
      const key = catalog?.decks[d]?.key ?? "red";
      alerts.push({ kind: "deck", key, deckIndex: d });
    }
  }
  const prevProg = prev.profile.progress ?? {};
  const nextProg = next.profile.progress ?? {};
  for (const k of Object.keys(nextProg)) {
    if (k.startsWith("joker") && nextProg[k] && !prevProg[k]) {
      const order = Number(k.slice(5));
      const j = catalog?.jokers.find((x) => x.order === order);
      if (j) alerts.push({ kind: "joker", key: j.key, order });
    }
  }
  return alerts;
}

export const useSoloStore = create<SoloVaultState>((set, get) => ({
  session: loadSoloSession(),
  snapshot: null,
  catalog: null,
  busy: false,
  error: "",
  screen: "MENU",
  prefs: initialPrefs,
  wipeCount: 0,
  lastPlayedCards: [],
  unlockAlerts: [],

  setSession: (s) => {
    saveSoloSession(s);
    set({ session: s, error: "" });
  },

  signOut: () => {
    saveSoloSession(null);
    set({
      session: null,
      snapshot: null,
      catalog: null,
      busy: false,
      screen: "MENU",
      error: "",
      lastPlayedCards: [],
      unlockAlerts: [],
    });
  },

  triggerWipe: () => set((s) => ({ wipeCount: s.wipeCount + 1 })),

  setScreen: (screen, withWipe = true) =>
    set((s) => ({
      screen,
      wipeCount: withWipe ? s.wipeCount + 1 : s.wipeCount,
    })),

  dismissUnlock: () =>
    set((s) => ({ unlockAlerts: s.unlockAlerts.slice(1) })),

  updatePrefs: (patch) => {
    const next = { ...get().prefs, ...patch };
    balatroSfx.setVolume(next.volume);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    set({ prefs: next });
  },

  clearError: () => set({ error: "" }),

  hydrateAuthenticated: async () => {
    const session = get().session;
    if (!session) return;
    set({ busy: true, error: "" });
    try {
      const [snapshot, catalog] = await Promise.all([
        soloFetchSave(session.token),
        soloFetchCatalog(session.token),
      ]);
      if (get().session?.token !== session.token) return;
      set({ snapshot, catalog, busy: false, screen: "MENU" });
    } catch (err) {
      if (get().session?.token !== session.token || returnToLobbyIfBlocked(err)) return;
      if (err instanceof SoloApiError && err.status === 401) {
        get().signOut();
        return;
      }
      set({
        busy: false,
        error: err instanceof Error ? err.message : "Failed to load Solo save",
      });
    }
  },

  dispatchCommand: async (command) => {
    const { session, snapshot, catalog, busy } = get();
    if (!session || !snapshot || busy) return false;

    const playedBefore =
      command.type === "playHand" && snapshot.run
        ? snapshot.run.hand.filter((c) => command.ids.includes(c.id))
        : command.type === "startRun" || command.type === "selectBlind"
        ? []
        : get().lastPlayedCards;

    set({ busy: true, error: "" });
    try {
      let next: SoloSnapshot;
      try {
        next = await soloSendAction(session.token, snapshot.revision, command);
      } catch (firstErr) {
        if (firstErr instanceof SoloApiError && firstErr.status === 409) {
          const fresh = await soloFetchSave(session.token);
          set({ snapshot: fresh });
          next = await soloSendAction(session.token, fresh.revision, command);
        } else {
          throw firstErr;
        }
      }
      if (get().session?.token !== session.token) return false;
      if (command.type === "playHand") balatroSfx.playCardSnap(true);
      if (command.type === "openPack" || command.type === "skipBlind") {
        if (next.run?.phase === "PACK_OPEN") balatroSfx.playPackRip();
      }
      if (command.type === "buyShopItem" || command.type === "buyVoucher") {
        balatroSfx.playCoinClink(2);
      }
      const addedAlerts = diffUnlocks(snapshot, next, catalog);
      set((s) => ({
        snapshot: next,
        busy: false,
        lastPlayedCards: playedBefore,
        screen: command.type === "startRun" ? "GAME" : s.screen,
        wipeCount: command.type === "startRun" ? s.wipeCount + 1 : s.wipeCount,
        unlockAlerts: [...s.unlockAlerts, ...addedAlerts],
      }));
      return true;
    } catch (err) {
      if (get().session?.token !== session.token || returnToLobbyIfBlocked(err)) return false;
      balatroSfx.playErrorBuzz();
      if (err instanceof SoloApiError && err.status === 401) {
        get().signOut();
        return false;
      }
      if (err instanceof SoloApiError && err.status === 409) {
        try {
          set({ snapshot: await soloFetchSave(session.token) });
        } catch {
          // ignore
        }
      }
      set({
        busy: false,
        error: err instanceof Error ? err.message : "Invalid move",
      });
      return false;
    }
  },
}));
