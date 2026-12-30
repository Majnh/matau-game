import { arcanas } from "../data/catalog-arcanas";
import { ready as recipeReady } from "../engine/upgrades";
import { useState } from "react";
import { VS_EVOLUTION_RECIPES, VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import type { VsSimState } from "../engine/sim-types";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";
import { VsStatSidebar } from "./VsStatSidebar";

export interface VsPauseModalProps {
  sim: VsSimState;
  lang: VsLang;
  onResume: () => void;
  onOpenOptions: () => void;
  onQuit: () => void;
}

export function VsPauseModal({ sim, lang, onResume, onOpenOptions, onQuit }: VsPauseModalProps) {
  const t = VS_COPY[lang];
  const [tab, setTab] = useState<"map" | "grimoire">("grimoire");

  const ownedWeapons = new Map(sim.weapons.map((w) => [w.key, w]));
  const ownedPassives = new Set(sim.passives.map((p) => p.key));

  // Map view scale: 2800px world spans 240px minimap box
  const mapCoord = (wx: number, wy: number) => {
    const dx = Math.max(-1200, Math.min(1200, wx - sim.player.x));
    const dy = Math.max(-1200, Math.min(1200, wy - sim.player.y));
    return {
      left: `${50 + (dx / 1200) * 44}%`,
      top: `${50 + (dy / 1200) * 44}%`,
    };
  };

  return (
    <div className="vs-modal-backdrop" role="dialog" aria-modal="true" aria-label={t.pauseTitle}>
      <div className="vs-panel vs-modal-card vs-modal-card--wide">
        <div className="vs-panel-title">⏸ {t.pauseTitle}</div>

        <div className="vs-pause-grid">
          <VsStatSidebar stats={sim.stats} lang={lang} title={`LV ${sim.level}`} />

          <div
            className="vs-panel vs-panel--dark"
            style={{ display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}
          >
            <div style={{ display: "flex", gap: 6, padding: 8, borderBottom: "1px solid rgba(230,195,78,0.3)" }}>
              <button
                type="button"
                className={tab === "map" ? "vs-btn vs-btn--gold vs-btn--sm" : "vs-btn vs-btn--slate vs-btn--sm"}
                onClick={() => setTab("map")}
              >
                {t.tabMap}
              </button>
              <button
                type="button"
                className={tab === "grimoire" ? "vs-btn vs-btn--gold vs-btn--sm" : "vs-btn vs-btn--slate vs-btn--sm"}
                onClick={() => setTab("grimoire")}
              >
                {t.tabGrimoire}
              </button>
            </div>

            <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: 10 }}>
              {sim.arcanas.length > 0 && (
                <div style={{ color: "#ffe598", fontSize: 13, marginBottom: 8 }}>
                  {sim.arcanas.map((k) => arcanas[k]![1]).join(" · ")}
                </div>
              )}
              {sim.passives.length > 6 && (
                <div style={{ fontSize: 13, marginBottom: 8 }}>
                  {sim.passives
                    .slice(6)
                    .map((p) => VS_PASSIVES[p.key]!.icon + " " + VS_PASSIVES[p.key]!.name + " ×" + p.level)
                    .join(" · ")}
                </div>
              )}
              {tab === "map" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div
                    style={{
                      position: "relative",
                      height: 220,
                      background: "radial-gradient(circle, #1f3326 0%, #101815 100%)",
                      border: "2px solid #d4b85e",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      title={lang === "vi" ? "Bạn" : "You"}
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                        width: 12,
                        height: 12,
                        transform: "translate(-50%, -50%)",
                        borderRadius: "50%",
                        background: "#4ade80",
                        border: "2px solid #fff",
                        boxShadow: "0 0 8px #4ade80",
                      }}
                    />
                    {sim.markers.map((m, idx) => {
                      const pos = mapCoord(m.x, m.y);
                      const icon =
                        m.kind === "coffin"
                          ? "⚰"
                          : m.kind === "chest"
                            ? "🎁"
                            : (VS_PASSIVES[m.label ?? ""]?.icon ?? "✦");
                      return (
                        <span
                          key={`${m.kind}-${idx}`}
                          title={VS_PASSIVES[m.label ?? ""]?.name ?? m.label}
                          style={{
                            position: "absolute",
                            left: pos.left,
                            top: pos.top,
                            transform: "translate(-50%, -50%)",
                            fontSize: 16,
                            textShadow: "0 1px 4px #000",
                          }}
                        >
                          {icon}
                        </span>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 12, color: "#cbd5e1" }}>
                    {lang === "vi"
                      ? `Đồ sàn còn lại: ${sim.markers.filter((m) => m.kind === "floor_item").length} · Tiến hóa mở sau 10:00 (${sim.runTime >= 600 ? "ĐÃ MỞ!" : "Chưa tới"})`
                      : `Floor items left: ${sim.markers.filter((m) => m.kind === "floor_item").length} · Evolutions after 10:00 (${sim.runTime >= 600 ? "ACTIVE!" : "Pending"})`}
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 12, color: "#fde68a", marginBottom: 4 }}>{t.grimoireTip}</div>
                  {VS_EVOLUTION_RECIPES.map((r) => {
                    const base = VS_WEAPONS[r.baseWeapon]!;
                    const ingredients = [r.partner, r.passive, r.second].filter((k): k is string => !!k);
                    const evo = VS_WEAPONS[r.evolvedWeapon]!;
                    const hasBase = ownedWeapons.has(r.baseWeapon);
                    const hasEvo = ownedWeapons.has(r.evolvedWeapon);
                    const hasPas = ingredients.every(
                      (k) => ownedPassives.has(k) || ownedWeapons.has(k as typeof r.baseWeapon),
                    );
                    const ready = recipeReady(sim, r);
                    return (
                      <div
                        key={r.baseWeapon}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr auto 1fr auto 1.2fr",
                          alignItems: "center",
                          gap: 6,
                          padding: "6px 8px",
                          background: hasEvo
                            ? "rgba(34, 197, 94, 0.22)"
                            : ready
                              ? "rgba(234, 179, 8, 0.25)"
                              : "rgba(255,255,255,0.04)",
                          border: ready ? "1px solid #facc15" : "1px solid rgba(255,255,255,0.08)",
                          fontSize: 12,
                        }}
                      >
                        <span style={{ opacity: hasBase || hasEvo ? 1 : 0.65, fontWeight: hasBase ? 800 : 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <VsSpriteIcon spriteKey={`item_${base.key}`} size={18} fallback={base.icon} />
                          <span>{base.name}</span>
                        </span>
                        <span>+</span>
                        <span style={{ opacity: hasPas ? 1 : 0.65, fontWeight: hasPas ? 800 : 600, display: "inline-flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                          {ingredients.map((k) => {
                            const ing = (VS_PASSIVES[k] ?? VS_WEAPONS[k])!;
                            return (
                              <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                                <VsSpriteIcon spriteKey={`item_${k}`} size={16} fallback={ing.icon} />
                                <span>{ing.name}</span>
                              </span>
                            );
                          })}
                          {r.max ? " MAX" : ""}
                        </span>
                        <span>→</span>
                        <span style={{ fontWeight: 900, color: hasEvo ? "#86efac" : "#ffe082", display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <VsSpriteIcon spriteKey={`item_${evo.key}`} size={18} fallback={evo.icon} />
                          <span>{evo.name}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: "10px 14px",
            borderTop: "2px solid rgba(230,195,78,0.35)",
            display: "flex",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <button type="button" className="vs-btn vs-btn--red" onClick={onQuit}>
            {t.quitRun}
          </button>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="vs-btn vs-btn--slate" onClick={onOpenOptions}>
              ⚙ {t.options}
            </button>
            <button type="button" className="vs-btn vs-btn--green" onClick={onResume}>
              ▶ {t.resume}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
