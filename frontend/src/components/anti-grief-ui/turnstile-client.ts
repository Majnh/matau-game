import { ENV } from "../../config/env";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action?: string;
          appearance?: "always" | "execute" | "interaction-only";
          callback?: (token: string) => void;
          "error-callback"?: () => void;
          "expired-callback"?: () => void;
        }
      ) => string;
      remove: (widgetId: string) => void;
    };
  }
}

let scriptPromise: Promise<boolean> | null = null;

function ensureTurnstileScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.turnstile) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-matau-turnstile="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.turnstile)), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.dataset.matauTurnstile = "1";
    script.onload = () => resolve(Boolean(window.turnstile));
    script.onerror = () => {
      script.remove();
      scriptPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

/**
 * Acquires a fresh single-use Cloudflare Turnstile token (`action: "join_room"`)
 * for authenticating WebSocket room handshakes (`Sec-WebSocket-Protocol: matau, ts.<token>`).
 */
export const TURNSTILE_JOIN_TIMEOUT_MS = 20_000;

export function acquireTurnstileJoinToken(signal: AbortSignal): Promise<string> {
  if (signal.aborted) return Promise.resolve("");
  return new Promise<string>((resolve) => {
    let host: HTMLDivElement | undefined;
    let settled = false;
    let widgetId = "";

    const cleanup = (token: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      try {
        if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
      } catch {
        // Ignore widget removal race
      }
      host?.remove();
      resolve(token || (ENV.IS_DEV && !signal.aborted ? "dev-local-turnstile-token" : ""));
    };
    const cancel = () => cleanup("");
    const timer = window.setTimeout(cancel, TURNSTILE_JOIN_TIMEOUT_MS);
    signal.addEventListener("abort", cancel, { once: true });

    void ensureTurnstileScript().then((ready) => {
      if (settled) return;
      const ts = window.turnstile;
      if (!ready || !ts) {
        cancel();
        return;
      }
      host = document.createElement("div");
      host.className = "fixed right-2 bottom-2 z-[100]";
      document.body.appendChild(host);
      widgetId = ts.render(host, {
        sitekey: ENV.TURNSTILE_SITE_KEY,
        action: "join_room",
        appearance: "interaction-only",
        callback: cleanup,
        "error-callback": cancel,
      });
    }).catch(cancel);
  });
}
