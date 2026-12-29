import { lazy, type ComponentType } from "react";
import type { SoloSession } from "./api/soloClient";

type Localized = Record<"vi" | "en", string>;

export interface PremiumPreview {
  label: Localized;
  image: string;
  illustration?: "jokers" | "decks";
}

export interface PremiumGame {
  slug: string;
  title: string;
  description: Localized;
  genre: Localized;
  modes: ("solo" | "coop")[];
  duration: Localized;
  longDescription: Localized;
  previews: [PremiumPreview, ...PremiumPreview[]];
  keywords: string;
  App: ComponentType<{ session: SoloSession }>;
}

// New entries launch at /solo?game=<slug> behind the shared session check.
export const premiumGames: PremiumGame[] = [
  {
    slug: "balatro",
    title: "Balatro",
    description: {
      vi: "Ghép tay bài Poker, phối hợp 150 lá Joker chuẩn gốc & xé gói Tarot/Spectral nổ điểm.",
      en: "Build Poker hands, combine 150 Jokers, and open Tarot/Spectral packs for huge combos.",
    },
    genre: { vi: "Thẻ bài Roguelike", en: "Roguelike Deckbuilder" },
    modes: ["solo"],
    duration: { vi: "20–40 phút/ván", en: "20–40 min/run" },
    longDescription: {
      vi: "Phiên bản chuẩn gameplay gốc với 150 Joker, 15 bộ bài Deck, 8 bậc Stake, mở gói Tarot/Planet/Spectral và bảng tính điểm 5 pha. Tiến độ và mở khóa tự động đồng bộ tài khoản.",
      en: "Authentic roguelike poker gameplay featuring 150 Jokers, 15 Decks, 8 Stakes, Tarot/Planet/Spectral packs, and multi-phase scoring with cloud-synced progress.",
    },
    previews: [
      { label: { vi: "Ảnh bìa Balatro", en: "Balatro cover" }, image: "/games/balatro/sprites/Balatro-logo.png" },
      { label: { vi: "Các lá Joker", en: "Joker cards" }, image: "/games/balatro/sprites/Jokers.png", illustration: "jokers" },
      { label: { vi: "Các bộ bài", en: "Deck backs" }, image: "/games/balatro/sprites/Enhancers.png", illustration: "decks" },
    ],
    keywords: "joker poker roguelike deckbuilder",
    App: lazy(() => import("./SoloVaultApp")),
  },
];

export function premiumLink(slug: string) {
  return slug === "balatro" ? "/balatro" : "/solo?game=" + encodeURIComponent(slug);
}
