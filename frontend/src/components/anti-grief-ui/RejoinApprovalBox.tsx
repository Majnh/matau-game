import { useEffect, useRef } from "react";
import { BellRing, Check, Eye, X } from "lucide-react";
import type { PendingRejoinRequest } from "../../contracts";
import { soundEngine } from "../../audio/sound-engine";
import { useI18n } from "../../i18n/use-i18n";

interface RejoinApprovalBoxProps {
  requests: readonly PendingRejoinRequest[];
  canApproveSeat: boolean;
  onReview: (requestId: string, decision: "seat" | "spectator" | "reject") => void;
}

/**
 * Compact top-right #08 Frosted Aurora Glass notification stack (champagne-gold rim)
 * for the Host to review `PendingRejoinRequest` in 1 tap.
 */
export function RejoinApprovalBox({
  requests,
  canApproveSeat,
  onReview,
}: RejoinApprovalBoxProps) {
  const { t } = useI18n();
  const prevCountRef = useRef(0);

  useEffect(() => {
    if (requests.length > prevCountRef.current) {
      soundEngine.playAlert(false);
    }
    prevCountRef.current = requests.length;
  }, [requests.length]);

  if (requests.length === 0) return null;

  return (
    <aside
      aria-live="polite"
      className="fixed top-20 right-4 z-40 flex w-84 max-w-[calc(100vw-2rem)] flex-col gap-2.5"
    >
      {requests.map((req) => (
        <div key={req.requestId} className="aurora-rejoin p-3.5 space-y-3">
          <div className="min-w-0 space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F6DC94]/45 bg-[#F6DC94]/16 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#F6DC94]">
              <BellRing className="h-3 w-3" aria-hidden="true" />
              {t("rejoinHeader")}
            </span>
            <p className="truncate text-sm font-bold text-[#F4F8FC]">
              {req.requestedName}{" "}
              <span className="font-normal text-xs text-[#B8C7D9]">
                {t("rejoinDesc", { seat: req.previousSeatIndex + 1 })}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-[1.2fr_1fr_auto] gap-1.5">
            <button
              type="button"
              disabled={!canApproveSeat}
              className="wr-btn wr-btn-mint"
              onClick={() => onReview(req.requestId, "seat")}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {t("approveSeat")}
            </button>
            <button
              type="button"
              className="wr-btn"
              onClick={() => onReview(req.requestId, "spectator")}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {t("approveSpectator")}
            </button>
            <button
              type="button"
              aria-label={t("rejectRejoin")}
              title={t("rejectRejoin")}
              className="wr-btn wr-btn-danger px-2.5"
              onClick={() => onReview(req.requestId, "reject")}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
    </aside>
  );
}
