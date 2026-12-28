import type { PlayingView } from "../../../contracts/playing";

export type PhomSortMode = "group" | "rank";
export type PhomAnalysis = NonNullable<PlayingView["myPhomAnalysis"]>;

export interface HandCardEntry {
  code: string;
  role: "meld" | "wait" | "deadwood";
  meldIndex: number;
  meldStart: boolean;
  meldEnd: boolean;
  isLocked: boolean;
  isEaten: boolean;
  sendTarget?: string;
}

const SUIT_ORDER: Record<string, number> = { S: 0, C: 1, D: 2, H: 3 };
const cardRank = (c: string) => Number(c.slice(2));
const byRank = (a: string, b: string) => cardRank(a) - cardRank(b) || (SUIT_ORDER[a[1]!] ?? 0) - (SUIT_ORDER[b[1]!] ?? 0);

export function formatCardFace(code: string): string {
  const suit = "♠♥♣♦"["SHCD".indexOf(code[1]!)] ?? "";
  const rankStr = " A23456789TJQK"[cardRank(code)]?.replace("T", "10") ?? "";
  return rankStr + suit;
}

export function isRedCard(code: string): boolean {
  return code[1] === "H" || code[1] === "D";
}

export function cardPoints(code: string): number {
  return cardRank(code);
}

/** Order hand either grouped cleanly by [Melds] -> [Waiting Pairs] -> [Deadwood], or by ascending rank */
export function buildPhomHandEntries(
  hand: string[],
  analysis: PhomAnalysis | undefined,
  eatenCards: string[],
  mode: PhomSortMode
): HandCardEntry[] {
  const eatenSet = new Set(eatenCards);
  const lockedSet = new Set(analysis?.lockedEatCards ?? []);
  const sendMap = new Map<string, string>();
  for (const s of analysis?.sendableCards ?? []) {
    if (!sendMap.has(s.card)) sendMap.set(s.card, s.targetMeldLabel);
  }

  const meldIndexByCard = new Map<string, number>();
  (analysis?.melds ?? []).forEach((group, idx) => {
    group.forEach((c) => meldIndexByCard.set(c, idx));
  });

  const waitSet = new Set<string>();
  for (const pair of analysis?.waitingPairs ?? []) {
    for (const c of pair) {
      if (!meldIndexByCard.has(c)) waitSet.add(c);
    }
  }

  let ordered: string[];
  if (mode === "rank" || !analysis) {
    ordered = [...hand].sort(byRank);
  } else {
    const used = new Set<string>();
    const grouped: string[] = [];
    for (const group of analysis.melds) {
      const present = group.filter((c) => hand.includes(c)).sort(byRank);
      for (const c of present) {
        if (!used.has(c)) {
          used.add(c);
          grouped.push(c);
        }
      }
    }
    const waitCards = hand.filter((c) => !used.has(c) && waitSet.has(c)).sort(byRank);
    for (const c of waitCards) {
      used.add(c);
      grouped.push(c);
    }
    const looseCards = hand.filter((c) => !used.has(c)).sort(byRank);
    grouped.push(...looseCards);
    ordered = grouped;
  }

  return ordered.map((code, idx) => {
    const mIdx = meldIndexByCard.get(code) ?? -1;
    const prevMeld = idx > 0 ? (meldIndexByCard.get(ordered[idx - 1]!) ?? -1) : -1;
    const nextMeld = idx < ordered.length - 1 ? (meldIndexByCard.get(ordered[idx + 1]!) ?? -1) : -1;
    const role: HandCardEntry["role"] = mIdx >= 0 ? "meld" : waitSet.has(code) ? "wait" : "deadwood";
    return {
      code,
      role,
      meldIndex: mIdx,
      meldStart: mIdx >= 0 && prevMeld !== mIdx,
      meldEnd: mIdx >= 0 && nextMeld !== mIdx,
      isLocked: lockedSet.has(code),
      isEaten: eatenSet.has(code),
      sendTarget: sendMap.get(code),
    };
  });
}

/** Pick highest-point legal discard that is NOT a sendable card (so automatic layoff preserves all sendable cards!) */
export function pickBestNonSendableDiscard(
  picks: string[][] | undefined,
  analysis: PhomAnalysis | undefined,
  hint: string[] | undefined
): string | null {
  const legal = (picks ?? []).map((p) => p[0]!).filter(Boolean);
  if (!legal.length) return null;
  const sendSet = new Set((analysis?.sendableCards ?? []).map((s) => s.card));
  const deadwoodSet = new Set(analysis?.deadwood ?? []);
  const safeDeadwood = legal
    .filter((c) => !sendSet.has(c) && deadwoodSet.has(c))
    .sort((a, b) => cardPoints(b) - cardPoints(a));
  if (safeDeadwood[0]) return safeDeadwood[0];
  const safeAny = legal.filter((c) => !sendSet.has(c)).sort((a, b) => cardPoints(b) - cardPoints(a));
  return safeAny[0] ?? hint?.[0] ?? legal[0] ?? null;
}

export function uniqueSendableCards(analysis: PhomAnalysis | undefined) {
  const seen = new Set<string>();
  const out: { card: string; targetMeldLabel: string }[] = [];
  for (const s of analysis?.sendableCards ?? []) {
    if (seen.has(s.card)) continue;
    seen.add(s.card);
    out.push(s);
  }
  return out;
}
