import { useRef, useState, type ReactNode } from "react";
import { clsx } from "clsx";
import { soundEngine } from "../../audio/sound-engine";

export interface HoloCard3DProps {
  id: string;
  title: string;
  subtitle?: string;
  cornerTag?: string;
  footerTag?: string;
  accentHex?: string;
  variant?: "ivory" | "poster";
  polychrome?: boolean;
  faceDown?: boolean;
  cardBackHex?: string;
  tooltipTitle?: string;
  tooltipBody?: string;
  confirmLabel?: string;
  lowMotion?: boolean;
  selected?: boolean;
  size?: "sm" | "md" | "lg" | "poster";
  artwork?: ReactNode;
  onPlay?: (id: string) => void;
  className?: string;
}

const SIZE_MAP = {
  sm: "w-24 h-36 rounded-xl p-[3px]",
  md: "w-32 sm:w-36 h-48 sm:h-52 rounded-2xl p-[3px]",
  lg: "w-40 sm:w-44 h-60 sm:h-64 rounded-2xl p-[3.5px]",
  poster: "w-38 sm:w-44 h-56 sm:h-66 rounded-2xl p-[3.5px]",
} as const;

/**
 * Balatro Polychrome 3D Card supporting two studio skins:
 * - `ivory` (`#F5F2E8` Tactile Card Ivory playing card with corner rank indices & neon lift halo — `tone_balatro_vivid_table.jpg`)
 * - `poster` (Full-bleed dark cosmic diorama poster with bold top title & bottom-right `3-8P` pill — `tone_balatro_vivid_lobby.jpg`)
 */
export function HoloCard3D({
  id,
  title,
  subtitle,
  cornerTag,
  footerTag,
  accentHex = "#2563EB",
  variant = "ivory",
  polychrome = true,
  faceDown = false,
  cardBackHex = "#9333EA",
  tooltipTitle,
  tooltipBody,
  confirmLabel = "Đánh bài",
  lowMotion = false,
  selected = false,
  size = "md",
  artwork,
  onPlay,
  className,
}: HoloCard3DProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [touchLifted, setTouchLifted] = useState(false);

  const isLifted = selected || touchLifted;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lowMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    const rotY = Math.max(-12, Math.min(12, nx * 12));
    const rotX = Math.max(-12, Math.min(12, -ny * 12));
    cardRef.current.style.setProperty("--rx", `${rotX.toFixed(2)}deg`);
    cardRef.current.style.setProperty("--ry", `${rotY.toFixed(2)}deg`);
    cardRef.current.style.setProperty("--sx", `${(-nx * 14).toFixed(1)}px`);
    cardRef.current.style.setProperty("--sy", `${(16 + ny * 8).toFixed(1)}px`);
    cardRef.current.style.setProperty("--foil-x", `${(50 + nx * 40).toFixed(1)}%`);
    cardRef.current.style.setProperty("--foil-y", `${(50 + ny * 40).toFixed(1)}%`);
  };

  const resetTilt = () => {
    if (!cardRef.current) return;
    cardRef.current.style.setProperty("--rx", "0deg");
    cardRef.current.style.setProperty("--ry", "0deg");
    cardRef.current.style.setProperty("--sx", "0px");
    cardRef.current.style.setProperty("--sy", "14px");
  };

  const handleCardActivate = (e: React.PointerEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>) => {
    if (!onPlay) return;
    const isCoarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    const pointerType = "pointerType" in e ? e.pointerType : "";
    if (isCoarse || pointerType === "touch") {
      e.stopPropagation();
      soundEngine.playCardLift();
      setTouchLifted((prev) => !prev);
      return;
    }
    soundEngine.playCardSnap();
    onPlay(id);
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => {
        setHovered(true);
        soundEngine.playCardLift();
      }}
      onPointerLeave={() => {
        setHovered(false);
        resetTilt();
      }}
      style={{ "--rx": "0deg", "--ry": "0deg", "--sx": "0px", "--sy": "14px", perspective: "900px" } as React.CSSProperties}
      className={clsx("relative inline-block select-none", className)}
    >
      {/* Balatro Neon Callout Tooltip above lifted/hovered card */}
      {(hovered || touchLifted || selected) && (tooltipTitle || tooltipBody) ? (
        <div
          role="tooltip"
          className="pointer-events-none absolute -top-2.5 left-1/2 z-40 w-52 -translate-x-1/2 -translate-y-full rounded-xl border-2 border-[#00C2FF] bg-[#10183B]/96 px-3 py-2 text-center shadow-[0_0_22px_rgba(0,194,255,0.55),0_12px_24px_rgba(0,0,0,0.75)]"
        >
          {tooltipTitle ? (
            <p className="font-display text-xs font-extrabold tracking-wide text-[#7CE3FF]">{tooltipTitle}</p>
          ) : null}
          {tooltipBody ? (
            <p className="mt-0.5 text-[11px] leading-snug text-[#F5F2E8]/92">{tooltipBody}</p>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        onClick={handleCardActivate}
        aria-label={faceDown ? "Hidden card" : title}
        style={{
          transform: `translateY(${isLifted ? "-24px" : hovered && !lowMotion ? "-12px" : "0px"}) rotateX(var(--rx)) rotateY(var(--ry))`,
          boxShadow: isLifted || hovered
            ? `var(--sx) 26px 32px -6px rgba(0,0,0,0.75), 0 0 22px #00C2FF99`
            : `var(--sx) var(--sy) 22px -6px rgba(0,0,0,0.65)`,
        }}
        className={clsx(
          "relative flex flex-col justify-between text-left cursor-pointer overflow-hidden",
          "transition-[transform,box-shadow] duration-150 ease-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]",
          polychrome ? "polychrome-border" : "bg-[#F5F2E8]",
          SIZE_MAP[size]
        )}
      >
        {faceDown ? (
          <div
            className="relative flex h-full w-full flex-col items-center justify-center rounded-[11px] border-[3px] border-[#F5F2E8] p-2 theme-morph"
            style={{ background: `radial-gradient(circle at 50% 42%, ${cardBackHex} 0%, #191339 88%)` }}
          >
            <div className="flex h-full w-full items-center justify-center rounded-lg border-2 border-dashed border-[#FFD600]/65">
              <span className="font-display text-xs font-extrabold tracking-widest text-[#FFD600]" translate="no">
                MATAU
              </span>
            </div>
          </div>
        ) : variant === "poster" ? (
          /* LOBBY POSTER CARD (`tone_balatro_vivid_lobby.jpg` 5 fanned family cards) */
          <div
            className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[12px] border border-white/25 p-3 text-white"
            style={{ background: `radial-gradient(circle at 50% 65%, ${accentHex}44 0%, #121736 72%, #0B0F26 100%)` }}
          >
            {polychrome ? <div aria-hidden="true" className="pointer-events-none absolute inset-0 polychrome-foil opacity-85" /> : null}
            <div className="relative z-10 text-center pt-1">
              <h4
                style={{ color: accentHex }}
                className="font-display text-base sm:text-lg font-extrabold uppercase leading-none tracking-wide drop-shadow-[0_2px_0_rgba(0,0,0,0.9)]"
              >
                {title}
              </h4>
              {subtitle ? (
                <p className="mt-1 text-[10px] font-medium leading-tight text-white/80 line-clamp-2">{subtitle}</p>
              ) : null}
            </div>

            <div className="relative z-10 my-auto flex items-center justify-center">{artwork}</div>

            {footerTag ? (
              <span className="absolute bottom-0 right-0 z-20 rounded-tl-xl bg-[#F5F2E8] px-2.5 py-0.5 font-display text-xs font-extrabold text-[#121736] shadow">
                {footerTag}
              </span>
            ) : null}
          </div>
        ) : (
          /* TACTILE IVORY PLAYING CARD (`#F5F2E8` — `tone_balatro_vivid_table.jpg` hand cards) */
          <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[11px] bg-[#F5F2E8] p-2 text-[#15192E] shadow-inner">
            {polychrome ? <div aria-hidden="true" className="pointer-events-none absolute inset-0 polychrome-foil opacity-45" /> : null}

            <div className="relative z-10 flex items-center justify-between gap-1">
              <span style={{ color: accentHex }} className="font-display text-xs font-extrabold leading-none">
                {cornerTag ?? "A"}
              </span>
              {footerTag ? (
                <span
                  style={{ backgroundColor: `${accentHex}1F`, color: accentHex, borderColor: `${accentHex}55` }}
                  className="rounded px-1 py-0.5 font-mono-num text-[9px] font-extrabold border"
                >
                  {footerTag}
                </span>
              ) : null}
            </div>

            <div className="relative z-10 my-auto flex flex-col items-center justify-center rounded-lg border border-[#15192E]/12 bg-white/55 px-1.5 py-2 text-center">
              {artwork ? <div className="mb-1 drop-shadow-xs">{artwork}</div> : null}
              <h4 className="font-display text-xs sm:text-sm font-extrabold leading-tight text-[#11162B] line-clamp-2">
                {title}
              </h4>
              {subtitle ? (
                <p className="mt-0.5 text-[10px] font-semibold leading-tight text-[#334155] line-clamp-2">
                  {subtitle}
                </p>
              ) : null}
            </div>

            <div className="relative z-10 flex justify-end">
              <span style={{ color: accentHex }} className="rotate-180 font-display text-xs font-extrabold leading-none">
                {cornerTag ?? "A"}
              </span>
            </div>
          </div>
        )}
      </button>

      {touchLifted && onPlay ? (
        <div className="absolute -bottom-3 left-1/2 z-40 -translate-x-1/2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setTouchLifted(false);
              soundEngine.playCardSnap();
              onPlay(id);
            }}
            className="whitespace-nowrap rounded-lg border border-[#FFF199] bg-[#FFD600] px-3 py-1 font-display text-xs font-bold text-[#1A1200] shadow-[0_3px_0_#A67C00] active:translate-y-[2px]"
          >
            {confirmLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}
