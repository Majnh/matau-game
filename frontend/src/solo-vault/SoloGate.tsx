import { useState, type FormEvent } from "react";
import { returnToLobbyIfBlocked, SoloApiError, soloLogin, soloRequestAccess } from "./api/soloClient";
import { balatroSfx } from "./audio/balatroSfx";
import type { SoloLocale } from "./i18n/solo-i18n";
import { PremiumHeader, PremiumLinks, BalatroLogoHeader, GateBottomDock, GateShowcasePanel } from "./SoloGateParts";
import { useSoloStore } from "./store/soloStore";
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
  const [tab, setTab] = useState<"login" | "request" | "showcase" | "forgot">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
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
      if (adminOnly && sess.role !== "ADMIN") {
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
          : vi ? "Sai tài khoản/mật khẩu hoặc nick đang bị khóa." : "Invalid username or password.";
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
      await soloRequestAccess({ username, email, note });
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

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-6 text-white">
      {onOpenOptions ? <BalatroLogoHeader /> : (
        <PremiumHeader vi={vi} />
      )}

      <div className="w-full max-w-md">
        <div className="flex gap-1.5 pl-3">
          <button
            type="button"
            onClick={() => {
              balatroSfx.playButtonThock();
              setTab("login");
              setStatusMsg(null);
            }}
            className={`rounded-t-xl border-2 border-b-0 px-2 sm:px-5 py-2 text-xs sm:text-base font-bold tracking-wider uppercase cursor-pointer ${
              tab === "login" || tab === "forgot"
                ? "border-[#f3b958] bg-[#0b63a8] text-white"
                : "border-[#3c4b57] bg-[#18222b] text-slate-300 hover:text-white"
            }`}
          >
            {vi ? "ĐĂNG NHẬP" : "SIGN IN"}
          </button>
          {!adminOnly && (
            <button
              type="button"
              onClick={() => {
                balatroSfx.playButtonThock();
                setTab("request");
                setStatusMsg(null);
              }}
              className={`rounded-t-xl border-2 border-b-0 px-2 sm:px-5 py-2 text-xs sm:text-base font-bold tracking-wider uppercase cursor-pointer ${
                tab === "request"
                  ? "border-[#f3b958] bg-[#0b63a8] text-white"
                  : "border-[#3c4b57] bg-[#18222b] text-slate-300 hover:text-white"
              }`}
            >
              {vi ? "XIN CẤP QUYỀN" : "REQUEST ACCESS"}
            </button>
          )}
        </div>

        <div className="relative rounded-2xl border-3 border-[#f3b958] bg-[#1d272b]/95 p-5 sm:p-6 shadow-[0_10px_0_#0d1316,0_22px_40px_rgba(0,0,0,0.75)]">
          <span className="absolute right-3 top-3 rounded bg-[#f3b958] px-2.5 py-0.5 text-xs font-bold tracking-wider text-[#1a1300] shadow">
            {adminOnly ? "ADMIN VAULT" : "PREMIUM"}
          </span>

          {tab === "showcase" ? (
            <GateShowcasePanel lang={lang} onBack={() => setTab("login")} />
          ) : tab === "forgot" ? (
            <ForgotPassword lang={lang} onBack={(reset) => {
              setTab("login");
              if (reset) setStatusMsg({ ok: true, text: vi ? "Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới." : "Password reset. Sign in with your new password." });
            }} />
          ) : tab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4 pt-2">
              <div>
                <label className="block text-sm font-bold text-slate-200">
                  {vi ? "Tên đăng nhập / Username" : "Username"}
                </label>
                <input
                  required
                  name="username"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="solo_admin"
                  pattern="[a-zA-Z0-9_]{3,32}"
                  className="solo-inset mt-1.5 w-full px-3.5 py-2.5 text-base font-bold text-white outline-none focus:border-[#009dff]"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-200">
                  {vi ? "Mật khẩu / Password" : "Password"}
                </label>
                <input
                  required
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="solo-inset mt-1.5 w-full px-3.5 py-2.5 text-base font-bold text-white outline-none focus:border-[#009dff]"
                />
              </div>
              {!adminOnly && (
                <button type="button" disabled={busy} className="text-sm font-bold text-sky-300 underline"
                  onClick={() => { setPassword(""); setStatusMsg(null); setTab("forgot"); }}>
                  {vi ? "Quên mật khẩu?" : "Forgot password?"}
                </button>
              )}
              <div className="pt-1 text-center">
                <button
                  type="submit"
                  disabled={busy}
                  className="solo-btn solo-btn-blue min-w-48 px-8 py-2.5 text-xl"
                >
                  {busy ? "..." : vi ? "ĐĂNG NHẬP" : "SIGN IN"}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRequestAccess} className="space-y-3 pt-2">
              <p className="text-sm text-slate-300">
                {vi
                  ? "Gửi yêu cầu cấp quyền tới Admin:"
                  : "Submit an access request to Admin:"}
              </p>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                pattern="[a-zA-Z0-9_]{3,32}"
                placeholder={vi ? "Username muốn tạo (3–32 ký tự)" : "Desired Username (3-32 chars)"}
                className="solo-inset w-full px-3.5 py-2 text-base font-bold text-white outline-none focus:border-[#009dff]"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={vi ? "Email nhận mật khẩu" : "Your Email for password"}
                className="solo-inset w-full px-3.5 py-2 text-base font-bold text-white outline-none focus:border-[#009dff]"
              />
              <textarea
                rows={2}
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
                {busy ? "..." : vi ? "GỬI YÊU CẦU CẤP QUYỀN" : "SEND ACCESS REQUEST"}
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
        onToggleShowcase={() => setTab(tab === "showcase" ? "login" : "showcase")}
        onOpenOptions={onOpenOptions}
      /> : (
        <PremiumLinks vi={vi} onChangeLang={onChangeLang} />
      )}
    </div>
  );
}
