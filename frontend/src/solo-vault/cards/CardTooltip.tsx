import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Edition } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";

interface CardTooltipProps {
  title: string;
  lang?: "vi" | "en";
  body: string;
  placement?: "top" | "bottom";
  offsetBottomActions?: boolean;
  badgeText?: string;
  badgeColor?: string;
  notDiscovered?: boolean;
  debuffed?: boolean;
  edition?: Edition;
  subPills?: { label: string; color: string }[];
}

/** Highlights Balatro numbers (+Chips, +Mult, XMult, $, 1 in N) inside white tooltip boxes */
export function renderColoredDesc(text: string): ReactNode[] {
  const tokens = text.split(/(X\d+(?:\.\d+)?\s*Mult|\+\d+\s*Chips|\+\d+\s*Mult|-\d+\s*Chips|-\d+\s*Mult|\$\d+|[♥♣♦♠]|\d+(?:\s+in\s+|\/)\d+)/gi);
  return tokens.map((part, idx) => {
    if (/^[♥♣♦♠]$/.test(part)) {
      const color = { "♥":"#e2476a", "♣":"#159583", "♦":"#ed6928", "♠":"#6575ab" }[part];
      return <span key={idx} style={{color}}>{part}</span>;
    }
    if (/^X\d/i.test(part)) {
      return <span key={idx} className="mx-0.5 inline-block rounded bg-[#FE5F55] px-1 py-0.2 font-bold text-white">{part}</span>;
    }
    if (/Chips$/i.test(part)) return <span key={idx} className="font-bold text-[#009dff]">{part}</span>;
    if (/Mult$/i.test(part)) return <span key={idx} className="font-bold text-[#FE5F55]">{part}</span>;
    if (/^\$\d+/.test(part)) return <span key={idx} className="font-bold text-[#d98a00]">{part}</span>;
    if (/^\d+(?:\s+in\s+|\/)\d+$/i.test(part)) return <span key={idx} className="font-bold text-[#2da876]">{part}</span>;
    return <span key={idx}>{part}</span>;
  });
}

const EDITION_META: Record<Edition, { label: string; detail: string; bg: string }> = {
  foil: { label: "Foil", detail: "+50 Chips", bg: "#3b82f6" },
  holo: { label: "Holographic", detail: "+10 Mult", bg: "#c026d3" },
  polychrome: { label: "Polychrome", detail: "X1.5 Mult", bg: "#ec4899" },
  negative: { label: "Negative", detail: "+1 Slot", bg: "#374244" },
};

const GAP = 10;
const EDGE = 8;

/**
 * Viewport-clamped Portal tooltip: never clipped by overflow-hidden/auto containers or phone edges.
 * Auto-flips top <-> bottom or side placement when vertical room is tight on landscape phones.
 */
export function CardTooltip({
  title,
  lang,
  body,
  placement = "top",
  offsetBottomActions = false,
  badgeText,
  badgeColor = "#009dff",
  notDiscovered = false,
  debuffed = false,
  edition,
  subPills,
}: CardTooltipProps) {
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    let frame = 0;
    let lastLeft = -9999;
    let lastTop = -9999;
    const compute = () => {
      const anchor = anchorRef.current?.parentElement;
      const tip = tipRef.current;
      if (!anchor || !tip) return;
      const r = anchor.getBoundingClientRect();
      const tw = tip.offsetWidth;
      const th = tip.offsetHeight;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const botGap = offsetBottomActions ? 36 : GAP;
      const topY = r.top - th - GAP;
      const botY = r.bottom + botGap;

      let left = r.left + r.width / 2 - tw / 2;
      let top = placement === "top" ? topY : botY;

      if (placement === "top" && topY < EDGE) {
        if (vh <= 540 && r.left - GAP - tw >= EDGE) {
          left = r.left - GAP - tw;
          top = Math.max(EDGE, Math.min(vh - th - EDGE, r.top + r.height / 2 - th / 2));
        } else if (vh <= 540 && r.right + GAP + tw <= vw - EDGE) {
          left = r.right + GAP;
          top = Math.max(EDGE, Math.min(vh - th - EDGE, r.top + r.height / 2 - th / 2));
        } else if (botY + th <= vh - EDGE) {
          top = botY;
        } else if (r.right + GAP + tw <= vw - EDGE) {
          left = r.right + GAP;
          top = Math.max(EDGE, Math.min(vh - th - EDGE, r.top + r.height / 2 - th / 2));
        } else if (r.left - GAP - tw >= EDGE) {
          left = r.left - GAP - tw;
          top = Math.max(EDGE, Math.min(vh - th - EDGE, r.top + r.height / 2 - th / 2));
        } else {
          top = EDGE;
        }
      } else if (placement === "bottom" && botY + th > vh - EDGE) {
        if (topY >= EDGE) {
          top = topY;
        } else if (r.right + GAP + tw <= vw - EDGE) {
          left = r.right + GAP;
          top = Math.max(EDGE, Math.min(vh - th - EDGE, r.top + r.height / 2 - th / 2));
        } else if (r.left - GAP - tw >= EDGE) {
          left = r.left - GAP - tw;
          top = Math.max(EDGE, Math.min(vh - th - EDGE, r.top + r.height / 2 - th / 2));
        } else {
          top = Math.max(EDGE, vh - th - EDGE);
        }
      }

      left = Math.max(EDGE, Math.min(vw - tw - EDGE, left));
      top = Math.max(EDGE, Math.min(vh - th - EDGE, top));
      left = Math.round(left);
      top = Math.round(top);
      if (left === lastLeft && top === lastTop) return;
      lastLeft = left;
      lastTop = top;
      tip.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      tip.style.visibility = "visible";
    };

    // A keyed card can move or animate while its portal stays mounted.
    const followAnchor = () => {
      compute();
      frame = window.requestAnimationFrame(followAnchor);
    };
    compute();
    frame = window.requestAnimationFrame(followAnchor);
    return () => window.cancelAnimationFrame(frame);
  }, [placement, offsetBottomActions]);

  const content = (
    <div
      ref={tipRef}
      role="tooltip"
      style={{ visibility: "hidden" }}
      className="solo-tooltip-wrap pointer-events-none fixed left-0 top-0 z-[9999] w-max max-w-[235px] min-w-[152px]"
    >
      <div className="solo-tooltip-box">
        {notDiscovered && (
          <div className="mb-1 rounded bg-[#1f2628] px-2 py-0.5 text-[11px] font-bold tracking-wider text-[#f3b958]">
            {lang === "vi" ? "Chưa khám phá" : "Not Discovered"}
          </div>
        )}
        <div className="solo-tooltip-title px-1.5 pb-1 text-base leading-tight font-bold text-white drop-shadow">
          {title}
        </div>
        <div className="solo-tooltip-desc text-[13px] font-medium whitespace-normal">
          {debuffed
            ? lang === "vi" ? "Không ghi điểm và mất mọi hiệu ứng" : "Scores no chips and all abilities are disabled"
            : renderColoredDesc(body)}
        </div>

        <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
          {debuffed && <span className="rounded-md bg-[#FE5F55] px-2.5 py-0.5 text-xs font-bold text-white shadow">Debuffed</span>}
          {badgeText && <span style={{ backgroundColor: badgeColor }} className="rounded-md px-2.5 py-0.5 text-xs font-bold text-white shadow">{badgeText}</span>}
          {edition && (
            <span style={{ backgroundColor: EDITION_META[edition].bg }} className="rounded-md px-2 py-0.5 text-[11px] font-bold text-white shadow">
              {EDITION_META[edition].label} ({EDITION_META[edition].detail})
            </span>
          )}
          {subPills?.map((p) => (
            <span key={p.label} style={{ backgroundColor: p.color }} className="rounded-md px-2 py-0.5 text-[11px] font-bold text-white shadow">
              {p.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <span ref={anchorRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />
      {typeof document !== "undefined" ? createPortal(content, document.body) : null}
    </>
  );
}

export interface AttachedTabAction {
  label: string;
  color: "red" | "green" | "orange" | "blue" | "slate";
  disabled?: boolean;
  onClick: () => void;
}

/** Tactile Balatro action tabs attached flush to the side or bottom edge of a selected card (Ref 10) */
export function CardActionTabs({
  actions,
  side = "bottom",
}: {
  actions: AttachedTabAction[];
  side?: "bottom" | "right" | "left";
}) {
  if (!actions.length) return null;
  const pos =
    side === "right"
      ? "left-[calc(100%-2px)] top-1/2 -translate-y-1/2 flex-col"
      : side === "left"
      ? "right-[calc(100%-2px)] top-1/2 -translate-y-1/2 flex-col"
      : "top-[calc(100%-3px)] left-1/2 -translate-x-1/2 flex-row";

  return (
    <div data-solo-inspect-keep="1" onClick={(e) => e.stopPropagation()} className={`absolute z-50 flex gap-1 ${pos}`}>
      {actions.map((act) => (
        <button
          key={act.label}
          type="button"
          data-solo-action-btn="1"
          disabled={act.disabled}
          onClick={() => { balatroSfx.playButtonThock(); act.onClick(); }}
          className={`solo-btn solo-btn-${act.color} whitespace-nowrap px-2.5 py-1 text-xs shadow-lg`}
        >
          {act.label}
        </button>
      ))}
    </div>
  );
}
