import { lazy, type ComponentType } from "react";
import type { SoloSession } from "./api/soloClient";

export interface PremiumGame {
  slug: string;
  title: string;
  description: Record<"vi" | "en", string>;
  genre: Record<"vi" | "en", string>;
  keywords: string;
  App: ComponentType<{ session: SoloSession }>;
}

// New entries launch at /solo?game=<slug> behind the shared session check.
export const premiumGames: PremiumGame[] = [
  {
    slug: "balatro",
    title: "Balatro",
    description: {
      vi: "Ghép bài poker, chọn Joker và nhân điểm để vượt từng vòng.",
      en: "Build poker hands and combine Jokers to beat each round’s score.",
    },
    genre: { vi: "Thẻ bài", en: "Card games" },
    keywords: "joker poker roguelike",
    App: lazy(() => import("./SoloVaultApp")),
  },
];

export function premiumLink(slug: string) {
  return slug === "balatro" ? "/balatro" : "/solo?game=" + encodeURIComponent(slug);
}
