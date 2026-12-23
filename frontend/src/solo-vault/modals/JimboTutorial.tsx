import { useState } from "react";
import { balatroSfx } from "../audio/balatroSfx";
import { BalatroJokerCard } from "../cards/BalatroJokerCard";
import { JIMBO_TUTORIAL_STEPS, pickText, type SoloLocale } from "../i18n/solo-i18n";

export const JIMBO_TUTORIAL_KEY = "matau_balatro_jimbo_seen_v1";

interface JimboTutorialProps {
  open: boolean;
  lang: SoloLocale;
  onFinishOrSkip: () => void;
}

const JIMBO_DEF = {
  key: "j_joker",
  order: 1,
  name: "Jimbo",
  pos: [0, 0] as [number, number],
  rarity: 1 as const,
  cost: 2,
  blueprint_compat: true,
  eternal_compat: true,
  perishable_compat: true,
  unlocked: true,
};

const CONFETTI_BITS = [
  { x: -34, y: -18, c: "#009dff", r: 15 },
  { x: 42, y: -22, c: "#FE5F55", r: -24 },
  { x: -44, y: 26, c: "#f3b958", r: 35 },
  { x: 46, y: 22, c: "#4BC292", r: -18 },
  { x: -20, y: 52, c: "#ff9a00", r: 22 },
  { x: 28, y: -44, c: "#caa0ef", r: -30 },
];

/**
 * 1:1 Balatro Jimbo Tutorial Overlay (Ref 07, 08, 09):
 * - Floating Jimbo Joker card with pixel confetti
 * - Crisp white speech bubble directly above Jimbo
 * - Red `Next` button directly below Jimbo
 * - Persistent grey `Skip >` button pinned on the right edge of the viewport!
 */
export function JimboTutorial({
  open,
  lang,
  onFinishOrSkip,
}: JimboTutorialProps) {
  const [step, setStep] = useState(0);

  if (!open) return null;
  const cur = JIMBO_TUTORIAL_STEPS[step] ?? JIMBO_TUTORIAL_STEPS[0]!;
  const isLast = step >= JIMBO_TUTORIAL_STEPS.length - 1;

  const handleSkip = () => {
    balatroSfx.playButtonThock();
    setStep(0);
    onFinishOrSkip();
  };

  const handleNext = () => {
    balatroSfx.playCardSnap(true);
    if (isLast) {
      setStep(0);
      onFinishOrSkip();
    } else {
      setStep((s) => s + 1);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-65 flex items-center justify-center">
      {/* Persistent `Skip >` Button pinned on the Right Edge of Screen (Ref 07, 08, 09) */}
      <button
        type="button"
        onClick={handleSkip}
        className="solo-btn solo-btn-slate pointer-events-auto fixed right-4 top-1/3 z-70 border-white/50 bg-[#cfd6d9] px-4 py-2 text-base font-bold text-[#1e2628] shadow-xl"
        style={{ textShadow: "none" }}
      >
        Skip &gt;
      </button>

      {/* Floating Jimbo Card + Confetti + White Speech Bubble + Red Next Button */}
      <div className="pointer-events-auto relative flex flex-col items-center gap-3 rounded-2xl bg-black/35 p-4 backdrop-blur-[2px]">
        {/* White Speech Bubble Above Jimbo */}
        <div className="solo-tooltip-box max-w-[270px]">
          <div className="solo-tooltip-desc px-3 py-2 text-sm sm:text-base font-bold leading-snug">
            {pickText(cur.text, lang)}
          </div>
        </div>

        {/* Jimbo Joker Sprite + Pixel Confetti */}
        <div className="relative my-1 flex items-center justify-center">
          {CONFETTI_BITS.map((b, i) => (
            <span
              key={i}
              aria-hidden="true"
              style={{
                backgroundColor: b.c,
                transform: `translate(${b.x}px, ${b.y}px) rotate(${b.r}deg)`,
              }}
              className="pointer-events-none absolute h-2.5 w-2.5 rounded-[1px] shadow"
            />
          ))}
          <BalatroJokerCard joker={JIMBO_DEF} lang={lang} size="lg" />
        </div>

        {/* Red Next Button Below Jimbo */}
        <button
          type="button"
          onClick={handleNext}
          className="solo-btn solo-btn-red min-w-28 px-6 py-2 text-lg"
        >
          {isLast ? (lang === "vi" ? "Vào chơi!" : "Got it!") : "Next"}
        </button>
      </div>
    </div>
  );
}
