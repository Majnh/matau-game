import type { ButtonHTMLAttributes, ReactNode } from "react";
import { clsx } from "clsx";
import { soundEngine } from "../../audio/sound-engine";

export type ArcadeButtonVariant =
  | "red"
  | "orange"
  | "cyan"
  | "gold"
  | "purple"
  | "emerald"
  | "slate";

export type ArcadeButtonSize = "sm" | "md" | "lg";

interface ArcadeButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ArcadeButtonVariant;
  size?: ArcadeButtonSize;
  icon?: ReactNode;
  fullWidth?: boolean;
  pitchScale?: number;
}

const VARIANT_STYLES: Record<ArcadeButtonVariant, { face: string; bevel: string; glow: string }> = {
  red: {
    face: "bg-[#FF4747] hover:bg-[#FF5C5C] text-white border-[#FF8585]/60",
    bevel: "#9E1B1B",
    glow: "rgba(255, 71, 71, 0.35)",
  },
  orange: {
    face: "bg-[#FF9900] hover:bg-[#FFA826] text-[#1A1002] border-[#FFD07A]/70",
    bevel: "#A35700",
    glow: "rgba(255, 153, 0, 0.35)",
  },
  cyan: {
    face: "bg-[#00C2FF] hover:bg-[#29CCFF] text-[#051929] border-[#9EE8FF]/75",
    bevel: "#006D9C",
    glow: "rgba(0, 194, 255, 0.38)",
  },
  gold: {
    face: "bg-[#FFD600] hover:bg-[#FFE033] text-[#1C1400] border-[#FFF199]/80",
    bevel: "#A67C00",
    glow: "rgba(255, 214, 0, 0.4)",
  },
  purple: {
    face: "bg-[#9333EA] hover:bg-[#A855F7] text-white border-[#D8B4FE]/60",
    bevel: "#581C87",
    glow: "rgba(147, 51, 234, 0.38)",
  },
  emerald: {
    face: "bg-[#10B981] hover:bg-[#34D399] text-[#032217] border-[#A7F3D0]/70",
    bevel: "#065F46",
    glow: "rgba(16, 185, 129, 0.35)",
  },
  slate: {
    face: "bg-[#1E294B] hover:bg-[#273663] text-[#F5F2E8] border-[#4B5E94]/50",
    bevel: "#0E1428",
    glow: "rgba(37, 99, 235, 0.2)",
  },
};

const SIZE_STYLES: Record<ArcadeButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-6 py-3.5 text-base rounded-xl gap-2.5",
};

/**
 * Tactile 3D Arcade Button with 6px bottom bevel, 60ms 4px press depression,
 * and <16ms procedural WebAudio clack on pointer down.
 */
export function ArcadeButton({
  variant = "cyan",
  size = "md",
  icon,
  fullWidth = false,
  pitchScale = 1,
  className,
  children,
  disabled,
  onPointerDown,
  ...rest
}: ArcadeButtonProps) {
  const palette = VARIANT_STYLES[variant];

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(e) => {
        if (!disabled) {
          soundEngine.playClack(pitchScale);
        }
        onPointerDown?.(e);
      }}
      style={
        {
          "--btn-bevel": palette.bevel,
          "--btn-glow": palette.glow,
        } as React.CSSProperties
      }
      className={clsx(
        "group relative inline-flex items-center justify-center font-display font-bold tracking-wide select-none",
        "border-t-2 border-x border-b-0 cursor-pointer",
        "shadow-[0_6px_0_var(--btn-bevel),0_10px_18px_-4px_var(--btn-glow)]",
        "active:translate-y-[4px] active:shadow-[0_2px_0_var(--btn-bevel),0_4px_8px_-2px_var(--btn-glow)]",
        "transition-[transform,box-shadow,background-color] duration-[60ms] ease-out",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1020]",
        "disabled:opacity-50 disabled:pointer-events-none disabled:saturate-50",
        palette.face,
        SIZE_STYLES[size],
        fullWidth ? "w-full" : "",
        className
      )}
      {...rest}
    >
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <span className="truncate">{children}</span>
    </button>
  );
}
