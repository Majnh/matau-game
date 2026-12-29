import { useState, type FormEvent } from "react";
import { returnToLobbyIfBlocked, SoloApiError, soloLogin, soloRequestAccess } from "./api/soloClient";
import { balatroSfx } from "./audio/balatroSfx";
import type { SoloLocale } from "./i18n/solo-i18n";
import { PremiumHeader, PremiumLinks, BalatroLogoHeader, GateBottomDock, GateShowcasePanel } from "./SoloGateParts";
import { useSoloStore } from "./store/soloStore";
import { EmailGate } from "./EmailGate";
import { ForgotPassword } from "./ForgotPassword";

interface SoloGateProps {
  lang: SoloLocale;
  adminOnly?: boolean;
  onChangeLang: (lang: SoloLocale) => void;
  onOpenOptions?: () => void;
}

export function SoloGate({
  lang,
  adminOnly = false,
  onChangeLang,
  onOpenOptions,
}: SoloGateProps) {
  const setSession = useSoloStore((s) => s.setSession);
  const triggerWipe = useSoloStore((s) => s.triggerWipe);
  const [tab, setTab] = useState<"login" | "request" | "showcase" | "email" | "forgot">("login");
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
        setStatusMsg({
          ok: false,
          text: vi ? "Khu vực này chỉ dành cho Admin!" : "Restricted to the administrator!",
        });
        return;
      }
      triggerWipe();
      setSession(sess);
    } catch (err) {
      if (returnToLobbyIfBlocked(err)) return;
      balatroSfx.playErrorBuzz();
      const msg =
        err instanceof SoloApiError && err.status === 429
          ? vi ? "Thử quá nhiều lần. Đợi 5 phút." : "Too many attempts. Wait 5 minutes."
          : !(err instanceof SoloApiError) || err.status >= 500
          ? vi ? "Không thể kết nối. Vui lòng thử lại." : "Service unavailable. Please try again."
          : vi ? "Kiểm tra lại tài khoản và mật khẩu." : "Invalid username or password.";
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
      setStatusMsg({
        ok: false,
        text: vi ? "Không thể gửi yêu cầu (kiểm tra nick/email)." : "Could not send request.",
      });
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

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-6 text-white">
      {onOpenOptions ? <BalatroLogoHeader /> : (
        <PremiumHeader vi={vi} />
      )}

      <div className="w-full max-w-md">
        <div className="flex gap-1.5 px-3">
          {(["login", "request"] as const).map(id => {
            if (adminOnly && id === "request") return null;
            const active = id === "request" ? tab === id : tab !== "request" && tab !== "showcase";
            return (
              <button key={id} type="button" disabled={busy} aria-pressed={active}
                onClick={() => switchTab(id)}
                className={`flex-1 rounded-t-xl border-2 border-b-0 py-2.5 text-sm sm:text-base font-bold uppercase cursor-pointer ${active
                  ? "border-[#f3b958] bg-[#0b63a8] text-white"
                  : "border-[#3c4b57] bg-[#18222b] text-slate-300 hover:text-white"}`}>
                {id === "login" ? vi ? "Đăng nhập" : "Sign in" : vi ? "Đăng ký" : "Register"}
              </button>
            );
          })}
        </div>

        <div className="relative rounded-2xl border-3 border-[#f3b958] bg-[#1d272b]/95 p-5 sm:p-6 shadow-[0_10px_0_#0d1316,0_22px_40px_rgba(0,0,0,0.75)]">
          {adminOnly && <span className="absolute right-3 top-3 rounded bg-[#f3b958] px-2.5 py-0.5 text-xs font-bold tracking-wider text-[#1a1300] shadow">
            ADMIN VAULT
          </span>}

          {tab === "showcase" ? (
            <GateShowcasePanel lang={lang} onBack={() => setTab("login")} />
          ) : tab === "email" ? (
            <EmailGate vi={vi} initialEmail={username.includes("@") ? username : email}
              onBack={() => switchTab("login")} />
          ) : tab === "forgot" ? (
            <ForgotPassword lang={lang} onBack={(reset) => {
              setTab("login");
              if (reset) setStatusMsg({ ok: true, text: vi ? "Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới." : "Password reset. Sign in with your new password." });
            }} />
          ) : tab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="solo-login" className="block text-sm font-bold text-slate-200">
                  {vi ? "Email hoặc tên đăng nhập" : "Email or username"}
                </label>
                <input
                  required
                  id="solo-login" name="username"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="player@example.com"
                  maxLength={254} autoCapitalize="none" spellCheck={false}
                  className="solo-inset mt-1.5 w-full px-3.5 py-2.5 text-base font-bold text-white outline-none focus:border-[#009dff]"
                />
              </div>
              <div>
                <label htmlFor="solo-password" className="block text-sm font-bold text-slate-200">
                  {vi ? "Mật khẩu" : "Password"}
                </label>
                <input
                  required
                  type="password"
                  id="solo-password" name="password" maxLength={256}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="solo-inset mt-1.5 w-full px-3.5 py-2.5 text-base font-bold text-white outline-none focus:border-[#009dff]"
                />
              </div>
              {!adminOnly && (
                <div className="flex flex-wrap justify-between gap-2 text-sm font-bold">
                  <button type="button" disabled={busy} className="cursor-pointer text-sky-300 hover:underline"
                    onClick={() => switchTab("email")}>
                    {vi ? "Nhận mật khẩu qua email" : "Email me a password"}
                  </button>
                  <button type="button" disabled={busy} className="cursor-pointer text-amber-300 hover:underline"
                    onClick={() => switchTab("forgot")}>
                    {vi ? "Quên mật khẩu?" : "Forgot password?"}
                  </button>
                </div>
              )}
              <div className="pt-1 text-center">
                <button
                  type="submit"
                  disabled={busy}
                  className="solo-btn solo-btn-blue w-full py-2.5 text-lg"
                >
                  {busy ? "..." : vi ? "ĐĂNG NHẬP" : "SIGN IN"}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRequestAccess} className="space-y-4">
              <p className="text-sm text-slate-300">
                {vi
                  ? "Quản trị viên sẽ duyệt tài khoản trước khi bạn đăng nhập."
                  : "An administrator must approve your account before you can sign in."}
              </p>
              <input
                required
                value={requestedName} aria-label={vi ? "Tên đăng nhập" : "Username"}
                onChange={(e) => setRequestedName(e.target.value)}
                pattern="[a-zA-Z0-9_]{3,32}"
                placeholder={vi ? "Tên đăng nhập (3–32 ký tự)" : "Desired Username (3-32 chars)"}
                className="solo-inset w-full px-3.5 py-2.5 text-base font-bold text-white outline-none focus:border-[#009dff]"
              />
              <input
                required
                type="email" aria-label="Email" autoComplete="email" maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={vi ? "Email nhận mật khẩu" : "Your Email for password"}
                className="solo-inset w-full px-3.5 py-2.5 text-base font-bold text-white outline-none focus:border-[#009dff]"
              />
              <textarea
                rows={2} aria-label={vi ? "Lời nhắn" : "Message"}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={vi ? "Lời nhắn cho Admin..." : "Optional message for Admin..."}
                className="solo-inset w-full px-3.5 py-2 text-sm text-white outline-none focus:border-[#009dff]"
              />
              <button
                type="submit"
                disabled={busy}
                className="solo-btn solo-btn-blue w-full py-2.5 text-base"
              >
                {busy ? "..." : vi ? "GỬI ĐĂNG KÝ" : "REQUEST ACCESS"}
              </button>
            </form>
          )}

          {statusMsg && (
            <div
              role="status"
              className={`mt-3 rounded-lg border px-3 py-2 text-sm font-bold ${
                statusMsg.ok
                  ? "border-emerald-400/50 bg-emerald-950/60 text-emerald-200"
                  : "border-red-400/50 bg-red-950/60 text-red-200"
              }`}
            >
              {statusMsg.text}
            </div>
          )}
        </div>
      </div>

      {onOpenOptions ? <GateBottomDock
        lang={lang}
        onChangeLang={onChangeLang}
        onToggleShowcase={() => switchTab(tab === "showcase" ? "login" : "showcase")}
        onOpenOptions={onOpenOptions}
      /> : (
        <PremiumLinks vi={vi} onChangeLang={onChangeLang} />
      )}
    </div>
  );
}
