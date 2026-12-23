import type {
  HandLevel,
  JokerInstance,
  PlayingCard,
  Score,
} from "../../contracts/solo";

export function formatBalatroScore(s: Score): string {
  if (s === "naneinf") return "naneinf";
  const n = typeof s === "number" ? s : Number(s);
  if (!Number.isFinite(n)) return String(s);
  if (Math.abs(n) < 1e11) return Math.floor(n).toLocaleString("en-US");
  return n.toExponential(2).replace("e+", "e");
}

export function scoreToNumber(s: Score): number {
  if (s === "naneinf") return Infinity;
  const n = typeof s === "number" ? s : Number(s);
  return Number.isFinite(n) ? n : Infinity;
}

export interface HandPreviewResult {
  handIndex: number;
  name: string;
  level: number;
  chips: number;
  mult: number;
  involvedIds: number[];
}

/**
 * Pure client-side hand evaluator matching backend `hand-eval.ts`
 * so selecting 1-5 cards immediately previews Hand Name + lvl.X + Base Chips x Mult in LeftScoreHud.
 */
export function previewSelectedHand(
  cards: PlayingCard[],
  jokers: JokerInstance[],
  handLevels: HandLevel[],
  flintActive = false
): HandPreviewResult | null {
  if (!cards.length) return null;
  const active = (order: number) => jokers.some((j) => j.order === order && !j.disabled);
  const need = active(18) ? 4 : 5;
  const gap = active(69) ? 2 : 1;
  const smeared = active(113);

  const sorted = cards
    .filter((c) => c.enhancement !== "stone" && !c.faceDown)
    .sort((a, b) => b.rank - a.rank);

  if (!sorted.length && cards.some((c) => c.faceDown)) {
    return { handIndex: -1, name: "???", level: 1, chips: 0, mult: 0, involvedIds: [] };
  }

  const groups = sorted
    .filter((c, i) => sorted[i - 1]?.rank !== c.rank)
    .map((c) => sorted.filter((x) => x.rank === c.rank))
    .sort((a, b) => b.length - a.length);

  const n = groups[0]?.length ?? 0;
  const hasTwoPair = n >= 4 || (groups[1]?.length ?? 0) >= 2;
  const flush = [0, 1, 2, 3]
    .map((s) =>
      sorted.filter(
        (c) => c.enhancement === "wild" || (smeared ? c.suit % 2 === s : c.suit === s)
      )
    )
    .sort((a, b) => b.length - a.length)[0]!;

  const lines = sorted.slice(0, need === 4 ? 3 : 2).map((c) => [c]);
  if (sorted.length >= need) {
    for (const c of sorted.slice(1)) {
      for (const line of lines.slice()) {
        const diff = line.at(-1)!.rank - c.rank;
        if (diff > 0 && diff <= gap) lines.push([...line, c]);
      }
    }
    for (const ace of sorted.filter((c) => c.rank === 14)) {
      for (const line of lines.slice()) {
        if (line.at(-1)!.rank <= gap + 1) lines.push([...line, ace]);
      }
    }
  }

  const straight = lines.at(-1) ?? [];
  const hasFlush = flush.length >= need;
  const hasStraight = straight.length >= need;
  const house = n === 3 && groups[1]?.length === 2;

  const idx =
    n === 5
      ? hasFlush ? 0 : 2
      : house
      ? hasFlush ? 1 : 5
      : hasFlush && hasStraight
      ? 3
      : n === 4
      ? 4
      : hasFlush
      ? 6
      : hasStraight
      ? 7
      : n === 3
      ? 8
      : hasTwoPair
      ? 9
      : n === 2
      ? 10
      : 11;

  const chosen =
    idx === 3
      ? [...straight, ...flush]
      : idx === 6
      ? flush
      : idx === 7
      ? straight
      : idx === 9
      ? groups.slice(0, 2).flat()
      : idx === 5 || idx <= 2
      ? cards
      : groups[0] ?? [];

  const splash = active(52);
  const involvedIds = cards
    .filter((c) => splash || c.enhancement === "stone" || chosen.includes(c))
    .map((c) => c.id);

  const hl = handLevels[idx] ?? { name: "High Card", level: 1, chips: 5, mult: 1 };
  const chips = flintActive ? Math.round(hl.chips / 2) : hl.chips;
  const mult = flintActive ? Math.max(1, Math.round(hl.mult / 2)) : hl.mult;

  return {
    handIndex: idx,
    name: hl.name,
    level: hl.level,
    chips,
    mult,
    involvedIds,
  };
}
