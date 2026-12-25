import { useEffect } from "react";
import { returnToLobbyIfBlocked, SoloApiError, soloCheckSession, soloFetchSaveSince, type SoloSession } from "../api/soloClient";
import { useSoloStore } from "./soloStore";

export function useSoloAccessCheck(session: SoloSession | null, adminPage: boolean) {
  useEffect(() => {
    if (!session || (adminPage && session.role === "ADMIN")) return;
    const token = session.token;
    const controller = new AbortController();
    let checking = false;

    async function checkAccess() {
      if (checking || document.hidden) return;
      checking = true;
      try {
        const state = useSoloStore.getState();
        if (adminPage) await soloCheckSession(token, controller.signal);
        else if (!state.snapshot) await state.hydrateAuthenticated();
        else if (!state.busy) {
          const save = await soloFetchSaveSince(token, state.snapshot.revision, controller.signal);
          const current = useSoloStore.getState();
          if (save && !controller.signal.aborted && current.session?.token === token && !current.busy) {
            current.applyRemoteSave(save);
          }
        }
      } catch (error) {
        if (!controller.signal.aborted && useSoloStore.getState().session?.token === token) {
          if (error instanceof SoloApiError && error.status === 401) useSoloStore.getState().signOut();
          else returnToLobbyIfBlocked(error);
        }
      } finally {
        checking = false;
      }
    }

    void checkAccess();
    const interval = window.setInterval(checkAccess, 3000);
    window.addEventListener("focus", checkAccess);
    window.addEventListener("online", checkAccess);
    document.addEventListener("visibilitychange", checkAccess);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", checkAccess);
      window.removeEventListener("online", checkAccess);
      document.removeEventListener("visibilitychange", checkAccess);
    };
  }, [session?.token, session?.role, adminPage]);
}
