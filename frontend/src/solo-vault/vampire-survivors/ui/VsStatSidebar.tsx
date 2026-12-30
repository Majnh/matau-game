import type { VsHeroStats } from "../data/catalog-characters";
import { VS_STAT_LABELS, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

interface VsStatSidebarProps {
  stats: VsHeroStats;
  lang: VsLang;
  title?: string;
}

interface RowSpec {
  key: keyof VsHeroStats;
  format: (v: number) => { text: string; tone: "pos" | "neg" | "zero" };
}

const pct = (v: number) => {
  const diff = Math.round((v - 1) * 100);
  if (diff === 0) return { text: "-", tone: "zero" as const };
  return { text: `${diff > 0 ? "+" : ""}${diff}%`, tone: diff > 0 ? ("pos" as const) : ("neg" as const) };
};

const flat = (v: number, digits = 0) => {
  if (Math.abs(v) < 0.001) return { text: "-", tone: "zero" as const };
  const s = digits > 0 ? v.toFixed(digits) : `${Math.round(v)}`;
  return { text: `${v > 0 ? "+" : ""}${s}`, tone: v > 0 ? ("pos" as const) : ("neg" as const) };
};

const GROUPS: readonly (readonly RowSpec[])[] = [
  [
    { key: "maxHp", format: (v) => ({ text: `${Math.round(v)}`, tone: v >= 100 ? "pos" : "neg" }) },
    { key: "recovery", format: (v) => flat(v, 1) },
    { key: "armor", format: (v) => flat(v) },
    { key: "moveSpeed", format: pct },
  ],
  [
    { key: "might", format: pct },
    { key: "speed", format: pct },
    { key: "duration", format: pct },
    { key: "area", format: pct },
  ],
  [
    {
      key: "cooldown",
      format: (v) => {
        const p = Math.round(v * 100);
        return p === 0 ? { text: "-", tone: "zero" } : { text: `-${p}%`, tone: "pos" };
      },
    },
    { key: "amount", format: (v) => flat(v) },
    { key: "revival", format: (v) => flat(v) },
    { key: "magnet", format: pct },
  ],
  [
    { key: "luck", format: pct },
    { key: "growth", format: pct },
    { key: "greed", format: pct },
    { key: "curse", format: pct },
  ],
  [
    { key: "reroll", format: (v) => flat(v) },
    { key: "skip", format: (v) => flat(v) },
    { key: "banish", format: (v) => flat(v) },
  ],
];

export function VsStatSidebar({ stats, lang, title }: VsStatSidebarProps) {
  return (
    <aside className="vs-panel vs-panel--dark vs-stat-sidebar">
      {title && (
        <div
          style={{
            fontSize: 12,
            fontWeight: 900,
            color: "#ffe87a",
            textAlign: "center",
            paddingBottom: 4,
            borderBottom: "1px solid rgba(230,195,78,0.3)",
            marginBottom: 4,
          }}
        >
          {title}
        </div>
      )}
      {GROUPS.map((group, gIdx) => (
        <div key={gIdx}>
          {gIdx > 0 && <div className="vs-stat-sep" />}
          {group.map((row) => {
            const meta = VS_STAT_LABELS[row.key]!;
            const formatted = row.format(stats[row.key]);
            return (
              <div key={row.key} className="vs-stat-row">
                <span className="vs-stat-label">
                  <VsSpriteIcon spriteKey={`powerup_${row.key}`} size={16} fallback={meta.icon} />
                  <span>{meta[lang]}</span>
                </span>
                <span className={`vs-stat-val vs-stat-val--${formatted.tone}`}>
                  {formatted.text}
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </aside>
  );
}
