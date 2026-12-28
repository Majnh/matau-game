import type { BilingualText, LocaleCode, SettlementReport } from "../../../contracts";
import { analyzeCombo, high, shape } from "../../../contracts/sam-combo";
import { samCopy } from "./i18n";

export type SamSortMode = "rank" | "combo";

export type SelectionStatus = {
  tone: "idle" | "valid" | "cut" | "warn" | "danger";
  text: string;
};

export type QuickChip = {
  key: string;
  cards: string[];
  label: string;
  isCutTwo: boolean;
};

export type SamBurstEvent = {
  key: string;
  tone: "fire" | "gold" | "danger";
  headline: string;
};

const SUIT_ORDER: Record<string, number> = { S: 0, C: 1, D: 2, H: 3 };
const rawRank = (c: string) => Number(c.slice(2));
const rankSort = (a: string, b: string) => high(a) - high(b) || (SUIT_ORDER[a[1]!] ?? 0) - (SUIT_ORDER[b[1]!] ?? 0);

/** Sort Sâm Lốc hand either by pure ascending rank (3..A,2) or grouped into Quads → Runs → Trips → Pairs → Singles */
export function sortSamHand(hand: string[], mode: SamSortMode): string[] {
  const sorted = [...hand].sort(rankSort);
  if (mode === "rank") return sorted;

  const byRank = new Map<number, string[]>();
  for (const c of sorted) {
    const r = high(c);
    const list = byRank.get(r) ?? [];
    list.push(c);
    byRank.set(r, list);
  }

  const out: string[] = [];
  const used = new Set<string>();

  // 1. Quads first
  for (const [, cards] of byRank) {
    if (cards.length === 4) {
      out.push(...cards);
      cards.forEach((c) => used.add(c));
    }
  }

  // 2. Greedy longest runs (3..A, excluding 2 unless A-2-3)
  const remaining = () => sorted.filter((c) => !used.has(c));
  for (let pass = 0; pass < 3; pass++) {
    const pool = remaining().filter((c) => rawRank(c) !== 2);
    const rankBuckets = new Map<number, string[]>();
    for (const c of pool) {
      const r = high(c);
      const list = rankBuckets.get(r) ?? [];
      list.push(c);
      rankBuckets.set(r, list);
    }
    const keys = [...rankBuckets.keys()].sort((a, b) => a - b);
    let bestRun: number[] = [];
    let cur: number[] = [];
    for (const k of keys) {
      if (!cur.length || k === cur.at(-1)! + 1) cur.push(k);
      else {
        if (cur.length > bestRun.length) bestRun = cur;
        cur = [k];
      }
    }
    if (cur.length > bestRun.length) bestRun = cur;
    if (bestRun.length < 3) break;
    for (const r of bestRun) {
      const card = rankBuckets.get(r)![0]!;
      out.push(card);
      used.add(card);
    }
  }

  // 3. Trips & Pairs
  const restByRank = new Map<number, string[]>();
  for (const c of remaining()) {
    const r = high(c);
    const list = restByRank.get(r) ?? [];
    list.push(c);
    restByRank.set(r, list);
  }
  for (const size of [3, 2]) {
    for (const [, cards] of restByRank) {
      if (cards.length === size) {
        out.push(...cards);
        cards.forEach((c) => used.add(c));
      }
    }
  }

  // 4. Remaining singles in ascending rank
  out.push(...remaining());
  return out;
}

export function isBoardTwo(board: string[]): boolean {
  return board.length > 0 && board.length <= 2 && board.every((c) => rawRank(c) === 2);
}

export function isFinishingOnTwo(picked: string[], hand: string[]): boolean {
  if (!picked.length || picked.length !== hand.length) return false;
  const s = shape(picked);
  return Boolean(s && s.top === 15);
}

export function describeSelection(
  picked: string[],
  board: string[],
  hand: string[],
  locale: LocaleCode
): SelectionStatus {
  const boardInfo = board.length ? analyzeCombo(board) : null;
  const boardLabel = boardInfo
    ? isBoardTwo(board)
      ? samCopy.heoLabel(board.length)[locale]
      : boardInfo.label[locale]
    : "";

  if (!picked.length) {
    return {
      tone: "idle",
      text: board.length ? samCopy.beatTablePrompt(boardLabel)[locale] : samCopy.leadNewTrick[locale],
    };
  }

  const res = analyzeCombo(picked, board, hand);
  if (res.valid) {
    if (isFinishingOnTwo(picked, hand)) {
      return { tone: "danger", text: samCopy.finishingOnTwo[locale] };
    }
    if (isBoardTwo(board)) {
      return { tone: "cut", text: samCopy.cutTwoReady(res.label[locale])[locale] };
    }
    return { tone: "valid", text: samCopy.readyToPlay(res.label[locale])[locale] };
  }

  if (isBoardTwo(board)) {
    return {
      tone: "warn",
      text: board.length === 1 ? samCopy.needQuadsForTwo[locale] : samCopy.needTwoQuadsForTwo[locale],
    };
  }

  if (board.length && boardLabel) {
    return { tone: "warn", text: samCopy.smallerThanBoard(boardLabel)[locale] };
  }
  return { tone: "warn", text: samCopy.invalidCombo(res.label[locale])[locale] };
}

/** Deduplicate backend comboSuggestions by human label and prioritize Heo-cutters first */
export function buildComboChips(
  suggestions: { cards: string[]; label: BilingualText }[] | undefined,
  board: string[],
  locale: LocaleCode
): QuickChip[] {
  if (!suggestions?.length) return [];
  const cutTwo = isBoardTwo(board);
  const seen = new Set<string>();
  const chips: QuickChip[] = [];

  for (const s of suggestions) {
    const key = s.label.en;
    if (seen.has(key)) continue;
    seen.add(key);
    const sh = shape(s.cards);
    const isQuadCut = cutTwo && Boolean(sh && (sh.kind === 4 || sh.kind === 8));
    chips.push({
      key,
      cards: s.cards,
      isCutTwo: isQuadCut,
      label: isQuadCut
        ? `🔥 ${s.label[locale]} (${locale === "vi" ? "Chặt Heo!" : "Cuts 2!"})`
        : s.label[locale],
    });
  }

  chips.sort((a, b) => Number(b.isCutTwo) - Number(a.isCutTwo));
  return chips.slice(0, 7);
}

export function detectSamBurst(
  turn: number,
  live: boolean,
  status: BilingualText,
  board: string[],
  settlement: SettlementReport | null,
  locale: LocaleCode
): SamBurstEvent | null {
  if (!live && settlement) {
    const hlEn = settlement.headline.en.toLowerCase();
    const hasInstant = settlement.entries.some((e) =>
      e.pointBreakdown.some((b) => b.label.en.toLowerCase().includes("instant"))
    );
    if (hasInstant) {
      return { key: `end-instant-${settlement.matchId}`, tone: "gold", headline: samCopy.burstInstantWin[locale] };
    }
    if (hlEn.includes("sam blocked")) {
      return { key: `end-samblock-${settlement.matchId}`, tone: "fire", headline: samCopy.burstSamBlocked[locale] };
    }
    if (hlEn.includes("finished on two")) {
      return { key: `end-two-${settlement.matchId}`, tone: "danger", headline: samCopy.burstTwoPenalty[locale] };
    }
    return null;
  }

  const en = status.en.toLowerCase();
  if (en.includes("cut twos")) {
    const isPair = board.length === 8;
    return {
      key: `cut-${turn}`,
      tone: "fire",
      headline: isPair ? samCopy.burstCutPairTwo[locale] : samCopy.burstCutTwo[locale],
    };
  }
  if (en.includes("called sam")) {
    const who = status.vi.replace(/ báo Sâm$/i, "").trim();
    return { key: `sam-${turn}`, tone: "gold", headline: samCopy.burstSamCalled(who)[locale] };
  }
  return null;
}
