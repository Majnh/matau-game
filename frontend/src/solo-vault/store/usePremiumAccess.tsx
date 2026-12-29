import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { loadSoloSession, SoloApiError, soloCheckSession } from "../api/soloClient";
import { useSoloStore } from "./soloStore";

function useVerifiedSession() {
  const session = useSoloStore(s => s.session);
  const signOut = useSoloStore(s => s.signOut);
  const [verified, verify] = useState("");
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);

  useEffect(() => {
    function sync() {
      const stored = loadSoloSession();
      const state = useSoloStore.getState();
      if (stored?.token !== state.session?.token) {
        useSoloStore.setState({ session: stored, snapshot: null, catalog: null });
      }
    }
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);

  useEffect(() => {
    verify("");
    fail(false);
    if (!session) return;
    const { token, expiresAt } = session;
    const controller = new AbortController();
    let checking = false;
    async function check() {
      if (checking) return;
      checking = true;
      try {
        const { role } = await soloCheckSession(token, controller.signal);
        const current = useSoloStore.getState();
        if (controller.signal.aborted || current.session?.token !== token) return;
        // Existing sessions issued before the owner migration still cache ADMIN.
        if (role && role !== current.session.role) {
          current.setSession({ ...current.session, role });
          return;
        }
        verify(token);
        fail(false);
      } catch (error) {
        if (controller.signal.aborted || useSoloStore.getState().session?.token !== token) return;
        if (error instanceof SoloApiError && [401, 403].includes(error.status)) signOut();
        else fail(true);
      } finally {
        checking = false;
      }
    }
    void check();
    const timer = window.setTimeout(signOut, Math.min(2147483647, expiresAt - Date.now()));
    window.addEventListener("focus", check);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.removeEventListener("focus", check);
    };
  }, [session, attempt, signOut]);

  return {
    member: session && verified === session.token ? session : null,
    pending: !!session && verified !== session.token,
    failed,
    retry: () => retry(n => n + 1),
    signOut,
  };
}

const AccessContext = createContext<ReturnType<typeof useVerifiedSession> | null>(null);

// One session check, expiry timer and set of storage listeners per page.
export function PremiumAccessProvider({ children }: { children: ReactNode }) {
  const access = useVerifiedSession();
  return <AccessContext.Provider value={access}>{children}</AccessContext.Provider>;
}

export function usePremiumAccess() {
  const access = useContext(AccessContext);
  if (!access) throw new Error("Missing PremiumAccessProvider");
  return access;
}
