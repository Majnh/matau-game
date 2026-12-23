import type { RoyalRole } from "../../../contracts/games";
import { FiniteDeck } from "../../../core/fair-rng";
import { text } from "../../../contracts/game-config";

export const names = {
  duke: text("Công Tước","Duke"), assassin: text("Sát Thủ Đêm","Night Assassin"),
  captain: text("Thuyền Trưởng","Captain"), contessa: text("Bá Tước Phu Nhân","Countess"),
  envoy: text("Sứ Giả","Envoy"), inquisitor: text("Phán Quan","Inquisitor")
};
export type Card = { id: string; role: RoyalRole };
export function royalDeck(seed: string, n: number, expanded: boolean) {
  const roles = (Object.keys(names) as RoyalRole[]).filter(r => expanded || r !== "inquisitor");
  const copies = Math.ceil((2*n + 4) / roles.length);
  const cards = roles.flatMap(role => Array.from({ length: copies }, (_,i) => ({ id: "seal/" + role + "/" + i, role })));
  return { roles, copies, deck: new FiniteDeck(cards, seed, "court") };
}
export function replaceCard(snapshot: ReturnType<FiniteDeck<Card>["snapshot"]>, hand: Card[], index: number) {
  const deck = FiniteDeck.restore(snapshot);
  // Match by physical ID even if storage reconstructed the hand as separate objects.
  const previous = snapshot.held.find(c => c.id === hand[index]!.id)!;
  hand[index] = deck.draw();
  deck.returnCard(previous);
  deck.shuffle();
  return deck.snapshot();
}