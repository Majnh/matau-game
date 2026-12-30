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
  {
    slug: "vampire-survivors",
    title: "Vampire Survivors",
    description: {
      vi: "Sinh tồn 30 phút trước biển quái Gothic, nâng 20 PowerUps & tiến hóa vũ khí càn quét 60 FPS.",
      en: "Survive 30 minutes of gothic hordes, upgrade 20 PowerUps & evolve weapons at 60 FPS.",
    },
    genre: { vi: "Hành động Roguelite", en: "Action Roguelite" },
    modes: ["solo", "coop"],
    duration: { vi: "15–30 phút/ván", en: "15–30 min/run" },
    longDescription: {
      vi: "Phiên bản chuẩn gameplay gốc với 23 tướng kinh điển, 7 màn chơi, 22 thẻ Arcana, Shop 20 PowerUps hoàn vàng 100%, 18 công thức tiến hóa & hợp nhất, Rương Boss 1/3/5 món và lưu tiến độ đa thiết bị. Hỗ trợ Co-op trực tuyến cho 2–4 người.",
      en: "Authentic survival gameplay featuring 23 classic characters, 7 stages, 22 Arcanas, 20-item PowerUp shop with 100% refund, 18 weapon evolutions & unions, 1/3/5-item Boss Chests, and cloud-synced progress. Play online co-op with 2–4 players.",
    },
    previews: [
      { label: { vi: "Chiến đấu 60 FPS", en: "60 FPS Horde Combat" }, image: "/games/vampire-survivors/preview_1_combat.jpg" },
      { label: { vi: "Tiến hóa vũ khí", en: "Weapon Evolutions" }, image: "/games/vampire-survivors/preview_2_evolutions.jpg" },
      { label: { vi: "Chế độ Co-op 2–4P", en: "2–4P Online Co-op" }, image: "/games/vampire-survivors/preview_3_coop.jpg" },
    ],
    keywords: "vampire survivors gothic roguelite horde bullet heaven coop",
    App: lazy(() => import("./vampire-survivors/VampireSurvivorsApp")),
  },
];

export function premiumLink(slug: string) {
  if (slug === "balatro") return "/balatro";
  if (slug === "vampire-survivors") return "/vampire-survivors";
  return "/solo?game=" + encodeURIComponent(slug);
}
