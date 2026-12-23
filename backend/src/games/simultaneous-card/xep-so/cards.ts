import { FiniteDeck } from "../../../core/fair-rng";

export const value = (card: string) => Number(card.slice(-3));
export const sizeFor = (n: number, classic: boolean) => classic ? 104 : 10 * n + 4;
export function deal(seed: string, round: number, size: number, n: number) {
  const cards = Array.from({ length: size }, (_, i) => "x" + round + ":" + String(i + 1).padStart(3, "0"));
  const deck = new FiniteDeck(cards, seed, "rows/" + round);
  const rows = Array.from({ length: 4 }, () => [deck.draw()]);
  const hands = Array.from({ length: n }, () => Array.from({ length: 10 }, () => deck.draw()));
  return { rows, hands, reserve: deck.snapshot().pile };
}
export function penalty(card: string) {
  const n = value(card);
  return n === 55 ? 7 : n % 11 === 0 ? 5 : n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : 1;
}
export const cost = (row: string[]) => row.reduce((sum, card) => sum + penalty(card), 0);
export function destination(rows: string[][], card: string) {
  let closest = 0, index = -1;
  rows.forEach((row, i) => {
    const end = value(row.at(-1)!);
    if (end < value(card) && end > closest) { closest = end; index = i; }
  });
  return index;
}