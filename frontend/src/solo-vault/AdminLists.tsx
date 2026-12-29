import { useState } from "react";
import type { AdminQueue } from "../contracts/solo";
import type { AdminCommand } from "./api/soloClient";

type Action = Exclude<AdminCommand["action"], "create">;
type Props = {
  queue: AdminQueue;
  vi: boolean;
  busy: boolean;
  run: (cmd: AdminCommand) => Promise<boolean>;
};

export function AdminLists({ queue, vi, busy, run }: Props) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const owner = queue.viewerRole === "OWNER";
  const query = search.trim().toLowerCase();
  const players = queue.users.filter(u => (!status || u.status === status) &&
    [u.username, u.email].some(value => value.toLowerCase().includes(query)));

  function act(action: Action, user: { id: string; username: string }) {
    const name = user.username;
    const messages: Partial<Record<Action, string>> = {
      promote: vi ? `Cấp quyền Admin cho ${name}? Các phiên cũ sẽ bị đóng và tài khoản sẽ nhận mật khẩu mới.`
        : `Promote ${name} to Admin? This ends all sessions and issues a new password.`,
      demote: vi ? `Thu hồi quyền Admin của ${name}? Tài khoản sẽ đăng xuất và trở thành Player.`
        : `Revoke Admin access for ${name}? This signs them out and returns them to Player.`,
      delete: vi ? `Xóa vĩnh viễn ${name} và toàn bộ tiến độ? Không thể hoàn tác.`
        : `Permanently delete ${name} and all progress? This cannot be undone.`,
      ban: vi ? `Khóa tài khoản ${name} và đóng mọi phiên đăng nhập?` : `Lock ${name} and end all sessions?`,
      reset: vi ? `Cấp mật khẩu mới cho ${name} và đóng mọi phiên đăng nhập?` : `Reset the password for ${name} and end all sessions?`,
      reject: vi ? `Từ chối đăng ký của ${name}?` : `Reject the request from ${name}?`,
    };
    if (!messages[action] || window.confirm(messages[action])) void run({ action, id: user.id });
  }

  return <>
    <div className="admin-columns">
      <section className="solo-panel">
        <h2>Owner &amp; Admin <span>{queue.staff.length}</span></h2>
        {queue.staff.map(u => (
          <div key={u.id} className="admin-row solo-inset">
            <div><span className="admin-role" data-role={u.role}>{u.role}</span> <strong>{u.username}</strong></div>
            {owner && u.role === "ADMIN" && (
              <button disabled={busy} className="solo-btn solo-btn-slate" onClick={() => act("demote", u)}>
                {vi ? "Thu hồi quyền" : "Revoke Admin"}
              </button>
            )}
          </div>
        ))}
      </section>
      <section className="solo-panel">
        <h2>{vi ? "Chờ duyệt" : "Pending requests"} <span>{queue.requests.length}</span></h2>
        {!queue.requests.length && <p className="text-slate-300">{vi ? "Không có yêu cầu mới." : "No pending requests."}</p>}
        {queue.requests.map(r => (
          <div key={r.id} className="admin-row solo-inset">
            <div><strong>{r.username}</strong><p>{r.email}</p>{r.note && <p className="text-amber-200">{r.note}</p>}</div>
            <div className="admin-actions">
              <button disabled={busy} className="solo-btn solo-btn-green" onClick={() => act("approve", r)}>{vi ? "Duyệt" : "Approve"}</button>
              <button disabled={busy} className="solo-btn solo-btn-slate" onClick={() => act("reject", r)}>{vi ? "Từ chối" : "Reject"}</button>
            </div>
          </div>
        ))}
      </section>
    </div>
    <section className="solo-panel">
      <div className="admin-filter">
        <h2>Player <span>{players.length} / {queue.users.length}</span></h2>
        <input className="solo-inset" type="search" value={search} onChange={e => setSearch(e.target.value)}
          placeholder={vi ? "Tìm theo tên hoặc email" : "Search name or email"} aria-label={vi ? "Tìm người chơi" : "Search players"} />
        <select className="solo-inset" value={status} onChange={e => setStatus(e.target.value)} aria-label={vi ? "Trạng thái" : "Status"}>
          <option value="">{vi ? "Tất cả" : "All statuses"}</option>
          <option value="ACTIVE">{vi ? "Hoạt động" : "Active"}</option>
          <option value="BANNED">{vi ? "Đã khóa" : "Locked"}</option>
        </select>
      </div>
      {!players.length && <p className="text-slate-300">{vi ? "Không có người chơi phù hợp." : "No matching players."}</p>}
      {players.map(u => {
        const active = u.status === "ACTIVE";
        return (
          <div key={u.id} className="admin-row solo-inset">
            <div>
              <strong>{u.username}</strong>
              <span className={active ? "ml-3 text-emerald-300" : "ml-3 text-red-300"}>
                {active ? vi ? "Hoạt động" : "Active" : vi ? "Đã khóa" : "Locked"}
              </span>
              <p>{u.email}</p>
            </div>
            <div className="admin-actions">
              {owner && active && <button disabled={busy} className="solo-btn solo-btn-gold" onClick={() => act("promote", u)}>
                {vi ? "Cấp quyền Admin" : "Promote to Admin"}
              </button>}
              <button disabled={busy} className="solo-btn solo-btn-blue" onClick={() => act("reset", u)}>
                {vi ? "Cấp lại mật khẩu" : "Reset password"}
              </button>
              <button disabled={busy} className={active ? "solo-btn solo-btn-slate" : "solo-btn solo-btn-green"}
                onClick={() => act(active ? "ban" : "unban", u)}>
                {active ? vi ? "Khóa" : "Lock" : vi ? "Mở khóa" : "Unlock"}
              </button>
              {owner && <button disabled={busy} className="solo-btn solo-btn-red" onClick={() => act("delete", u)}>
                {vi ? "Xóa" : "Delete"}
              </button>}
            </div>
          </div>
        );
      })}
    </section>
  </>;
}
