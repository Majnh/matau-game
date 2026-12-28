import type { RoyalRole } from "../../../contracts/games";
import type { LocaleCode } from "../../../contracts";
import { bi } from "../../kit";

export const ALL_ROYAL_ROLES: readonly RoyalRole[] = [
  "duke",
  "captain",
  "assassin",
  "contessa",
  "envoy",
  "inquisitor",
];

export const ROLE_META: Record<
  RoyalRole,
  {
    emoji: string;
    name: Record<LocaleCode, string>;
    fullName: Record<LocaleCode, string>;
    tag: string;
    actionTag: Record<LocaleCode, string>;
    ink: string;
    hint: Record<LocaleCode, string>;
    needsTarget: boolean;
  }
> = {
  duke: {
    emoji: "👑",
    name: bi("Công Tước", "Duke"),
    fullName: bi("Công Tước (Duke)", "Duke"),
    tag: "+3",
    actionTag: bi("+3◉", "+3◉"),
    ink: "#a43355",
    hint: bi("Lấy +3 xu từ kho bạc", "Take +3 coins from treasury"),
    needsTarget: false,
  },
  captain: {
    emoji: "⚓",
    name: bi("Thuyền Trưởng", "Captain"),
    fullName: bi("Thuyền Trưởng (Captain)", "Captain"),
    tag: "+2",
    actionTag: bi("Cướp 2◉", "Steal 2◉"),
    ink: "#126499",
    hint: bi("Cướp tối đa 2 xu từ 1 đối thủ", "Steal up to 2 coins from 1 rival"),
    needsTarget: true,
  },
  assassin: {
    emoji: "🗡️",
    name: bi("Sát Thủ", "Assassin"),
    fullName: bi("Sát Thủ (Assassin)", "Assassin"),
    tag: "−3",
    actionTag: bi("−3◉ Hạ mạng", "−3◉ Kill"),
    ink: "#66278c",
    hint: bi("Tốn 3 xu: phá Khiên hoặc hạ 1 mạng đối thủ", "Pay 3 coins: break Shield or remove 1 life"),
    needsTarget: true,
  },
  contessa: {
    emoji: "🛡️",
    name: bi("Phu Nhân", "Contessa"),
    fullName: bi("Phu Nhân (Contessa)", "Contessa"),
    tag: "+2",
    actionTag: bi("+2◉ & Khiên", "+2◉ & Shield"),
    ink: "#b21d35",
    hint: bi("Nhận +2 xu & bật Khiên chặn Ám Sát", "Gain +2 coins & Shield vs Assassin"),
    needsTarget: false,
  },
  envoy: {
    emoji: "📜",
    name: bi("Sứ Giả", "Ambassador"),
    fullName: bi("Sứ Giả (Ambassador)", "Ambassador"),
    tag: "+1",
    actionTag: bi("+1◉ & Đổi bài", "+1◉ & Swap"),
    ink: "#126c62",
    hint: bi("Nhận +1 xu & đổi 1 lá trên tay với bộ bài", "Gain +1 coin & swap 1 hand card with deck"),
    needsTarget: false,
  },
  inquisitor: {
    emoji: "👁️",
    name: bi("Phán Quan", "Inquisitor"),
    fullName: bi("Phán Quan (Inquisitor)", "Inquisitor"),
    tag: "+1",
    actionTag: bi("+1◉ & Soi bài", "+1◉ & Peek"),
    ink: "#6224ac",
    hint: bi("Nhận +1 xu, soi kín & có thể ép đối thủ đổi lá", "Gain +1 coin, peek & optionally swap rival card"),
    needsTarget: true,
  },
};

export function royal(id: RoyalRole, l: LocaleCode) {
  const m = ROLE_META[id];
  return {
    id,
    tag: m.tag,
    actionTag: m.actionTag[l],
    ink: m.ink,
    emoji: m.emoji,
    label: m.name[l],
    fullLabel: m.fullName[l],
    hint: m.hint[l],
    needsTarget: m.needsTarget,
  };
}

export const copy = {
  income: bi("Thu nhập +1 xu", "Income +1 coin"),
  unmask: bi("Đảo chính (Lật mặt)", "Coup (Unmask)"),
  claim: bi("Xưng vai", "Claim"),
  act: bi("Chọn 1 nước đi bên dưới", "Choose your move below"),
  respond: bi("🚨 Bắt bài! (Nghi nói dối)", "🚨 Challenge! (Call bluff)"),
  pass: bi("👍 Cho qua (Không bắt)", "👍 Pass (Allow)"),
  forced: bi("Đã đầy xu — bắt buộc chọn đối thủ để Đảo chính!", "Coin cap reached — you must Coup a rival!"),
  target: bi("Chọn 1 đối thủ muốn nhắm tới", "Pick a rival to target"),
  inspect: bi("Ép đổi lá khác", "Force swap card"),
  keep: bi("Cho giữ nguyên lá này", "Let them keep it"),
  lose: bi("Xác nhận lật bỏ lá đã chọn", "Confirm revealing lost card"),
  exchange: bi("Xác nhận đổi lá đã chọn lấy lá mới", "Confirm swapping selected card"),
  caught: bi("LỘ TẨY NÓI DỐI!", "BLUFF CAUGHT!"),
  proof: bi("BẮT NHẦM NGƯỜI NÓI THẬT!", "CLAIM WAS REAL!"),
  wait: bi("Đang chờ cả bàn phản hồi…", "Waiting for table responses…"),
  lives: bi("Bài kín của bạn", "Your secret cards"),
  fallen: bi("Bạn đã mất hết 2 lá mạng (Đang xem bàn đấu)", "You lost both lives (Spectating)"),
  thinking: bi("Đang lật xác minh…", "Verifying claim…"),
  example: bi(
    "Không cầm Công Tước vẫn được hô Công Tước (+3 xu), nhưng bị Bắt Bài sẽ mất 1 mạng!",
    "You can claim Duke (+3 coins) without holding it—but if Challenged, you lose 1 life!"
  ),
};
