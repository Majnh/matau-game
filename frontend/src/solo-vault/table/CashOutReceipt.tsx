import { useEffect, useState } from "react";
import type { SoloCatalog, SoloCommand, SoloRunView } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { chipSliceStyle } from "../cards/sprites";
import { formatBalatroScore } from "../engine/handPreview";
import type { SoloLocale } from "../i18n/solo-i18n";
import { useSoloStore } from "../store/soloStore";

interface CashOutReceiptProps {
  run: SoloRunView;
  catalog: SoloCatalog;
  lang: SoloLocale;
  busy: boolean;
  onDispatch: (cmd: SoloCommand) => Promise<boolean>;
}

function formatLineLabel(
  line: SoloRunView["cashOutLines"][number],
  vi: boolean
): string {
  switch (line.labelKey) {
    case "hands":
      return vi
        ? `Lượt đánh còn dư (${line.count ?? 0})`
        : `Remaining Hands (${line.count ?? 0} @ $1 each)`;
    case "discards":
      return vi
        ? `Lượt bỏ bài dư (${line.count ?? 0})`
        : `Remaining Discards (${line.count ?? 0})`;
    case "interest":
      return vi
        ? `Tiền lãi ($1 mỗi $5)`
        : `1 interest per $5 ($5 max)`;
    case "rental":
      return vi ? "Phí thuê Joker Rental" : "Rental Jokers Fee";
    default:
      return line.labelKey;
  }
}

function formatDollars(amount: number): string {
  if (amount < 0) return `-$${Math.abs(amount)}`;
  if (amount <= 8) return "$".repeat(amount);
  return `$${amount}`;
}

/**
 * 1:1 Balatro Cash Out black receipt panel sliding up from the bottom edge
 * Printing dotted `... $$$` lines one by one with coin clinks (Ref 09_yt_cashout_shop_tutorial.jpg).
 */
export function CashOutReceipt({
  run,
  catalog,
  lang,
  busy,
  onDispatch,
}: CashOutReceiptProps) {
  const [revealedCount, setRevealedCount] = useState(0);
  const speed = useSoloStore((s) => s.prefs.gameSpeed);
  const vi = lang === "vi";
  const total = run.cashOutLines.reduce((sum, l) => sum + l.amount, 0);
  const boss = catalog.bosses.find((b) => b.key === run.bossKey);

  useEffect(() => {
    setRevealedCount(0);
    if (!run.cashOutLines.length) return;
    let idx = 0;
    const delay = Math.max(65, Math.round(170 / Math.sqrt(speed)));
    const id = window.setInterval(() => {
      idx += 1;
      balatroSfx.playCoinClink(idx);
      setRevealedCount(idx);
      if (idx >= run.cashOutLines.length) window.clearInterval(id);
    }, delay);
    return () => window.clearInterval(id);
  }, [run.round, run.cashOutLines.length, speed]);

  return (
    <div className="solo-cash-slide solo-cashout mx-auto mt-auto w-full max-w-lg rounded-t-2xl border-3 border-b-0 border-[#455458] bg-[#1e2628]/98 p-5 shadow-[0_-12px_32px_rgba(0,0,0,0.72)]">
      {/* Big Orange Cash Out: $X Button at Top of Receipt (Ref 09 top-center!) */}
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          balatroSfx.playCoinClink(6);
          void onDispatch({ type: "cashOut" });
        }}
        className="solo-btn solo-btn-orange w-full py-3 text-2xl sm:text-3xl"
      >
        {vi ? `Nhận Thưởng: $${total}` : `Cash Out: $${total}`}
      </button>

      {/* Dotted Receipt Lines */}
      <div className="solo-cashout-scroll mt-3 sm:mt-4 min-h-[120px] sm:min-h-[150px] space-y-2 sm:space-y-2.5 px-1">
        {run.cashOutLines.slice(0, revealedCount).map((line, idx) => {
          const isBlindLine = line.labelKey === "SMALL" || line.labelKey === "BIG" || line.labelKey === "BOSS";
          const blindColor =
            line.labelKey === "BOSS"
              ? boss?.color ?? "#8a59a5"
              : line.labelKey === "BIG"
              ? "#e0a23a"
              : "#3a55ab";

          return (
            <div
              key={idx}
              className="flex items-center justify-between gap-2 text-base sm:text-lg"
            >
              {isBlindLine ? (
                <div className="flex items-center gap-2.5">
                  <span
                    style={{ backgroundColor: blindColor }}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-white/40 text-[9px] leading-none font-black uppercase text-white shadow"
                  >
                    {line.labelKey === "BOSS" ? "BOSS" : `${line.labelKey}\nBLIND`}
                  </span>
                  <div className="leading-tight">
                    <div className="text-xs text-slate-300">{vi ? "Điểm tối thiểu" : "Score at least"}</div>
                    <div className="flex items-center gap-1 text-xl font-bold text-[#FE5F55]">
                      <span className="inline-block h-4 w-4 rounded-full solo-pixel" style={chipSliceStyle(run.stakeKey)} />
                      <span>{formatBalatroScore(run.blindTarget)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <span className="font-bold text-slate-100">
                  {formatLineLabel(line, vi)}
                </span>
              )}
              <span className="flex-1 border-b-2 border-dotted border-slate-600 self-end mb-1.5" />
              <span
                className={`font-bold tracking-wider ${
                  line.amount < 0 ? "text-[#FE5F55]" : "text-[#f3b958]"
                }`}
              >
                {formatDollars(line.amount)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
