import { ENV } from "../../config/env";
import type {
  AdminQueue,
  SoloRole,
  SoloCatalog,
  SoloCommand,
  SoloSnapshot,
} from "../../contracts/solo";

export interface SoloSession {
  token: string;
  username: string;
  role: SoloRole;
  expiresAt: number;
}

export interface AdminActionResponse {
  ok?: boolean;
  status?: "APPROVED" | "REJECTED";
  username?: string;
  password?: string;
  mailed?: boolean;
}

const SESSION_KEY = "matau_solo_session_v1";

export function loadSoloSession(): SoloSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SoloSession;
    if (!parsed.token || !parsed.username || parsed.expiresAt <= Date.now()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSoloSession(session: SoloSession | null): void {
  try {
    if (!session) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore private-mode storage error
  }
}

export class SoloApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function returnToLobbyIfBlocked(error: unknown): boolean {
  if (!(error instanceof SoloApiError) || error.status !== 403) return false;
  if (error.message === "Balatro account deleted") saveSoloSession(null);
  else if (error.message !== "Balatro account locked") return false;
  window.location.replace("/");
  return true;
}

async function requestJson<T>(
  path: string,
  options: { method?: "GET" | "POST"; body?: unknown; token?: string; signal?: AbortSignal } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const res = await fetch(`${ENV.API_URL}/api/solo/${path}`, {
    cache: "no-store",
    method: options.method ?? (options.body !== undefined ? "POST" : "GET"),
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  if (!res.ok) {
    let msg = "Request failed";
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) msg = data.error;
    } catch {
      // keep fallback
    }
    throw new SoloApiError(res.status, msg);
  }
  return (await res.json()) as T;
}

export async function soloLogin(username: string, password: string): Promise<SoloSession> {
  const res = await requestJson<{
    token: string;
    expiresAt: number;
    role: SoloRole;
    username: string;
  }>("login", {
    method: "POST",
    body: { username: username.trim().toLowerCase(), password },
  });
  const session: SoloSession = {
    token: res.token,
    username: res.username,
    role: res.role,
    expiresAt: res.expiresAt,
  };
  return session;
}

export function soloRequestPasswordReset(email: string): Promise<{ ok: boolean }> {
  return requestJson("forgot-password", { body: { email } });
}

export function soloResetPassword(code: string, newPassword: string): Promise<{ ok: boolean }> {
  return requestJson("reset-password", { body: { code, newPassword } });
}

export function soloCheckSession(token: string, signal: AbortSignal): Promise<{ ok: boolean; role: SoloRole }> {
  return requestJson("session", { token, signal });
}

export async function soloRequestAccess(input: {
  username: string;
  email: string;
  note: string;
}): Promise<{ status: string }> {
  return requestJson("request-access", {
    method: "POST",
    body: {
      username: input.username.trim().toLowerCase(),
      email: input.email.trim().toLowerCase(),
      note: input.note.trim(),
    },
  });
}

export async function soloFetchCatalog(token: string): Promise<SoloCatalog> {
  return requestJson<SoloCatalog>("catalog", { token });
}

export function soloChangePassword(token: string, currentPassword: string, newPassword: string): Promise<SoloSession> {
  return requestJson("change-password", { token, body: { currentPassword, newPassword } });
}

export async function soloFetchSave(token: string): Promise<SoloSnapshot> {
  return requestJson<SoloSnapshot>("save", { token });
}

export function soloFetchSaveSince(token: string, revision: number, signal: AbortSignal) {
  return requestJson<SoloSnapshot | null>(`save?since=${revision}`, { token, signal });
}

export async function soloSendAction(
  token: string,
  revision: number,
  command: SoloCommand
): Promise<SoloSnapshot> {
  return requestJson<SoloSnapshot>("action", {
    method: "POST",
    token,
    body: { revision, command },
  });
}

export async function soloFetchAdminQueue(token: string): Promise<AdminQueue> {
  return requestJson<AdminQueue>("admin", { token });
}

export type AdminCommand =
  | { action: "create"; identifier: string; password: string; role: "ADMIN" | "PLAYER" }
  | { action: "approve" | "reject" | "ban" | "unban" | "reset" | "delete" | "promote" | "demote"; id: string };

export async function soloManageAdmin(
  token: string,
  payload: AdminCommand
): Promise<AdminActionResponse> {
  return requestJson<AdminActionResponse>("admin", {
    method: "POST",
    token,
    body: payload,
  });
}

export function soloEmailPassword(email: string) {
  return requestJson<{ ok: boolean }>("email-password", { body: { email } });
}
