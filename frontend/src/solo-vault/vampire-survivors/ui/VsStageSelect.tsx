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
  moongolow: "tile_tower",
  bone_zone: "tile_bone_zone",
};

export function VsStageSelect({ profile, lang, onStart, onBack }: VsStageSelectProps) {
  const t = VS_COPY[lang];
  const [selected, setSelected] = useState<VsStageKey>("mad_forest");
  const [mods, setMods] = useState<VsStageModifiers>({
    hyper: false,
    hurry: false,
    arcanas: false,
    inverse: false,
    endless: false,
    limitBreak: false,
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
        <div className="vs-topbar-group" />
        <div className="vs-topbar-group">
          <div className="vs-gold-pill">
            <span aria-hidden="true">🪙</span>
            <span>{Math.floor(profile.gold).toLocaleString()}</span>
          </div>
          <button type="button" className="vs-btn vs-btn--red vs-btn--sm" onClick={onBack}>
            {t.back}
          </button>
        </div>
      </header>

      <div className="vs-screen-body">
        <div className="vs-shop-layout">
          <div className="vs-panel" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            <div className="vs-panel-title">{t.stageSelectTitle}</div>
            <div className="vs-stage-list">
              {VS_STAGES.map((st) => {
                const canPlay = profile.unlockedStages.includes(st.key);
                const isSelected = selected === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    className={
                      isSelected
                        ? "vs-stage-card vs-stage-card--selected"
                        : !canPlay
                          ? "vs-stage-card vs-stage-card--locked"
                          : "vs-stage-card"
                    }
                    onClick={() => setSelected(st.key)}
                  >
                    <div
                      style={{
                        width: 64,
                        height: 64,
                        border: "2px solid #e6c34e",
                        background: "#131822",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <VsSpriteIcon spriteKey={STAGE_TILE_SPRITE[st.key]} size={56} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 16, color: "#fff3b0" }}>
                        {st.name[lang]} {!canPlay && <span style={{ fontSize: 12, color: "#fca5a5" }}>🔒</span>}
                      </div>
                      <div style={{ fontSize: 12.5, color: "#e5e9f5", marginTop: 3 }}>
                        {canPlay ? st.subtitle[lang] : st.unlockHint[lang]}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 6,
                          marginTop: 6,
                          fontSize: 11,
                          color: "#cbd5e1",
                        }}
                      >
                        <span>
                          ⏱{" "}
                          {(() => {
                            const sec = mods.hurry && canPlay ? Math.floor(st.timeLimitSec / 2) : st.timeLimitSec;
                            return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
                          })()}
                        </span>
                        <span>🪙 {st.goldBonus}</span>
                        <span>🍀 {st.luckBonus}</span>
                        {st.floorItems.map((fi) => (
                          <span
                            key={fi.itemKey}
                            title={VS_PASSIVES[fi.itemKey]?.name ?? fi.itemKey}
                            style={{ background: "#182032", padding: "1px 5px", border: "1px solid #6b7694" }}
                          >
                            {VS_PASSIVES[fi.itemKey]?.icon ?? "✦"}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div style={{ fontWeight: 900, fontSize: 12, color: canPlay ? "#86efac" : "#94a3b8" }}>
                      {canPlay ? (lang === "vi" ? "SẴN SÀNG" : "READY") : t.locked}
                    </div>
                  </button>
                );
              })}
            </div>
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

            <button
              type="button"
              className="vs-btn vs-btn--green vs-btn--lg"
              disabled={!isPlayable}
              onClick={() => onStart(stage.key, mods)}
            >
              ▶ {t.startRun}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
