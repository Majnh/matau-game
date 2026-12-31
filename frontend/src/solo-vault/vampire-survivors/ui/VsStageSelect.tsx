import { formatRunClock } from "./VsHud";
import { VsPages } from "./VsPages";
import { useState } from "react";
import type { VsProfile, VsStageModifiers } from "../../../contracts/vampire-survivors";
import { VS_STAGE_MAP, VS_STAGES } from "../data/catalog-stages";
import { VS_PASSIVES } from "../data/catalog-weapons";
import type { VsStageKey } from "../render/types";
import { VS_COPY, VS_MODIFIER_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface VsStageSelectProps {
  profile: VsProfile;
  lang: VsLang;
  charKey: string;
  onStart: (stageKey: VsStageKey, modifiers: VsStageModifiers) => void;
  onBack: () => void;
}

const MOD_KEYS: readonly (keyof VsStageModifiers)[] = ["hyper", "hurry", "endless", "arcanas", "limitBreak", "inverse"];

const STAGE_TILE_SPRITE: Record<VsStageKey, string> = {
  mad_forest: "tile_mad_forest",
  inlaid_library: "tile_library",
  dairy_plant: "tile_dairy",
  gallo_tower: "tile_tower",
  cappella_magna: "tile_cappella",
  moongolow: "tile_moon",
  bone_zone: "tile_bone_zone",
};

export function VsStageSelect({ profile, lang, onStart, onBack }: VsStageSelectProps) {
  const t = VS_COPY[lang];
  const [selected, setSelected] = useState<VsStageKey>("mad_forest");
  const [mods, setMods] = useState<VsStageModifiers>({
    hyper: false, hurry: false, arcanas: false, inverse: false, endless: false, limitBreak: false,
  });

  const stage = VS_STAGE_MAP[selected] ?? VS_STAGES[0]!;
  const isPlayable = profile.unlockedStages.includes(stage.key);

  const toggleMod = (key: keyof VsStageModifiers) => {
    if (!profile.unlockedModifiers.includes(key)) return;
    setMods((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <>
      <header className="vs-topbar">
        <div className="vs-gold-pill">
          <VsSpriteIcon spriteKey="coin_gold" size={24} fallback="🪙" />
          <span>{Math.floor(profile.gold).toLocaleString()}</span>
        </div>
        <button type="button" className="vs-btn vs-btn--red vs-btn--sm" onClick={onBack}>
          {t.back}
        </button>
      </header>

      <div className="vs-screen-body">
        <div className="vs-shop-layout">
          <div className="vs-panel" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            <div className="vs-panel-title">{t.stageSelectTitle}</div>
            <VsPages lang={lang} cellWidth={336} rowHeight={108} className="vs-stage-list">
              {VS_STAGES.map((st) => {
                const canPlay = profile.unlockedStages.includes(st.key);
                const record = profile.stageRecords?.[st.key];
                const isSelected = selected === st.key;
                const sec = mods.hurry && canPlay ? Math.floor(st.timeLimitSec / 2) : st.timeLimitSec;
                const clock = `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
                return (
                  <button
                    key={st.key}
                    type="button"
                    className={isSelected ? "vs-stage-card vs-stage-card--selected" : !canPlay ? "vs-stage-card vs-stage-card--locked" : "vs-stage-card"}
                    onClick={() => setSelected(st.key)}
                  >
                    <div style={{ width: 60, height: 60, border: "2px solid #e6cb5c", background: "#131822", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <VsSpriteIcon spriteKey={STAGE_TILE_SPRITE[st.key]} size={54} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 15.5, color: "#fff5b8" }}>
                        {st.name[lang]}
                      </div>
                      <div style={{ fontSize: 12.5, color: "#ffffff", marginTop: 2 }}>
                        {record ? (
                          <span style={{ color: "#fff5b8" }}>
                            {lang === "vi" ? "Kỷ lục" : "Best"} {formatRunClock(record.bestSeconds)}
                            {" · "}{lang === "vi" ? "Phá đảo" : "Clears"} ×{record.clears}
                          </span>
                        ) : canPlay ? st.subtitle[lang] : st.unlockHint[lang]}
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 6, fontSize: 11.5, color: "#fff8dc" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <VsSpriteIcon spriteKey="pickup_clock" size={14} /> {clock}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <VsSpriteIcon spriteKey="coin_gold" size={14} /> {st.goldBonus}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <VsSpriteIcon spriteKey="powerup_luck" size={14} /> {st.luckBonus}
                        </span>
                        {st.floorItems.slice(0, 8).map((fi) => (
                          <span
                            key={fi.itemKey}
                            title={VS_PASSIVES[fi.itemKey]?.name ?? fi.itemKey}
                            style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#161d2b", padding: 2, border: "1px solid #c9b562" }}
                          >
                            <VsSpriteIcon spriteKey={`item_${fi.itemKey}`} size={16} fallback={VS_PASSIVES[fi.itemKey]?.icon ?? "✦"} />
                          </span>
                        ))}
                      </div>
                    </div>
                    <div style={{ fontWeight: 900, fontSize: 12, color: canPlay ? "#c6ffce" : "#d0d5e2" }}>
                      {record?.clears ? (lang === "vi" ? "✓ ĐÃ QUA" : "✓ CLEARED") :
                        canPlay ? (lang === "vi" ? "SẴN SÀNG" : "READY") : t.locked}
                    </div>
                  </button>
                );
              })}
            </VsPages>
          </div>

          <div className="vs-panel vs-panel--dark vs-mod-bar">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              {MOD_KEYS.map((mk) => {
                const unlocked = profile.unlockedModifiers.includes(mk);
                const on = unlocked && mods[mk];
                const info = VS_MODIFIER_COPY[mk];
                return (
                  <button
                    key={mk}
                    type="button"
                    className={on ? "vs-mod-toggle vs-mod-toggle--on" : "vs-mod-toggle"}
                    disabled={!unlocked}
                    title={unlocked ? info.desc[lang] : `${info.desc[lang]} (${t.locked})`}
                    onClick={() => toggleMod(mk)}
                  >
                    <span>{unlocked ? (on ? "☑" : "☐") : "🔒"}</span>
                    <span>{info.name}</span>
                  </button>
                );
              })}
            </div>

            <button type="button" className="vs-btn vs-btn--green vs-btn--lg" disabled={!isPlayable} onClick={() => onStart(stage.key, mods)}>
              {t.startRun}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
