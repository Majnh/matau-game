import { useId, useRef, useState, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { AuroraDialog } from "../components/aurora/AuroraDialog";
import { returnToLobbyIfBlocked, SoloApiError, soloChangePassword, type SoloSession } from "./api/soloClient";
import type { SoloLocale } from "./i18n/solo-i18n";
import { useSoloStore } from "./store/soloStore";
import { PASSWORD_MIN_LENGTH as MIN_LENGTH } from "./passwordRules";

const fields = [
  { key: "current", vi: "Mật khẩu hiện tại", en: "Current password", autocomplete: "current-password" },
  { key: "next", vi: "Mật khẩu mới", en: "New password", autocomplete: "new-password" },
  { key: "confirm", vi: "Nhập lại mật khẩu mới", en: "Confirm new password", autocomplete: "new-password" },
] as const;

export function ChangePassword({ session, lang, compact = false, aurora = false, onDismiss }: {
  session: SoloSession; lang: SoloLocale; compact?: boolean; aurora?: boolean; onDismiss?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [openAurora, setOpenAurora] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changed, setChanged] = useState(false);
  const [error, setError] = useState("");
  const gameBusy = useSoloStore((s) => s.busy);
  const vi = lang === "vi";
  const title = vi ? "Đổi mật khẩu" : "Change password";
  const minimumLengthMessage = vi
    ? `Mật khẩu mới cần ít nhất ${MIN_LENGTH} ký tự.`
    : `The new password must be at least ${MIN_LENGTH} characters.`;

  function closeDialog() {
    if (aurora) {
      if (!saving) setOpenAurora(false);
      return;
    }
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
    if (next.trim().length < MIN_LENGTH) {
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
      form.reset();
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

  const useAuroraForm = aurora || Boolean(onDismiss);
  const passwordForm = (
    <form onSubmit={submit} className="grid gap-3">
      {!onDismiss && !aurora && <h3 id={titleId} className="text-lg font-bold text-amber-200">{title}</h3>}
      <p className="text-xs text-[#B8C7D9]">{minimumLengthMessage}</p>
      {fields.map((field) => (
        <label key={field.key} className="grid gap-1 text-sm">
          <span className={useAuroraForm ? "text-xs font-semibold text-[#B8C7D9]" : ""}>{vi ? field.vi : field.en}</span>
          <input
            type="password"
            name={field.key}
            autoComplete={field.autocomplete}
            required
            minLength={field.key === "current" ? undefined : MIN_LENGTH}
            maxLength={256}
            className={useAuroraForm ? "w-full" : "rounded-lg border border-slate-600 bg-[#0E151B] px-3 py-2 text-white"}
          />
        </label>
      ))}
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="submit"
          disabled={saving || gameBusy}
          className={useAuroraForm ? "mint-cta flex-1" : "solo-btn solo-btn-green px-3 py-1.5 text-sm"}
        >
          {saving ? (vi ? "Đang lưu…" : "Saving…") : (vi ? "Lưu mật khẩu" : "Save password")}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onDismiss ?? closeDialog}
          className={useAuroraForm ? "glass-btn" : "solo-btn solo-btn-slate px-3 py-1.5 text-sm"}
        >
          {vi ? "Hủy" : "Cancel"}
        </button>
      </div>
    </form>
  );

  if (onDismiss) return changed
    ? <p role="status" className="text-sm font-bold text-[#88F5CC]">{vi ? "Đã đổi mật khẩu." : "Password changed."}</p>
    : passwordForm;

  if (aurora) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => { setChanged(false); setError(""); setOpenAurora(true); }}
          className="glass-btn"
        >
          <KeyRound size={14} aria-hidden="true" />
          {title}
        </button>
        {changed && <p role="status" className="text-xs font-bold text-[#88F5CC]">{vi ? "Đã đổi mật khẩu." : "Password changed."}</p>}
        {openAurora && (
          <AuroraDialog title={`🔑 ${title}`} onClose={closeDialog}>
            {passwordForm}
          </AuroraDialog>
        )}
      </div>
    );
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
        {passwordForm}
      </dialog>
    </div>
  );
}
