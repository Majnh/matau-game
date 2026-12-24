import { useEffect } from "react";
import { returnToLobbyIfBlocked, soloCheckSession, type SoloSession } from "../api/soloClient";
import { useSoloStore } from "./soloStore";

export function useSoloAccessCheck(session: SoloSession | null, checkImmediately: boolean) {
  useEffect(() => {
    if (session?.role !== "PLAYER") return;
    const token = session.token;
    const controller = new AbortController();
    let checking = false;

    async function checkAccess() {
      if (checking) return;
      checking = true;
      try {
        await soloCheckSession(token, controller.signal);
      } catch (error) {
        if (!controller.signal.aborted && useSoloStore.getState().session?.token === token) {
          returnToLobbyIfBlocked(error);
        }
      } finally {
        checking = false;
      }
    }

    if (checkImmediately) void checkAccess();
    const interval = window.setInterval(checkAccess, 3000);
    window.addEventListener("focus", checkAccess);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", checkAccess);
    };
  }, [session?.token, session?.role, checkImmediately]);
}
