import { useState, type ReactNode } from "react";
import { BUY_IN_AMOUNTS, vnd } from "../contracts/playing";
import { useI18n } from "../i18n/use-i18n";
import { Key, type Props } from "./kit";

interface TableFooterActionsProps {
  p: Props;
  controls?: ReactNode;
}

/**
 * Bottom Table Controls handling:
 * - Inline 50/100/200/250/500 chip top-up / loan bar (recorded publicly in table ledger!)
 * - Per-player Ready toggle (`✓ Sẵn sàng` Green / Unready Gray on avatars)
 * - Direct on-table `🔄 Ván mới` button for Host (enabled once all seated players are Ready & solvent!)
 */
export function TableFooterActions({ p, controls }: TableFooterActionsProps) {
  const { locale, t } = useI18n();
  const vi = locale === "vi";
  const { room: r, myPlayerId: me, manifest: g } = p;
  const [loanDrawerOpen, setLoanDrawerOpen] = useState(false);

  const waiting = r.phase === "WAITING";
  const podium = r.phase === "SETTLEMENT";
  const n = r.seats.length;
  const mySeat = r.seats.find((s) => s.playerId === me && s.status !== "BOT");
  const bookOpen = Boolean(g.pointTable && (!r.book || r.book.closedAt === undefined));
  const myAccount = r.book?.accounts.find((a) => a.id === me);
  const myBroke = Boolean(g.pointTable && r.book && r.book.closedAt === undefined && myAccount && myAccount.balance <= 0);

  const brokePlayers =
    g.pointTable && r.book && r.book.closedAt === undefined
      ? r.book.accounts.filter(
          (a) => a.balance <= 0 && r.seats.some((s) => s.playerId === a.id && s.status !== "BOT")
        )
      : [];

  const humanGuests = r.seats.filter((s) => !s.isHost && s.status === "CONNECTED");
  const readyGuests = humanGuests.filter((s) => s.isReady);
  const allGuestsReady = readyGuests.length === humanGuests.length;
  const canHostDealNext =
    allGuestsReady &&
    brokePlayers.length === 0 &&
    n >= g.minPlayers &&
    n <= g.maxPlayers &&
    !r.seats.some((s) => s.status === "DISCONNECTED_GRACE");

  return (
    <div className="space-y-2.5">
      {/* Inline Top-Up / Borrow Money Bar (50, 100, 200, 250, 500 -> Recorded to Table Ledger) */}
      {(waiting || podium) && mySeat && bookOpen ? (
        <div className="mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#FFD600]/45 bg-[#0C1430]/92 px-3 py-1.5 text-xs">
          {myBroke ? (
            <span className="font-bold text-[#FF8585]">
              💸 {vi ? "Hết tiền! Chọn vay thêm (ghi sổ):" : "Out of chips! Borrow (recorded):"}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setLoanDrawerOpen((o) => !o)}
              className="font-bold text-[#FFD600] hover:underline cursor-pointer"
            >
              🪙 {vi ? "Lấy thêm tiền vào bàn (ghi sổ)" : "Take extra chips (recorded)"} {loanDrawerOpen ? "▾" : "▸"}
            </button>
          )}

          {(myBroke || loanDrawerOpen) ? (
            <div className="flex flex-wrap items-center gap-1">
              {BUY_IN_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    p.send?.({ type: "refill", amount: amt });
                    setLoanDrawerOpen(false);
                  }}
                  className="rounded-lg border border-[#FFD600] bg-[#FFD600]/20 px-2 py-0.5 font-mono-num text-xs font-extrabold text-[#FFE580] hover:bg-[#FFD600] hover:text-[#1A1200] cursor-pointer"
                >
                  +{vnd(amt)}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Notify table if waiting on someone with 0 chips */}
      {(waiting || podium) && brokePlayers.length > 0 ? (
        <p className="text-center text-xs font-bold text-[#FFB366]">
          {vi ? "⏳ Chờ vay thêm tiền: " : "⏳ Waiting for top-up: "}
          {brokePlayers.map((a) => a.name).join(", ")}
        </p>
      ) : null}

      {/* Main Action Keys right on the Table */}
      <div className="mt-actions">
        {podium ? (
          <>
            {/* Non-host human players get their big READY button right on the table */}
            {mySeat && !p.isHost ? (
              <Key
                code="ready"
                color={mySeat.isReady ? "green" : "cyan"}
                disabled={myBroke}
                onClick={() => p.send?.({ type: "ready", ready: !mySeat.isReady })}
              >
                {myBroke
                  ? vi ? "Vay thêm tiền trước" : "Borrow chips first"
                  : mySeat.isReady
                    ? vi ? "✓ Đã sẵn sàng" : "✓ Ready"
                    : vi ? "Bấm Sẵn sàng" : "Click Ready"}
              </Key>
            ) : null}

            {/* Host gets the direct ON-TABLE 'Ván mới' button gated on all players Ready */}
            {p.isHost ? (
              <>
                <Key
                  code="new"
                  color="cyan"
                  disabled={!canHostDealNext}
                  onClick={() => p.send?.({ type: "start" })}
                >
                  {!allGuestsReady
                    ? vi
                      ? `Chờ sẵn sàng (${readyGuests.length}/${humanGuests.length})`
                      : `Waiting Ready (${readyGuests.length}/${humanGuests.length})`
                    : brokePlayers.length > 0
                      ? vi ? "Chờ khách vay tiền" : "Waiting refill"
                      : vi ? "🔄 Ván mới" : "🔄 Next Hand"}
                </Key>
                <Key color="orange" onClick={() => p.send?.({ type: "waiting" })}>
                  {vi ? "Phòng chờ" : "Waiting Room"}
                </Key>
              </>
            ) : null}

            <Key color="orange" onClick={p.onReport}>
              {vi ? "Chi tiết ván" : "Details"}
            </Key>
            {g.pointTable && p.isHost && r.book && !r.book.closedAt ? (
              <Key code="close" color="red" onClick={() => p.send?.({ type: "closeBook" })}>
                {vi ? "Chốt sổ" : "Close ledger"}
              </Key>
            ) : null}
          </>
        ) : waiting ? (
          p.isHost ? (
            <>
              <Key color="red" onClick={p.onAddBot} disabled={n >= g.maxPlayers} code="bot">
                {t("addBotBtn")}
              </Key>
              <Key
                onClick={p.onStartMatch}
                code="start"
                disabled={!canHostDealNext}
              >
                {n < g.minPlayers
                  ? vi ? `Cần ${g.minPlayers} người` : `Need ${g.minPlayers} players`
                  : !allGuestsReady
                    ? vi
                      ? `Chờ sẵn sàng (${readyGuests.length}/${humanGuests.length})`
                      : `Waiting Ready (${readyGuests.length}/${humanGuests.length})`
                    : t("startMatchBtn")}
              </Key>
              <Key color="orange" onClick={p.onApplyRecommended} code="recommend">
                {(vi ? "Khuyên dùng · " : "Preset · ") +
                  Math.min(g.maxPlayers, Math.max(g.minPlayers, n)) +
                  (vi ? " người" : "P")}
              </Key>
            </>
          ) : (
            <>
              {mySeat ? (
                <Key
                  code="ready"
                  color={mySeat.isReady ? "green" : "cyan"}
                  disabled={myBroke}
                  onClick={() => p.send?.({ type: "ready", ready: !mySeat.isReady })}
                >
                  {mySeat.isReady ? (vi ? "✓ Đã sẵn sàng" : "✓ Ready") : (vi ? "Bấm Sẵn sàng" : "Click Ready")}
                </Key>
              ) : null}
              <Key color="orange" onClick={p.onOpenRules}>
                {t("quickRulesBtn")}
              </Key>
            </>
          )
        ) : (
          controls ?? (
            <Key color="orange" onClick={p.onOpenRules}>
              {t("quickRulesBtn")}
            </Key>
          )
        )}
      </div>
    </div>
  );
}
