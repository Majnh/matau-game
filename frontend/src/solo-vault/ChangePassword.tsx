import { useId, useRef, useState, type FormEvent } from "react";
import { returnToLobbyIfBlocked, SoloApiError, soloChangePassword, type SoloSession } from "./api/soloClient";
import type { SoloLocale } from "./i18n/solo-i18n";
import { useSoloStore } from "./store/soloStore";
import { ADMIN_PASSWORD_MIN_LENGTH, PLAYER_PASSWORD_MIN_LENGTH } from "./passwordRules";

const fields = [
  { key: "current", vi: "Mật khẩu hiện tại", en: "Current password", autocomplete: "current-password" },
  { key: "next", vi: "Mật khẩu mới", en: "New password", autocomplete: "new-password" },
  { key: "confirm", vi: "Nhập lại mật khẩu mới", en: "Confirm new password", autocomplete: "new-password" },
] as const;

export function ChangePassword({ session, lang, compact = false }: {
  session: SoloSession; lang: SoloLocale; compact?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [saving, setSaving] = useState(false);
  const [changed, setChanged] = useState(false);
  const [error, setError] = useState("");
  const gameBusy = useSoloStore((s) => s.busy);
  const vi = lang === "vi";
  const title = vi ? "Đổi mật khẩu" : "Change password";
  const minLength = session.role === "ADMIN" ? ADMIN_PASSWORD_MIN_LENGTH : PLAYER_PASSWORD_MIN_LENGTH;
  const minimumLengthMessage = vi
    ? `Mật khẩu mới cần ít nhất ${minLength} ký tự.`
    : `The new password must be at least ${minLength} characters.`;

  function closeDialog() {
    const element = dialog.current;
    element?.querySelector("form")?.reset();
    element?.close();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || gameBusy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const current = String(data.get("current") ?? "");
    const next = String(data.get("next") ?? "");
    setError("");
    if (next.trim().length < minLength) {
      setError(minimumLengthMessage);
      return;
    }
    if (next !== data.get("confirm")) {
      setError(vi ? "Hai mật khẩu mới chưa khớp." : "The new passwords do not match.");
      return;
    }
    if (current === next) {
      setError(vi ? "Hãy chọn mật khẩu mới khác mật khẩu hiện tại." : "Choose a different password.");
      return;
    }
    setSaving(true);
    try {
      const updated = await soloChangePassword(session.token, current, next);
      const store = useSoloStore.getState();
      if (store.session?.token === session.token) store.setSession(updated);
      setChanged(true);
      closeDialog();
    } catch (err) {
      if (useSoloStore.getState().session?.token !== session.token || returnToLobbyIfBlocked(err)) return;
      if (err instanceof SoloApiError && err.message === "Incorrect current password") {
        setError(vi ? "Mật khẩu hiện tại chưa đúng." : "The current password is incorrect.");
      } else if (err instanceof SoloApiError && err.status === 429) {
        setError(vi ? "Bạn đã thử nhiều lần. Hãy thử lại sau." : "Too many attempts. Try again later.");
      } else if (err instanceof SoloApiError && err.status === 401) {
        setError(vi ? "Phiên đã hết hạn. Hãy đăng nhập lại." : "Your session expired. Sign in again.");
      } else {
        setError(vi ? "Chưa thể đổi mật khẩu. Hãy thử lại." : "Could not change your password. Try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" aria-haspopup="dialog"
        onClick={() => { setChanged(false); setError(""); dialog.current?.showModal(); }}
        className={`solo-btn solo-btn-blue ${compact ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"}`}>
        {title}
      </button>
      {changed && <p role="status" className="text-sm text-emerald-300">{vi ? "Đã đổi mật khẩu." : "Password changed."}</p>}
      <dialog ref={dialog} aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();
          if (!saving) closeDialog();
        }}
        className="solo-panel m-auto max-h-[calc(100dvh-2rem)] w-11/12 max-w-md overflow-y-auto p-4 text-white backdrop:bg-black/75">
        <form onSubmit={submit} className="grid gap-2.5">
          <h3 id={titleId} className="text-lg font-bold text-amber-200">{title}</h3>
          <p className="text-xs text-slate-300">
            {minimumLengthMessage}
          </p>
          {fields.map((field) => (
            <label key={field.key} className="grid gap-1 text-sm">
              <span>{vi ? field.vi : field.en}</span>
              <input type="password" name={field.key} autoComplete={field.autocomplete} required
                minLength={field.key === "current" ? undefined : minLength} maxLength={256}
                className="rounded-lg border border-slate-600 bg-[#0E151B] px-3 py-2 text-white" />
            </label>
          ))}
          {error && <p role="alert" className="text-xs text-red-200">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving || gameBusy} className="solo-btn solo-btn-green px-3 py-1.5 text-sm">
              {saving ? (vi ? "Đang lưu…" : "Saving…") : (vi ? "Lưu mật khẩu" : "Save password")}
            </button>
            <button type="button" disabled={saving} onClick={closeDialog} className="solo-btn solo-btn-slate px-3 py-1.5 text-sm">
              {vi ? "Hủy" : "Cancel"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
