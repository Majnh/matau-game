import { expect, it } from "vitest";
import { FiniteDeck, MatchIsolation, sha256, shuffle } from "./fair-rng";

it("conserves all 52 cards across 10,000 independent shuffles and reproduces each deal", () => {
  const cards = Array.from({ length: 52 }, (_, i) => i);
  const counts = cards.map(() => 0);
  const ids = new Set<string>(), seeds = new Set<string>();
  let errors = 0;
  for (let n = 0; n < 10000; n++) {
    const match = MatchIsolation.create();
    ids.add(match.matchId);
    seeds.add(match.seed);
    const order = shuffle(cards, match.seed);
    const replay = shuffle(cards, MatchIsolation.reveal(match));
    if (match.seed.length !== 64 || sha256(match.seed) !== match.publicSeedHash ||
        new Set(order).size !== cards.length || order.some((id, i) => id !== replay[i] || !cards.includes(id))) errors++;
    counts[order[0]!]!++;
  }
  expect(errors).toBe(0);
  expect(ids.size).toBe(10000);
  expect(seeds.size).toBe(10000);
  // A broad regression guard against fixed positions, not a statistical proof.
  expect(counts.every(count => count > 80 && count < 310)).toBe(true);
}, 15000);

it("uses physical multiplicities and recycles only explicitly returned or discarded cards", () => {
  const deck = new FiniteDeck(["a","a","b"]);
  const first = deck.draw();
  deck.discard(first);
  expect(() => deck.returnCard(first)).toThrow();
  const second = deck.draw(), third = deck.draw();
  expect([first, second, third].sort()).toEqual(["a","a","b"]);
  deck.shuffle();
  expect(deck.remaining).toBe(0);
  expect(() => deck.draw()).toThrow();
  deck.returnCard(second);
  expect(deck.draw()).toBe(second);
  deck.reshuffleDiscards();
  expect(deck.discarded).toBe(0);
  expect(deck.draw()).toBe(first);
  expect(() => deck.discard("fake")).toThrow();
});

it("resumes a partially drawn deck and its next shuffle after durable storage", () => {
  const deck = new FiniteDeck([1,2,3,4,5]);
  deck.discard(deck.draw());
  const held = deck.draw();
  const restored = FiniteDeck.restore(structuredClone(deck.snapshot()));
  for (const d of [deck, restored]) {
    d.returnCard(held);
    d.reshuffleDiscards();
  }
  expect(restored.remaining).toBe(5);
  expect(restored.snapshot()).toEqual(deck.snapshot());
});

it("rejects a seed that differs from the commitment", () => {
  expect(() => MatchIsolation.reveal({ ...MatchIsolation.create(), seed: "altered" })).toThrow();
});