import { FiniteDeck } from "../../core/fair-rng";

// Store plain data in game state so a Durable Object can resume after hibernation.
export function deal(ids: string[], seed: string) {
  const deck = new FiniteDeck(ids.map((_, i) => "private-card-" + (i + 1)), seed);
  return Object.fromEntries(ids.map(id => [id, deck.draw()]));
}