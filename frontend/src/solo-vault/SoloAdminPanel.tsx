import { useEffect, useState, type FormEvent } from "react";
import type { AdminQueue } from "../contracts/solo";
import { soloFetchAdminQueue, soloManageAdmin, type SoloSession } from "./api/soloClient";
import { balatroSfx } from "./audio/balatroSfx";
import type { SoloLocale } from "./i18n/solo-i18n";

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
  const [issuedCreds, setIssuedCreds] = useState<{ username: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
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
              {vi ? "Về Balatro" : "Go to Balatro"}
            </a>
          </div>
        </div>
      </div>
    );
  }

  const runAction = async (action: "approve" | "reject" | "ban" | "unban" | "reset", id: string) => {
    balatroSfx.playButtonThock();
    setBusy(true);
    setMsg("");
    try {
      const res = await soloManageAdmin(session.token, { action, id });
      if (res.password && res.username) {
        setIssuedCreds({ username: res.username, password: res.password });
        setCopied(false);
      }
      await reload();
    } catch {
      setMsg(vi ? "Thao tác thất bại hoặc yêu cầu đã hết hạn." : "Operation failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleQuickCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    balatroSfx.playButtonThock();
    setBusy(true);
    setMsg("");
    try {
      const res = await soloManageAdmin(session.token, {
        action: "create",
        username: newUsername.trim().toLowerCase(),
        email: newEmail.trim().toLowerCase(),
      });
      if (res.password && res.username) {
        setIssuedCreds({ username: res.username, password: res.password });
        setCopied(false);
      }
      setNewUsername("");
      setNewEmail("");
      await reload();
    } catch {
      setMsg(vi ? "Trùng username/email hoặc dữ liệu không hợp lệ." : "Username or email already exists.");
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
              {vi ? "QUẢN TRỊ CẤP QUYỀN GAME CAO CẤP" : "VIP GAMES ACCESS ADMIN"}
            </h1>
            <p className="mt-0.5 text-xs text-slate-300">
              {vi
                ? "Cổng cấp quyền tài khoản chung cho toàn bộ khu vực Game Cao Cấp (Balatro & các tựa VIP trên MaTau Game)"
                : "Central account & access management across all Premium VIP games on MaTau Game"}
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
              ▶ {vi ? "Vào Balatro" : "Play Balatro"}
            </a>
            <button type="button" onClick={onSignOut} className="solo-btn solo-btn-red px-3 py-2 text-xs">
              {vi ? "Đăng xuất" : "Sign Out"}
            </button>
          </div>
        </div>

        {issuedCreds && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#FFD600] bg-amber-950/60 p-3.5">
            <div>
              <div className="text-xs font-bold text-amber-200">
                {vi ? `Mật khẩu tạm cấp cho "${issuedCreds.username}":` : `Temporary password for "${issuedCreds.username}":`}
              </div>
              <code className="mt-1 inline-block rounded bg-black/70 px-3 py-1 font-mono text-base font-black text-[#FFD600]">
                {issuedCreds.password}
              </code>
            </div>
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(issuedCreds.password).then(() => setCopied(true))}
              className="solo-btn solo-btn-orange px-4 py-2 text-xs"
            >
              {copied ? (vi ? "✓ ĐÃ COPY" : "✓ COPIED") : vi ? "COPY MẬT KHẨU" : "COPY PASSWORD"}
            </button>
          </div>
        )}

        {msg && <p className="mt-3 text-xs font-bold text-[#FE5F55]">{msg}</p>}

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
                <div className="flex gap-2">
                  <button type="button" disabled={busy} onClick={() => runAction("reset", u.id)} className="solo-btn solo-btn-orange px-3 py-1.5 text-xs">
                    {vi ? "Đặt lại MK" : "Reset PW"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction(u.status === "ACTIVE" ? "ban" : "unban", u.id)}
                    className={`solo-btn px-3 py-1.5 text-xs ${u.status === "ACTIVE" ? "solo-btn-red" : "solo-btn-green"}`}
                  >
                    {u.status === "ACTIVE" ? (vi ? "Khóa nick" : "Lock") : vi ? "Mở khóa" : "Unlock"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
