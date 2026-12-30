import { useAuroraAlert } from "../components/aurora/AuroraAlert";
import { useState } from "react";
import { Check, Inbox, Search, ShieldCheck, Users, X } from "lucide-react";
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
  const [allStaff, setAllStaff] = useState(false);
  const [allPlayers, setAllPlayers] = useState(false);
  function toggle(expanded: boolean, setExpanded: (value: boolean) => void) {
    return (
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
        className="mx-auto block px-4 py-2 text-xs font-bold text-[#88F5CC] hover:underline">
        {expanded ? (vi ? "Thu gọn" : "Show less") : (vi ? "Xem tất cả" : "View all")}
      </button>
    );
  }
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const { showAlert, dialog } = useAuroraAlert();
  const owner = queue.viewerRole === "OWNER";
  const query = search.trim().toLowerCase();
  const players = queue.users.filter(
    (u) =>
      (!status || u.status === status) &&
      [u.username, u.email].some((value) => value.toLowerCase().includes(query))
  );

  function act(action: Action, user: { id: string; username: string }) {
    const name = user.username;
    const messages: Partial<Record<Action, string>> = {
      promote: vi
        ? `Cấp quyền Admin cho ${name}? Các phiên cũ sẽ bị đóng và tài khoản sẽ nhận mật khẩu mới.`
        : `Promote ${name} to Admin? This ends all sessions and issues a new password.`,
      demote: vi
        ? `Thu hồi quyền Admin của ${name}? Tài khoản sẽ đăng xuất và trở thành Player.`
        : `Revoke Admin access for ${name}? This signs them out and returns them to Player.`,
      delete: vi
        ? `Xóa vĩnh viễn ${name} và toàn bộ tiến độ? Không thể hoàn tác.`
        : `Permanently delete ${name} and all progress? This cannot be undone.`,
      ban: vi
        ? `Khóa tài khoản ${name} và đóng mọi phiên đăng nhập?`
        : `Lock ${name} and end all sessions?`,
      reset: vi
        ? `Cấp mật khẩu mới cho ${name} và đóng mọi phiên đăng nhập?`
        : `Reset the password for ${name} and end all sessions?`,
      reject: vi
        ? `Từ chối đăng ký của ${name}?`
        : `Reject the request from ${name}?`,
    };
    const titles: Partial<Record<Action, string>> = {
      promote: vi ? "Cấp quyền Admin" : "Promote to Admin",
      demote: vi ? "Thu hồi quyền" : "Revoke Admin",
      delete: vi ? "Xóa tài khoản" : "Delete account",
      ban: vi ? "Khóa tài khoản" : "Lock account",
      reset: vi ? "Cấp lại mật khẩu" : "Reset password",
      reject: vi ? "Từ chối yêu cầu" : "Reject request",
    };
    const message = messages[action];
    const onConfirm = () => void run({ action, id: user.id });
    if (!message) return onConfirm();
    showAlert({
      title: titles[action] ?? (vi ? "Xác nhận" : "Confirm"), message, onConfirm,
      danger: ["demote", "delete", "ban", "reject"].includes(action),
    });
  }

  return (
    <>
      {dialog}
      <div className="admin-columns">
        <section className="glass-panel admin-section">
          <h2>
            <Inbox size={18} className="text-[#F6DC94]" aria-hidden="true" />
            {vi ? "Chờ duyệt" : "Pending requests"}
            <span className="admin-count">{queue.requests.length}</span>
          </h2>
          {!queue.requests.length && (
            <p className="admin-empty">{vi ? "Không có yêu cầu mới." : "No pending requests."}</p>
          )}
          {queue.requests.map((r) => (
            <div key={r.id} className="admin-row">
              <div className="min-w-0 flex-1">
                <strong translate="no">{r.username}</strong>
                <p>{r.email}</p>
                {r.note && <p className="admin-note">{r.note}</p>}
              </div>
              <div className="admin-actions">
                <button
                  type="button"
                  disabled={busy}
                  className="mint-cta admin-btn-sm"
                  onClick={() => act("approve", r)}
                >
                  <Check size={14} aria-hidden="true" />
                  {vi ? "Duyệt" : "Approve"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="glass-btn admin-btn-danger admin-btn-sm"
                  onClick={() => act("reject", r)}
                >
                  <X size={14} aria-hidden="true" />
                  {vi ? "Từ chối" : "Reject"}
                </button>
              </div>
            </div>
          ))}
        </section>

        <section className="glass-panel admin-section">
          <h2>
            <ShieldCheck size={18} className="text-[#88F5CC]" aria-hidden="true" />
            Owner &amp; Admin
            <span className="admin-count">{queue.staff.length}</span>
          </h2>
          {queue.staff.slice(0, allStaff ? undefined : 3).map((u) => (
            <div key={u.id} className="admin-row">
              <div className="flex items-center gap-2 min-w-0">
                <span className="admin-role" data-role={u.role}>{u.role}</span>
                <strong translate="no" className="truncate">{u.username}</strong>
              </div>
              {owner && u.role === "ADMIN" && (
                <button
                  type="button"
                  disabled={busy}
                  className="glass-btn admin-btn-sm"
                  onClick={() => act("demote", u)}
                >
                  {vi ? "Thu hồi quyền" : "Revoke Admin"}
                </button>
              )}
            </div>
          ))}
          {queue.staff.length > 3 && toggle(allStaff, setAllStaff)}
        </section>
      </div>

      <section className="glass-panel admin-section">
        <div className="admin-filter">
          <h2>
            <Users size={18} className="text-[#88F5CC]" aria-hidden="true" />
            Player
            <span className="admin-count">{players.length} / {queue.users.length}</span>
          </h2>
          <label className="admin-search">
            <Search size={15} className="text-[#B8C7D9] shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setAllPlayers(false); }}
              placeholder={vi ? "Tìm theo tên hoặc email" : "Search name or email"}
              aria-label={vi ? "Tìm người chơi" : "Search players"}
            />
          </label>
          <select
            className="admin-input admin-status-select"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setAllPlayers(false); }}
            aria-label={vi ? "Trạng thái" : "Status"}
          >
            <option value="">{vi ? "Tất cả" : "All statuses"}</option>
            <option value="ACTIVE">{vi ? "Hoạt động" : "Active"}</option>
            <option value="BANNED">{vi ? "Đã khóa" : "Locked"}</option>
          </select>
        </div>

        {!players.length && (
          <p className="admin-empty">{vi ? "Không có người chơi phù hợp." : "No matching players."}</p>
        )}
        {players.slice(0, allPlayers ? undefined : 6).map((u) => {
          const active = u.status === "ACTIVE";
          return (
            <div key={u.id} className="admin-row">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong translate="no">{u.username}</strong>
                  <span className="admin-status-pill" data-active={active}>
                    {active ? (vi ? "Hoạt động" : "Active") : (vi ? "Đã khóa" : "Locked")}
                  </span>
                </div>
                {u.email && <p>{u.email}</p>}
              </div>
              <div className="admin-actions">
                {owner && active && (
                  <button
                    type="button"
                    disabled={busy}
                    className="glass-btn admin-btn-gold admin-btn-sm"
                    onClick={() => act("promote", u)}
                  >
                    {vi ? "Cấp quyền Admin" : "Promote to Admin"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  className="glass-btn admin-btn-sm"
                  onClick={() => act("reset", u)}
                >
                  {vi ? "Cấp lại mật khẩu" : "Reset password"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className={active ? "glass-btn admin-btn-sm" : "glass-btn admin-btn-mint-outline admin-btn-sm"}
                  onClick={() => act(active ? "ban" : "unban", u)}
                >
                  {active ? (vi ? "Khóa" : "Lock") : (vi ? "Mở khóa" : "Unlock")}
                </button>
                {owner && (
                  <button
                    type="button"
                    disabled={busy}
                    className="glass-btn admin-btn-danger admin-btn-sm"
                    onClick={() => act("delete", u)}
                  >
                    {vi ? "Xóa" : "Delete"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {players.length > 6 && toggle(allPlayers, setAllPlayers)}
      </section>
    </>
  );
}
