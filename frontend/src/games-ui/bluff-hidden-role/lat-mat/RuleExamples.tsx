import type { LocaleCode } from "../../../contracts";
import { Card, useQuiet } from "../../kit";
import { royal } from "./i18n";
import "./lat-mat.css";

export function RuleExamples({ locale }: { locale: LocaleCode }) {
  const vi = locale === "vi";
  const quiet = useQuiet();
  const envoy = royal("envoy", locale);
  const duke = royal("duke", locale);
  const assassin = royal("assassin", locale);
  const contessa = royal("contessa", locale);

  return (
    <div className={"lm-rules-grid" + (quiet ? " still" : "")}>
      <section className="lm-rule-card">
        <header className="lm-rule-head">
          <span className="lm-rule-pill bluff">🎭 {vi ? "1. Nói dối → Bắt bài" : "1. Bluff → Challenge"}</span>
        </header>
        <div className="lm-rule-flow">
          <div className="lm-rule-step">
            <Card info={envoy} />
            <small>{vi ? "Bài thật trên tay" : "Actual hand"}</small>
          </div>
          <span className="lm-rule-arrow" aria-hidden="true">➜</span>
          <div className="lm-rule-step">
            <Card info={duke} foil />
            <small className="warn">{vi ? "Hô Công Tước +3◉!" : "Claims Duke +3◉!"}</small>
          </div>
          <span className="lm-rule-arrow" aria-hidden="true">➜</span>
          <div className="lm-rule-outcome">
            <span className="lm-badge-danger">{vi ? "🚨 BẮT BÀI!" : "🚨 CHALLENGE!"}</span>
            <p>
              {vi
                ? "Lộ nói dối: người hô mất 1♥. (Nếu họ CÓ thật → người bắt mất 1♥!)"
                : "Bluff caught: claimant loses 1♥. (If REAL → challenger loses 1♥!)"}
            </p>
          </div>
        </div>
      </section>

      <section className="lm-rule-card">
        <header className="lm-rule-head">
          <span className="lm-rule-pill shield">🛡️ {vi ? "2. Khiên Phu Nhân chặn Ám sát" : "2. Contessa Shield vs Assassin"}</span>
        </header>
        <div className="lm-rule-flow">
          <div className="lm-rule-step">
            <Card info={assassin} />
            <small>{vi ? "Trả 3◉ Ám sát" : "Pays 3◉ Kill"}</small>
          </div>
          <span className="lm-rule-arrow" aria-hidden="true">⚔️</span>
          <div className="lm-rule-step">
            <Card info={contessa} foil />
            <small className="safe">{vi ? "Có Khiên 🛡" : "Has Shield 🛡"}</small>
          </div>
          <span className="lm-rule-arrow" aria-hidden="true">➜</span>
          <div className="lm-rule-outcome">
            <span className="lm-badge-safe">{vi ? "🛡️ VỠ KHIÊN · CÒN ♥" : "🛡️ SHIELD BROKEN · SAFE"}</span>
            <p>
              {vi
                ? "Khiên đỡ trọn đòn Sát Thủ, giữ nguyên mạng ♥! (Chỉ Đảo chính −7◉ mới xuyên Khiên)."
                : "Shield absorbs Assassin, keeping your ♥! (Only a 7◉ Coup pierces Shield)."}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
