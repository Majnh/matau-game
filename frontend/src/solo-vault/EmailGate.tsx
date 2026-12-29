import { useEffect, useState, type FormEvent } from "react";
import { Crown, Mail, KeyRound } from "lucide-react";
import { useI18n } from "../i18n/use-i18n";
import { soloLogin, soloEmailPassword, SoloApiError } from "./api/soloClient";
import { useSoloStore } from "./store/soloStore";
import { SoloGate } from "./SoloGate";

export function EmailGate() {
  const { locale, setLocale } = useI18n();
  const vi = locale === "vi";
  const setSession = useSoloStore(s => s.setSession);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"email" | "sent" | "password" | "legacy">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const entering = step === "sent" || step === "password";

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
      if (entering && event) setSession(await soloLogin(email, password));
      else {
        await soloEmailPassword(email.trim());
        setPassword("");
        setCooldown(60);
        setStep("sent");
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

  if (step === "legacy") return <>
    <button className="sea-link mt-4" onClick={() => setStep("email")}>← Email</button>
    <SoloGate lang={locale} onChangeLang={setLocale}/>
  </>;
  return (
    <div className="sea-login">
      <form onSubmit={submit} className="sea-panel">
        <span className="sea-brand"><Crown size={20}/> MATAU PREMIUM</span>
        <h1>{vi ? "Game cao cấp" : "Premium games"}</h1>
        <p>{step === "sent"
          ? vi ? "Nếu đã được duyệt, hãy kiểm tra hộp thư và thư rác. Mật khẩu dùng một lần có hiệu lực 15 phút. Email mới cần Admin duyệt trước khi nhận mật khẩu."
            : "If approved, check your inbox and spam folder. One-time passwords expire in 15 minutes. New accounts need admin approval first."
          : vi ? "Email mới cần Admin duyệt lần đầu." : "New accounts need admin approval before the first sign-in."}</p>
        <label>Email
          <input required type="email" autoComplete="username" placeholder="player@example.com"
            value={email} maxLength={254} readOnly={step === "sent" || busy} onChange={e => setEmail(e.target.value)}/>
        </label>
        {entering && <label>{vi ? "Mật khẩu" : "Password"}
          <input autoFocus required type="password" autoComplete={step === "sent" ? "one-time-code" : "current-password"}
            maxLength={256} value={password} onChange={e => setPassword(e.target.value)}/>
        </label>}
        {error && <div role="alert" className="mt-3 text-rose-200">{error}</div>}
        <button className="sea-primary" disabled={busy} type="submit">
          {entering ? <KeyRound size={19}/> : <Mail size={19}/>}
          {busy ? "…" : entering ? vi ? "Đăng nhập" : "Sign in" : vi ? "Gửi mật khẩu qua email" : "Email me a password"}
        </button>
        {step === "sent" && <button type="button" className="sea-link" disabled={busy || cooldown > 0}
          onClick={() => void submit()}>
          {vi ? "Gửi lại mật khẩu" : "Resend password"}{cooldown > 0 && ` (${cooldown}s)`}
        </button>}
        {entering ? (
          <button type="button" className="sea-link" disabled={busy}
            onClick={() => { setStep("email"); setPassword(""); setError(""); }}>
            {vi ? "Đổi email" : "Change email"}
          </button>
        ) : <>
          <button type="button" className="sea-link" onClick={() => { setStep("password"); setError(""); }}
            disabled={busy}>{vi ? "Tôi đã có mật khẩu" : "I have a password"}</button>
          <button type="button" className="sea-link" disabled={busy} onClick={() => setStep("legacy")}>
            {vi ? "Dùng tên đăng nhập cũ" : "Use existing username"}
          </button>
        </>}
      </form>
    </div>
  );
}
