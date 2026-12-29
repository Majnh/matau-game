import { useEffect, useState, type FormEvent } from "react";
import { soloLogin, soloEmailPassword, SoloApiError, type SoloSession } from "./api/soloClient";
import { useSoloStore } from "./store/soloStore";

interface EmailGateProps {
  vi: boolean;
  initialEmail: string;
  onBack: () => void;
  onAuthenticated?: (session: SoloSession) => void;
}

export function EmailGate({ vi, initialEmail, onBack, onAuthenticated }: EmailGateProps) {
  const setSession = useSoloStore(s => s.setSession);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (sent && event) (onAuthenticated ?? setSession)(await soloLogin(email, password));
      else {
        await soloEmailPassword(email.trim());
        setPassword("");
        setCooldown(60);
        setSent(true);
      }
    } catch (err) {
      setError(err instanceof SoloApiError && err.status === 429
        ? vi ? "Thử lại sau 5 phút." : "Try again in 5 minutes."
        : err instanceof SoloApiError && [400,401,403].includes(err.status)
          ? vi ? "Kiểm tra email và mật khẩu. Mật khẩu có thể đã hết hạn." : "Check your email and password. The password may have expired."
          : vi ? "Dịch vụ tạm thời không khả dụng. Vui lòng thử lại." : "Service unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const input = "solo-inset mt-1.5 w-full px-3.5 py-2.5 text-base font-bold outline-none focus:border-[#009dff]";
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-slate-200">
        {sent
          ? vi ? "Nếu tài khoản đã được duyệt, hãy kiểm tra cả thư rác. Mật khẩu có hiệu lực 15 phút."
            : "If approved, check your inbox and spam folder. The password expires in 15 minutes."
          : vi ? "Nhập email đã được duyệt để nhận mật khẩu dùng một lần."
            : "Enter your approved email to get a one-time password."}
      </p>
      <label className="block text-sm font-bold text-slate-200">Email
        <input required type="email" autoComplete="username" placeholder="player@example.com" className={input}
          value={email} maxLength={254} readOnly={sent || busy} onChange={e => setEmail(e.target.value)}/>
      </label>
      {sent && <label className="block text-sm font-bold text-slate-200">
        {vi ? "Mật khẩu dùng một lần" : "One-time password"}
        <input autoFocus required type="password" autoComplete="one-time-code" className={input}
          maxLength={256} value={password} onChange={e => setPassword(e.target.value)}/>
      </label>}
      {error && <div role="alert" className="text-rose-200">{error}</div>}
      <button className="solo-btn solo-btn-blue w-full py-2.5 text-base uppercase" disabled={busy} type="submit">
        {busy ? "…" : sent ? vi ? "Đăng nhập" : "Sign in" : vi ? "Gửi mật khẩu" : "Send password"}
      </button>
      <div className="flex justify-between gap-2 text-sm font-bold text-sky-300">
        <button type="button" disabled={busy} className="cursor-pointer hover:underline" onClick={onBack}>
          {vi ? "← Đăng nhập" : "← Sign in"}
        </button>
        {sent && <button type="button" className="cursor-pointer disabled:opacity-60" disabled={busy || cooldown > 0}
          onClick={() => void submit()}>
          {vi ? "Gửi lại" : "Resend"}{cooldown > 0 && ` (${cooldown}s)`}
        </button>}
      </div>
    </form>
  );
}
