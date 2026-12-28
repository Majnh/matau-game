import type { ReactNode } from "react";

/**
 * Crisp 8-bit pixel-art illustrations (24x28 grid, crispEdges) for all 22 Tarots, 12 Planets & 17 Spectrals
 * Harmonized with Balatro's Jokers.png & Enhancers.png pixel density.
 */
const px = (rects: [number, number, number, number, string][]): ReactNode =>
  rects.map(([x, y, w, h, fill], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />);

const TAROT_SCENES: Record<string, [number, number, number, number, string][]> = {
  "The Fool": [[0,20,11,8,"#6b4f2c"],[9,6,6,5,"#f3b958"],[10,11,4,7,"#fe5f55"],[6,9,11,2,"#4a3214"],[15,6,4,4,"#d97706"],[8,18,2,3,"#2c2111"],[12,18,2,3,"#2c2111"],[18,3,4,4,"#fde047"]],
  "The Magician": [[4,21,16,3,"#5c3d1e"],[9,6,6,5,"#fef08a"],[10,4,4,2,"#009dff"],[8,11,8,10,"#dc2626"],[10,13,4,8,"#fef2f2"],[18,5,2,9,"#fef9c3"],[6,19,3,2,"#f59e0b"],[14,19,4,2,"#38bdf8"]],
  "The High Priestess": [[3,4,4,21,"#1e293b"],[17,4,4,21,"#e2e8f0"],[9,7,6,5,"#93c5fd"],[8,12,8,11,"#2563eb"],[10,15,4,5,"#fef08a"],[8,23,8,3,"#facc15"]],
  "The Empress": [[8,4,8,3,"#f59e0b"],[9,7,6,5,"#fde68a"],[7,12,10,11,"#16a34a"],[13,15,7,7,"#fe5f55"],[15,17,3,3,"#fff1f2"],[3,18,4,7,"#eab308"]],
  "The Emperor": [[5,8,14,16,"#57534e"],[9,4,6,3,"#facc15"],[9,7,6,5,"#fed7aa"],[7,12,10,11,"#b91c1c"],[17,11,2,9,"#f59e0b"],[16,9,4,3,"#fde047"]],
  "The Hierophant": [[11,3,2,19,"#d97706"],[7,6,10,2,"#f59e0b"],[8,10,8,2,"#f59e0b"],[5,16,5,8,"#2563eb"],[14,16,5,8,"#dc2626"],[9,13,6,9,"#fef3c7"]],
  "The Lovers": [[9,3,6,5,"#fde047"],[6,7,12,3,"#fb923c"],[4,14,6,10,"#e11d48"],[14,14,6,10,"#0284c7"],[10,11,4,4,"#fe5f55"]],
  "The Chariot": [[5,5,14,3,"#1d4ed8"],[6,8,2,8,"#94a3b8"],[16,8,2,8,"#94a3b8"],[9,9,6,7,"#cbd5e1"],[4,16,16,6,"#475569"],[3,20,4,5,"#f59e0b"],[17,20,4,5,"#f59e0b"]],
  Justice: [[11,4,2,18,"#b45309"],[5,8,14,2,"#f59e0b"],[4,10,4,6,"#fde047"],[16,10,4,6,"#fde047"],[7,22,10,3,"#78350f"],[10,13,4,8,"#93c5fd"]],
  "The Hermit": [[9,6,7,19,"#475569"],[10,8,4,4,"#fed7aa"],[5,9,2,16,"#78350f"],[3,11,5,6,"#fef08a"],[4,12,3,4,"#f59e0b"]],
  "The Wheel of Fortune": [[6,6,12,12,"#d97706"],[8,8,8,8,"#fef3c7"],[11,4,2,16,"#7c2d12"],[4,11,16,2,"#7c2d12"],[10,10,4,4,"#2563eb"],[7,21,10,3,"#9333ea"]],
  Strength: [[9,4,6,2,"#38bdf8"],[9,7,5,5,"#fed7aa"],[8,12,6,11,"#f8fafc"],[12,14,8,8,"#d97706"],[13,12,6,3,"#b45309"],[17,16,3,2,"#fef3c7"]],
  "The Hanged Man": [[4,4,16,3,"#78350f"],[11,7,2,5,"#a16207"],[8,12,8,7,"#2563eb"],[9,19,6,5,"#fde047"],[7,20,10,3,"#fef08a"]],
  Death: [[8,6,8,7,"#f1f5f9"],[9,8,2,2,"#0f172a"],[13,8,2,2,"#0f172a"],[7,13,10,12,"#1e293b"],[17,4,2,21,"#78350f"],[9,4,9,3,"#cbd5e1"]],
  Temperance: [[9,5,6,5,"#fde68a"],[5,8,14,4,"#f87171"],[8,10,8,13,"#f8fafc"],[5,13,4,4,"#f59e0b"],[15,17,4,4,"#f59e0b"],[9,14,6,4,"#38bdf8"]],
  "The Devil": [[6,4,3,4,"#dc2626"],[15,4,3,4,"#dc2626"],[8,7,8,6,"#1f2937"],[9,9,2,2,"#ef4444"],[13,9,2,2,"#ef4444"],[7,13,10,9,"#374151"],[4,22,16,2,"#9ca3af"]],
  "The Tower": [[7,7,10,18,"#57534e"],[6,5,12,3,"#eab308"],[15,3,6,3,"#fef08a"],[13,6,5,3,"#f97316"],[3,11,5,4,"#ef4444"],[10,15,4,5,"#1c1917"]],
  "The Star": [[10,4,4,10,"#fde047"],[7,7,10,4,"#fde047"],[4,5,3,3,"#fef08a"],[17,6,3,3,"#fef08a"],[3,19,18,6,"#0284c7"],[8,16,8,4,"#38bdf8"]],
  "The Moon": [[7,4,10,9,"#fde047"],[11,5,6,7,"#d2ba89"],[3,14,5,11,"#475569"],[16,14,5,11,"#475569"],[8,21,8,4,"#1d4ed8"]],
  "The Sun": [[7,5,10,10,"#facc15"],[5,9,14,2,"#f97316"],[11,3,2,14,"#f97316"],[8,17,3,8,"#16a34a"],[13,17,3,8,"#16a34a"],[7,16,4,3,"#eab308"],[13,16,4,3,"#eab308"]],
  Judgement: [[9,4,6,5,"#fef08a"],[5,7,14,3,"#93c5fd"],[11,9,2,8,"#eab308"],[8,16,8,3,"#f59e0b"],[4,20,16,5,"#475569"]],
  "The World": [[5,4,14,20,"#16a34a"],[8,7,8,14,"#d2ba89"],[10,9,4,10,"#7c3aed"],[3,3,3,3,"#eab308"],[18,3,3,3,"#dc2626"],[3,22,3,3,"#2563eb"],[18,22,3,3,"#f59e0b"]],
};

const PLANET_CFG: Record<string, { c1: string; c2: string; c3: string; ring?: string; band?: string; size?: number }> = {
  Mercury: { c1: "#d6d3d1", c2: "#78716c", c3: "#44403c", size: 8 },
  Venus: { c1: "#fef08a", c2: "#eab308", c3: "#a16207", band: "#fde047", size: 10 },
  Earth: { c1: "#38bdf8", c2: "#1d4ed8", c3: "#1e3a8a", band: "#22c55e", size: 10 },
  Mars: { c1: "#fca5a5", c2: "#dc2626", c3: "#7f1d1d", band: "#fef2f2", size: 9 },
  Jupiter: { c1: "#fed7aa", c2: "#ea580c", c3: "#7c2d12", band: "#fef3c7", size: 12 },
  Saturn: { c1: "#fde68a", c2: "#d97706", c3: "#78350f", ring: "#fcd34d", size: 10 },
  Uranus: { c1: "#a5f3fc", c2: "#06b6d4", c3: "#164e63", ring: "#67e8f9", size: 10 },
  Neptune: { c1: "#93c5fd", c2: "#2563eb", c3: "#172554", band: "#60a5fa", size: 10 },
  Pluto: { c1: "#e7e5e4", c2: "#a8a29e", c3: "#57534e", band: "#fecdd3", size: 7 },
  "Planet X": { c1: "#e9d5ff", c2: "#7e22ce", c3: "#3b0764", ring: "#f43f5e", size: 11 },
  Ceres: { c1: "#cbd5e1", c2: "#64748b", c3: "#334155", size: 8 },
  Eris: { c1: "#fecdd3", c2: "#e11d48", c3: "#4c0519", ring: "#fda4af", size: 10 },
};

const SPECTRAL_SCENES: Record<string, [number, number, number, number, string][]> = {
  Familiar: [[6,6,3,4,"#f43f5e"],[15,6,3,4,"#f43f5e"],[7,10,10,10,"#8b5cf6"],[9,13,2,2,"#fef08a"],[13,13,2,2,"#fef08a"],[9,17,6,2,"#f43f5e"]],
  Grim: [[6,7,12,10,"#e2e8f0"],[8,10,3,3,"#0f172a"],[13,10,3,3,"#0f172a"],[9,17,6,5,"#cbd5e1"],[10,18,1,4,"#0f172a"],[13,18,1,4,"#0f172a"]],
  Incantation: [[6,5,12,18,"#fef3c7"],[4,4,16,2,"#d97706"],[4,22,16,2,"#d97706"],[8,9,8,2,"#7c3aed"],[8,13,6,2,"#2563eb"],[8,17,8,2,"#db2777"]],
  Talisman: [[6,6,12,16,"#f59e0b"],[8,8,8,12,"#fde047"],[10,11,4,6,"#b45309"]],
  Aura: [[5,5,14,18,"#ec4899"],[7,7,10,14,"#38bdf8"],[9,9,6,10,"#fde047"],[10,11,4,6,"#ffffff"]],
  Wraith: [[7,5,10,18,"#312e81"],[9,8,6,6,"#0f172a"],[10,10,1,2,"#38bdf8"],[13,10,1,2,"#38bdf8"],[5,20,14,4,"#6366f1"]],
  Sigil: [[5,6,6,7,"#ef4444"],[13,6,6,7,"#38bdf8"],[5,15,6,7,"#22c55e"],[13,15,6,7,"#f59e0b"],[10,11,4,6,"#ffffff"]],
  Ouija: [[6,6,12,16,"#d6d3d1"],[9,10,6,6,"#1e1b4b"],[11,12,2,2,"#38bdf8"],[10,19,4,2,"#44403c"]],
  Ectoplasm: [[8,5,8,4,"#94a3b8"],[6,9,12,14,"#22d3ee"],[8,12,8,9,"#a855f7"],[10,14,3,3,"#ecfeff"]],
  Immolate: [[6,12,12,12,"#dc2626"],[8,7,8,14,"#f97316"],[10,11,4,10,"#fde047"]],
  Ankh: [[9,4,6,7,"#facc15"],[11,6,2,3,"#141f4d"],[6,11,12,3,"#facc15"],[11,11,2,13,"#facc15"]],
  "Deja Vu": [[4,7,7,14,"#ef4444"],[13,7,7,14,"#fb7185"],[6,10,3,8,"#ffe4e6"],[15,10,3,8,"#ffe4e6"]],
  Hex: [[6,7,12,14,"#ec4899"],[8,5,8,18,"#38bdf8"],[9,10,6,8,"#fde047"]],
  Trance: [[5,5,14,18,"#0284c7"],[7,8,10,12,"#38bdf8"],[9,11,6,6,"#bae6fd"],[11,13,2,2,"#0c4a6e"]],
  Medium: [[6,6,12,12,"#a855f7"],[8,8,5,5,"#e9d5ff"],[7,18,10,5,"#d97706"]],
  Cryptid: [[5,7,5,14,"#0ea5e9"],[10,6,5,15,"#38bdf8"],[14,8,5,14,"#7dd3fc"]],
  "Black Hole": [[4,7,16,14,"#f97316"],[6,6,12,16,"#7e22ce"],[8,9,8,10,"#020617"],[7,13,10,2,"#fde047"]],
};

export function ConsumablePixelArt({ set, itemKey }: { set: "tarot" | "planet" | "spectral"; itemKey: string }) {
  if (set === "planet") {
    const p = PLANET_CFG[itemKey] ?? PLANET_CFG.Mercury!;
    const s = p.size ?? 10;
    const x0 = Math.floor((24 - s) / 2);
    const y0 = Math.floor((28 - s) / 2);
    return (
      <svg viewBox="0 0 24 28" shapeRendering="crispEdges" className="h-full w-full solo-pixel">
        <rect width="24" height="28" fill="#070e17" />
        {px([[3,4,1,1,"#fff"],[19,5,1,1,"#93c5fd"],[5,22,1,1,"#fde047"],[20,21,1,1,"#fff"],[14,3,1,1,"#fff"]])}
        {p.ring && <rect x={2} y={13} width={20} height={3} fill={p.ring} opacity="0.55" />}
        <rect x={x0} y={y0} width={s} height={s} fill={p.c2} />
        <rect x={x0 + 1} y={y0 + 1} width={Math.max(3, s - 4)} height={Math.max(3, s - 4)} fill={p.c1} />
        <rect x={x0 + s - 3} y={y0 + 2} width={3} height={s - 2} fill={p.c3} />
        {p.band && <rect x={x0} y={y0 + Math.floor(s / 2)} width={s} height={2} fill={p.band} />}
        {p.ring && <rect x={3} y={14} width={18} height={2} fill={p.ring} />}
      </svg>
    );
  }

  if (set === "tarot") {
    const scene = TAROT_SCENES[itemKey] ?? TAROT_SCENES["The Fool"]!;
    return (
      <svg viewBox="0 0 24 28" shapeRendering="crispEdges" className="h-full w-full solo-pixel">
        <rect width="24" height="28" fill="#efe2c4" />
        <rect x="1" y="1" width="22" height="26" fill="none" stroke="#85653b" strokeWidth="1" />
        <rect x="2" y="2" width="20" height="8" fill="#c7dded" />
        {px(scene)}
      </svg>
    );
  }

  const scene = SPECTRAL_SCENES[itemKey] ?? SPECTRAL_SCENES.Hex!;
  return (
    <svg viewBox="0 0 24 28" shapeRendering="crispEdges" className="h-full w-full solo-pixel">
      <rect width="24" height="28" fill="#0d132b" />
      <rect x="1" y="1" width="22" height="26" fill="none" stroke="#4f6bed" strokeWidth="1" />
      {px([[3,3,1,1,"#7dd3fc"],[20,4,1,1,"#c084fc"],[4,24,1,1,"#c084fc"],[19,23,1,1,"#7dd3fc"]])}
      {px(scene)}
    </svg>
  );
}
