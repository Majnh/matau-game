import { useEffect, useRef } from "react";
import { Check, Eye, UserCheck, X } from "lucide-react";
import type { PendingRejoinRequest } from "../../contracts";
import { soundEngine } from "../../audio/sound-engine";
import { useI18n } from "../../i18n/use-i18n";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";
import { RivetedPanel } from "../balatro-ui/RivetedPanel";

interface RejoinApprovalBoxProps {
  requests: readonly PendingRejoinRequest[];
  canApproveSeat: boolean;
  onReview: (requestId: string, decision: "seat" | "spectator" | "reject") => void;
}

/**
 * Compact top-right notification stack for the Host to review `PendingRejoinRequest`
 * in 1 tap: Restore Old Seat / Move to Spectator / Reject.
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
      className="fixed top-16 right-4 z-40 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2.5"
    >
      {requests.map((req) => (
        <RivetedPanel
          key={req.requestId}
          accentHex="#FFD600"
          className="p-3.5 space-y-2.5 border-[#FFD600]/80 bg-[#161E3D]/98"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FFD600] px-2 py-0.5 font-display text-[10px] font-bold text-[#1A1200]">
                <UserCheck className="h-3 w-3" aria-hidden="true" />
                {t("rejoinHeader")}
              </span>
              <p className="mt-1 truncate text-sm font-bold text-white">
                {req.requestedName}{" "}
                <span className="font-normal text-xs text-[#F5F2E8]/80">
                  {t("rejoinDesc", { seat: req.previousSeatIndex + 1 })}
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <ArcadeButton
              variant="emerald"
              size="sm"
              disabled={!canApproveSeat}
              icon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => onReview(req.requestId, "seat")}
            >
              {t("approveSeat")}
            </ArcadeButton>
            <ArcadeButton
              variant="cyan"
              size="sm"
              icon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => onReview(req.requestId, "spectator")}
            >
              {t("approveSpectator")}
            </ArcadeButton>
            <ArcadeButton
              variant="red"
              size="sm"
              icon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => onReview(req.requestId, "reject")}
            >
              {t("rejectRejoin")}
            </ArcadeButton>
          </div>
        </RivetedPanel>
      ))}
    </aside>
  );
}
