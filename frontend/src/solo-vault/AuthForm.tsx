import { useEffect, useRef, useState, type FormEvent } from "react";
import { returnToLobbyIfBlocked, SoloApiError, soloLogin, soloRequestAccess, type SoloSession } from "./api/soloClient";
import { balatroSfx } from "./audio/balatroSfx";
import type { SoloLocale } from "./i18n/solo-i18n";
import { EmailGate } from "./EmailGate";
import { ForgotPassword } from "./ForgotPassword";

export type FormTab = "login" | "request" | "email" | "forgot";

export function AuthForm({ lang, adminOnly = false, initialTab = "login", onAuthenticated, legacy = false }: {
  lang: SoloLocale;
  adminOnly?: boolean;
  initialTab?: FormTab;
  onAuthenticated: (session: SoloSession) => void;
  legacy?: boolean;
}) {
  const [tab, setTab] = useState<FormTab>(initialTab);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const accept = (session: SoloSession) => { if (mounted.current) onAuthenticated(session); };

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [requestedName, setRequestedName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const vi = lang === "vi";

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    balatroSfx.playButtonThock();
    setBusy(true);
    setStatusMsg(null);
    try {
      const sess = await soloLogin(username, password);
      if (adminOnly && sess.role === "PLAYER") {
        setStatusMsg({ ok: false, text: vi ? "Khu vực này chỉ dành cho Admin!" : "Restricted to administrators!" });
        return;
      }
      accept(sess);
    } catch (err) {
      if (returnToLobbyIfBlocked(err)) return;
      balatroSfx.playErrorBuzz();
      const msg =
        err instanceof SoloApiError && err.status === 429
          ? (vi ? "Thử quá nhiều lần. Đợi 5 phút." : "Too many attempts. Wait 5 minutes.")
          : !(err instanceof SoloApiError) || err.status >= 500
          ? (vi ? "Không thể kết nối. Vui lòng thử lại." : "Service unavailable. Please try again.")
          : (vi ? "Kiểm tra lại tài khoản và mật khẩu." : "Invalid username or password.");
      setStatusMsg({ ok: false, text: msg });
    } finally {
      setBusy(false);
    }
  };

  const handleRequestAccess = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    balatroSfx.playButtonThock();
    setBusy(true);
    setStatusMsg(null);
    try {
      await soloRequestAccess({ username: requestedName, email, note });
      setNote("");
      setStatusMsg({
        ok: true,
        text: vi
          ? "Đã gửi yêu cầu. Quản trị viên sẽ xem xét cấp quyền."
          : "Request submitted. An administrator will review it.",
      });
    } catch {
      balatroSfx.playErrorBuzz();
      setStatusMsg({ ok: false, text: vi ? "Không thể gửi yêu cầu (kiểm tra nick/email)." : "Could not send request." });
    } finally {
      setBusy(false);
    }
  };

  function switchTab(next: typeof tab) {
    balatroSfx.playButtonThock();
    setPassword("");
    setStatusMsg(null);
    if (next === "request" && !email && username.includes("@")) setEmail(username);
    setTab(next);
  }

  const labelClass = legacy ? "block text-sm font-bold text-slate-200" : "block text-xs font-semibold text-[#B8C7D9]";
  const inputClass = legacy
    ? "solo-inset mt-1.5 w-full px-3.5 py-2.5 text-base font-bold text-white outline-none focus:border-[#009dff]"
    : "mt-1.5 w-full";
  const submitClass = legacy ? "solo-btn solo-btn-blue w-full py-2.5 text-lg" : "mint-cta w-full";

  return (
    <div className={legacy ? "w-full max-w-md" : "aurora-auth"}>
      {!adminOnly && (
        <div className={legacy ? "flex gap-1.5 px-3" : "aurora-tabs"}>
          {(["login", "request"] as const).map((id) => (
            <button
              key={id}
              type="button"
              disabled={busy}
              aria-pressed={id === tab}
              className={legacy ? "flex-1 rounded-t-xl bg-slate-800 py-2 font-bold aria-pressed:bg-sky-700" : undefined}
              onClick={() => switchTab(id)}
            >
              {id === "login" ? (vi ? "Đăng nhập" : "Sign in") : (vi ? "Xin cấp quyền" : "Request access")}
            </button>
          ))}
        </div>
      )}
      <div className={legacy ? "solo-panel p-5" : undefined}>
        {tab === "email" ? (
          <EmailGate vi={vi} onAuthenticated={accept} initialEmail={username.includes("@") ? username : email} onBack={() => switchTab("login")} />
        ) : tab === "forgot" ? (
          <ForgotPassword
            lang={lang}
            onBack={(reset) => {
              switchTab("login");
              if (reset) {
                setStatusMsg({
                  ok: true,
                  text: vi ? "Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới." : "Password reset. Sign in with your new password.",
                });
              }
            }}
          />
        ) : tab === "login" ? (
          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label htmlFor="solo-login" className={labelClass}>{vi ? "Tên tài khoản hoặc Email" : "Username or Email"}</label>
              <input
                required id="solo-login" name="username" autoComplete="username" maxLength={254}
                autoCapitalize="none" spellCheck={false} value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={vi ? "Tên tài khoản hoặc email…" : "username or email…"}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="solo-password" className={labelClass}>{vi ? "Mật khẩu" : "Password"}</label>
              <input
                required type="password" id="solo-password" name="password" maxLength={256}
                autoComplete="current-password" value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className={inputClass}
              />
            </div>
            {!adminOnly && (
              <div className="flex flex-wrap justify-between gap-2 text-xs font-bold">
                <button type="button" disabled={busy} className="cursor-pointer hover:underline" onClick={() => switchTab("email")}>
                  {vi ? "Nhận mật khẩu qua email" : "Email me a password"}
                </button>
                <button type="button" disabled={busy} className="cursor-pointer hover:underline" onClick={() => switchTab("forgot")}>
                  {vi ? "Quên mật khẩu?" : "Forgot password?"}
                </button>
              </div>
            )}
            <div className="pt-1">
              <button type="submit" disabled={busy} className={submitClass}>
                {busy ? "…" : vi ? "Đăng nhập ngay" : "Sign in now"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRequestAccess} className="space-y-3.5">
            <p className="text-xs leading-relaxed text-[#B8C7D9]">
              {vi
                ? "Quản trị viên sẽ duyệt tài khoản và cấp mật khẩu qua email trước khi bạn đăng nhập."
                : "An administrator will approve your account and send your password by email."}
            </p>
            <input
              required value={requestedName} aria-label={vi ? "Tên đăng nhập" : "Username"}
              onChange={(e) => setRequestedName(e.target.value)} pattern="[a-zA-Z0-9_]{3,32}"
              placeholder={vi ? "Tên đăng nhập (3–32 ký tự)" : "Desired username (3–32 chars)"}
              className={inputClass}
            />
            <input
              required type="email" aria-label="Email" autoComplete="email" maxLength={254} value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={vi ? "Email nhận mật khẩu" : "Your email for password"}
              className={inputClass}
            />
            <textarea
              rows={2} aria-label={vi ? "Lời nhắn" : "Message"} maxLength={500} value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={vi ? "Lời nhắn cho Admin (không bắt buộc)…" : "Optional message for Admin…"}
              className={inputClass}
            />
            <button type="submit" disabled={busy} className={submitClass}>
              {busy ? "…" : vi ? "Gửi yêu cầu cấp quyền" : "Send access request"}
            </button>
          </form>
        )}

        {statusMsg && (
          <div
            role="status"
            className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
              statusMsg.ok
                ? "border-[#88F5CC]/45 bg-[#88F5CC]/12 text-[#C8FCE8]"
                : "border-[#FF8594]/45 bg-[#FF8594]/12 text-[#FFC4CC]"
            }`}
          >
            {statusMsg.text}
          </div>
        )}
      </div>
    </div>
  );
}
