import type { LocaleCode } from "../../../contracts";
import { evalXiRachHand } from "./score";

interface LivePointBadgeProps {
  hand: string[];
  isDealer: boolean;
  bonus: boolean;
  locale: LocaleCode;
  quiet: boolean;
}

export function LivePointBadge({ hand, isDealer, bonus, locale, quiet }: LivePointBadgeProps) {
  if (!hand.length) return null;
  const minLimit = isDealer ? 15 : 16;
  const info = evalXiRachHand(hand, minLimit, bonus);
  const vi = locale === "vi";

  return (
    <div
      key={`${hand.length}-${info.total}-${info.tier}`}
      className={`xr-live-badge tier-${info.tier}${quiet ? " still" : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className="xr-live-ico" aria-hidden="true">{info.icon}</span>
      <strong className="xr-live-text">{info.detailLabel[locale]}</strong>
      <span className="xr-live-count">
        {hand.length} {vi ? "lá" : "cards"}
      </span>
    </div>
  );
}
