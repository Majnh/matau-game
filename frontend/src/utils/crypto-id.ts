/**
 * CSPRNG utilities using Web Crypto API (`crypto.getRandomValues`).
 * Non-cryptographic PRNGs are strictly forbidden across MaTau Game (`AGENTS.md`).
 */

const ROOM_DIGITS_FIRST = "123456789";
const ROOM_DIGITS = "0123456789";
const TOKEN_ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-";

export function csprngUint32(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] ?? 0;
}

export function csprngString(length: number, alphabet: string): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[(bytes[i] ?? 0) % alphabet.length];
  }
  return out;
}

/** Pure numeric 6-digit room code (e.g. "482915") for effortless sharing over Zalo/Discord */
export function generateRoomCode(length = 6): string {
  const first = csprngString(1, ROOM_DIGITS_FIRST);
  const rest = csprngString(Math.max(3, length - 1), ROOM_DIGITS);
  return first + rest;
}

export function generateHexSeed(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function getOrCreateGuestToken(slotKey = "primary"): string {
  const storageKey = `matau_guest_token_${slotKey}_v1`;
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing && /^[\w-]{32,128}$/.test(existing)) {
      return existing;
    }
    const created = `mt_${slotKey}_${csprngString(40, TOKEN_ALPHABET)}`;
    localStorage.setItem(storageKey, created);
    return created;
  } catch {
    return `mt_${slotKey}_${csprngString(40, TOKEN_ALPHABET)}`;
  }
}

/** Deterministic pseudo-noise in [0, 1) for visual particle layout */
export function deterministicUnit(index: number, salt = 1): number {
  const x = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
