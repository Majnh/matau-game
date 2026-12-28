import type { Pack } from "../../contracts/solo";

/**
 * 8-Bit Pixel Art for all 30 Blind Poker Chips, 24 Skip Tags, 32 Vouchers & 5 Booster Pack Emblems.
 */
const BOSS_SIGILS: Record<string, string> = {
  hook: "🪝", ox: "🐂", house: "⌂", wall: "▦", wheel: "☸", arm: "💪",
  club: "♣", fish: "🐟", psychic: "👁", goad: "♠", water: "💧", window: "♦",
  manacle: "⛓", eye: "⊘", mouth: "◡", plant: "🌿", serpent: "🐍", pillar: "🏛",
  needle: "针", head: "♥", tooth: "🦷", flint: "⚡", mark: "🎭",
  amber_acorn: "🌰", verdant_leaf: "🍃", violet_vessel: "🏆", crimson_heart: "❤", cerulean_bell: "🔔",
};

const BOSS_PIXEL_PATHS: Record<string, [number, number, number, number][]> = {
  hook: [[7,3,2,7],[5,9,5,2],[4,7,2,3]],
  ox: [[3,4,2,3],[11,4,2,3],[5,6,6,5],[6,11,4,2]],
  house: [[7,3,2,2],[5,5,6,2],[4,7,8,6],[7,9,2,4]],
  wall: [[3,4,10,8]],
  wheel: [[5,3,6,2],[5,11,6,2],[3,5,2,6],[11,5,2,6],[7,7,2,2]],
  arm: [[4,8,8,3],[10,5,3,4],[4,5,3,3]],
  club: [[7,3,2,3],[4,6,3,3],[9,6,3,3],[7,7,2,6]],
  goad: [[7,3,2,3],[5,6,6,4],[7,10,2,3]],
  window: [[7,3,2,2],[5,5,6,6],[7,11,2,2]],
  head: [[4,4,3,4],[9,4,3,4],[5,8,6,3],[7,11,2,2]],
  psychic: [[3,7,10,2],[5,5,6,6]],
  water: [[7,3,2,3],[5,6,6,5],[6,11,4,2]],
  manacle: [[3,6,4,4],[9,6,4,4],[7,7,2,2]],
  needle: [[11,3,2,2],[9,5,2,2],[7,7,2,2],[5,9,2,2],[3,11,2,2]],
  pillar: [[4,3,8,2],[5,5,6,6],[4,11,8,2]],
  flint: [[8,3,3,3],[5,6,5,3],[6,9,4,4]],
  violet_vessel: [[4,3,8,5],[6,8,4,3],[5,11,6,2]],
  crimson_heart: [[4,4,3,4],[9,4,3,4],[5,8,6,3],[7,11,2,2]],
  cerulean_bell: [[6,3,4,2],[4,5,8,6],[7,12,2,2]],
};

export function BlindChipToken({
  slot,
  bossKey,
  color,
  className = "h-12 w-12",
}: {
  slot: "SMALL" | "BIG" | "BOSS";
  bossKey?: string;
  color: string;
  className?: string;
}) {
  const rects = slot === "BOSS" && bossKey ? BOSS_PIXEL_PATHS[bossKey] : undefined;
  const fallback = slot === "BOSS" && bossKey ? BOSS_SIGILS[bossKey] ?? "☠" : slot;
  return (
    <div
      style={{ backgroundColor: color }}
      className={`relative flex shrink-0 items-center justify-center rounded-full border-3 border-white/45 shadow-[inset_0_2px_4px_rgba(255,255,255,0.3),0_4px_8px_rgba(0,0,0,0.6)] select-none ${className}`}
    >
      <span className="pointer-events-none absolute inset-[2px] rounded-full border-2 border-dashed border-white/45" />
      {rects ? (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="h-[58%] w-[58%] solo-pixel">
          {rects.map(([x, y, w, h], i) => (
            <rect key={i} x={x} y={y} width={w} height={h} fill="#ffffff" />
          ))}
        </svg>
      ) : (
        <span className="relative z-10 text-center text-[8.5px] leading-none font-black uppercase tracking-tight text-white drop-shadow">
          {fallback}
        </span>
      )}
    </div>
  );
}

const TAG_STYLE: Record<string, { bg: string; fg: string; sym: string }> = {
  Uncommon: { bg: "#1f7a54", fg: "#d1fae5", sym: "U★" },
  Rare: { bg: "#b91c1c", fg: "#fee2e2", sym: "R★" },
  Negative: { bg: "#0f172a", fg: "#38bdf8", sym: "-J" },
  Foil: { bg: "#1d4ed8", fg: "#e0f2fe", sym: "✦F" },
  Holographic: { bg: "#a21caf", fg: "#fae8ff", sym: "✦H" },
  Polychrome: { bg: "#db2777", fg: "#fef08a", sym: "✦P" },
  Investment: { bg: "#b45309", fg: "#fef08a", sym: "$25" },
  Voucher: { bg: "#9a3412", fg: "#fed7aa", sym: "🎟" },
  Boss: { bg: "#4c1d95", fg: "#ede9fe", sym: "↻B" },
  Standard: { bg: "#991b1b", fg: "#fecaca", sym: "♠♦" },
  Charm: { bg: "#6b21a8", fg: "#f3e8ff", sym: "🔮" },
  Meteor: { bg: "#0369a1", fg: "#e0f2fe", sym: "🪐" },
  Buffoon: { bg: "#c2410c", fg: "#ffedd5", sym: "🃏" },
  Handy: { bg: "#0284c7", fg: "#ffffff", sym: "$H" },
  Garbage: { bg: "#dc2626", fg: "#ffffff", sym: "$D" },
  Ethereal: { bg: "#1e40af", fg: "#bfdbfe", sym: "👁" },
  Coupon: { bg: "#15803d", fg: "#dcfce7", sym: "$0" },
  Double: { bg: "#ca8a04", fg: "#fef9c3", sym: "2X" },
  Juggle: { bg: "#0d9488", fg: "#ccfbf1", sym: "+3" },
  D6: { bg: "#16a34a", fg: "#ffffff", sym: "🎲" },
  "Top-up": { bg: "#2563eb", fg: "#dbeafe", sym: "+2J" },
  Speed: { bg: "#ea580c", fg: "#ffedd5", sym: "⚡$" },
  Orbital: { bg: "#0891b2", fg: "#cffafe", sym: "+3L" },
  Economy: { bg: "#d97706", fg: "#fef3c7", sym: "2X$" },
};

export function SkipTagBadge({ tag }: { tag?: string }) {
  const s = (tag && TAG_STYLE[tag]) || { bg: "#e2e8f0", fg: "#1e293b", sym: "TAG" };
  return (
    <span
      style={{ backgroundColor: s.bg, color: s.fg }}
      className="flex h-full w-full items-center justify-center rounded-[6px] border border-white/45 text-[9.5px] leading-none font-black tracking-tighter shadow-inner select-none"
    >
      {s.sym}
    </span>
  );
}

export function VoucherPixelEmblem({ voucherKey }: { voucherKey: string }) {
  const k = voucherKey.toLowerCase();
  const accent =
    k.includes("tarot") || k.includes("crystal") || k.includes("omen") ? "#c084fc"
    : k.includes("planet") || k.includes("telescope") || k.includes("observatory") ? "#38bdf8"
    : k.includes("money") || k.includes("seed") || k.includes("sale") || k.includes("liquid") ? "#fde047"
    : k.includes("reroll") || k.includes("wasteful") || k.includes("recyclo") ? "#4ade80"
    : k.includes("antimatter") ? "#22d3ee"
    : "#fed7aa";
  return (
    <svg viewBox="0 0 20 14" shapeRendering="crispEdges" className="h-6 w-9 solo-pixel">
      <rect x="1" y="1" width="18" height="12" fill="#2c1409" />
      <rect x="2" y="2" width="16" height="10" fill="none" stroke={accent} strokeWidth="1" />
      <rect x="6" y="4" width="8" height="6" fill={accent} />
      <rect x="8" y="5" width="4" height="4" fill="#2c1409" />
    </svg>
  );
}

export function PackPixelEmblem({ packType }: { packType: Pack["packType"] }) {
  return (
    <svg viewBox="0 0 20 16" shapeRendering="crispEdges" className="h-7 w-9 solo-pixel">
      {packType === "arcana" && (
        <>
          <rect x="8" y="2" width="4" height="12" fill="#fde047" />
          <rect x="4" y="6" width="12" height="4" fill="#fde047" />
          <rect x="7" y="5" width="6" height="6" fill="#e9d5ff" />
        </>
      )}
      {packType === "celestial" && (
        <>
          <rect x="6" y="4" width="8" height="8" fill="#38bdf8" />
          <rect x="2" y="7" width="16" height="2" fill="#fde047" />
          <rect x="15" y="2" width="2" height="2" fill="#ffffff" />
        </>
      )}
      {packType === "standard" && (
        <>
          <rect x="3" y="2" width="8" height="11" fill="#ffffff" />
          <rect x="9" y="3" width="8" height="11" fill="#fee2e2" />
          <rect x="11" y="6" width="4" height="5" fill="#dc2626" />
        </>
      )}
      {packType === "buffoon" && (
        <>
          <rect x="3" y="5" width="4" height="6" fill="#ef4444" />
          <rect x="8" y="3" width="4" height="8" fill="#fde047" />
          <rect x="13" y="5" width="4" height="6" fill="#3b82f6" />
          <rect x="4" y="11" width="12" height="3" fill="#ffffff" />
        </>
      )}
      {packType === "spectral" && (
        <>
          <rect x="4" y="5" width="12" height="6" fill="#93c5fd" />
          <rect x="7" y="4" width="6" height="8" fill="#3b82f6" />
          <rect x="9" y="6" width="2" height="4" fill="#0f172a" />
        </>
      )}
    </svg>
  );
}
