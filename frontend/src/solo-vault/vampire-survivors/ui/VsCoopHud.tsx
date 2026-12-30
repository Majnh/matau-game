import { memo } from "react";
import type { VsCoopCameraMode } from "../../../contracts/vampire-survivors";
import type { VsHudSlotItem } from "../engine/sim-types";
import { getCoopPlayerColor } from "../render/coop-visuals";
import { formatRunClock, InventoryRow } from "./VsHud";
import { VS_COPY, type VsLang } from "./vs-i18n";
import "./vs-hud.css";

export interface VsCoopMateHud {
  slot: number;
  name: string;
  hp: number;
  maxHp: number;
  coffinProgress: number;
  connected: boolean;
}

export interface VsCoopHudSnapshot {
  level: number;
  xp: number;
  nextXp: number;
  runTimeSec: number;
  kills: number;
  gold: number;
  maxSlots: number;
  cameraMode: VsCoopCameraMode;
  weapons: VsHudSlotItem[];
  passives: VsHudSlotItem[];
  mates: VsCoopMateHud[];
}

export interface VsCoopHudProps {
  snapshot: VsCoopHudSnapshot;
  lang: VsLang;
  onOpenOptions: () => void;
}

export const VsCoopHud = memo(function VsCoopHud({ snapshot, lang, onOpenOptions }: VsCoopHudProps) {
  const t = VS_COPY[lang];
  const ratio = snapshot.nextXp > 0 ? Math.max(0, Math.min(1, snapshot.xp / snapshot.nextXp)) : 0;
  const maxSlots = Math.max(1, Math.min(6, snapshot.maxSlots));

  return (
    <div className="vs-hud">
      {/* Full-width shared team XP bar */}
      <div
        className="vs-xp-track"
        role="progressbar"
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={ratio >= 0.999 ? "vs-xp-fill vs-xp-fill--rainbow" : "vs-xp-fill"}
          style={{ width: `${(ratio * 100).toFixed(2)}%` }}
        />
        <span className="vs-xp-level">LV {snapshot.level}</span>
      </div>

      {/* Top HUD Bar: Own Slots + Teammate Strip | Clock | Kills, Gold, Camera, Gear */}
      <div className="vs-hud-bar">
        <div>
          <div className="vs-inv-grid">
            <InventoryRow items={snapshot.weapons} maxSlots={maxSlots} />
            <InventoryRow items={snapshot.passives} maxSlots={maxSlots} />
          </div>

          {snapshot.mates.length > 0 && (
            <div className="vs-coop-party-strip">
              {snapshot.mates.map((m) => {
                const color = getCoopPlayerColor(m.slot);
                const inCoffin = m.coffinProgress > 0;
                const pct = inCoffin
                  ? Math.round(Math.max(0, Math.min(1, m.coffinProgress)) * 100)
                  : Math.round(Math.max(0, Math.min(1, m.maxHp > 0 ? m.hp / m.maxHp : 0)) * 100);
                return (
                  <div
                    key={m.slot}
                    className={inCoffin ? "vs-coop-mate vs-coop-mate--coffin" : "vs-coop-mate"}
                    style={{ ["--slot-color" as string]: color }}
                  >
                    <span className="vs-coop-badge-p" style={{ width: 18, height: 18, fontSize: 9.5 }}>
                      P{m.slot + 1}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 4, fontSize: 10.5, fontWeight: 800 }}>
                        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: m.connected ? "#f8fafc" : "#fca5a5" }}>
                          {inCoffin ? "⚰ " : ""}{m.name}
                        </span>
                        <span style={{ color: inCoffin ? "#e9d5ff" : "#cbd5e1", flexShrink: 0 }}>
                          {!m.connected ? "!" : inCoffin ? `${pct}%` : `${Math.ceil(m.hp)}`}
                        </span>
                      </div>
                      <div className="vs-coop-mate-bar">
                        <div
                          className="vs-coop-mate-fill"
                          style={{
                            width: `${pct}%`,
                            background: inCoffin ? "#c084fc" : pct < 30 ? "#ef4444" : "#22c55e",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="vs-timer">{formatRunClock(snapshot.runTimeSec)}</div>

        <div className="vs-hud-right">
          <span className="vs-coop-cam-pill">
            {snapshot.cameraMode === "free" ? t.coopCamFreeShort : t.coopCamTetherShort}
          </span>
          <span className="vs-stat" title={lang === "vi" ? "Quái đã hạ" : "Kills"}>
            <span>{snapshot.kills}</span>
            <span aria-hidden="true">💀</span>
          </span>
          <span className="vs-stat" title={lang === "vi" ? "Vàng" : "Gold"}>
            <span>{snapshot.gold}</span>
            <span aria-hidden="true">🪙</span>
          </span>
          <button
            type="button"
            className="vs-pause-btn"
            onClick={onOpenOptions}
            aria-label={t.options}
            title={t.options}
          >
            ⚙
          </button>
        </div>
      </div>
    </div>
  );
});
