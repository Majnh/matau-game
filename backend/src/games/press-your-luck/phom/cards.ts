import { rank, suit, sum } from "../../french";

export const sort = (a: string, b: string) => rank(a) - rank(b);

export function meld(cs: string[]) {
  if (cs.length < 3) return false;
  const sorted = [...cs].sort(sort);
  return (
    cs.every((c) => rank(c) === rank(cs[0]!)) ||
    sorted.every((c, i) => suit(c) === suit(sorted[0]!) && rank(c) === rank(sorted[0]!) + i)
  );
}

/**
 * Ù Khan check: true when a freshly dealt hand contains ZERO pairs (same rank)
 * and ZERO suited near-connectors (same suit within rank distance <= 2).
 */
export function isKhan(hand: string[]): boolean {
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      const a = hand[i]!;
      const b = hand[j]!;
      if (rank(a) === rank(b)) return false;
      if (suit(a) === suit(b) && Math.abs(rank(a) - rank(b)) <= 2) return false;
    }
  }
  return true;
}

// Enumerate sets and suited runs, then choose disjoint melds covering every taken discard.
export function best(hand: string[], required: string[]) {
  const groups: string[][] = [];
  for (let r = 1; r <= 13; r++) {
    const same = hand.filter((c) => rank(c) === r);
    if (same.length >= 3) groups.push(same);
    if (same.length === 4) for (const c of same) groups.push(same.filter((k) => k !== c));
  }
  for (const kind of "SHCD") {
    const ordered = hand.filter((c) => suit(c) === kind).sort(sort);
    for (let i = 0; i < ordered.length - 2; i++) {
      for (let j = i + 3; j <= ordered.length; j++) {
        if (rank(ordered[j - 1]!) - rank(ordered[i]!) !== j - i - 1) break;
        groups.push(ordered.slice(i, j));
      }
    }
  }
  let answer = { groups: [] as string[][], loose: hand, score: Infinity };
  function walk(i: number, loose: string[], used: string[][]) {
    if (!required.some((c) => loose.includes(c))) {
      const score = sum(loose.map(rank));
      if (score < answer.score) answer = { score, groups: used, loose };
    }
    for (let j = i; j < groups.length; j++) {
      const g = groups[j]!;
      if (g.every((c) => loose.includes(c))) {
        walk(j + 1, loose.filter((c) => !g.includes(c)), [...used, g]);
      }
    }
  }
  walk(0, hand, []);
  return answer;
}

export function options(hand: string[], taken: string[]) {
  return hand
    .filter((c) => !taken.includes(c))
    .map((c) => ({ c, ...best(hand.filter((x) => c !== x), taken) }))
    .filter((a) => isFinite(a.score))
    .sort((a, b) => a.score - b.score || rank(b.c) - rank(a.c));
}
