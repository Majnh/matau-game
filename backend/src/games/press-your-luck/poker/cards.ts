import { rank, suit } from "../../french";
import { text } from "../../../contracts/game-config";

export const high = (c: string) => (rank(c) === 1 ? 14 : rank(c));

const labels = [
  text("Mậu thầu", "High card"),
  text("Một đôi", "One pair"),
  text("Hai đôi", "Two pair"),
  text("Sám cô (Bộ ba)", "Three of a kind"),
  text("Sảnh", "Straight"),
  text("Thùng", "Flush"),
  text("Cù lũ", "Full house"),
  text("Tứ quý", "Four of a kind"),
  text("Thùng phá sảnh", "Straight flush"),
];

function straightFive(ns: number[]): number {
  const uniq = [...new Set(ns)].sort((a, b) => b - a);
  if (uniq.length < 5) return 0;
  if (uniq[0] === 14 && uniq[1] === 5 && uniq[2] === 4 && uniq[3] === 3 && uniq[4] === 2) {
    return 5; // A-2-3-4-5 wheel straight
  }
  return uniq[0]! - uniq[4]! === 4 ? uniq[0]! : 0;
}

function scoreExactFive(five: string[]) {
  const ns = five.map(high).sort((a, b) => b - a);
  const count = (n: number) => ns.filter((v) => v === n).length;
  const ranks = [...new Set(ns)].sort((a, b) => count(b) - count(a) || b - a);
  const isFlush = five.every((c) => suit(c) === suit(five[0]!));
  const strHi = straightFive(ns);

  const packScore = (kind: number, kickers: number[]) => ({
    kind, kickers,
    label: labels[kind]!,
    bestFive: five,
    score: Array.from({ length: 5 }, (_, i) => kickers[i] ?? 0).reduce((a, n) => a * 15 + n, kind),
  });

  if (five.length===5 && isFlush && strHi) return packScore(8, [strHi]);
  const c0 = count(ranks[0]!);
  const c1 = count(ranks[1] ?? 0);
  if (c0 === 4) return packScore(7, [ranks[0]!, ranks[1]!]);
  if (c0 === 3 && c1 === 2) return packScore(6, [ranks[0]!, ranks[1]!]);
  if (five.length===5 && isFlush) return packScore(5, ns);
  if (strHi) return packScore(4, [strHi]);
  if (c0 === 3) return packScore(3, ranks);
  if (c0 === 2 && c1 === 2) return packScore(2, ranks);
  if (c0 === 2) return packScore(1, ranks);
  return packScore(0, ns);
}

/**
 * Evaluates 5..7 cards and returns `{ kind, label, score, bestFive }`,
 * where `bestFive` holds the exact 5 physical card IDs forming the winning hand!
 */
export function strength(cs: string[]) {
  if (cs.length <= 5) return scoreExactFive([...cs]);
  let best = scoreExactFive(cs.slice(0, 5));
  const n = cs.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const cand = scoreExactFive([cs[a]!, cs[b]!, cs[c]!, cs[d]!, cs[e]!]);
            if (cand.score > best.score) best = cand;
          }
        }
      }
    }
  }
  return best;
}

const face=(n:number)=>n===14?"A":n>10?"JQK"[n-11]:String(n);
export function describe(cards:string[]){
  const {kind,label,kickers}=strength(cards);
  const royal=kind===8&&kickers[0]===14;
  const place=royal?1:10-kind;
  const ranks=kickers.slice(0,kind===2||kind===6||cards.length===2&&!kind?2:1).map(face).join(" & ");
  const vi=royal?"Thùng phá sảnh lớn":label.vi+" "+ranks;
  const en=royal?"Royal flush":label.en+" "+ranks;
  return text(`${vi} · Hạng ${place}/10`,`${en} · Rank ${place}/10`);
}
