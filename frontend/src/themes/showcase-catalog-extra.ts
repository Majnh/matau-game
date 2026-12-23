import type { GameManifest, PlayerCountRecommendation } from "../contracts";

export function buildRecs(
  minP: number,
  maxP: number,
  maker: (count: number) => { settings: Record<string, boolean | number | string>; vi: string; en: string }
): PlayerCountRecommendation[] {
  const list: PlayerCountRecommendation[] = [];
  for (let count = minP; count <= maxP; count++) {
    const res = maker(count);
    list.push({
      playerCount: count,
      recommendedSettings: res.settings,
      badge: {
        vi: `Chuẩn khuyên dùng cho ${count} người`,
        en: `Recommended preset for ${count} players`,
      },
      summary: { vi: res.vi, en: res.en },
    });
  }
  return list;
}

export const EXTRA_SHOWCASE_GAMES: readonly GameManifest[] = [
  {
    slug: "dao-vang",
    family: "map-sabotage",
    title: { vi: "Đào Vàng Phá Hoại", en: "Tunnel Saboteur" },
    tagline: { vi: "Ai là Thợ Mỏ thật, ai là Kẻ Phá Hoại làm sập đường hầm?", en: "Who digs toward gold and who secretly dynamites the tunnel?" },
    quickRules: [
      { vi: "Đặt thẻ Đường Hầm nối từ Cửa Mỏ tới 3 hang Kho Báu ẩn.", en: "Lay Tunnel cards linking the Entrance to 3 hidden Goal chambers." },
      { vi: "Gãy cuốc? Không được đào cho tới khi có thẻ Sửa Đồ!", en: "Broken pickaxe? You cannot dig tunnels until repaired!" },
      { vi: "Kẻ Phá Hoại thắng trọn vàng nếu bộ bài cạn trước khi tới đích.", en: "Saboteurs steal the gold if the deck runs dry before reaching treasure." },
    ],
    minPlayers: 3,
    maxPlayers: 8,
    estimatedMinutes: [12, 20],
    difficulty: 2,
    theme: {
      id: "dao-vang-mine",
      tablePrimaryHex: "#292524",
      tableSecondaryHex: "#431407",
      accentGlowHex: "#D97706",
      cardBackAccentHex: "#FACC15",
      ambientParticle: "gold-dust",
      surfaceStyle: "stone-mine",
    },
    settingsSchema: [
      {
        key: "saboteurRatio",
        type: "select",
        defaultValue: "balanced",
        options: [
          { value: "balanced", label: { vi: "Cân bằng chuẩn", en: "Standard Balance" } },
          { value: "paranoia", label: { vi: "Nghi kỵ cao (+1 thẻ ẩn)", en: "High Paranoia (+1 hidden role)" } },
        ],
        label: { vi: "Mật độ Kẻ Phá Hoại", en: "Saboteur Density" },
        description: { vi: "Dư 1 lá vai úp để không ai đoán chắc chắn 100%", en: "1 extra face-down role keeps everyone guessing" },
      },
      {
        key: "turnSeconds",
        type: "number",
        min: 20,
        max: 45,
        step: 5,
        defaultValue: 25,
        label: { vi: "Thời gian lượt (giây)", en: "Turn timer (seconds)" },
        description: { vi: "Thời gian đặt đường hầm hoặc quăng thẻ phá cụ", en: "Seconds to lay a tunnel or play a tool card" },
      },
    ],
    recommendationsByPlayerCount: buildRecs(3, 8, (n) => ({
      settings: { saboteurRatio: n >= 5 ? "paranoia" : "balanced", turnSeconds: 25 },
      vi: `${n >= 5 ? "Chế độ Nghi Kỵ" : "Tỷ lệ vai chuẩn"} · 25s/lượt cho ${n} thợ mỏ`,
      en: `${n >= 5 ? "High Paranoia pool" : "Standard role split"} · 25s turns for ${n}P`,
    })),
  },
  {
    slug: "kho-bau-den-co",
    family: "press-your-luck",
    title: { vi: "Kho Báu Đền Cổ", en: "Relic Rush" },
    tagline: { vi: "Mỗi bước mở 1 hang: gom ngọc đi tiếp hay ôm túi chạy thoát?", en: "Flip 1 chamber deeper: grab rubies or camp out before collapse?" },
    quickRules: [
      { vi: "Mỗi bước cả đoàn cùng chọn: ĐI TIẾP hoặc RÚT VỀ TRẠI.", en: "Every step, secretly vote: VENTURE DEEPER or RETURN TO CAMP." },
      { vi: "Ngọc mở ra chia đều; phần lẻ nằm lại trên đường cho người rút về!", en: "Gems split evenly; leftover gems stay on the trail for solo escapers!" },
      { vi: "Trúng 2 Bẫy trùng loại = sập hầm, ai còn trong hang mất sạch vòng đó!", en: "2 matching Hazards collapse the temple—greedy explorers lose unbanked loot!" },
    ],
    minPlayers: 3,
    maxPlayers: 8,
    estimatedMinutes: [8, 14],
    difficulty: 1,
    theme: {
      id: "kho-bau-arcane",
      tablePrimaryHex: "#1E1B4B",
      tableSecondaryHex: "#0F766E",
      accentGlowHex: "#00C2FF",
      cardBackAccentHex: "#FFD600",
      ambientParticle: "gold-dust",
      surfaceStyle: "arcane-felt",
    },
    settingsSchema: [
      {
        key: "expeditions",
        type: "number",
        min: 3,
        max: 5,
        step: 1,
        defaultValue: 5,
        label: { vi: "Số đợt thám hiểm", en: "Temple Expeditions" },
        description: { vi: "Tổng số tầng đền cổ mở trong 1 ván", en: "Total temple depths explored per match" },
      },
      {
        key: "cursedRelics",
        type: "boolean",
        defaultValue: true,
        label: { vi: "Cổ vật Hoàng Kim (Chỉ 1 người rút mới ăn)", en: "Golden Relics (Solo escape bonus)" },
        description: { vi: "Tạo pha đấu trí lừa nhau rút về cực gắt", en: "Only claimed if you escape alone on that turn" },
      },
    ],
    recommendationsByPlayerCount: buildRecs(3, 8, (n) => ({
      settings: { expeditions: n >= 7 ? 4 : 5, cursedRelics: true },
      vi: `${n >= 7 ? 4 : 5} tầng đền + Cổ vật Hoàng Kim cho ${n} nhà thám hiểm`,
      en: `${n >= 7 ? 4 : 5} depths + Golden Relics tuned for ${n} explorers`,
    })),
  },
  {
    slug: "thi-tran-xuc-xac",
    family: "dice-engine-combo",
    title: { vi: "Thị Trấn Xúc Xắc", en: "Dice Metropolis" },
    tagline: { vi: "Ai đổ trúng số công trình của bạn cũng phải nổ xu khắp bàn!", en: "Earn coins on ANY player's dice roll when your buildings trigger!" },
    quickRules: [
      { vi: "Đổ 1 hoặc 2 xúc xắc — kích hoạt công trình khớp số trên toàn bàn.", en: "Roll 1 or 2 dice—matching landmarks activate across the table." },
      { vi: "Thẻ Xanh nổ xu mọi lượt; Thẻ Đỏ thu phí từ người vừa đổ xúc xắc!", en: "Blue cards pay on anyone's roll; Red cafes tax the active roller!" },
      { vi: "Ai hoàn tất 4 Kỳ Quan Hoàng Kim đầu tiên giành chiến thắng!", en: "First architect to unlock all 4 Golden Landmarks wins!" },
    ],
    minPlayers: 3,
    maxPlayers: 6,
    estimatedMinutes: [12, 20],
    difficulty: 2,
    theme: {
      id: "xuc-xac-neon",
      tablePrimaryHex: "#172554",
      tableSecondaryHex: "#7E22CE",
      accentGlowHex: "#00C2FF",
      cardBackAccentHex: "#A855F7",
      ambientParticle: "neon-orbs",
      surfaceStyle: "cyber-vortex",
    },
    settingsSchema: [
      {
        key: "landmarksToWin",
        type: "number",
        min: 3,
        max: 4,
        step: 1,
        defaultValue: 4,
        label: { vi: "Số Kỳ Quan để thắng", en: "Landmarks to win" },
        description: { vi: "Giảm còn 3 Kỳ Quan nếu muốn ván siêu tốc 8 phút", en: "Set to 3 for an 8-minute turbo match" },
      },
      {
        key: "marketSupplyMode",
        type: "select",
        defaultValue: "dynamic5",
        options: [
          { value: "dynamic5", label: { vi: "Chợ 5 ô xoay vòng (Cân bằng)", en: "Dynamic 5-Slot Market" } },
          { value: "full", label: { vi: "Mở toàn bộ công trình", en: "Open All Stacks" } },
        ],
        label: { vi: "Chế độ Chợ Công Trình", en: "Market Supply Layout" },
        description: { vi: "Chợ xoay vòng tạo biến số mới mỗi ván", en: "Dynamic market keeps every session fresh" },
      },
    ],
    recommendationsByPlayerCount: buildRecs(3, 6, (n) => ({
      settings: { landmarksToWin: n >= 5 ? 3 : 4, marketSupplyMode: "dynamic5" },
      vi: `${n >= 5 ? "3 Kỳ Quan (Nhịp gọn)" : "4 Kỳ Quan chuẩn"} · Chợ 5 ô cho ${n} người`,
      en: `${n >= 5 ? "3 Landmarks (Brisk pace)" : "4 Standard Landmarks"} · Dynamic market for ${n}P`,
    })),
  },
];
