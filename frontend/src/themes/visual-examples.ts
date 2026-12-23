import type { BilingualText, GameFamily } from "../contracts";

export interface TenSecondVisualExample {
  caption: BilingualText;
  stepLeft: { badge: BilingualText; cardTitle: BilingualText; emoji: string; accentHex: string };
  arrowLabel: BilingualText;
  stepRight: { badge: BilingualText; cardTitle: BilingualText; emoji: string; accentHex: string };
  outcome: BilingualText;
}

export function getVisualExample(slug: string, family: GameFamily): TenSecondVisualExample {
  if (slug === "xep-so") {
    return {
      caption: { vi: "Ví dụ 10 giây: Vì sao ô thứ 6 bị phạt?", en: "10-Second Example: Why Slot #6 Hurts" },
      stepLeft: { badge: { vi: "Hàng hiện có 5 lá", en: "Row at 5/5 cards" }, cardTitle: { vi: "[12] [19] [24] [31] [40]", en: "[12] [19] [24] [31] [40]" }, emoji: "⚠️", accentHex: "#FF9900" },
      arrowLabel: { vi: "Bạn lật lá #42", en: "You reveal #42" },
      stepRight: { badge: { vi: "Chạm ô thứ 6!", en: "Hits 6th Slot!" }, cardTitle: { vi: "Ôm 5 lá cũ (-8 phạt)", en: "Eat 5 cards (-8 pts)" }, emoji: "💥", accentHex: "#FF4747" },
      outcome: { vi: "Lá #42 trở thành lá đầu tiên mới của hàng đó.", en: "Your #42 becomes the clean new 1st card of that row." },
    };
  }
  if (slug === "ban-tiec-combo") {
    return {
      caption: { vi: "Ví dụ 10 giây: Ghép Gia Vị nổ x3 điểm", en: "10-Second Example: Spice x3 Combo" },
      stepLeft: { badge: { vi: "Lượt 1: Đặt Sốt", en: "Turn 1: Lay Sauce" }, cardTitle: { vi: "Sốt Cay x3", en: "Blaze Sauce x3" }, emoji: "🌶️", accentHex: "#EA580C" },
      arrowLabel: { vi: "Lượt sau chuyền tới", en: "Next passed hand" },
      stepRight: { badge: { vi: "Úp Bò Nướng lên!", en: "Stack Wagyu on top!" }, cardTitle: { vi: "3 × 3 = +9 ĐIỂM!", en: "3 × 3 = +9 POINTS!" }, emoji: "🥩", accentHex: "#FFD600" },
      outcome: { vi: "Thứ tự rất quan trọng: Đặt Sốt trước, Món Nướng sau!", en: "Order matters: Blaze Sauce must be on table first!" },
    };
  }
  if (family === "map-sabotage") {
    return {
      caption: { vi: "Ví dụ 10 giây: Phá cuốc & Cứu đồng đội", en: "10-Second Example: Sabotage & Repair" },
      stepLeft: { badge: { vi: "Bị quăng Gãy Cuốc", en: "Hit by Broken Pick" }, cardTitle: { vi: "Khóa đặt Đường Hầm", en: "Cannot lay Tunnels" }, emoji: "🚫", accentHex: "#FF4747" },
      arrowLabel: { vi: "Chơi lá Sửa Đồ", en: "Play Repair Card" },
      stepRight: { badge: { vi: "Mở khóa ngay!", en: "Back in action!" }, cardTitle: { vi: "Đào thẳng vào Kho Báu", en: "Dig into Gold Goal" }, emoji: "⛏️", accentHex: "#10B981" },
      outcome: { vi: "Quan sát ai hay chặn đường cụt để vạch mặt Kẻ Phá Hoại!", en: "Watch who places dead-ends to spot the hidden Saboteur!" },
    };
  }
  if (family === "press-your-luck") {
    return {
      caption: { vi: "Ví dụ 10 giây: Chốt lời hay Sập hầm?", en: "10-Second Example: Bank Loot vs Collapse" },
      stepLeft: { badge: { vi: "Đoàn đã gặp 1 Rắn", en: "1 Viper already out" }, cardTitle: { vi: "Bạn chọn RÚT VỀ", en: "You vote ESCAPE" }, emoji: "⛺", accentHex: "#10B981" },
      arrowLabel: { vi: "Hang sau ra Rắn #2!", en: "2nd Viper flipped!" },
      stepRight: { badge: { vi: "Đền sập!", en: "Temple Collapses!" }, cardTitle: { vi: "Bạn giữ trọn 14 Ngọc!", en: "You keep 14 Gems safe!" }, emoji: "💎", accentHex: "#00C2FF" },
      outcome: { vi: "Những người tham đi tiếp trong hang rớt sạch ngọc lượt đó!", en: "Everyone still inside drops all unbanked gems that round!" },
    };
  }
  if (family === "dice-engine-combo") {
    return {
      caption: { vi: "Ví dụ 10 giây: Nổ xu ngay cả lượt người khác", en: "10-Second Example: Passive Coin Chain" },
      stepLeft: { badge: { vi: "Đối thủ đổ ra 3", en: "Rival rolls a 3" }, cardTitle: { vi: "Bạn có Quán Cà Phê [3]", en: "You own Neon Cafe [3]" }, emoji: "🎲", accentHex: "#9333EA" },
      arrowLabel: { vi: "Kích hoạt dây chuyền", en: "Auto-triggers!" },
      stepRight: { badge: { vi: "Thu phí tức thì!", en: "Instant Tax!" }, cardTitle: { vi: "+2 Xu chảy về ghế bạn", en: "+2 Coins fly to you" }, emoji: "🪙", accentHex: "#FFD600" },
      outcome: { vi: "Không bao giờ ngồi không — mỗi cú đổ xúc xắc cả bàn đều hóng!", en: "Every player's dice roll can trigger payouts for your city!" },
    };
  }
  return {
    caption: { vi: "Ví dụ 10 giây: Tung hỏa mù & Bắt Bài Lật Mặt!", en: "10-Second Example: Bluff & Challenge!" },
    stepLeft: { badge: { vi: "Cầm 2 lá Thuyền Trưởng", en: "Holds no Duke" }, cardTitle: { vi: "Hô: 'Tôi là Công Tước (+3 xu)'", en: "Claims: 'Duke (+3 coins)'" }, emoji: "🎭", accentHex: "#9333EA" },
    arrowLabel: { vi: "Đối thủ bấm BẮT BÀI!", en: "Rival hits CHALLENGE!" },
    stepRight: { badge: { vi: "Lộ nói dối!", en: "Caught Bluffing!" }, cardTitle: { vi: "Mất ngay 1 lá mạng", en: "Loses 1 Role Card" }, emoji: "⚡", accentHex: "#FF4747" },
    outcome: { vi: "Ngược lại nếu họ CẦM THẬT Công Tước -> Người bắt nhầm mất 1 mạng!", en: "If they REALLY held the Duke -> The wrong challenger loses 1 card!" },
  };
}
