import { useI18n, useUiPrefs } from "../../i18n/use-i18n";
import { HoloCard3D } from "../balatro-ui/HoloCard3D";

const COUP_HERO_CARDS = [
  {
    id: "duke",
    corner: "+3 XU",
    footer: "DUKE",
    emoji: "👑",
    hex: "#F59E0B",
    vi: "Công Tước (Duke)",
    en: "Duke (Công Tước)",
    subVi: "Rút 3 xu từ kho bạc",
    subEn: "Take 3 coins from treasury",
    tipVi: "Chiêu kiếm xu nhanh nhất! Ai đầu ván cũng thích nói dối mình có Công Tước — coi chừng bị Bắt Bài!",
    tipEn: "Fastest coin gain! Everyone loves bluffing Duke on Turn 1—watch out for Challenges!",
  },
  {
    id: "assassin",
    corner: "-3 XU",
    footer: "ASSASSIN",
    emoji: "🗡️",
    hex: "#EF4447",
    vi: "Sát Thủ (Assassin)",
    en: "Assassin (Sát Thủ)",
    subVi: "Trả 3 xu hạ 1 mạng đối thủ",
    subEn: "Pay 3 coins to remove 1 life",
    tipVi: "Trả 3 xu nhắm vào 1 người: phá khiên Phu Nhân hoặc buộc họ lật mất 1 lá mạng!",
    tipEn: "Pay 3 coins to break a Countess shield or eliminate 1 rival role card!",
  },
  {
    id: "captain",
    corner: "CƯỚP 2",
    footer: "CAPTAIN",
    emoji: "⚓",
    hex: "#38BDF8",
    vi: "Thuyền Trưởng (Captain)",
    en: "Captain (Thuyền Trưởng)",
    subVi: "Đoạt 2 xu của 1 đối thủ",
    subEn: "Steal up to 2 coins from rival",
    tipVi: "Lấy tối đa 2 xu từ người đang giàu để kìm không cho họ đủ 7 xu Đảo Chính!",
    tipEn: "Drain up to 2 coins from a rich rival before they reach 7 coins for a Coup!",
  },
  {
    id: "contessa",
    corner: "+2 & KHIÊN",
    footer: "CONTESSA",
    emoji: "🛡️",
    hex: "#EC4899",
    vi: "Phu Nhân (Contessa)",
    en: "Countess (Phu Nhân)",
    subVi: "Nhận 2 xu + Khiên chặn Ám Sát",
    subEn: "Gain 2 coins + Anti-Assassin Shield",
    tipVi: "Tạo 1 lớp Khiên bảo vệ bạn khỏi đòn Ám Sát tiếp theo (kèm +2 xu).",
    tipEn: "Grants +2 coins and a protective Shield that blocks the next Assassination!",
  },
  {
    id: "envoy",
    corner: "+1 & ĐỔI",
    footer: "AMBASSADOR",
    emoji: "📜",
    hex: "#34D399",
    vi: "Sứ Giả (Ambassador)",
    en: "Envoy / Ambassador",
    subVi: "Nhận 1 xu & đổi 1 lá trên tay",
    subEn: "Gain 1 coin & swap 1 hand card",
    tipVi: "Nhận 1 xu rồi chọn 1 lá bài trên tay tráo lấy lá mới từ bộ bài rút!",
    tipEn: "Gain 1 coin and swap one of your secret cards with a fresh card from the deck!",
  },
] as const;

const FAN_ANGLES: readonly number[] = [-9, -4.5, 0, 4.5, 9];
const FAN_DROPS: readonly number[] = [16, 5, 0, 5, 16];

interface FamilyHeroFanProps {
  onInspectRules: () => void;
}

/**
 * 5-Card Polychrome Fan showcasing the 5 core characters of `Coup — Lật Mặt Hoàng Gia`
 * so newcomers immediately see and inspect every character card right from the Lobby!
 */
export function FamilyHeroFan({ onInspectRules }: FamilyHeroFanProps) {
  const { locale } = useI18n();
  const lowMotion = useUiPrefs((s) => s.lowMotion);

  return (
    <div className="space-y-2 py-2">
      <p className="text-center font-display text-xs font-bold uppercase tracking-wider text-[#FFD600]">
        {locale === "vi"
          ? "✦ 5 LÁ BÀI NHÂN VẬT TRONG COUP (RÊ CHUỘT HOẶC BẤM ĐỂ XEM KỸ NĂNG) ✦"
          : "✦ 5 CHARACTER CARDS IN COUP (HOVER OR CLICK TO INSPECT ABILITIES) ✦"}
      </p>
      <div className="flex flex-wrap xl:flex-nowrap items-center justify-center gap-3 xl:gap-0 pt-2">
        {COUP_HERO_CARDS.map((c, idx) => {
          const deg = FAN_ANGLES[idx] ?? 0;
          const drop = FAN_DROPS[idx] ?? 0;
          const title = locale === "vi" ? c.vi : c.en;
          return (
            <div
              key={c.id}
              style={{ transform: lowMotion ? undefined : `rotate(${deg}deg) translateY(${drop}px)` }}
              className="xl:-mx-1.5 transition-transform duration-200 hover:z-30"
            >
              <HoloCard3D
                id={c.id}
                variant="ivory"
                size="md"
                polychrome
                lowMotion={lowMotion}
                accentHex={c.hex}
                cornerTag={c.corner}
                footerTag={c.footer}
                title={title}
                subtitle={locale === "vi" ? c.subVi : c.subEn}
                tooltipTitle={title}
                tooltipBody={locale === "vi" ? c.tipVi : c.tipEn}
                confirmLabel={locale === "vi" ? "Xem luật chi tiết" : "Read Full Rules"}
                artwork={<span className="text-3xl">{c.emoji}</span>}
                onPlay={onInspectRules}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
