import { memo, useEffect, useRef, useState } from "react";
import "./vs-hud.css";
import { VsSpriteIcon } from "./VsSpriteIcon";
import { hasOwnedEvoPair } from "./VsLoadoutBar";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";

import type { VsHudSlotItem, VsHudSnapshot } from "../engine/sim-types";
export type { VsHudSlotItem, VsHudSnapshot } from "../engine/sim-types";

export interface VsHudProps {
  snapshot: VsHudSnapshot;
  lang?: "vi" | "en";
  onPause?: () => void;
}

const ITEM_GLYPHS: Record<string, string> = {
  whip: "〰",
  bloody_tear: "🩸",
  magic_wand: "✦",
  holy_wand: "✧",
  knife: "🗡",
  thousand_edge: "⚔",
  axe: "🪓",
  death_spiral: "☽",
  cross: "✝",
  heaven_sword: "✟",
  king_bible: "📖",
  unholy_vespers: "📕",
  fire_wand: "🔥",
  hellfire: "☄",
  garlic: "🧄",
  soul_eater: "👁",
  santa_water: "💧",
  la_borra: "🌊",
  runetracer: "◇",
  no_future: "◈",
  lightning_ring: "⚡",
  thunder_loop: "🌩",
  peachone: "🕊",
  ebony_wings: "🦇",
  vandalier: "🦅",
  spinach: "🌿",
  armor: "🛡",
  hollow_heart: "🖤",
  pummarola: "🍅",
  empty_tome: "📘",
  candelabrador: "🕯",
  bracer: "🧤",
  spellbinder: "🔮",
  duplicator: "💍",
  wings: "🪽",
  attract_orb: "🧲",
  clover: "🍀",
  crown: "👑",
  stone_mask: "🎭",
  skull_o_maniac: "💀",
  tiragisu: "🍰",
};

export function formatRunClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function slotSignature(items: readonly VsHudSlotItem[]): string {
  let out = "";
  for (let i = 0; i < items.length; i++) {
    const it = items[i]!;
    out += `${it.key}:${it.level}:${it.evolved ? 1 : 0};`;
  }
  return out;
}

function hudEqual(a: VsHudSnapshot, b: VsHudSnapshot): boolean {
  return (
    a.level === b.level &&
    Math.floor(a.xp) === Math.floor(b.xp) &&
    Math.floor(a.nextXp) === Math.floor(b.nextXp) &&
    Boolean(a.xpFullFlash) === Boolean(b.xpFullFlash) &&
    Math.floor(a.runTimeSec) === Math.floor(b.runTimeSec) &&
    a.kills === b.kills &&
    a.gold === b.gold &&
    a.fever === b.fever &&
    a.shield === b.shield &&
    (a.maxSlots ?? 6) === (b.maxSlots ?? 6) &&
    slotSignature(a.weapons) === slotSignature(b.weapons) &&
    slotSignature(a.passives) === slotSignature(b.passives)
  );
}

/**
 * Decouples React HUD updates from the 60 FPS Canvas rAF loop by polling at 10 Hz (100ms).
 * Only triggers a React render when visible HUD numbers or inventory slots actually change.
 */
export function useVsHudSnapshot(readSnapshot: () => VsHudSnapshot, active = true, hz = 10): VsHudSnapshot {
  const readRef = useRef(readSnapshot);
  readRef.current = readSnapshot;
  const [snap, setSnap] = useState<VsHudSnapshot>(() => readSnapshot());

  useEffect(() => {
    if (!active) return;
    const intervalMs = Math.max(50, Math.round(1000 / Math.max(1, hz)));
    const id = window.setInterval(() => {
      const next = readRef.current();
      setSnap((prev) => (hudEqual(prev, next) ? prev : next));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [active, hz]);

  return snap;
}

export function InventoryRow({
  items,
  maxSlots,
  allWeapons,
  allPassives,
}: {
  items: readonly VsHudSlotItem[];
  maxSlots: number;
  allWeapons?: readonly VsHudSlotItem[];
  allPassives?: readonly VsHudSlotItem[];
}) {
  return (
    <div className="vs-inv-row">
      {[0, 1, 2, 3, 4, 5].map((idx) => {
        const locked = idx >= maxSlots;
        const item = locked ? undefined : items[idx];
        const maxLv = item?.maxLevel ?? 8;
        const isMax = Boolean(item && (item.evolved || item.level >= maxLv));
        const paired = Boolean(item && !item.evolved && allWeapons && allPassives && hasOwnedEvoPair(item.key, allWeapons, allPassives));
        return (
          <div
            key={idx}
            className={locked ? "vs-slot vs-slot--locked" : item?.evolved ? "vs-slot vs-slot--evolved" : paired ? "vs-slot vs-slot--paired" : "vs-slot"}
            title={item ? `${(VS_WEAPONS[item.key] ?? VS_PASSIVES[item.key])?.name ?? item.key} Lv.${item.level}` : undefined}
          >
            {item && (
              <>
                <span className="vs-slot-glyph">
                  <VsSpriteIcon
                    spriteKey={`item_${item.key}`}
                    size={24}
                    fallback={item.icon ?? ITEM_GLYPHS[item.key] ?? item.key.slice(0, 2).toUpperCase()}
                  />
                </span>
                {paired && <span className="vs-slot-spark">⚡</span>}
                <span className={isMax ? "vs-slot-lv vs-slot-lv--max" : "vs-slot-lv"}>
                  {item.evolved ? "★" : item.level}
                </span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

export const VsHud = memo(function VsHud({ snapshot, lang = "vi", onPause }: VsHudProps) {
  const ratio = snapshot.nextXp > 0 ? Math.max(0, Math.min(1, snapshot.xp / snapshot.nextXp)) : 0;
  const rainbow = Boolean(snapshot.xpFullFlash || ratio >= 0.999);
  const maxSlots = Math.max(1, Math.min(6, snapshot.maxSlots ?? 6));
  const pauseLabel = lang === "vi" ? "Tạm dừng" : "Pause";

  return (
    <div className="vs-hud">
      {/* Full-width top blue XP bar + LV X top-right */}
      <div
        className="vs-xp-track"
        role="progressbar"
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={rainbow ? "vs-xp-fill vs-xp-fill--rainbow" : "vs-xp-fill"}
          style={{ width: `${(ratio * 100).toFixed(2)}%` }}
        />
        <span className="vs-xp-level">LV {snapshot.level}</span>
      </div>

      {/* Sub-header: 6+6 Slots | Pixel Timer | Kills & Gold + Pause */}
      <div className="vs-hud-bar">
        <div className="vs-inv-grid">
          <InventoryRow items={snapshot.weapons} maxSlots={maxSlots} allWeapons={snapshot.weapons} allPassives={snapshot.passives} />
          <InventoryRow items={snapshot.passives} maxSlots={maxSlots} allWeapons={snapshot.weapons} allPassives={snapshot.passives} />
        </div>

        <div className="vs-timer">
          {formatRunClock(snapshot.runTimeSec)}
          {snapshot.fever ? ` 🔥${snapshot.fever}` : ""}
          {snapshot.shield ? ` 🛡${snapshot.shield}` : ""}
        </div>

        <div className="vs-hud-right">
          <span className="vs-stat" title={lang === "vi" ? "Quái đã hạ" : "Kills"}>
            <span>{snapshot.kills}</span>
            <VsSpriteIcon spriteKey="item_skull_omaniac" size={16} fallback="💀" />
          </span>
          <span className="vs-stat" title={lang === "vi" ? "Vàng" : "Gold"}>
            <span>{snapshot.gold}</span>
            <VsSpriteIcon spriteKey="coin_gold" size={16} fallback="🪙" />
          </span>
          {onPause && (
            <button type="button" className="vs-pause-btn" onClick={onPause} aria-label={pauseLabel} title={pauseLabel}>
              ||
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
