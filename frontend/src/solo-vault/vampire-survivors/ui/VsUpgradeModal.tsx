import { VsPages } from "./VsPages";
import { arcanas, limits } from "../data/catalog-arcanas";
import { VS_WEAPONS } from "../data/catalog-weapons";
import { addArcana, breakLimit } from "../engine/upgrades";
import { buildLevelUpChoices, recomputeStats } from "../engine/sim-progression";
import type { VsSimState } from "../engine/sim-types";
import type { VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

interface Props {
  sim: VsSimState;
  lang: VsLang;
  resume: () => void;
  sync: () => void;
}
export function VsUpgradeModal({ sim, lang, resume, sync }: Props) {
  const cards = sim.modal === "ARCANA",
    vi = lang === "vi";
  return (
    <div className="vs-modal-backdrop" role="dialog" aria-modal="true">
      <section className="vs-panel vs-modal-card vs-modal-card--wide">
        <div className="vs-panel-title">{cards ? "Arcana · " + (sim.arcanas.length + 1) + " / 3" : "Limit Break"}</div>
        <VsPages lang={lang} cellWidth={215} rowHeight={cards ? 105 : 270} className="vs-upgrades"
          style={{
            padding: 14,
            overflowY: "auto",
            display: "grid",
            gap: 10,
            gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,215px),1fr))",
          }}
        >
          {cards
            ? arcanas.map(([num, name, v, e], id) =>
                sim.arcanas.includes(id) ? null : (
                  <button
                    type="button"
                    className="vs-btn vs-btn--slate"
                    key={num}
                    style={{
                      display: "grid",
                      gap: 8,
                      whiteSpace: "normal",
                      height: "auto",
                      textAlign: "left",
                      padding: 12,
                    }}
                    onClick={() => {
                      if (addArcana(sim, id)) {
                        recomputeStats(sim);
                        resume();
                      }
                    }}
                  >
                    <strong style={{ color: "#ffe290" }}>
                      {num} · {name}
                    </strong>
                    <span style={{ fontSize: 13, lineHeight: 1.4 }}>{vi ? v : e}</span>
                  </button>
                ),
              )
            : sim.weapons.map((w) => (
                <div key={w.key} className="vs-panel vs-panel--dark" style={{ padding: 12 }}>
                  <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <VsSpriteIcon spriteKey={`item_${w.key}`} size={20} fallback={VS_WEAPONS[w.key]!.icon} />
                    <span>{VS_WEAPONS[w.key]!.name}</span>
                  </strong>
                  {(Object.keys(limits) as (keyof typeof limits)[]).map((stat) => {
                    const [v, e, step] = limits[stat];
                    const num = (n: number) => (stat === "amount" ? n : Math.round(n * 100) + "%");
                    return (
                      <button
                        type="button"
                        className="vs-btn vs-btn--slate vs-btn--sm"
                        key={stat}
                        style={{ display: "block", width: "100%", marginTop: 9 }}
                        onClick={() => {
                          breakLimit(sim, w, stat);
                          resume();
                        }}
                      >
                        {vi ? v : e} {num(w.bonus?.[stat] ?? 0)} → {num((w.bonus?.[stat] ?? 0) + step)}
                      </button>
                    );
                  })}
                </div>
              ))}
        </VsPages>
        {!cards && (
          <footer style={{ display: "flex", gap: 10, flexWrap: "wrap", padding: 12 }}>
            <button
              type="button"
              className="vs-btn vs-btn--gold"
              onClick={() => {
                breakLimit(sim);
                resume();
              }}
            >
              {vi ? "Ngẫu nhiên" : "Random"}
            </button>
            <button
              type="button"
              className="vs-btn"
              onClick={() => {
                if (!sim.levelUpChoices.length) sim.levelUpChoices = buildLevelUpChoices(sim);
                sim.modal = "LEVEL_UP";
                sync();
              }}
            >
              {vi ? "Nâng cấp thường" : "Normal level-up"}
            </button>
          </footer>
        )}
      </section>
    </div>
  );
}
