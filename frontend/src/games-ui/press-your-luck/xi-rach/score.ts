import type { BilingualText, LocaleCode } from "../../../contracts";
import { bi } from "../../kit";

export type HandTier = "under" | "ready" | "polychrome" | "bust";

export interface XiRachEval {
  total: number;
  tier: HandTier;
  mult: number;
  icon: string;
  shortLabel: Record<LocaleCode, string>;
  detailLabel: Record<LocaleCode, string>;
}

export function isDealerDetail(detail: string | BilingualText): boolean {
  return typeof detail === "string" && detail.startsWith("♛");
}

export function evalXiRachHand(hand: string[], minimum = 16, bonus = true): XiRachEval {
  const nums = hand.map((c) => Math.min(Number(c.slice(2)), 10));
  const aces = nums.filter((n) => n === 1).length;
  const low = nums.reduce((acc, n) => acc + n, 0);
  const total =
    low <= 21 && aces > 0 && hand.length <= 3
      ? Math.max(...[low, low + 9, low + 10].filter((n) => n <= 21))
      : low;

  if (hand.length === 2 && aces === 2) {
    const mult = bonus ? 3 : 1;
    return {
      total: 21,
      tier: "polychrome",
      mult,
      icon: "👑",
      shortLabel: bi("XÌ BÀNG!", "DOUBLE ACE!"),
      detailLabel: bi(
        `XÌ BÀNG (AA)${mult > 1 ? " · ×3" : ""}!`,
        `PAIR OF ACES (AA)${mult > 1 ? " · ×3" : ""}!`
      ),
    };
  }

  if (hand.length === 2 && aces === 1 && nums.includes(10)) {
    const mult = bonus ? 2 : 1;
    return {
      total: 21,
      tier: "polychrome",
      mult,
      icon: "🔥",
      shortLabel: bi("XÌ DÁCH!", "BLACKJACK!"),
      detailLabel: bi(
        `XÌ DÁCH · 21đ${mult > 1 ? " · ×2" : ""}!`,
        `BLACKJACK · 21${mult > 1 ? " · ×2" : ""}!`
      ),
    };
  }

  if (low > 21) {
    return {
      total: low,
      tier: "bust",
      mult: 1,
      icon: "💥",
      shortLabel: bi(`QUẮC (${low}đ)`, `BUST (${low})`),
      detailLabel: bi(`QUẮC · ${low} điểm (>21)!`, `BUST · ${low} pts (>21)!`),
    };
  }

  if (hand.length === 5) {
    const mult = bonus ? 2 : 1;
    return {
      total,
      tier: "polychrome",
      mult,
      icon: "✨",
      shortLabel: bi(`NGŨ LINH (${total}đ)`, `5-CARD (${total})`),
      detailLabel: bi(
        `NGŨ LINH · 5 lá ${total}đ${mult > 1 ? " · ×2" : ""}!`,
        `FIVE-CARD CHARLIE · ${total}${mult > 1 ? " · ×2" : ""}!`
      ),
    };
  }

  if (total === 21) {
    return {
      total: 21,
      tier: "polychrome",
      mult: 1,
      icon: "🔥",
      shortLabel: bi("21 ĐIỂM!", "21 PTS!"),
      detailLabel: bi("21 ĐIỂM · ĐỈNH BÀN!", "21 POINTS · PERFECT!"),
    };
  }

  if (total < minimum) {
    return {
      total,
      tier: "under",
      mult: 1,
      icon: "⚠️",
      shortLabel: bi(`Non · ${total}đ`, `Low · ${total}`),
      detailLabel: bi(
        `Non · ${total} điểm (<${minimum}đ — Cần rút thêm)`,
        `Under · ${total} pts (<${minimum} — Must hit)`
      ),
    };
  }

  return {
    total,
    tier: "ready",
    mult: 1,
    icon: "✅",
    shortLabel: bi(`${total} điểm`, `${total} pts`),
    detailLabel: bi(
      `Đủ tuổi · ${total} điểm (${minimum}–20đ)`,
      `Ready · ${total} pts (${minimum}–20)`
    ),
  };
}
