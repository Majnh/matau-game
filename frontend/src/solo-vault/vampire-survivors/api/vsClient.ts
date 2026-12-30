import { ENV } from "../../../config/env";
import type { VsSaveCommand, VsSaveSnapshot } from "../../../contracts/vampire-survivors";
import { SoloApiError } from "../../api/soloClient";

async function vsRequest<T>(
  path: string,
  options: { method?: "GET" | "POST"; body?: unknown; token: string; signal?: AbortSignal },
): Promise<T> {
  const res = await fetch(`${ENV.API_URL}/api/solo/vs/${path}`, {
    cache: "no-store",
    method: options.method ?? (options.body !== undefined ? "POST" : "GET"),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${options.token}`,
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });
  if (!res.ok) {
    let msg = "Request failed";
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) msg = data.error;
    } catch {
      // keep fallback message
    }
    throw new SoloApiError(res.status, msg);
  }
  return (await res.json()) as T;
}

export function vsFetchSave(token: string, signal?: AbortSignal): Promise<VsSaveSnapshot> {
  return vsRequest<VsSaveSnapshot>("save", { method: "GET", token, signal });
}

export function vsSendAction(
  token: string,
  revision: number,
  command: VsSaveCommand,
): Promise<VsSaveSnapshot> {
  return vsRequest<VsSaveSnapshot>("action", {
    method: "POST",
    token,
    body: { revision, command },
  });
}
