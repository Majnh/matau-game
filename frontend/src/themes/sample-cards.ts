import type { BilingualText, GameFamily } from "../contracts";

export interface SampleCardSpec {
  id: string;
  cornerTag: string;
  footerTag: string;
  emoji: string;
  accentHex: string;
  title: BilingualText;
  subtitle: BilingualText;
  tooltip: BilingualText;
}

export const SAMPLE_CARDS_BY_SLUG: Record<string, readonly SampleCardSpec[]> = {
  "lat-mat": [
    {
      id: "duke",
      cornerTag: "THUẾ +3",
      footerTag: "CHẶN VIỆN TRỢ",
      emoji: "👑",
      accentHex: "#9333EA",
      title: { vi: "Công Tước", en: "Grand Duke" },
      subtitle: { vi: "Rút ngay 3 xu từ kho bạc", en: "Take 3 coins from treasury" },
      tooltip: { vi: "Không ai dám bắt bài? Bạn lấy 3 xu dù không cầm Công Tước!", en: "Unchallenged? Pocket 3 coins even while bluffing!" },
    },
    {
      id: "assassin",
      cornerTag: "ÁM SÁT -3",
      footerTag: "HẠ 1 VAI",
      emoji: "🗡️",
      accentHex: "#FF4747",
      title: { vi: "Sát Thủ Đêm", en: "Night Assassin" },
      subtitle: { vi: "Trả 3 xu buộc đối thủ lật 1 lá", en: "Pay 3 coins to eliminate 1 role" },
      tooltip: { vi: "Nếu đối thủ bắt bài sai lúc bạn cầm Sát Thủ thật -> họ mất luôn 2 lá!", en: "Wrong challenge against a real Assassin costs them BOTH cards!" },
    },
    {
      id: "contessa",
      cornerTag: "KHIÊN ĐỎ",
      footerTag: "CHẶN ÁM SÁT",
      emoji: "🛡️",
      accentHex: "#D97706",
      title: { vi: "Bá Tước Phu Nhân", en: "Contessa" },
      subtitle: { vi: "Vô hiệu hóa đòn Ám Sát", en: "Blocks any Assassination attempt" },
      tooltip: { vi: "Hô có Phu Nhân để thoát chết — đối thủ có dám bấm Bắt Bài?", en: "Claim Contessa to survive—dare them to challenge!" },
    },
    {
      id: "captain",
      cornerTag: "CƯỚP +2",
      footerTag: "ĐỐI ĐẦU",
      emoji: "⚓",
      accentHex: "#0284C7",
      title: { vi: "Thuyền Trưởng", en: "Sea Captain" },
      subtitle: { vi: "Đoạt 2 xu từ 1 người chơi", en: "Steal 2 coins from a rival" },
      tooltip: { vi: "Vừa làm giàu cho mình vừa kìm chân người sắp đủ 10 xu.", en: "Drain rivals right before their 10-coin coup." },
    },
  ],
  "xep-so": [
    {
      id: "n14",
      cornerTag: "#14",
      footerTag: "1 PHẠT",
      emoji: "🐂",
      accentHex: "#10B981",
      title: { vi: "Số 14 An Toàn", en: "Safe #14" },
      subtitle: { vi: "Trượt êm vào đuôi hàng #12", en: "Slides cleanly after #12" },
      tooltip: { vi: "Khoảng cách chỉ +2 nên rất khó bị đẩy xuống ô thứ 6.", en: "Tight +2 gap rarely gets pushed into slot #6." },
    },
    {
      id: "n55",
      cornerTag: "#55",
      footerTag: "7 PHẠT!",
      emoji: "🔥",
      accentHex: "#FF4747",
      title: { vi: "Số Kép 55", en: "Double #55" },
      subtitle: { vi: "Nặng 7 điểm phạt — né bằng mọi giá!", en: "Carries 7 penalty points!" },
      tooltip: { vi: "Đừng để bị ép ôm hàng đang chứa lá 55 đỏ rực này!", en: "Never place the 6th card on a row holding #55!" },
    },
    {
      id: "n30",
      cornerTag: "#30",
      footerTag: "3 PHẠT",
      emoji: "⚡",
      accentHex: "#FF9900",
      title: { vi: "Số Tròn 30", en: "Round #30" },
      subtitle: { vi: "Chốt nhịp giữa bàn", en: "Mid-table tempo anchor" },
      tooltip: { vi: "Các số tròn chục mang 3 sao phạt.", en: "Multiples of 10 carry 3 penalty stars." },
    },
    {
      id: "n03",
      cornerTag: "#03",
      footerTag: "1 PHẠT",
      emoji: "🧊",
      accentHex: "#00C2FF",
      title: { vi: "Số Nhỏ 03", en: "Low #03" },
      subtitle: { vi: "Nhỏ hơn cả 4 hàng -> Tự chọn hàng ăn", en: "Lower than all rows -> Pick lightest row" },
      tooltip: { vi: "Chủ động gom hàng chỉ có 1 phạt để reset bàn!", en: "Tactically eat a 1-point row to trap greedy rivals!" },
    },
  ],
  "ban-tiec-combo": [
    {
      id: "wasabi",
      cornerTag: "x3 ĐIỂM",
      footerTag: "GIA VỊ",
      emoji: "🌶️",
      accentHex: "#EA580C",
      title: { vi: "Sốt Cay Đặc Biệt", en: "Blaze Sauce" },
      subtitle: { vi: "Nhân x3 món nướng kế tiếp", en: "Triples your next Grill card" },
      tooltip: { vi: "Phải đặt Sốt Cay xuống bàn TRƯỚC khi lấy món nướng!", en: "Play Blaze Sauce BEFORE drafting your Grill dish!" },
    },
    {
      id: "wagyu",
      cornerTag: "3→9 Đ",
      footerTag: "MÓN CHÍNH",
      emoji: "🥩",
      accentHex: "#DC2626",
      title: { vi: "Bò Nướng Đèn Lồng", en: "Lantern Wagyu" },
      subtitle: { vi: "Gốc 3 điểm · Kèm Sốt = 9 điểm!", en: "Base 3 pts · 9 pts on Blaze Sauce!" },
      tooltip: { vi: "Cặp bài nổ điểm mạnh nhất thực đơn Quán Đêm.", en: "Highest single-pair burst in the Night Feast menu." },
    },
    {
      id: "dumpling",
      cornerTag: "1/3/6/10/15",
      footerTag: "GOM BỘ",
      emoji: "🥟",
      accentHex: "#F59E0B",
      title: { vi: "Há Cảo Hoàng Kim", en: "Gold Dumpling" },
      subtitle: { vi: "Càng gom nhiều điểm càng nhảy vọt", en: "Scales 1 / 3 / 6 / 10 / 15 pts" },
      tooltip: { vi: "Đủ 5 chiếc Há Cảo nổ ngay 15 điểm Polychrome!", en: "5 Dumplings detonate for a massive 15 points!" },
    },
    {
      id: "tea",
      cornerTag: "+6 CUỐI",
      footerTag: "TRÁNG MIỆNG",
      emoji: "🧋",
      accentHex: "#9333EA",
      title: { vi: "Trà Sữa Trân Châu", en: "Boba Dessert" },
      subtitle: { vi: "Giữ tới cuối ván: Nhiều nhất +6", en: "Kept all game: Most wins +6 pts" },
      tooltip: { vi: "Ai không có ly Tráng Miệng nào cuối bữa bị -6 điểm!", en: "Zero Desserts at match end suffers -6 pts!" },
    },
  ],
};

const FAMILY_FALLBACK_CARDS: Record<GameFamily, readonly SampleCardSpec[]> = {
  "bluff-hidden-role": SAMPLE_CARDS_BY_SLUG["lat-mat"]!,
  "simultaneous-card": SAMPLE_CARDS_BY_SLUG["xep-so"]!,
  "map-sabotage": [
    { id: "tunnel-cross", cornerTag: "4 NGẢ", footerTag: "ĐƯỜNG HẦM", emoji: "🛤️", accentHex: "#D97706",
      title: { vi: "Ngã Tư Mỏ Vàng", en: "4-Way Junction" }, subtitle: { vi: "Mở rộng hướng đào về 3 hang đích", en: "Connects tunnels in all 4 directions" },
      tooltip: { vi: "Ghép khớp cạnh đường hầm đang mở trên bản đồ.", en: "Must match open tunnel edges on the grid." } },
    { id: "rockfall", cornerTag: "SẬP HẦM!", footerTag: "PHÁ HOẠI", emoji: "🧨", accentHex: "#FF4747",
      title: { vi: "Thuốc Nổ Sập Đá", en: "Cave-In Charge" }, subtitle: { vi: "Phá hủy 1 ô đường hầm bất kỳ", en: "Destroys 1 placed tunnel tile" },
      tooltip: { vi: "Cắt đứt đường ngay sát kho báu hoặc mở lối bị chặn.", en: "Sever paths near gold or clear a dead-end trap." } },
    { id: "repair", cornerTag: "SỬA ĐỒ", footerTag: "HỖ TRỢ", emoji: "🛠️", accentHex: "#10B981",
      title: { vi: "Cuốc Chim Mới", en: "Forged Pickaxe" }, subtitle: { vi: "Gỡ thẻ Gãy Cuốc cho mình/đồng đội", en: "Repairs a broken pickaxe instantly" },
      tooltip: { vi: "Phối hợp đúng người tin cậy để kịp chạm mỏ vàng!", en: "Save trusted miners before the draw deck runs out!" } },
  ],
  "press-your-luck": [
    { id: "ruby-15", cornerTag: "+15 NGỌC", footerTag: "CHIA ĐỀU", emoji: "💎", accentHex: "#00C2FF",
      title: { vi: "Mạch Ngọc Lam", en: "Sapphire Vein" }, subtitle: { vi: "Chia đều cho đoàn còn trong hang", en: "Split evenly among active explorers" },
      tooltip: { vi: "4 người chia 15 = mỗi người 3, dư 3 viên nằm lại đường rút!", en: "15 / 4 = 3 each, leaving 3 loose gems on the exit path!" } },
    { id: "relic-gold", cornerTag: "+10 ĐƠN", footerTag: "CỔ VẬT", emoji: "🏺", accentHex: "#FFD600",
      title: { vi: "Tượng Thần Vàng", en: "Golden Idol" }, subtitle: { vi: "Chỉ ăn trọn khi rút về MỘT MÌNH!", en: "Claimed ONLY if you escape solo!" },
      tooltip: { vi: "Hai người cùng rút về một lượt? Tượng Vàng vẫn nằm im!", en: "If 2 players leave together, nobody gets the Idol!" } },
    { id: "viper-trap", cornerTag: "BẪY 1/2", footerTag: "HIỂM HỌA", emoji: "🐍", accentHex: "#FF4747",
      title: { vi: "Hang Rắn Độc", en: "Viper Pit" }, subtitle: { vi: "Lật trúng Rắn lần 2 = Sập đền!", en: "2nd Viper collapses the expedition!" },
      tooltip: { vi: "Bộ bài hữu hạn chỉ có 3 lá Rắn — đếm xác suất để chốt lời!", en: "Finite deck holds 3 Vipers—calculate odds before pushing!" } },
  ],
  "dice-engine-combo": [
    { id: "bakery", cornerTag: "XÚC XẮC 2–3", footerTag: "LƯỢT MÌNH", emoji: "🥐", accentHex: "#10B981",
      title: { vi: "Tiệm Bánh Phố Cổ", en: "Arcade Bakery" }, subtitle: { vi: "Đổ ra 2 hoặc 3 nhận ngay +2 xu", en: "Gain +2 coins on your 2–3 roll" },
      tooltip: { vi: "Gom 3 Tiệm Bánh = mỗi lần đổ trúng nổ liền +6 xu!", en: "Stack 3 Bakeries to burst +6 coins in a single roll!" } },
    { id: "cafe", cornerTag: "XÚC XẮC 3", footerTag: "THU PHÍ", emoji: "☕", accentHex: "#FF4747",
      title: { vi: "Quán Cà Phê Đỏ", en: "Neon Cafe" }, subtitle: { vi: "Đối thủ đổ ra 3 phải trả bạn 2 xu", en: "Roller pays you 2 coins on a 3" },
      tooltip: { vi: "Nổ xu ngay cả khi chưa tới lượt của bạn!", en: "Generates passive coins during opponents' turns!" } },
    { id: "radio-tower", cornerTag: "KỲ QUAN", footerTag: "ĐỔ LẠI", emoji: "🗼", accentHex: "#FFD600",
      title: { vi: "Tháp Phát Sóng", en: "Holo Tower" }, subtitle: { vi: "Được quyền đổ lại xúc xắc 1 lần/lượt", en: "Re-roll your dice once every turn" },
      tooltip: { vi: "Mở đủ 4 Kỳ Quan là thắng ván ngay lập tức!", en: "Unlock all 4 Golden Landmarks for instant victory!" } },
  ],
};

export function getSampleCards(slug: string, family: GameFamily): readonly SampleCardSpec[] {
  return SAMPLE_CARDS_BY_SLUG[slug] ?? FAMILY_FALLBACK_CARDS[family];
}
