import { useAuroraAlert } from "../components/aurora/AuroraAlert";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, LogOut, RefreshCw, Shield, UserPlus } from "lucide-react";
import type { AdminQueue } from "../contracts/solo";
import { SoloApiError, soloFetchAdminQueue, soloManageAdmin, type AdminCommand, type SoloSession } from "./api/soloClient";
import { balatroSfx } from "./audio/balatroSfx";
import type { SoloLocale } from "./i18n/solo-i18n";
import { IssuedPassword } from "./IssuedPassword";
import { ChangePassword } from "./ChangePassword";
import { AdminLists } from "./AdminLists";
import "./admin.css";

interface SoloAdminPanelProps {
  session: SoloSession;
  lang: SoloLocale;
  onSignOut: () => void;
}

export function SoloAdminPanel({ session, lang, onSignOut }: SoloAdminPanelProps) {
  const [queue, setQueue] = useState<AdminQueue>();
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<{ username: string; password: string; mailed: boolean }>();
  const [error, setError] = useState<"load" | "duplicate" | "action">();
  const [updated, setUpdated] = useState(false);
  const feedback = useRef<HTMLDivElement>(null);
  const vi = lang === "vi";
  const { showAlert, dialog } = useAuroraAlert();
  const owner = queue?.viewerRole === "OWNER";
  const messages = {
    load: vi ? "Không tải được danh sách. Hãy thử làm mới." : "Could not load accounts. Try refreshing.",
    duplicate: vi ? "Tên đăng nhập hoặc email đã được sử dụng." : "Username or email already in use.",
    action: vi ? "Thao tác thất bại. Làm mới danh sách và thử lại." : "Action failed. Refresh and try again.",
  };

  async function reload() {
    setBusy(true);
    setError(undefined);
    try {
      setQueue(await soloFetchAdminQueue(session.token));
    } catch {
      setError("load");
    } finally {
      setBusy(false);
    }
  }

  const staff = session.role === "OWNER" || session.role === "ADMIN";
  useEffect(() => {
    if (staff) void reload();
  }, [session.token, staff]);

  useEffect(() => {
    if (issued || error) feedback.current?.scrollIntoView({ block: "nearest" });
  }, [issued, error]);

  async function run(command: AdminCommand) {
    if (busy) return false;
    balatroSfx.playButtonThock();
    setBusy(true);
    setError(undefined);
    setUpdated(false);
    setIssued(undefined);
    try {
      const res = await soloManageAdmin(session.token, command);
      if (res.password && res.username) {
        setIssued({ username: res.username, password: res.password, mailed: res.mailed === true });
      } else {
        setUpdated(true);
      }
      await reload();
      return true;
    } catch (err) {
      if (err instanceof SoloApiError && err.status === 409 && command.action === "create") {
        setError("duplicate");
      } else {
        setError("action");
      }
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const identifier = String(data.get("identifier")).trim();
    const password = String(data.get("password"));
    const role = owner && data.get("role") === "ADMIN" ? "ADMIN" : "PLAYER";
    const submit = async () => {
      if (await run({ action: "create", role, identifier, password })) form.reset();
    };
    if (role === "ADMIN") {
      showAlert({
        title: vi ? "Tạo Admin" : "Create Admin",
        message: vi ? `Cho phép ${identifier} quản lý tài khoản Player?`
          : `Allow ${identifier} to manage player accounts?`,
        onConfirm: submit,
      });
    } else await submit();
  }

  if (!staff) return (
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col justify-center px-4">
      <div className="glass-panel p-6 text-center space-y-4">
        <h1 className="text-xl font-extrabold text-[#F4F8FC]">
          {vi ? "Chỉ dành cho quản trị viên" : "Staff access only"}
        </h1>
        <p className="text-sm text-[#B8C7D9]">
          {vi ? "Tài khoản hiện tại không có quyền truy cập khu vực quản trị." : "Your current account does not have staff privileges."}
        </p>
        <a href="/solo" className="mint-cta inline-flex">{vi ? "Về Sảnh Cao Cấp" : "Back to Premium Lobby"}</a>
      </div>
    </main>
  );

  const activePlayers = queue ? queue.users.filter((u) => u.status === "ACTIVE").length : 0;
  const lockedPlayers = queue ? queue.users.filter((u) => u.status === "BANNED").length : 0;
  const staffCount = queue?.staff.length ?? 0;
  const pendingCount = queue?.requests.length ?? 0;

  return (
    <main className="vault-admin">
      {dialog}
      <section className="admin-hero">
        <div className="admin-hero-title">
          <h1>
            <Shield className="h-6 w-6 shrink-0 text-[#88F5CC]" aria-hidden="true" />
            {vi ? "Quản Trị Tài Khoản Game Cao Cấp" : "Premium Account Administration"}
          </h1>
          <p className="admin-hero-sub">
            <span>{vi ? "Quản trị viên:" : "Signed in as:"}</span>
            <strong translate="no">{session.username}</strong>
            <span className="admin-role" data-role={queue?.viewerRole ?? session.role}>
              {queue?.viewerRole ?? session.role}
            </span>
          </p>
        </div>

        <nav className="admin-nav" aria-label={vi ? "Điều hướng quản trị" : "Admin navigation"}>
          <a href="/solo" className="glass-btn">
            <ArrowLeft size={15} aria-hidden="true" />
            {vi ? "Về Sảnh Cao Cấp" : "Premium Lobby"}
          </a>
          <a href="/" className="glass-btn">{vi ? "Sảnh chính" : "Main Lobby"}</a>
          <ChangePassword session={session} lang={lang} compact aurora />
          <button type="button" disabled={busy} className="glass-btn" onClick={reload}>
            <RefreshCw size={14} className={busy ? "animate-spin" : ""} aria-hidden="true" />
            {vi ? "Làm mới" : "Refresh"}
          </button>
          <button type="button" className="glass-btn admin-btn-danger" onClick={onSignOut}>
            <LogOut size={14} aria-hidden="true" />
            {vi ? "Đăng xuất" : "Sign out"}
          </button>
        </nav>
      </section>

      {queue && (
        <section className="admin-kpis" aria-label={vi ? "Tổng quan tài khoản" : "Account summary"}>
          <article className="glass-panel admin-kpi">
            <span className="admin-kpi-label">{vi ? "Quản trị viên (Staff)" : "Staff (OWNER / ADMIN)"}</span>
            <div className="admin-kpi-val">
              <strong>{staffCount}</strong>
              <span className="admin-kpi-note" data-tone="mint">{vi ? "OWNER / ADMIN" : "OWNER / ADMIN"}</span>
            </div>
          </article>
          <article className="glass-panel admin-kpi" data-highlight={pendingCount > 0 || undefined}>
            <span className="admin-kpi-label">{vi ? "Yêu cầu chờ duyệt" : "Pending requests"}</span>
            <div className="admin-kpi-val">
              <strong>{pendingCount}</strong>
              <span className="admin-kpi-note" data-tone={pendingCount > 0 ? "gold" : "mint"}>
                {pendingCount > 0 ? (vi ? "cần xử lý" : "needs review") : (vi ? "đã sạch" : "all clear")}
              </span>
            </div>
          </article>
          <article className="glass-panel admin-kpi">
            <span className="admin-kpi-label">{vi ? "Player đang hoạt động" : "Active players"}</span>
            <div className="admin-kpi-val">
              <strong>{activePlayers}</strong>
              <span className="admin-kpi-note" data-tone="mint">{vi ? "đang mở" : "active"}</span>
            </div>
          </article>
          <article className="glass-panel admin-kpi">
            <span className="admin-kpi-label">{vi ? "Player đang khóa" : "Locked players"}</span>
            <div className="admin-kpi-val">
              <strong>{lockedPlayers}</strong>
              <span className="admin-kpi-note" data-tone={lockedPlayers > 0 ? "danger" : "muted"}>
                {lockedPlayers > 0 ? (vi ? "đang bị khóa" : "locked") : (vi ? "không có" : "none")}
              </span>
            </div>
          </article>
        </section>
      )}

      <div ref={feedback} className="admin-feedback" aria-live="polite">
        {issued && <IssuedPassword {...issued} lang={lang} onDismiss={() => setIssued(undefined)} />}
        {error && <p role="alert" className="admin-alert" data-tone="error">{messages[error]}</p>}
        {!error && updated && <p className="admin-alert" data-tone="notice">{vi ? "Đã cập nhật danh sách." : "Accounts updated."}</p>}
        {!queue && busy && <p className="text-sm text-[#B8C7D9]">{vi ? "Đang tải tài khoản…" : "Loading accounts…"}</p>}
      </div>

      {queue && (
        <>
          <section className="glass-panel admin-section">
            <h2>
              <UserPlus size={18} className="text-[#88F5CC]" aria-hidden="true" />
              {vi ? "Tạo tài khoản nhanh" : "Quick create"}
            </h2>
            <form onSubmit={create} className="admin-create">
              <label>
                <span>{vi ? "Tên đăng nhập hoặc email" : "Username or email"}</span>
                <input className="admin-input" name="identifier" required maxLength={254}
                  autoCapitalize="none" autoComplete="off" spellCheck={false}
                  pattern="([a-zA-Z0-9_]{3,32}|[^@ ]+@[^@ ]+[.][^@ ]+)"
                  title={vi ? "Tên gồm 3–32 chữ, số hoặc _ hay email hợp lệ" : "3–32 letters, digits or _ or a valid email"}
                  placeholder="player_01 / player@example.com" />
              </label>
              <label>
                <span>{vi ? "Mật khẩu" : "Password"}</span>
                <input className="admin-input" name="password" type="password" required
                  autoComplete="new-password" minLength={6} maxLength={256}
                  placeholder={vi ? "Ít nhất 6 ký tự" : "At least 6 characters"} />
              </label>
              {owner && (
                <label>
                  <span>{vi ? "Vai trò" : "Role"}</span>
                  <select className="admin-input" name="role" defaultValue="PLAYER">
                    <option value="PLAYER">Player</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </label>
              )}
              <button disabled={busy} className="mint-cta admin-submit" type="submit">
                + {vi ? "Tạo tài khoản" : "Create account"}
              </button>
            </form>
          </section>
          <AdminLists queue={queue} vi={vi} busy={busy} run={run} />
        </>
      )}
    </main>
  );
}
