import { useEffect, useState, type FormEvent } from "react";
import type { AdminQueue } from "../contracts/solo";
import { SoloApiError, soloFetchAdminQueue, soloManageAdmin, type SoloSession } from "./api/soloClient";
import { balatroSfx } from "./audio/balatroSfx";
import type { SoloLocale } from "./i18n/solo-i18n";
import { IssuedPassword } from "./IssuedPassword";
import { ChangePassword } from "./ChangePassword";

interface SoloAdminPanelProps {
  session: SoloSession;
  lang: SoloLocale;
  onSignOut: () => void;
}

export function SoloAdminPanel({ session, lang, onSignOut }: SoloAdminPanelProps) {
  const [queue, setQueue] = useState<AdminQueue>({ users: [], requests: [] });
  const [busy, setBusy] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [issuedCreds, setIssuedCreds] = useState<{ id?: string; username: string; password: string; mailed: boolean } | null>(null);
  const [msg, setMsg] = useState("");
  const vi = lang === "vi";
  const isAdmin = session.role === "ADMIN";

  const reload = async () => {
    if (!isAdmin) return;
    setBusy(true);
    try {
      setQueue(await soloFetchAdminQueue(session.token));
    } catch {
      setMsg(vi ? "Không tải được danh sách quản trị." : "Failed to load admin queue.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void reload();
  }, [session.token]);

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4 text-white">
        <div className="solo-panel max-w-md p-6 text-center">
          <h1 className="font-display text-xl font-black text-[#FE5F55]">
            {vi ? "CHỈ DÀNH CHO ADMIN" : "ADMIN ACCESS ONLY"}
          </h1>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <a href="/" className="solo-btn solo-btn-slate px-4 py-2 text-sm no-underline">
              {vi ? "Về Sảnh Chính" : "Main Hub"}
            </a>
            <a href="/solo" className="solo-btn solo-btn-blue px-4 py-2 text-sm no-underline">
              {vi ? "Về thư viện" : "Go to library"}
            </a>
          </div>
        </div>
      </div>
    );
  }

  const runAction = async (action: "approve" | "reject" | "ban" | "unban" | "reset" | "delete", id: string) => {
    if (busy) return;
    balatroSfx.playButtonThock();
    setBusy(true);
    setMsg("");
    setIssuedCreds(null);
    try {
      const res = await soloManageAdmin(session.token, { action, id });
      if (res.password && res.username) {
        setIssuedCreds({ id: action === "reset" ? id : undefined, username: res.username, password: res.password, mailed: res.mailed === true });
      }
      await reload();
    } catch {
      setMsg(vi ? "Thao tác thất bại hoặc yêu cầu đã hết hạn." : "Operation failed.");
    } finally {
      setBusy(false);
    }
  };

  const confirmPlayerAction = (action: "ban" | "delete", user: AdminQueue["users"][number]) => {
    const message = action === "ban"
      ? (vi ? `Khóa ${user.username} và đưa người chơi về sảnh chính?` : `Lock ${user.username} and return them to the main lobby?`)
      : (vi ? `Xóa vĩnh viễn tài khoản ${user.username} và tiến độ Balatro?` : `Permanently delete ${user.username} and their Balatro progress?`);
    if (window.confirm(message)) void runAction(action, user.id);
  };

  const handleQuickCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    balatroSfx.playButtonThock();
    setBusy(true);
    setMsg("");
    setIssuedCreds(null);
    try {
      const res = await soloManageAdmin(session.token, {
        action: "create",
        username: newUsername.trim().toLowerCase(),
        email: newEmail.trim().toLowerCase(),
      });
      if (res.password && res.username) {
        setIssuedCreds({ username: res.username, password: res.password, mailed: res.mailed === true });
      }
      setNewUsername("");
      setNewEmail("");
      await reload();
    } catch (error) {
      if (error instanceof SoloApiError && error.message === "Admin account already exists") {
        setMsg(vi ? "Tài khoản quản trị đã có sẵn. Hãy dùng tài khoản quản trị hiện tại." : "Use the existing administrator account.");
      } else if (error instanceof SoloApiError && error.status === 409) {
        const usernameTaken = error.message === "Username already exists";
        setMsg(vi
          ? `${usernameTaken ? "Tên đăng nhập" : "Email"} đã được dùng. Nếu đây là người chơi cũ, dùng «Đặt lại MK» trong danh sách.`
          : `${usernameTaken ? "Username" : "Email"} is already in use. For an existing player, use Reset PW in the list.`);
        await reload();
      } else {
        setMsg(vi ? "Không tạo được tài khoản. Hãy kiểm tra dữ liệu và thử lại." : "Could not create account. Check the details and try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 text-white">
      <div className="solo-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#38464F] pb-4">
          <div>
            <span className="rounded bg-[#E5B84B] px-2 py-0.5 font-display text-[10px] font-black text-black">
              ADMIN · {session.username}
            </span>
            <h1 className="mt-1 font-display text-2xl font-black text-white">
              {vi ? "Quản trị game cao cấp" : "Premium Admin"}
            </h1>
            <p className="mt-0.5 text-xs text-slate-300">
              {vi
                ? "Duyệt yêu cầu và quản lý tài khoản game cao cấp."
                : "Review access requests and manage premium accounts."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={reload} className="solo-btn solo-btn-slate px-3 py-2 text-xs">
              ↻ {vi ? "Làm mới" : "Refresh"}
            </button>
            <a href="/" className="solo-btn solo-btn-slate px-3.5 py-2 text-xs no-underline">
              ⌂ {vi ? "Sảnh Chính" : "Main Hub"}
            </a>
            <a href="/solo" className="solo-btn solo-btn-blue px-4 py-2 text-xs no-underline">
              ▶ {vi ? "Thư viện" : "Library"}
            </a>
            <ChangePassword session={session} lang={lang} compact />
            <button type="button" onClick={onSignOut} className="solo-btn solo-btn-red px-3 py-2 text-xs">
              {vi ? "Đăng xuất" : "Sign Out"}
            </button>
          </div>
        </div>

        {issuedCreds && !issuedCreds.id && (
          <IssuedPassword {...issuedCreds} lang={lang} onDismiss={() => setIssuedCreds(null)} />
        )}

        {msg && <p role="alert" className="mt-3 text-xs font-bold text-[#FE5F55]">{msg}</p>}

        <form onSubmit={handleQuickCreate} className="solo-inset mt-5 grid gap-2.5 p-4 sm:grid-cols-[1fr_1fr_auto]">
          <input
            required
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            pattern="[a-zA-Z0-9_]{3,32}"
            placeholder={vi ? "Tạo nhanh username..." : "Quick create username..."}
            className="rounded-lg border border-slate-600 bg-[#0E151B] px-3 py-2 text-sm font-bold text-white outline-none"
          />
          <input
            required
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="player@example.com"
            className="rounded-lg border border-slate-600 bg-[#0E151B] px-3 py-2 text-sm font-bold text-white outline-none"
          />
          <button type="submit" disabled={busy} className="solo-btn solo-btn-green px-4 py-2 text-xs">
            + {vi ? "TẠO NICK & CẤP MK" : "CREATE USER"}
          </button>
        </form>

        <div className="mt-6">
          <h2 className="font-display text-base font-black text-[#FFD600]">
            {vi ? `YÊU CẦU CHỜ DUYỆT (${queue.requests.length})` : `PENDING REQUESTS (${queue.requests.length})`}
          </h2>
          <div className="mt-2 space-y-2">
            {queue.requests.length === 0 ? (
              <div className="solo-inset p-3 text-xs text-slate-400">
                {vi ? "Không có yêu cầu PENDING nào." : "No pending requests."}
              </div>
            ) : (
              queue.requests.map((req) => (
                <div key={req.id} className="solo-inset flex flex-wrap items-center justify-between gap-3 p-3">
                  <div>
                    <div className="font-display text-sm font-black text-white">
                      {req.username} <span className="font-sans text-xs font-normal text-slate-300">· {req.email}</span>
                    </div>
                    {req.note && <p className="mt-0.5 text-xs text-amber-200">“{req.note}”</p>}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" disabled={busy} onClick={() => runAction("approve", req.id)} className="solo-btn solo-btn-green px-3 py-1.5 text-xs">
                      {vi ? "✓ DUYỆT" : "✓ APPROVE"}
                    </button>
                    <button type="button" disabled={busy} onClick={() => runAction("reject", req.id)} className="solo-btn solo-btn-red px-3 py-1.5 text-xs">
                      {vi ? "✕ TỪ CHỐI" : "✕ REJECT"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-6">
          <h2 className="font-display text-base font-black text-[#7CE8FF]">
            {vi ? `DANH SÁCH NGƯỜI CHƠI (${queue.users.length})` : `PLAYER ACCOUNTS (${queue.users.length})`}
          </h2>
          <div className="mt-2 space-y-2">
            {queue.users.map((u) => (
              <div key={u.id} className="solo-inset flex flex-wrap items-center justify-between gap-3 p-3">
                <div>
                  <span className="font-display text-sm font-black text-white">{u.username}</span>
                  <span className="ml-2 text-xs text-slate-400">{u.email}</span>
                  <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-black ${u.status === "ACTIVE" ? "bg-emerald-700" : "bg-red-800"}`}>
                    {u.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={busy} onClick={() => runAction("reset", u.id)} className="solo-btn solo-btn-orange px-3 py-1.5 text-xs">
                    {vi ? "Đặt lại MK" : "Reset PW"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => u.status === "ACTIVE" ? confirmPlayerAction("ban", u) : void runAction("unban", u.id)}
                    className={`solo-btn px-3 py-1.5 text-xs ${u.status === "ACTIVE" ? "solo-btn-red" : "solo-btn-green"}`}
                  >
                    {u.status === "ACTIVE" ? (vi ? "Khóa nick" : "Lock") : vi ? "Mở khóa" : "Unlock"}
                  </button>
                  <button type="button" disabled={busy} onClick={() => confirmPlayerAction("delete", u)} className="solo-btn solo-btn-red px-3 py-1.5 text-xs">
                    {vi ? "Xóa nick" : "Delete"}
                  </button>
                </div>
                {issuedCreds?.id === u.id && (
                  <div className="w-full"><IssuedPassword {...issuedCreds} lang={lang} onDismiss={() => setIssuedCreds(null)} /></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
