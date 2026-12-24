import { useState, type FormEvent } from "react";
import { SoloApiError, soloRequestPasswordReset, soloResetPassword } from "./api/soloClient";
import type { SoloLocale } from "./i18n/solo-i18n";
import { PLAYER_PASSWORD_MIN_LENGTH as MIN_LENGTH } from "./passwordRules";

const fieldClass = "solo-inset w-full px-3.5 py-2 text-white outline-none focus:border-sky-400";

export function ForgotPassword({ lang, onBack }: { lang: SoloLocale; onBack: (reset?: boolean) => void }) {
  const vi = lang === "vi";
  const [enterCode, setEnterCode] = useState(false);
  const [codeRequested, setCodeRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const email = String(new FormData(event.currentTarget).get("email"));
    setError("");
    setBusy(true);
    try {
      await soloRequestPasswordReset(email);
      setCodeRequested(true);
      setEnterCode(true);
    } catch (err) {
      if (err instanceof SoloApiError && err.status === 503) {
        setError(vi ? "Chưa gửi được mã qua email. Liên hệ quản trị viên để cấp lại mật khẩu." : "Email recovery is unavailable. Contact the administrator to reset your password.");
      } else if (err instanceof SoloApiError && err.status === 429) {
        setError(vi ? "Bạn đã yêu cầu nhiều lần. Hãy thử lại sau." : "Too many requests. Try again later.");
      } else {
        setError(vi ? "Chưa gửi được yêu cầu. Hãy thử lại." : "Could not request a code. Try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password"));
    if (password.trim().length < MIN_LENGTH) {
      setError(vi ? `Mật khẩu mới cần ít nhất ${MIN_LENGTH} ký tự.` : `Use at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (password !== data.get("confirm")) {
      setError(vi ? "Hai mật khẩu mới chưa khớp." : "The new passwords do not match.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await soloResetPassword(String(data.get("code")).trim(), password);
      onBack(true);
    } catch (err) {
      const status = err instanceof SoloApiError ? err.status : 0;
      if (status === 400) setError(vi ? "Mã chưa đúng hoặc đã hết hạn." : "The code is invalid or expired.");
      else if (status === 429) setError(vi ? "Bạn đã thử nhiều lần. Hãy thử lại sau." : "Too many attempts. Try again later.");
      else setError(vi ? "Chưa đặt lại được mật khẩu. Hãy thử lại." : "Could not reset your password. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 pt-7">
      <h2 className="text-lg font-bold">{vi ? "Đặt lại mật khẩu" : "Reset password"}</h2>
      {enterCode ? (
        <form key="reset" onSubmit={reset} className="grid gap-2.5 text-sm">
          {codeRequested && <p role="status" className="text-slate-300">
            {vi ? "Nếu email khớp với tài khoản đang hoạt động, bạn sẽ nhận được mã có hiệu lực 15 phút." : "If the email matches an active account, you will receive a code valid for 15 minutes."}
          </p>}
          <label className="grid gap-1">
            {vi ? "Mã từ email" : "Email code"}
            <input name="code" autoComplete="one-time-code" spellCheck={false} required maxLength={64} className={fieldClass} />
          </label>
          <label className="grid gap-1">
            {vi ? "Mật khẩu mới" : "New password"}
            <input name="password" type="password" autoComplete="new-password" required minLength={MIN_LENGTH} maxLength={256} className={fieldClass} />
          </label>
          <label className="grid gap-1">
            {vi ? "Nhập lại mật khẩu mới" : "Confirm new password"}
            <input name="confirm" type="password" autoComplete="new-password" required minLength={MIN_LENGTH} maxLength={256} className={fieldClass} />
          </label>
          <button type="submit" disabled={busy} className="solo-btn solo-btn-blue px-4 py-2">
            {vi ? "Lưu mật khẩu mới" : "Save new password"}
          </button>
        </form>
      ) : (
        <form key="request" onSubmit={requestCode} className="grid gap-2.5 text-sm">
          <label className="grid gap-1">
            {vi ? "Email đăng ký" : "Registered email"}
            <input name="email" type="email" autoComplete="email" maxLength={254} required className={fieldClass} />
          </label>
          <button type="submit" disabled={busy} className="solo-btn solo-btn-blue px-4 py-2">
            {vi ? "Gửi mã đặt lại" : "Send reset code"}
          </button>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-red-200">{error}</p>}
      <div className="flex flex-wrap gap-3 text-sm">
        <button type="button" disabled={busy} onClick={() => { setEnterCode(!enterCode); setError(""); }} className="text-sky-300 underline">
          {enterCode ? (vi ? "Yêu cầu mã mới" : "Request another code") : (vi ? "Tôi đã có mã" : "I have a code")}
        </button>
        <button type="button" disabled={busy} onClick={() => onBack()} className="text-slate-200 underline">
          {vi ? "Về đăng nhập" : "Back to sign in"}
        </button>
      </div>
    </section>
  );
}
