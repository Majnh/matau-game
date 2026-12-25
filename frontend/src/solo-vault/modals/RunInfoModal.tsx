import { useState } from "react";
import type { PlayingCard, Rank, SoloCatalog, SoloRunView, Suit } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { BalatroPackOrVoucherCard } from "../cards/BalatroConsumableCard";
import { BalatroPlayingCard } from "../cards/BalatroPlayingCard";
import { chipSliceStyle } from "../cards/sprites";
import { formatBalatroScore } from "../engine/handPreview";
import { BOSS_DESCRIPTIONS, getHandLevelColor, POKER_HAND_INFO, pickText, type SoloLocale } from "../i18n/solo-i18n";

interface RunInfoModalProps {
  open: boolean;
  onClose: () => void;
  run: SoloRunView;
  catalog: SoloCatalog;
  lang: SoloLocale;
}

const mk = (id: number, rank: Rank, suit: Suit): PlayingCard => ({
  id, rank, suit, extraChips: 0, debuffed: false, faceDown: false,
});

const HAND_EXAMPLES: Record<string, { cards: PlayingCard[]; scoredCount: number }> = {
  "Flush Five": { cards: [mk(1, 14, 3), mk(2, 14, 3), mk(3, 14, 3), mk(4, 14, 3), mk(5, 14, 3)], scoredCount: 5 },
  "Flush House": { cards: [mk(1, 13, 0), mk(2, 13, 0), mk(3, 13, 0), mk(4, 12, 0), mk(5, 12, 0)], scoredCount: 5 },
  "Five of a Kind": { cards: [mk(1, 14, 3), mk(2, 14, 0), mk(3, 14, 1), mk(4, 14, 2), mk(5, 14, 3)], scoredCount: 5 },
  "Straight Flush": { cards: [mk(1, 12, 3), mk(2, 11, 3), mk(3, 10, 3), mk(4, 9, 3), mk(5, 8, 3)], scoredCount: 5 },
  "Four of a Kind": { cards: [mk(1, 11, 3), mk(2, 11, 0), mk(3, 11, 1), mk(4, 11, 2), mk(5, 4, 3)], scoredCount: 4 },
  "Full House": { cards: [mk(1, 13, 0), mk(2, 13, 1), mk(3, 13, 2), mk(4, 9, 3), mk(5, 9, 0)], scoredCount: 5 },
  Flush: { cards: [mk(1, 14, 0), mk(2, 11, 0), mk(3, 9, 0), mk(4, 6, 0), mk(5, 3, 0)], scoredCount: 5 },
  Straight: { cards: [mk(1, 10, 3), mk(2, 9, 2), mk(3, 8, 1), mk(4, 7, 0), mk(5, 6, 3)], scoredCount: 5 },
  "Three of a Kind": { cards: [mk(1, 12, 3), mk(2, 12, 0), mk(3, 12, 2), mk(4, 7, 1), mk(5, 3, 3)], scoredCount: 3 },
  "Two Pair": { cards: [mk(1, 14, 3), mk(2, 14, 2), mk(3, 8, 1), mk(4, 8, 0), mk(5, 4, 3)], scoredCount: 4 },
  Pair: { cards: [mk(1, 13, 3), mk(2, 13, 0), mk(3, 9, 2), mk(4, 6, 1), mk(5, 2, 3)], scoredCount: 2 },
  "High Card": { cards: [mk(1, 14, 3), mk(2, 10, 2), mk(3, 8, 1), mk(4, 5, 0), mk(5, 2, 3)], scoredCount: 1 },
};

export function RunInfoModal({ open, onClose, run, catalog, lang }: RunInfoModalProps) {
  const [tab, setTab] = useState<"hands" | "blinds" | "vouchers">("hands");
  const [expandedHand, setExpandedHand] = useState<string | null>(null);

  if (!open) return null;
  const vi = lang === "vi";
  const boss = catalog.bosses.find((b) => b.key === run.bossKey);

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-70 flex items-center justify-center bg-black/75 p-3 backdrop-blur-xs" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="solo-panel flex max-h-[95dvh] w-full max-w-xl flex-col p-3.5 sm:p-5 text-white">
        <div className="flex items-center justify-center gap-2 border-b-2 border-[#455458] pb-3">
          {([["hands", "Poker Hands"], ["blinds", "Blinds"], ["vouchers", "Vouchers"]] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => { balatroSfx.playButtonThock(); setTab(key); }}
              className={`solo-btn px-4 py-1.5 text-base ${tab === key ? "solo-btn-red" : "solo-btn-slate"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="my-3 flex-1 overflow-y-auto pr-1">
          {tab === "hands" && (
            <div className="space-y-1.5">
              {run.handLevels.filter((h) => h.secretUnlocked).map((h) => {
                const isExp = expandedHand === h.name;
                const meta = POKER_HAND_INFO[h.name];
                const ex = HAND_EXAMPLES[h.name] ?? HAND_EXAMPLES["High Card"]!;
                return (
                  <div key={h.name}>
                    <button
                      type="button"
                      onClick={() => { balatroSfx.playCardSnap(!isExp); setExpandedHand(isExp ? null : h.name); }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border-2 px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                        isExp ? "border-[#FE5F55] bg-[#48565b]" : "border-[#536469] bg-[#364347] hover:border-white/60"
                      }`}
                    >
                      <span style={{ backgroundColor: getHandLevelColor(h.level) }} className="min-w-12 rounded-full px-2 py-0.2 text-center text-sm font-bold text-[#1f292c]">lvl.{h.level}</span>
                      <span className="flex-1 truncate text-center text-base sm:text-lg font-bold text-white">{h.name}</span>
                      <span className="flex items-center gap-1 rounded-md bg-[#161d1f] px-1.5 py-0.5 text-sm font-bold">
                        <span className="min-w-9 rounded bg-[#009dff] px-1.5 text-right text-white">{h.chips}</span>
                        <span className="text-[#FE5F55]">X</span>
                        <span className="min-w-8 rounded bg-[#FE5F55] px-1.5 text-left text-white">{h.mult}</span>
                      </span>
                      <span className="min-w-10 rounded-md bg-[#1c2528] px-1.5 py-0.5 text-center text-xs font-bold text-slate-300">
                        # <span className="text-[#ff9a00]">{h.playedCount}</span>
                      </span>
                    </button>

                    {isExp && (
                      <div className="mx-2 mt-1 mb-2 rounded-xl border-3 border-[#FE5F55] bg-white p-3 text-center text-[#1d2426] shadow-xl">
                        <p className="text-sm font-bold leading-snug text-[#1d2426]">{meta ? pickText(meta.desc, lang) : h.name}</p>
                        <div className="mt-2.5 flex items-center justify-center gap-2">
                          {ex.cards.map((c, idx) => (
                            <div key={c.id} className={idx >= ex.scoredCount ? "opacity-45 scale-95" : ""}>
                              <BalatroPlayingCard card={c} size="sm" lang={lang} />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === "blinds" && (
            <div className="space-y-2.5">
              {(["SMALL", "BIG", "BOSS"] as const).map((slot) => {
                const status = run.blindStatuses[slot];
                const color = slot === "BOSS" ? boss?.color ?? "#8a59a5" : slot === "BIG" ? "#e0a23a" : "#3a55ab";
                const title = slot === "BOSS" ? boss?.name ?? "Boss Blind" : slot === "BIG" ? "Big Blind" : "Small Blind";
                return (
                  <div key={slot} className="solo-inset flex items-center justify-between gap-3 p-3">
                    <div className="flex items-center gap-3">
                      <span style={{ backgroundColor: color }} className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/40 text-xs font-black text-white">
                        {slot === "BOSS" ? "☠" : slot}
                      </span>
                      <div>
                        <div className="text-base font-bold text-white">{title}</div>
                        {slot === "BOSS" && boss && <div className="text-xs text-slate-300">{BOSS_DESCRIPTIONS[boss.key] ? pickText(BOSS_DESCRIPTIONS[boss.key]!, lang) : ""}</div>}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="rounded bg-[#2b383b] px-2 py-0.5 text-xs font-bold text-[#f3b958]">
                        {status === "CURRENT" ? (vi ? "Hiện tại" : "Current") : status === "DEFEATED" ? (vi ? "Đã hạ" : "Defeated") : status === "SKIPPED" ? (vi ? "Đã bỏ qua" : "Skipped") : (vi ? "Sắp tới" : "Upcoming")}
                      </span>
                      {status === "CURRENT" && (
                        <div className="mt-1 flex items-center justify-end gap-1 text-sm font-bold text-[#FE5F55]">
                          <span className="inline-block h-3.5 w-3.5 rounded-full" style={chipSliceStyle(run.stakeKey)} />
                          {formatBalatroScore(run.blindTarget)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === "vouchers" && (
            <div className="flex min-h-[220px] flex-wrap items-center justify-center gap-5 p-4">
              {run.vouchers.length === 0 ? (
                <div className="text-lg font-bold text-slate-300">{vi ? "Chưa đổi Voucher nào trong ván này" : "No vouchers redeemed this run"}</div>
              ) : (
                run.vouchers.map((vKey) => <BalatroPackOrVoucherCard key={vKey} kind="voucher" voucher={{ key: vKey, cost: 10 }} lang={lang} />)
              )}
            </div>
          )}
        </div>

        <button type="button" onClick={() => { balatroSfx.playButtonThock(); onClose(); }} className="solo-btn solo-btn-orange w-full py-2 text-lg">
          {vi ? "Đóng" : "Back"}
        </button>
      </div>
    </div>
  );
}
