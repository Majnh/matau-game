import type { Dish } from "../../../contracts/games";
import { FiniteDeck } from "../../../core/fair-rng";

export type Menu = "classic" | "spicy" | "banquet";
export const menus: Record<Menu, Record<Dish, number>> = {
  classic: { wasabi: 4, wagyu: 6, dumpling: 6, dessert: 4, tea: 4, chili: 0, hotpot: 0 },
  spicy:   { wasabi: 4, wagyu: 6, dumpling: 4, dessert: 3, tea: 4, chili: 3, hotpot: 0 },
  banquet: { wasabi: 3, wagyu: 5, dumpling: 5, dessert: 3, tea: 4, chili: 0, hotpot: 4 }
};
export type Card = { id: string; dish: Dish };
export function createDeck(n: number, seed: string, menu: Menu) {
  const dishes = (Object.keys(menus[menu]) as Dish[]).flatMap(dish =>
    Array.from({ length: n * menus[menu][dish] }, () => dish));
  return new FiniteDeck(dishes.map((dish,i) => ({ id: "dish-" + String(i).padStart(3,"0"), dish })), seed, "feast");
}

export function drawHand(deck: FiniteDeck<Card>) {
  return Array.from({ length: 8 }, () => deck.draw());
}