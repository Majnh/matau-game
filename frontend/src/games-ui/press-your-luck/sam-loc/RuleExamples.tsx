import type { LocaleCode } from "../../../contracts";
import "./sam-loc.css";

interface SamRuleRow {
  badge: Record<LocaleCode, string>;
  tone: "emerald" | "fire" | "danger" | "gold";
  left: string[];
  arrow?: string;
  right?: string[];
  desc: Record<LocaleCode, string>;
}

const RULES: SamRuleRow[] = [
  {
    badge: { vi: "🔗 SẢNH SÂM (KHÔNG PHÂN BIỆT CHẤT)", en: "🔗 SAM RUNS (SUITS IGNORED)" },
    tone: "emerald",
    left: ["A♠", "2♥", "3♣"],
    arrow: "·",
    right: ["Q♦", "K♣", "A♠"],
    desc: {
      vi: "Sảnh từ 3 lá trở lên, không cần đồng chất! Sảnh A-2-3 và Q-K-A đều hợp lệ (chỉ cấm K-A-2).",
      en: "Any 3+ consecutive ranks of any suit! Both A-2-3 and Q-K-A are valid (only K-A-2 is forbidden).",
    },
  },
  {
    badge: { vi: "🔥 TỨ QUÝ CHẶT HEO (2)", en: "🔥 QUADS CUT A 2 (HEO)" },
    tone: "fire",
    left: ["2♥"],
    arrow: "⚔️",
    right: ["8♠", "8♥", "8♣", "8♦"],
    desc: {
      vi: "1 Tứ Quý chặt được 1 lá 2 (+5 cược). 2 Tứ Quý chặt được Đôi 2 (+10 cược)!",
      en: "Any Quads cuts a single 2 (+5 unit). Two Quads cut a pair of 2s (+10 unit)!",
    },
  },
  {
    badge: { vi: "🚫 THỐI 2 & VỀ 2 CUỐI ĐỀN LÀNG", en: "🚫 STUCK 2 & FINISHING ON 2 PENALTY" },
    tone: "danger",
    left: ["2♠"],
    arrow: "➜",
    right: ["×20"],
    desc: {
      vi: "Còn giữ 2 khi hết ván bị phạt Thối 2 (-5/lá). Đánh lá cuối cùng là 2 sẽ bị ĐỀN LÀNG ×20 mỗi ghế!",
      en: "Holding a 2 at end costs -5 extra each. Playing a 2 as your final card pays ×20 to every seat!",
    },
  },
  {
    badge: { vi: "⚡ BÁO SÂM ĐẦU VÁN", en: "⚡ CALL SAM AT OPENING" },
    tone: "gold",
    left: ["⚡", "×20"],
    desc: {
      vi: "Đầu ván tin bài không ai chặn nổi hãy Báo Sâm: về nhất ăn ×20 mỗi người; bị chặn dù chỉ 1 lần là đền ×20 cả bàn!",
      en: "Call Sam before play to lead first: go out unblocked to win ×20 each; get blocked even once and pay ×20 to all!",
    },
  },
];

export function RuleExamples({ locale }: { locale: LocaleCode }) {
  const vi = locale === "vi";

  return (
    <div className="sl-rules-box">
      <div className="sl-rules-title">
        ♠ {vi ? "4 Quy tắc vàng của Sâm Lốc" : "4 Golden Rules of Sam Loc"}
      </div>
      <div className="sl-rule-list">
        {RULES.map((row) => (
          <div key={row.badge.en} className={`sl-rule-row tone-${row.tone}`}>
            <div className="sl-rule-cards">
              {row.left.map((c, i) => (
                <span
                  key={c + i}
                  className={
                    "sl-mini-card" +
                    (/[♥♦]/.test(c) ? " red" : "") +
                    (c.startsWith("×") || c === "⚡" ? " badge-tile" : "")
                  }
                >
                  {c}
                </span>
              ))}
              {row.arrow ? <em className="sl-rule-arrow">{row.arrow}</em> : null}
              {row.right?.map((c, i) => (
                <span
                  key={c + i}
                  className={
                    "sl-mini-card" +
                    (/[♥♦]/.test(c) ? " red" : "") +
                    (c.startsWith("×") ? " badge-tile" : "")
                  }
                >
                  {c}
                </span>
              ))}
            </div>
            <div className="sl-rule-info">
              <strong>{row.badge[locale]}</strong>
              <p>{row.desc[locale]}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
