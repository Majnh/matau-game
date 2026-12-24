import { useEffect, useState } from "react";
import { balatroSfx } from "../audio/balatroSfx";
import { ENV } from "../../config/env";
import { PlayingCardFace } from "../cards/PlayingCardFace";
import { BALATRO_SPRITE_PATH, deckSheetUrl } from "../cards/sprites";

interface DiamondWipeProps {
  triggerKey: number;
  highContrast?: boolean;
}

/**
 * 1:1 Balatro Black Diamond Iris Wipe with a spinning 8-Bit playing card at the center
 * Matches docs/references/solo-balatro/07_yt_intro_menu_jimbo.jpg (center panel).
 */
export function DiamondWipe({ triggerKey, highContrast = false }: DiamondWipeProps) {
  const [stage, setStage] = useState<"idle" | "closing" | "opening">("idle");
  const [cardCol, setCardCol] = useState(12); // Ace of Spades default, cycles cleanly

  useEffect(() => {
    if (triggerKey <= 0) return;
    setCardCol((triggerKey * 7 + 8) % 13);
    setStage("closing");
    balatroSfx.playWipeWhoosh();

    const t1 = window.setTimeout(() => setStage("opening"), 310);
    const t2 = window.setTimeout(() => setStage("idle"), 640);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [triggerKey]);

  if (stage === "idle") return null;

  const deckSheet = deckSheetUrl(highContrast);
  const suitRow = triggerKey % 4;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-90 flex items-center justify-center overflow-hidden pointer-events-none"
    >
      {/* Black Diamond Shutter expanding then shrinking */}
      <div
        className="absolute bg-[#0c1315] transition-transform duration-300 ease-in-out"
        style={{
          width: "165vmax",
          height: "165vmax",
          transform:
            stage === "closing"
              ? "rotate(45deg) scale(1.05)"
              : "rotate(45deg) scale(0)",
          boxShadow: "0 0 0 6px #182326",
        }}
      />

      {/* Spinning Playing Card at the exact center (Ref 07 center panel) */}
      <div
        className="relative z-10 solo-pixel rounded-[5px] shadow-[0_12px_28px_rgba(0,0,0,0.85)] transition-all duration-300"
        style={{
          width: 71,
          height: 95,
          transform:
            stage === "closing"
              ? "scale(1.18) rotate(360deg)"
              : "scale(0.35) rotate(540deg)",
          opacity: stage === "closing" ? 1 : 0,
          backgroundImage: ENV.SOLO_SPRITES ? `url(${deckSheet}), url(${BALATRO_SPRITE_PATH}/Enhancers.png)` : undefined,
          backgroundPosition: ENV.SOLO_SPRITES ? `-${71 * cardCol}px -${95 * suitRow}px, -71px 0px` : undefined,
          backgroundColor: ENV.SOLO_SPRITES ? undefined : "#fff9ea",
          backgroundRepeat: "no-repeat",
        }}
      >
        {!ENV.SOLO_SPRITES && <PlayingCardFace rank={cardCol + 2} suit={suitRow} highContrast={highContrast} />}
      </div>
    </div>
  );
}
