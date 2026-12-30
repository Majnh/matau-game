import { useCallback, useEffect, useRef, useState } from "react";
import type {
  VsPrefs,
  VsRunSummary,
  VsSaveCommand,
  VsSaveSnapshot,
} from "../../../contracts/vampire-survivors";
import { returnToLobbyIfBlocked, SoloApiError } from "../../api/soloClient";
import { vsAudio } from "../audio/vs-audio";
import { loadVsAtlas } from "../render/atlas";
import { vsFetchSave, vsSendAction } from "./vsClient";

export function useVsProfile(token: string) {
  const [snap, setSnap] = useState<VsSaveSnapshot | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const snapRef = useRef<VsSaveSnapshot | null>(null);
  snapRef.current = snap;

  const loadProfile = useCallback(
    async (signal?: AbortSignal) => {
      setLoadErr(null);
      try {
        const next = await vsFetchSave(token, signal);
        setSnap(next);
        vsAudio.applyPrefs(next.profile.prefs);
      } catch (err) {
        if (signal?.aborted) return;
        if (returnToLobbyIfBlocked(err)) return;
        setLoadErr(err instanceof Error ? err.message : "Failed to load save");
      }
    },
    [token],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    void loadProfile(ctrl.signal);
    void loadVsAtlas().catch(() => {});
    return () => {
      ctrl.abort();
      vsAudio.stopBgm();
    };
  }, [loadProfile]);

  const dispatchCommand = useCallback(
    async (command: VsSaveCommand): Promise<VsSaveSnapshot> => {
      const cur = snapRef.current;
      if (!cur) throw new Error("Save not loaded");
      setBusy(true);
      setActionErr(null);
      try {
        const next = await vsSendAction(token, cur.revision, command);
        setSnap(next);
        vsAudio.applyPrefs(next.profile.prefs);
        return next;
      } catch (err) {
        if (returnToLobbyIfBlocked(err)) throw err;
        if (err instanceof SoloApiError && err.status === 412) {
          const fresh = await vsFetchSave(token);
          setSnap(fresh);
          const retried = await vsSendAction(token, fresh.revision, command);
          setSnap(retried);
          vsAudio.applyPrefs(retried.profile.prefs);
          return retried;
        }
        const msg = err instanceof Error ? err.message : "Action failed";
        setActionErr(msg);
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [token],
  );

  const updatePrefs = useCallback(
    (patch: Partial<VsPrefs>) => {
      setSnap((prev) => {
        if (!prev) return prev;
        const merged = { ...prev.profile.prefs, ...patch };
        vsAudio.applyPrefs(merged);
        return { ...prev, profile: { ...prev.profile, prefs: merged } };
      });
      void dispatchCommand({ type: "updatePrefs", prefs: patch }).catch(() => {});
    },
    [dispatchCommand],
  );

  const submitRun = useCallback(
    async (summary: VsRunSummary) => {
      const beforeChars = new Set(snapRef.current?.profile.unlockedChars ?? []);
      const next = await dispatchCommand({ type: "submitRun", summary });
      const newlyUnlockedChars = next.profile.unlockedChars.filter((k) => !beforeChars.has(k));
      return { newlyUnlockedChars };
    },
    [dispatchCommand],
  );

  return {
    snap,
    loadErr,
    busy,
    actionErr,
    clearActionErr: () => setActionErr(null),
    loadProfile,
    dispatchCommand,
    updatePrefs,
    submitRun,
  };
}
