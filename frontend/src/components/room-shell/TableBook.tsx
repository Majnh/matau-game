import { BUY_IN_AMOUNTS, vnd, signedVnd as signed } from "../../contracts/playing";
import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { useI18n } from "../../i18n/use-i18n";
import type { RoomCommand, RoomPublicState } from "../../contracts";
import "./book.css";

type Props = { room: RoomPublicState; me: string; host: boolean; send: (c: RoomCommand) => void };

export function TableBook({ room, me, host, send }: Props) {
  const { locale } = useI18n();
  const vi = locale === "vi";
  const [confirm, ask] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const { book: b } = room;
  if (!room.manifest?.pointTable) return null;

  const closed = b?.closedAt !== undefined;
  const hasHistory = Boolean(b && (b.rounds > 0 || b.log.length > 0));
  const canEditBuyIn = host && room.phase === "WAITING" && (!b || closed || !hasHistory);
  const buyIn = Number(room.activeGameSettings.buyIn ?? 100);
  const unit = Number(room.activeGameSettings.unit ?? 1);
  const startStack = unit === 1 ? buyIn : 100 * unit;

  const isSeatedHuman = room.seats.some((s) => s.playerId === me && s.status !== "BOT");
  const self = b?.accounts.find((a) => a.id === me);
  const waiting = b?.accounts.filter(
    (a) => a.balance <= 0 && room.seats.some((s) => s.playerId === a.id && s.status !== "BOT")
  );
  const net = b?.accounts.reduce((n, a) => n + a.net, 0);
  const betweenHands = !closed && room.phase !== "IN_MATCH";
  const payout = b?.accounts.filter((a) => a.net > 0).reduce((n, a) => n + a.net, 0) ?? 0;

  function buildSummaryText() {
    if (!b) return "";
    return [
      `MaTau Game · ${room.roomCode} (${b.rounds} ${vi ? "ván" : "hands"})`,
      ...b.accounts.map(
        (a, i) =>
          `#${i + 1} ${a.name.replace(/[\r\n|]/g, " ")}: ${signed(a.net)} (${vi ? "Còn" : "Bal"} ${vnd(a.balance)}${
            a.borrowed > 0 ? `, ${vi ? "Vay" : "Top-up"} +${vnd(a.borrowed)}` : ""
          })`
      ),
      `Σ = ${vnd(net ?? 0)}`,
    ].join("\n");
  }

  async function copySummary() {
    const text = buildSummaryText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  }

  function download() {
    if (!b || !closed) return;
    const lines = [
      `${room.roomCode} / ${b.slug} / ${new Date(b.closedAt!).toISOString()}`,
      vi ? "Người chơi | Số dư − Vốn đầu − Đã lấy thêm = Kết quả" : "Player | Balance − Opening − Extra taken = Net",
      ...b.accounts.map(
        (a, i) =>
          `#${i + 1} ${a.name.replace(/[\r\n|]/g, " ")} | ${vnd(a.balance)} − ${vnd(a.initial)} − ${vnd(a.borrowed)} = ${signed(a.net)}`
      ),
      `Σ = ${vnd(net ?? 0)}`,
      "",
      ...b.log.map(
        (x) =>
          `#${1 + b.accounts.findIndex((a) => a.id === x.id)} ${b.accounts.find((a) => a.id === x.id)?.name ?? ""} · ${
            x.kind === "loan" ? (vi ? "Lấy thêm" : "Top-up") : vi ? "Ván" : "Hand"
          } ${x.round} · ${signed(x.amount)}`
      ),
    ];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
    link.download = `MaTau-${room.roomCode}-${b.slug}-${b.closedAt}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <section className="point-book" aria-label={vi ? "Sổ tiền bàn" : "Table ledger"}>
      <div className="book-line">
        <b>📒 {vi ? "Sổ Ghi Điểm Phòng" : "Table Score Ledger"}</b>
        <span className="book-pill">
          {self && !closed
            ? `${vi ? "Quỹ: " : "Bal: "}${vnd(self.balance)}${
                self.borrowed > 0 ? ` (+${vnd(self.borrowed)})` : ""
              }`
            : `${vi ? "Vốn đầu: " : "Stack: "}${vnd(startStack)}`}
        </span>
        {canEditBuyIn ? (
          <select
            aria-label={vi ? "Tiền vốn đầu" : "Starting stack"}
            value={buyIn}
            onChange={(e) => send({ type: "settings", patch: { buyIn: Number(e.target.value), unit: 1 } })}
          >
            {BUY_IN_AMOUNTS.map((val) => (
              <option key={val} value={val}>
                {vi ? `Vốn ${vnd(val)}` : `Stack ${vnd(val)}`}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {/* Take extra / borrow chips anytime in WAITING or SETTLEMENT — logged publicly to ledger */}
      {betweenHands && isSeatedHuman ? (
        <div className="book-topup" data-broke={self && self.balance <= 0 ? "true" : undefined}>
          <span className="book-topup-label">
            {self && self.balance <= 0
              ? (vi ? "💸 Hết vốn — Bấm lấy thêm (ghi sổ):" : "💸 Out of chips — Top-up (logged):")
              : (vi ? "💡 Lấy thêm vốn (Top-up, tự ghi sổ):" : "💡 Extra chips (Top-up, logged):")}
          </span>
          <div className="book-chip-row">
            {BUY_IN_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                data-refill={amt}
                className="book-refill-btn"
                onClick={() => send({ type: "refill", amount: amt })}
              >
                +{vnd(amt)}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {betweenHands && Boolean(waiting?.length) ? (
        <p className="book-warn">
          {vi ? "⏳ Chờ lấy thêm vốn: " : "⏳ Waiting for top-up: "}
          {waiting!.map((a) => a.name).join(", ")}
        </p>
      ) : null}

      {b && (b.rounds > 0 || b.log.length > 0 || closed) ? (
        <details key={String(b.closedAt)} open={closed || room.phase === "SETTLEMENT" || b.log.some((l) => l.kind === "loan")}>
          <summary>
            <span>{closed ? (vi ? "Đã chốt sổ" : "Closed ledger") : (vi ? "Tự động cộng dồn" : "Cumulative ledger")}</span>
            <span className="book-rounds">{b.rounds} {vi ? "ván" : "hands"}</span>
          </summary>

          {b.log.some((x) => x.kind === "loan") ? (
            <p className="book-loan-note">
              📝 {vi ? "Nhật ký lấy thêm: " : "Top-up log: "}
              {b.log
                .filter((x) => x.kind === "loan")
                .map((x) => `${b.accounts.find((a) => a.id === x.id)?.name ?? "?"} (+${vnd(x.amount)})`)
                .join(" · ")}
            </p>
          ) : null}

          {b.accounts.map((a, i) => (
            <details key={a.id} className="book-account">
              <summary>
                <span>
                  #{i + 1} {a.name}
                  <small>
                    {" "}({vi ? "Còn " : "Bal "}{vnd(a.balance)}
                    {a.borrowed > 0 ? ` · ${vi ? "Vay " : "Top-up "}+${vnd(a.borrowed)}` : ""})
                  </small>
                </span>
                <strong className={a.net < 0 ? "negative" : ""}>{signed(a.net)}</strong>
              </summary>
              <p>
                {vi ? "Số dư − Vốn đầu − Đã lấy thêm = Lãi/Lỗ" : "Balance − Opening − Borrowed = Net"}
                <br />
                {vnd(a.balance)} − {vnd(a.initial)} − {vnd(a.borrowed)} = {signed(a.net)}
              </p>
              {b.log
                .filter((x) => x.id === a.id)
                .map((x, j) => (
                  <div className="book-line book-log-row" key={j}>
                    <span>
                      {x.kind === "loan" ? (vi ? "➕ Lấy thêm trước ván" : "➕ Top-up before hand") : vi ? "Ván" : "Hand"} {x.round}
                    </span>
                    <b className={x.kind !== "loan" && x.amount < 0 ? "negative" : ""}>
                      {x.kind === "loan" ? `+${vnd(x.amount)}` : signed(x.amount)}
                    </b>
                  </div>
                ))}
            </details>
          ))}

          <div className="book-check">
            Σ {signed(payout)} {signed((net ?? 0) - payout)} = {vnd(net ?? 0)} {net === 0 ? "✓" : "!"}
          </div>

          <div className="book-actions">
            <button type="button" className="book-action-btn" onClick={() => void copySummary()}>
              {copiedSummary ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copiedSummary ? (vi ? "Đã chép tổng kết" : "Summary copied") : (vi ? "Copy bảng tổng kết gửi nhóm" : "Copy room summary")}
            </button>

            {closed ? (
              <div className="book-line">
                <p>{new Date(b.closedAt!).toLocaleString(vi ? "vi-VN" : "en-US")}</p>
                <button type="button" className="book-action-btn book-action-mint" onClick={download} data-download>
                  <Download size={14} aria-hidden="true" />
                  {vi ? "Tải sổ" : "Download"}
                </button>
              </div>
            ) : null}

            {betweenHands && host && hasHistory ? (
              !confirm ? (
                <button type="button" className="book-action-btn book-action-gold" data-close-book onClick={() => ask(true)}>
                  {vi ? "Chốt sổ" : "Close ledger"}
                </button>
              ) : (
                <div className="book-line">
                  <button type="button" className="book-action-btn" onClick={() => ask(false)}>
                    {vi ? "Hủy" : "Cancel"}
                  </button>
                  <button
                    type="button"
                    className="book-action-btn book-action-mint"
                    data-confirm-book
                    onClick={() => { send({ type: "closeBook" }); ask(false); }}
                  >
                    {vi ? "Xác nhận chốt" : "Confirm close"}
                  </button>
                </div>
              )
            ) : null}
          </div>
        </details>
      ) : null}
    </section>
  );
}
