import { useEffect, useRef, useState, type FormEvent } from "react";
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
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const feedback = useRef<HTMLDivElement>(null);
  const vi = lang === "vi";
  const owner = queue?.viewerRole === "OWNER";

  async function reload() {
    setBusy(true);
    setError("");
    try {
      setQueue(await soloFetchAdminQueue(session.token));
    } catch {
      setError(vi ? "Không tải được danh sách. Hãy thử làm mới." : "Could not load accounts. Try refreshing.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (session.role !== "PLAYER") void reload();
  }, [session.token]);

  useEffect(() => {
    if (issued || error) feedback.current?.scrollIntoView({ block: "nearest" });
  }, [issued, error]);

  async function run(command: AdminCommand) {
    if (busy) return false;
    balatroSfx.playButtonThock();
    setBusy(true);
    setError("");
    setNotice("");
    setIssued(undefined);
    try {
      const res = await soloManageAdmin(session.token, command);
      if (res.password && res.username) {
        setIssued({ username: res.username, password: res.password, mailed: res.mailed === true });
      } else {
        setNotice(vi ? "Đã cập nhật danh sách." : "Accounts updated.");
      }
      await reload();
      return true;
    } catch (err) {
      if (err instanceof SoloApiError && err.status === 409 && command.action === "create") {
        setError(vi ? "Tên đăng nhập hoặc email đã được sử dụng." : "Username or email already in use.");
      } else {
        setError(vi ? "Thao tác thất bại. Làm mới danh sách và thử lại." : "Action failed. Refresh and try again.");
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
    const username = String(data.get("username")).trim();
    const email = String(data.get("email")).trim();
    const role = owner && data.get("role") === "ADMIN" ? "ADMIN" : "PLAYER";
    if (role === "ADMIN" && !window.confirm(vi
      ? `Tạo Admin ${username} và gửi mật khẩu tới ${email}?`
      : `Create Admin ${username} and send the password to ${email}?`)) return;
    if (await run({ action: "create", role, username, email })) form.reset();
  }

  if (session.role === "PLAYER") return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <div className="solo-panel p-6 text-center">
        <h1 className="mb-5 text-xl font-bold">{vi ? "Chỉ dành cho quản trị viên" : "Staff access only"}</h1>
        <a href="/solo" className="solo-btn solo-btn-blue px-4 py-2">{vi ? "Về thư viện" : "Library"}</a>
      </div>
    </main>
  );

  return (
    <main className="vault-admin">
      <header className="solo-panel">
        <div>
          <span className="admin-role">{queue?.viewerRole ?? session.role}</span> <strong>{session.username}</strong>
          <h1>{vi ? "Quản lý tài khoản" : "Account management"}</h1>
        </div>
        <nav>
          <a href="/solo" className="solo-btn solo-btn-slate">{vi ? "Thư viện" : "Library"}</a>
          <a href="/" className="solo-btn solo-btn-slate">{vi ? "Sảnh chính" : "Lobby"}</a>
          <ChangePassword session={session} lang={lang} compact />
          <button disabled={busy} className="solo-btn solo-btn-slate" onClick={reload}>↻ {vi ? "Làm mới" : "Refresh"}</button>
          <button className="solo-btn solo-btn-red" onClick={onSignOut}>{vi ? "Đăng xuất" : "Sign out"}</button>
        </nav>
      </header>

      <div ref={feedback} className="admin-feedback" aria-live="polite">
        {issued && <IssuedPassword {...issued} lang={lang} onDismiss={() => setIssued(undefined)} />}
        {error && <p role="alert" className="solo-inset p-3 text-rose-200">{error}</p>}
        {notice && <p className="solo-inset p-2 text-emerald-200">{notice}</p>}
        {!queue && busy && <p>{vi ? "Đang tải tài khoản…" : "Loading accounts…"}</p>}
      </div>

      {queue && <>
        <section className="solo-panel">
          <h2>{vi ? "Tạo tài khoản nhanh" : "Quick create"}</h2>
          <form onSubmit={create} className="admin-create">
            <label>{vi ? "Tên đăng nhập" : "Username"}
              <input className="solo-inset" name="username" required pattern="[a-zA-Z0-9_]{3,32}" maxLength={32}
                autoCapitalize="none" placeholder={vi ? "3–32 chữ, số hoặc _" : "3–32 letters, digits or _"} />
            </label>
            <label>Email
              <input className="solo-inset" name="email" required type="email" maxLength={254} placeholder="player@example.com" />
            </label>
            {owner && <label>{vi ? "Vai trò" : "Role"}
              <select className="solo-inset" name="role" defaultValue="PLAYER">
                <option value="PLAYER">Player</option><option value="ADMIN">Admin</option>
              </select>
            </label>}
            <button disabled={busy} className="solo-btn solo-btn-green" type="submit">
              + {vi ? "Tạo và cấp mật khẩu" : "Create & issue password"}
            </button>
          </form>
        </section>
        <AdminLists queue={queue} vi={vi} busy={busy} run={run} />
      </>}
    </main>
  );
}
