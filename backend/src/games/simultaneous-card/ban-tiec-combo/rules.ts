import type { MatchResult } from "../../../contracts";
import type { Dish, FeastAction } from "../../../contracts/games";
import { matchSettings, text, type Setup } from "../../../contracts/game-config";
import { FiniteDeck } from "../../../core/fair-rng";
import { createDeck, drawHand, type Menu } from "./cards";
import { manifest } from "./config";

export function setupMatch(input: Setup) {
  const menu = matchSettings(manifest, input).menuPreset as Menu;
  const deck = createDeck(input.players.length, input.seed, menu);
  const players = input.players.map(({ playerId: id, displayName }) => ({
    id, displayName, hand: drawHand(deck), selected: null as string | null, plate: [] as Dish[],
    served: [] as string[], sauces: 0, tea: 0, points: { grill: 0, dumplings: 0, dessert: 0, chili: 0, hotpot: 0 }
  }));
  return { players, menu, deck: deck.snapshot(), course: 1, turn: 1, done: false };
}
export type State = ReturnType<typeof setupMatch>;
type Guest = State["players"][number];
export const isMatchOver = (s: State) => s.done;
export const getPendingActorIds = (s: State) => s.done ? [] : s.players.filter(p => !p.selected).map(p => p.id);
export const total = (p: Guest) => Object.values(p.points).reduce((a,b) => a+b, 0);
export const count = (plate: Dish[], dish: Dish) => plate.filter(d => d === dish).length;

export function dessertBonus(p: Guest, guests: Guest[]) {
  if (!p.tea) return -6;
  return guests.every(g => g.tea <= p.tea) ? 6 : 0;
}

function serve(s: State) {
  const guests = s.players;
  const dishes = guests.map(p => {
    const [card] = p.hand.splice(p.hand.findIndex(c => c.id === p.selected), 1);
    p.served.push(card!.id);
    p.selected = null;
    return card!.dish;
  });
  guests.forEach((p,i) => {
    const dish = dishes[i]!;
    const next = guests[(i+1) % guests.length]!;
    const beside = dishes[(i+1) % guests.length]!;
    const before = dishes[(i+guests.length-1) % guests.length]!;
    p.plate.push(dish);
    switch (dish) {
      case "wasabi": p.sauces++; break;
      case "wagyu":
        p.points.grill += p.sauces ? 9 : 3;
        if (p.sauces) p.sauces--;
        break;
      case "dumpling": p.points.dumplings += Math.min(5, count(p.plate, dish)); break;
      case "tea": p.tea++; break;
      case "dessert": p.points.dessert += count(p.plate, dish) % 2 ? 1 : 5; break;
      case "chili":
        p.points.chili++;
        if (beside === "wagyu" || beside === "dumpling") {
          next.points.chili -= 2;
          p.points.chili += 2;
        }
        break;
      case "hotpot":
        p.points.hotpot += 2 + (before === "hotpot" ? 2 : 0) + (beside === "hotpot" ? 2 : 0);
    }
  });
  s.turn++;
  if (guests[0]!.hand.length) {
    const hands = guests.map(p => p.hand);
    guests.forEach((p,i) => { p.hand = hands[(i + guests.length - 1) % guests.length]!; });
  } else if (s.course < 3) {
    const deck = FiniteDeck.restore(s.deck);
    s.course++;
    for (const p of guests) {
      p.plate = [];
      p.sauces = 0;
      p.hand = drawHand(deck);
    }
    s.deck = deck.snapshot();
  } else s.done = true;
}

export function applyAction(s: State, id: string, a: FeastAction) {
  const me = s.players.find(p => p.id === id);
  if (!me || s.done || me.selected || a?.type !== "pick" || a.turn !== s.turn ||
    !me.hand.some(c => c.id === a.card)) throw Error("Invalid dish");
  me.selected = a.card;
  if (s.players.every(p => p.selected)) serve(s);
  return s;
}

export function checkInvariant(s: State) {
  const dealt = s.players.flatMap(p => p.served.concat(p.hand.map(c => c.id)));
  const held = new Set(s.deck.held.map(c => c.id));
  const size = s.players.length * 24;
  if (held.size !== dealt.length || dealt.some(id => !held.has(id)) ||
      dealt.length + s.deck.pile.length !== size ||
      new Set([...dealt, ...s.deck.pile.map(c => c.id)]).size !== size) return "Missing or duplicate dish";
  if (s.players.some(p => p.hand.length !== s.players[0]!.hand.length || p.served.length !== s.turn-1))
    return "Pass mismatch";
  return null;
}

const labels = {
  grill: text("Bò và sốt", "Beef and sauce"), dumplings: text("Há cảo", "Dumplings"),
  dessert: text("Bánh đôi", "Cake pairs"), chili: text("Ớt và điểm cướp", "Chili transfers"),
  hotpot: text("Lẩu chung", "Shared hotpot")
};
export function settleMatch(s: State): MatchResult {
  if (!s.done) throw Error("Unfinished feast");
  const score = (p: Guest) => total(p) + dessertBonus(p,s.players);
  return { mode: "HIGHEST_COMBO", headline: text("Vua thực thần", "Gourmet crown"),
    subheadline: text("Tổng ba mâm và thưởng trà sữa.", "Three courses with the final tea bonus."),
    entries: s.players.map(p => {
      const points = score(p), rank = 1 + s.players.filter(x => score(x) > points).length;
      const bonus = dessertBonus(p,s.players);
      return { playerId: p.id, displayName: p.displayName, rank, isWinner: rank === 1,
        totalMatchPoints: points, sessionScoreDelta: s.players.length - rank + 1,
        fateSummary: text("Hạng " + rank + " với " + total(p) + " điểm món và " + p.tea + " ly trà sữa.",
          "Rank " + rank + " with " + total(p) + " dish points and " + p.tea + " teas."),
        pointBreakdown: [...(Object.keys(labels) as (keyof typeof labels)[]).map(key =>
          ({ label: labels[key], points: p.points[key] })), { label: text("Trà sữa", "Boba tea"), points: bonus }],
        awardBadge: rank === 1 ? text("Vua thực thần", "Gourmet crown") : undefined };
    }) };
}