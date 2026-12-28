import type { LocaleCode } from "../../../contracts";
import "./phom.css";

interface PhomRuleRow {
  badge: Record<LocaleCode, string>;
  tone: "emerald" | "violet" | "fire" | "gold";
  cards: string[];
  accent?: string;
  desc: Record<LocaleCode, string>;
}

const RULES: PhomRuleRow[] = [
  {
    badge: { vi: "🟢 PHỎM NGANG (3–4 LÁ CÙNG SỐ)", en: "🟢 SET MELD (3–4 SAME RANK)" },
    tone: "emerald",
    cards: ["9♠", "9♥", "9♦"],
    desc: {
      vi: "3 hoặc 4 lá cùng số khác chất tạo thành 1 Phỏm Ngang — các lá trong Phỏm được tính 0 điểm rác!",
      en: "3 or 4 cards of the same rank form a Set Meld — melded cards count as 0 deadwood!",
    },
  },
  {
    badge: { vi: "🟣 PHỎM DỌC (3+ LÁ ĐỒNG CHẤT LIÊN TIẾP)", en: "🟣 RUN MELD (3+ SUITED SEQUENCE)" },
    tone: "violet",
    cards: ["6♠", "7♠", "8♠"],
    desc: {
      vi: "Từ 3 lá liên tiếp cùng 1 chất (A tính là 1: A-2-3 hợp lệ). Có thể gửi rác ké vào Phỏm bàn ở vòng cuối!",
      en: "3+ consecutive cards of the same suit (A=1, so A-2-3 is valid). Lay off deadwood onto table melds in round 4!",
    },
  },
  {
    badge: { vi: "🔥 ĂN CÂY CHỐT (×4) & TÁI HẠ", en: "🔥 CHỐT CAPTURE (×4) & TÁI EXTRA TURN" },
    tone: "fire",
    cards: ["J♥", "×4"],
    desc: {
      vi: "Lá rác thứ 4 là Cây Chốt: để nhà sau ăn mất 4 cược! Nếu bạn đã hạ bài mà bị ăn chốt, bạn được Tái Hạ thêm 1 lượt!",
      en: "Your 4th discard is the Chốt: if eaten you pay ×4! If eaten after lowering, you earn a bonus Tái turn!",
    },
  },
  {
    badge: { vi: "🎉 MÓM (CHÁY) vs Ù 0 ĐIỂM", en: "🎉 MÓM (NO MELD) vs Ù (0 DEADWOOD)" },
    tone: "gold",
    cards: ["0đ", "Ù ×5"],
    desc: {
      vi: "Hạ bài không có Phỏm nào bị Móm (Cháy -4 cược). Ghép hết 9–10 lá còn 0 điểm rác là Ù ăn ×5 (Ù tròn 10 lá ×10)!",
      en: "Zero melds at showdown = Móm (-4 unit). Melding every card for 0 deadwood = Ù (×5, or ×10 for 10-card Ù)!",
    },
  },
];

export function RuleExamples({ locale }: { locale: LocaleCode }) {
  const vi = locale === "vi";

  return (
    <div className="ph-rules-box">
      <div className="ph-rules-title">
        ♦ {vi ? "Luật nhanh Phỏm (Tá Lả) qua hình bài" : "Phom (Ta La) Visual Quick Rules"}
      </div>
      <div className="ph-rule-list">
        {RULES.map((row) => (
          <div key={row.badge.en} className={`ph-rule-row tone-${row.tone}`}>
            <div className="ph-rule-cards">
              {row.cards.map((c, idx) => (
                <span
                  key={c + idx}
                  className={
                    "ph-mini-card" +
                    (/[♥♦]/.test(c) ? " red" : "") +
                    (/×|Ù|0đ/.test(c) ? " badge-tile" : "")
                  }
                >
                  {c}
                </span>
              ))}
            </div>
            <div className="ph-rule-info">
              <strong>{row.badge[locale]}</strong>
              <p>{row.desc[locale]}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
