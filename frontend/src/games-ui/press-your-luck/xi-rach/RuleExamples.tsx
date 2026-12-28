import type { LocaleCode } from "../../../contracts";
import "./xi-rach.css";

interface RankRow {
  badge: string;
  tier: "polychrome" | "ready" | "bust";
  cards: string[];
  mult: string;
  desc: Record<LocaleCode, string>;
}

const RANKS: RankRow[] = [
  {
    badge: "👑 XÌ BÀNG",
    tier: "polychrome",
    cards: ["A♠", "A♥"],
    mult: "×3",
    desc: { vi: "2 lá Át — Mạnh nhất bàn!", en: "Pair of Aces — Strongest hand!" },
  },
  {
    badge: "🔥 XÌ DÁCH",
    tier: "polychrome",
    cards: ["A♦", "K♠"],
    mult: "×2",
    desc: { vi: "Át + 10/J/Q/K ngay 2 lá đầu", en: "Ace + 10/J/Q/K in opening 2 cards" },
  },
  {
    badge: "✨ NGŨ LINH",
    tier: "polychrome",
    cards: ["2♣", "4♥", "3♦", "5♠", "6♣"],
    mult: "×2",
    desc: { vi: "5 lá tổng ≤21đ (ít điểm hơn thắng nếu cùng Ngũ Linh)", en: "5 cards ≤21 pts (lower total wins ties)" },
  },
  {
    badge: "✅ 21..16 ĐIỂM",
    tier: "ready",
    cards: ["9♥", "10♠"],
    mult: "×1",
    desc: { vi: "Bài thường: đủ ≥16đ được Dằn, gần 21 hơn thắng", en: "Regular: ≥16 to Stand, closer to 21 wins" },
  },
  {
    badge: "💥 QUẮC (>21)",
    tier: "bust",
    cards: ["K♥", "9♠", "5♦"],
    mult: "Thua",
    desc: { vi: "Quá 21 điểm là Quắc! Hai nhà cùng Quắc thì Hòa", en: "Over 21 is Bust! Both Bust = Push (Tie)" },
  },
];

export function RuleExamples({ locale }: { locale: LocaleCode }) {
  const vi = locale === "vi";

  return (
    <div className="xr-rules-box">
      <div className="xr-rules-title">
        🏆 {vi ? "Thứ bậc bài (từ mạnh nhất đến yếu nhất)" : "Hand Hierarchy (Strongest → Weakest)"}
      </div>
      <div className="xr-rank-list">
        {RANKS.map((row) => (
          <div key={row.badge} className={`xr-rank-row tier-${row.tier}`}>
            <div className="xr-rank-cards">
              {row.cards.map((c) => (
                <span key={c} className={"xr-mini-card" + (/[♥♦]/.test(c) ? " red" : "")}>
                  {c}
                </span>
              ))}
            </div>
            <div className="xr-rank-info">
              <div className="xr-rank-head">
                <strong>{row.badge}</strong>
                <span className="xr-rank-mult">
                  {row.mult === "Thua" ? (vi ? "Thua" : "Lose") : row.mult}
                </span>
              </div>
              <p>{row.desc[locale]}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="xr-dealer-rule">
        <strong>♛ {vi ? "Quy tắc Nhà Cái xét lẻ" : "Dealer Single-Seat Check Rule"}</strong>
        <p>
          {vi
            ? "Nhà Con rút trước (≥16đ mới được Dằn). Nhà Cái đi cuối: khi đủ ≥15đ có thể bấm 🔍 Xét nhà này ngay trên ghế đối thủ (thường xét nhà cầm 2–3 lá trước), rồi rút thêm bài hoặc bấm ⚡ Xét toàn bộ bàn!"
            : "Players act first (need ≥16 to Stand). Dealer acts last: at ≥15, tap 🔍 Check on individual seats one by one, draw more cards if desired, or press ⚡ Reveal all!"}
        </p>
      </div>
    </div>
  );
}
