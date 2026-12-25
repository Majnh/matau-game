import { useState } from "react";
import type { PlayingCard, SoloRunView, Suit } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { BalatroPlayingCard } from "../cards/BalatroPlayingCard";
import { DECK_BACK_POS, enhancerSliceStyle } from "../cards/sprites";
import { DECK_INFO, pickText, type SoloLocale } from "../i18n/solo-i18n";

interface DeckPeekModalProps {
  open: boolean;
  onClose: () => void;
  run: SoloRunView;
  lang: SoloLocale;
}

// Ref 11 bottom-right exact 4-row order: Spades (3), Hearts (0), Clubs (1), Diamonds (2)
const SUIT_ROW_ORDER: { suit: Suit; sym: string; color: string }[] = [
  { suit: 3, sym: "♠", color: "#93a8c7" },
  { suit: 0, sym: "♥", color: "#fe5f55" },
  { suit: 1, sym: "♣", color: "#4bc292" },
  { suit: 2, sym: "♦", color: "#ff9a00" },
];

function isBossDebuffed(card: PlayingCard, run: SoloRunView): boolean {
  if (card.debuffed) return true;
  if (run.blindSlot !== "BOSS" || run.bossDisabled) return false;
  const hasPareidolia = run.jokers.some((j) => j.order === 37 && !j.disabled);
  const isFace = hasPareidolia || (card.enhancement !== "stone" && card.rank >= 11 && card.rank <= 13);
  if (run.bossKey === "verdant_leaf") return true;
  if (run.bossKey === "plant" && isFace) return true;
  if (run.bossKey === "head" && (card.enhancement === "wild" || card.suit === 0)) return true;
  if (run.bossKey === "club" && (card.enhancement === "wild" || card.suit === 1)) return true;
  if (run.bossKey === "window" && (card.enhancement === "wild" || card.suit === 2)) return true;
  if (run.bossKey === "goad" && (card.enhancement === "wild" || card.suit === 3)) return true;
  return false;
}

/**
 * 1:1 Balatro Deck Peek Modal (`Remaining | Full Deck`)
 * Matches docs/references/solo-balatro/11_yt_arcana_debuff_deckpeek.jpg (bottom-right frame):
 * Left stats column + Right 4 horizontal fanned rows by suit (♠ ♥ ♣ ♦) sorted A -> 2 with Red X on debuffed cards!
 */
export function DeckPeekModal({ open, onClose, run, lang }: DeckPeekModalProps) {
  const [tab, setTab] = useState<"remaining" | "full">("remaining");

  if (!open) return null;
  const vi = lang === "vi";
  const pool = (tab === "remaining" ? run.remainingDeck : run.fullDeck).map((c) => ({
    ...c,
    faceDown: false,
    debuffed: isBossDebuffed(c, run),
  }));

  const deckMeta = DECK_INFO[run.deckKey] ?? DECK_INFO.red!;
  const hasPareidolia = run.jokers.some((j) => j.order === 37 && !j.disabled);

  const nonStone = pool.filter((c) => c.enhancement !== "stone");
  const aces = nonStone.filter((c) => c.rank === 14).length;
  const faces = nonStone.filter((c) => hasPareidolia || (c.rank >= 11 && c.rank <= 13)).length;
  const numbered = nonStone.filter((c) => !hasPareidolia && c.rank >= 2 && c.rank <= 10).length;
  const stones = pool.filter((c) => c.enhancement === "stone");

  // Rank counts A -> 2 for middle mini column (like Ref 11)
  const rankCounts = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2].map((rk) => ({
    label: rk === 14 ? "A" : rk === 13 ? "K" : rk === 12 ? "Q" : rk === 11 ? "J" : String(rk),
    count: nonStone.filter((c) => c.rank === rk).length,
  }));

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/78 p-2 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="solo-panel flex max-h-[95dvh] w-full max-w-5xl flex-col p-3 sm:p-5 text-white"
      >
        {/* 2 Red Top Tabs: Remaining | Full Deck */}
        <div className="flex items-center justify-center gap-2.5 border-b-2 border-[#455458] pb-3">
          <button
            type="button"
            onClick={() => { balatroSfx.playButtonThock(); setTab("remaining"); }}
            className={`solo-btn px-5 py-1.5 text-base ${
              tab === "remaining" ? "solo-btn-red" : "solo-btn-slate"
            }`}
          >
            {vi ? "Còn lại" : "Remaining"} ({run.remainingDeck.length})
          </button>
          <button
            type="button"
            onClick={() => { balatroSfx.playButtonThock(); setTab("full"); }}
            className={`solo-btn px-5 py-1.5 text-base ${
              tab === "full" ? "solo-btn-red" : "solo-btn-slate"
            }`}
          >
            {vi ? "Cả bộ" : "Full Deck"} ({run.fullDeck.length})
          </button>
        </div>

        {/* Main Body: Left Deck & Stats + Rank Column + 4 Horizontal Fanned Suit Rows */}
        <div className="my-3 grid flex-1 grid-cols-1 sm:grid-cols-[152px_1fr] lg:grid-cols-[164px_38px_1fr] gap-3 overflow-y-auto">
          {/* Left Column: Deck Info + Base Cards & Suits Breakdown */}
          <div className="flex flex-col gap-2.5">
            <div className="solo-inset p-2.5 text-center">
              <div className="text-base font-bold text-white">{deckMeta.title}</div>
              <div
                className="mx-auto my-2 h-[76px] w-[57px] rounded shadow"
                style={enhancerSliceStyle(DECK_BACK_POS[run.deckKey] ?? [0, 0])}
              />
              <div className="solo-tooltip-desc text-xs">{pickText(deckMeta.desc, lang)}</div>
            </div>

            <div className="solo-inset space-y-2 p-2.5 text-center">
              <div className="text-xs font-bold text-slate-300">{vi ? "Thống kê bài" : "Base Cards"}</div>
              <div className="grid grid-cols-3 gap-1 text-xs">
                <div className="rounded bg-[#222c2f] py-1">
                  <div className="text-[10px] text-slate-400">{vi ? "Át" : "Aces"}</div>
                  <div className="text-base font-bold">{aces}</div>
                </div>
                <div className="rounded bg-[#222c2f] py-1">
                  <div className="text-[10px] text-slate-400">{vi ? "Hình" : "Face"}</div>
                  <div className="text-base font-bold">{faces}</div>
                </div>
                <div className="rounded bg-[#222c2f] py-1">
                  <div className="text-[10px] text-slate-400">{vi ? "Số" : "Num"}</div>
                  <div className="text-base font-bold">{numbered}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1 text-sm font-bold">
                {SUIT_ROW_ORDER.map((sr) => {
                  const cnt = nonStone.filter(
                    (c) => c.enhancement === "wild" || c.suit === sr.suit
                  ).length;
                  return (
                    <div
                      key={sr.suit}
                      className="flex items-center justify-center gap-1 rounded bg-[#222c2f] py-1"
                    >
                      <span style={{ color: sr.color }}>{sr.sym}</span>
                      <span>{cnt}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Middle Mini Rank Tally Column (A .. 2) */}
          <div className="solo-inset hidden lg:flex flex-col justify-between px-1 py-2 text-center text-[11px] leading-none">
            {rankCounts.map((r) => (
              <div key={r.label} className="flex justify-between px-1">
                <span className="text-slate-400">{r.label}</span>
                <span className="font-bold text-white">{r.count}</span>
              </div>
            ))}
          </div>

          {/* Right 4 Horizontal Fanned Suit Rows (♠, ♥, ♣, ♦ from A -> 2) */}
          <div className="solo-inset flex flex-col justify-between gap-2.5 overflow-x-auto p-3">
            {SUIT_ROW_ORDER.map((sr) => {
              const rowCards = nonStone
                .filter((c) => c.suit === sr.suit)
                .sort((a, b) => b.rank - a.rank || a.id - b.id);

              return (
                <div
                  key={sr.suit}
                  className="flex min-h-[80px] items-center rounded-lg bg-black/25 px-3 py-1"
                >
                  <span
                    style={{ color: sr.color }}
                    className="mr-3 w-5 shrink-0 text-xl font-bold"
                  >
                    {sr.sym}
                  </span>
                  {rowCards.length === 0 ? (
                    <span className="text-xs text-slate-500">{vi ? "0 lá" : "0 cards"}</span>
                  ) : (
                    <div className="flex items-center pl-2">
                      {rowCards.map((c, idx) => (
                        <div
                          key={c.id}
                          style={{ marginLeft: idx === 0 ? 0 : rowCards.length > 13 ? -26 : -16 }}
                          className="transition-transform hover:z-50 hover:-translate-y-2"
                        >
                          <BalatroPlayingCard
                            card={c}
                            deckKey={run.deckKey}
                            lang={lang}
                            size="sm"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {stones.length > 0 && (
              <div className="flex items-center gap-2 rounded-lg bg-black/25 px-3 py-1">
                <span className="text-xs font-bold text-stone-300">STONE:</span>
                {stones.map((c) => (
                  <BalatroPlayingCard key={c.id} card={c} size="xs" lang={lang} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mb-2 text-center text-xs text-cyan-200">
          ℹ{" "}
          {vi
            ? "Tổng số đã tính hiệu ứng của Joker, Boss Blind (dấu X đỏ = Debuffed) và Cường hóa"
            : "Effective totals due to Jokers, Blinds, and card enhancements"}
        </div>

        <button
          type="button"
          onClick={() => { balatroSfx.playButtonThock(); onClose(); }}
          className="solo-btn solo-btn-orange w-full py-2 text-lg"
        >
          {vi ? "Đóng" : "Back"}
        </button>
      </div>
    </div>
  );
}
