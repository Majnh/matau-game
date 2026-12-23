import type { FamilyVisualMeta } from "../../themes/master-theme";

/**
 * Dual-color Balatro Arcade Flame Crest (Electric Cyan-Blue left + Blazing Red-Orange-Gold right)
 * paired with 3D extruded per-letter Polychrome MATAU wordmark (`tone_balatro_vivid_lobby.jpg`).
 */
export function MaTauFlameCrest({ subtitle }: { subtitle: string }) {
  const letters = [
    { ch: "M", fill: "from-[#C084FC] to-[#7C3AED]" },
    { ch: "A", fill: "from-[#38BDF8] to-[#0284C7]" },
    { ch: "T", fill: "from-[#4ADE80] to-[#059669]" },
    { ch: "A", fill: "from-[#FDE047] to-[#EA580C]" },
    { ch: "U", fill: "from-[#FF7A7A] to-[#DC2626]" },
  ];

  return (
    <div className="relative flex flex-col items-center select-none pt-1">
      {/* Dual Blue + Orange Pixel/Vector Arcade Flame */}
      <svg
        viewBox="0 0 180 74"
        aria-hidden="true"
        className="h-16 w-44 -mb-3 drop-shadow-[0_0_14px_rgba(255,120,0,0.45)]"
      >
        <defs>
          <linearGradient id="mtFlameLeft" x1="0" y1="1" x2="0.4" y2="0">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="55%" stopColor="#00C2FF" />
            <stop offset="100%" stopColor="#BAE6FD" />
          </linearGradient>
          <linearGradient id="mtFlameRight" x1="0.4" y1="1" x2="0.8" y2="0">
            <stop offset="0%" stopColor="#DC2626" />
            <stop offset="52%" stopColor="#FF9900" />
            <stop offset="100%" stopColor="#FFD600" />
          </linearGradient>
        </defs>
        {/* Left Cyan-Blue Flames */}
        <path
          d="M24 72 L24 50 L32 42 L30 28 L42 36 L48 18 L58 32 L64 14 L74 36 L78 72 Z"
          fill="url(#mtFlameLeft)"
        />
        <rect x="20" y="34" width="5" height="5" fill="#00C2FF" />
        <rect x="44" y="8" width="5" height="5" fill="#7DD3FC" />
        {/* Right Orange-Red-Gold Flames */}
        <path
          d="M68 72 L74 30 L88 6 L98 28 L110 4 L120 30 L132 14 L138 38 L150 26 L156 50 L156 72 Z"
          fill="url(#mtFlameRight)"
        />
        <path
          d="M78 72 L84 44 L94 26 L104 44 L114 24 L124 46 L136 36 L142 72 Z"
          fill="#FFD600"
          opacity="0.72"
        />
        <rect x="104" y="1" width="5" height="5" fill="#FFD600" />
        <rect x="148" y="16" width="5" height="5" fill="#FF9900" />
      </svg>

      {/* Chunky 3D Extruded Polychrome Wordmark */}
      <h1
        translate="no"
        className="relative z-10 flex items-center justify-center gap-0.5 rounded-xl border-2 border-[#0B0F24] bg-[#161233]/95 px-3.5 py-1 shadow-[0_5px_0_#090C1C,0_0_24px_rgba(147,51,234,0.5)]"
      >
        {letters.map((item, i) => (
          <span
            key={i}
            className={`font-display text-3xl sm:text-4xl font-extrabold tracking-wider bg-gradient-to-b ${item.fill} bg-clip-text text-transparent drop-shadow-[0_3px_0_#090A1A]`}
          >
            {item.ch}
          </span>
        ))}
      </h1>
      <p className="mt-1.5 text-[11px] font-semibold text-[#CBD5E1] text-balance text-center">
        {subtitle}
      </p>
    </div>
  );
}

/** Rising Blue or Red-Orange Flames for Left Balatro Scoreboard Boxes (`tone_balatro_vivid_table.jpg`) */
export function ScoreBoxFlames({ tone }: { tone: "cyan" | "fire" }) {
  return (
    <svg viewBox="0 0 120 26" aria-hidden="true" className="h-6 w-full -mb-1.5 pointer-events-none">
      <path
        d="M8 26 L14 14 L22 20 L30 6 L40 18 L52 3 L62 17 L74 4 L84 18 L96 7 L104 19 L112 12 L116 26 Z"
        fill={tone === "cyan" ? "#00C2FF" : "#FF4747"}
        opacity="0.88"
      />
      <path
        d="M18 26 L28 15 L38 22 L52 10 L64 21 L76 11 L90 21 L102 14 L108 26 Z"
        fill={tone === "cyan" ? "#BAE6FD" : "#FFD600"}
        opacity="0.75"
      />
    </svg>
  );
}

/** Rich Full-Card Vector Diorama Artwork for the 5 Lobby Hero Fan Cards */
export function FamilyPosterDiorama({ icon }: { icon: FamilyVisualMeta["heroIcon"] }) {
  if (icon === "dice") {
    return (
      <svg viewBox="0 0 140 110" aria-hidden="true" className="h-28 w-full">
        {/* Perspective Checkered Floor */}
        <polygon points="10,82 70,56 130,82 70,106" fill="#0EA5E9" opacity="0.28" stroke="#38BDF8" strokeWidth="1.5" />
        <line x1="40" y1="69" x2="100" y2="95" stroke="#38BDF8" strokeOpacity="0.45" />
        <line x1="100" y1="69" x2="40" y2="95" stroke="#38BDF8" strokeOpacity="0.45" />
        {/* 3D Die 1 (Cyan-Purple) */}
        <g transform="translate(22,34)">
          <polygon points="22,0 44,11 22,22 0,11" fill="#67E8F9" />
          <polygon points="0,11 22,22 22,46 0,35" fill="#0284C7" />
          <polygon points="22,22 44,11 44,35 22,46" fill="#7C3AED" />
          <circle cx="22" cy="11" r="2.6" fill="#0F172A" />
          <circle cx="10" cy="24" r="2.3" fill="#FFF" />
          <circle cx="15" cy="33" r="2.3" fill="#FFF" />
          <circle cx="33" cy="23" r="2.3" fill="#FDE047" />
          <circle cx="29" cy="33" r="2.3" fill="#FDE047" />
        </g>
        {/* 3D Die 2 (Violet-Pink) */}
        <g transform="translate(74,26)">
          <polygon points="20,0 40,10 20,20 0,10" fill="#F0ABFC" />
          <polygon points="0,10 20,20 20,42 0,32" fill="#9333EA" />
          <polygon points="20,20 40,10 40,32 20,42" fill="#06B6D4" />
          <circle cx="14" cy="10" r="2.2" fill="#1E1B4B" />
          <circle cx="26" cy="10" r="2.2" fill="#1E1B4B" />
          <circle cx="10" cy="25" r="2.3" fill="#FFF" />
          <circle cx="30" cy="22" r="2.3" fill="#FFF" />
          <circle cx="30" cy="31" r="2.3" fill="#FFF" />
        </g>
      </svg>
    );
  }
  if (icon === "crown") {
    return (
      <svg viewBox="0 0 140 110" aria-hidden="true" className="h-28 w-full">
        {/* Castle Towers */}
        <rect x="20" y="42" width="22" height="44" rx="2" fill="#475569" stroke="#94A3B8" strokeWidth="1.5" />
        <rect x="98" y="42" width="22" height="44" rx="2" fill="#475569" stroke="#94A3B8" strokeWidth="1.5" />
        <rect x="38" y="52" width="64" height="34" fill="#334155" />
        {/* Royal Shield */}
        <path d="M46 38 H94 V66 C94 84 70 96 70 96 C70 96 46 84 46 66 Z" fill="#64748B" stroke="#E2E8F0" strokeWidth="2.5" />
        <path d="M53 44 H87 V65 C87 78 70 88 70 88 C70 88 53 78 53 65 Z" fill="#1E293B" />
        {/* Golden Crown */}
        <path d="M45 36 L50 14 L62 25 L70 10 L78 25 L90 14 L95 36 Z" fill="#FFD600" stroke="#B45309" strokeWidth="2" />
        <path d="M58 68 L61 56 L67 62 L70 53 L73 62 L79 56 L82 68 Z" fill="#FFD600" />
        <circle cx="70" cy="28" r="2.8" fill="#FF4747" />
      </svg>
    );
  }
  if (icon === "pickaxe") {
    return (
      <svg viewBox="0 0 140 110" aria-hidden="true" className="h-28 w-full">
        {/* Isometric Hex Gem Board (`HEX CLASH` style) */}
        {[
          { x: 70, y: 42, fill: "#38BDF8" },
          { x: 44, y: 58, fill: "#F59E0B" },
          { x: 96, y: 58, fill: "#A855F7" },
          { x: 70, y: 74, fill: "#EC4899" },
          { x: 44, y: 86, fill: "#10B981" },
          { x: 96, y: 86, fill: "#00C2FF" },
        ].map((h, idx) => (
          <polygon
            key={idx}
            points={`${h.x},${h.y - 12} ${h.x + 18},${h.y - 4} ${h.x + 18},${h.y + 8} ${h.x},${h.y + 16} ${h.x - 18},${h.y + 8} ${h.x - 18},${h.y - 4}`}
            fill={h.fill}
            stroke="#F8FAFC"
            strokeWidth="1.6"
            opacity="0.92"
          />
        ))}
        {/* Meeple Explorers */}
        <circle cx="44" cy="30" r="6" fill="#4ADE80" stroke="#052E16" strokeWidth="1.5" />
        <path d="M34 48 L38 36 H50 L54 48 Z" fill="#22C55E" stroke="#052E16" strokeWidth="1.5" />
        <circle cx="96" cy="30" r="6" fill="#C084FC" stroke="#2E1065" strokeWidth="1.5" />
        <path d="M86 48 L90 36 H102 L106 48 Z" fill="#A855F7" stroke="#2E1065" strokeWidth="1.5" />
      </svg>
    );
  }
  if (icon === "cards") {
    return (
      <svg viewBox="0 0 140 110" aria-hidden="true" className="h-28 w-full">
        {/* Fanned Ivory Aces (`CARD ROYALE` style) */}
        <g transform="rotate(-14 55 56)">
          <rect x="30" y="20" width="44" height="64" rx="6" fill="#F5F2E8" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="35" y="34" fontSize="11" fontWeight="bold" fill="#EF4444">A</text>
          <path d="M52 44 L59 54 L52 64 L45 54 Z" fill="#EF4444" />
        </g>
        <g transform="rotate(10 84 56)">
          <rect x="60" y="18" width="46" height="66" rx="6" fill="#F5F2E8" stroke="#CBD5E1" strokeWidth="1.5" />
          <text x="65" y="32" fontSize="11" fontWeight="bold" fill="#0F172A">A</text>
          <path d="M83 40 C75 50 73 56 78 60 C81 62 85 62 88 60 C93 56 91 50 83 40 Z" fill="#1E293B" />
        </g>
        {/* Casino Chips */}
        <ellipse cx="46" cy="90" rx="16" ry="9" fill="#2563EB" stroke="#93C5FD" strokeWidth="2" />
        <ellipse cx="94" cy="92" rx="16" ry="9" fill="#EF4444" stroke="#FCA5A5" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 140 110" aria-hidden="true" className="h-28 w-full">
      {/* Neon Grid + Giant glowing Diamond Relic */}
      <polygon points="14,94 70,66 126,94" fill="#0F172A" stroke="#22D3EE" strokeWidth="1.5" opacity="0.7" />
      <polygon points="70,14 104,44 70,92 36,44" fill="#00C2FF" opacity="0.88" stroke="#E0F2FE" strokeWidth="2" />
      <polygon points="70,14 88,44 70,92 52,44" fill="#BAE6FD" opacity="0.55" />
      <polygon points="36,44 104,44 70,54" fill="#FFD600" opacity="0.45" />
    </svg>
  );
}
