import type { HTMLAttributes, ReactNode } from "react";
import { clsx } from "clsx";

interface RivetedPanelProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  accentHex?: string;
  inset?: boolean;
}

/**
 * Signature Balatro arcade cabinet container with 4 metallic corner rivets,
 * deep slate surface, and crisp inner top highlight.
 */
export function RivetedPanel({
  children,
  accentHex,
  inset = false,
  className,
  style,
  ...rest
}: RivetedPanelProps) {
  return (
    <div
      style={{
        borderColor: accentHex ? `${accentHex}88` : undefined,
        ...style,
      }}
      className={clsx(
        "relative rounded-2xl border-2 transition-[border-color,background-color,box-shadow] duration-300",
        inset
          ? "border-[#0A0E1F] bg-[#0D1328]/92 shadow-[inset_0_3px_10px_rgba(0,0,0,0.65)]"
          : "border-[#2D3D73] bg-[#141D3B]/94 shadow-[0_8px_0_#090D1D,0_16px_32px_rgba(0,0,0,0.6)]",
        className
      )}
      {...rest}
    >
      {/* 4 Metallic Corner Rivets */}
      <span aria-hidden="true" className="pointer-events-none absolute top-2 left-2 h-2 w-2 rounded-full bg-[#3A4D8F] shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_1px_1px_rgba(0,0,0,0.8)]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-2 right-2 h-2 w-2 rounded-full bg-[#3A4D8F] shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_1px_1px_rgba(0,0,0,0.8)]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 rounded-full bg-[#3A4D8F] shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_1px_1px_rgba(0,0,0,0.8)]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 rounded-full bg-[#3A4D8F] shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_1px_1px_rgba(0,0,0,0.8)]" />
      {children}
    </div>
  );
}
