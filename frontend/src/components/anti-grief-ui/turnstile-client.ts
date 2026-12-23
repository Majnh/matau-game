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
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return scriptPromise;
}

/**
 * Acquires a fresh single-use Cloudflare Turnstile token (`action: "join_room"`)
 * for authenticating WebSocket room handshakes (`Sec-WebSocket-Protocol: matau, ts.<token>`).
 */
export async function acquireTurnstileJoinToken(timeoutMs = 2800): Promise<string> {
  const ready = await Promise.race([
    ensureTurnstileScript(),
    new Promise<boolean>((r) => setTimeout(() => r(false), timeoutMs)),
  ]);

  if (!ready || !window.turnstile) {
    return ENV.IS_DEV ? "dev-local-turnstile-token" : "";
  }

  return new Promise<string>((resolve) => {
    const host = document.createElement("div");
    host.style.position = "fixed";
    host.style.left = "-9999px";
    host.style.bottom = "0";
    host.setAttribute("aria-hidden", "true");
    document.body.appendChild(host);

    let settled = false;
    let widgetId = "";

    const cleanup = (token: string) => {
      if (settled) return;
      settled = true;
      try {
        if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
      } catch {
        // Ignore widget removal race
      }
      host.remove();
      resolve(token || (ENV.IS_DEV ? "dev-local-turnstile-token" : ""));
    };

    const timer = setTimeout(() => cleanup(""), timeoutMs);

    try {
      const ts = window.turnstile;
      if (!ts) {
        clearTimeout(timer);
        cleanup("");
        return;
      }
      widgetId = ts.render(host, {
        sitekey: ENV.TURNSTILE_SITE_KEY,
        action: "join_room",
        appearance: "interaction-only",
        callback: (token) => {
          clearTimeout(timer);
          cleanup(token);
        },
        "error-callback": () => {
          clearTimeout(timer);
          cleanup("");
        },
      });
    } catch {
      clearTimeout(timer);
      cleanup("");
    }
  });
}
