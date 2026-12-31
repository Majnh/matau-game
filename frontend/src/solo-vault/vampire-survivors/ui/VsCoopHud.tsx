import { memo } from "react";
import type { VsCoopCameraMode } from "../../../contracts/vampire-survivors";
import type { VsHudSlotItem } from "../engine/sim-types";
import { getCoopPlayerColor } from "../render/coop-visuals";
import { formatRunClock, InventoryRow } from "./VsHud";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";
import "./vs-hud.css";

export interface VsCoopMateHud {
  slot: number;
  name: string;
  spriteKey?: string;
  hp: number;
  maxHp: number;
  coffinProgress: number;
  connected: boolean;
  isSelf?: boolean;
  weapons?: VsHudSlotItem[];
  passives?: VsHudSlotItem[];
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
  const party = snapshot.mates.length > 0 ? snapshot.mates : [];

  return (
    <div className="vs-hud">
      {/* Full-width golden-bordered shared team XP bar */}
      <div className="vs-xp-track" role="progressbar" aria-valuenow={Math.round(ratio * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className={ratio >= 0.999 ? "vs-xp-fill vs-xp-fill--rainbow" : "vs-xp-fill"} style={{ width: `${(ratio * 100).toFixed(2)}%` }} />
        <span className="vs-xp-level">{lang === "vi" ? "Cấp" : "LV"} {snapshot.level}</span>
      </div>

      {/* Top HUD Bar: 4-Player Stacked Portrait + 6x2 Slots (Exact Do Mixi Video Layout) | Clock | Kills & Gold */}
      <div className="vs-hud-bar">
        <div className="vs-coop-stack">
          {party.length > 0 ? (
            party.map((m) => {
              const color = getCoopPlayerColor(m.slot);
              const inCoffin = m.coffinProgress > 0;
              return (
                <div key={m.slot} className="vs-coop-row" style={{ ["--slot-color" as string]: color }}>
                  <div className="vs-coop-mini-hero" title={m.name}>
                    <VsSpriteIcon spriteKey={inCoffin ? "coffin" : (m.spriteKey ?? "hero_antonio")} size={26} />
                  </div>
                  <div className="vs-inv-grid vs-inv-grid--compact">
                    <InventoryRow
                      items={m.weapons ?? (m.isSelf ? snapshot.weapons : [])}
                      maxSlots={maxSlots}
                      allWeapons={m.weapons ?? (m.isSelf ? snapshot.weapons : [])}
                      allPassives={m.passives ?? (m.isSelf ? snapshot.passives : [])}
                      compact
                    />
                    <InventoryRow
                      items={m.passives ?? (m.isSelf ? snapshot.passives : [])}
                      maxSlots={maxSlots}
                      allWeapons={m.weapons ?? (m.isSelf ? snapshot.weapons : [])}
                      allPassives={m.passives ?? (m.isSelf ? snapshot.passives : [])}
                      compact
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="vs-inv-grid">
              <InventoryRow items={snapshot.weapons} maxSlots={maxSlots} />
              <InventoryRow items={snapshot.passives} maxSlots={maxSlots} />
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
            <VsSpriteIcon spriteKey="item_skull_omaniac" size={16} fallback="💀" />
          </span>
          <span className="vs-stat" title={lang === "vi" ? "Vàng" : "Gold"}>
            <span>{snapshot.gold}</span>
            <VsSpriteIcon spriteKey="coin_gold" size={16} fallback="🪙" />
          </span>
          <button type="button" className="vs-pause-btn" onClick={onOpenOptions} aria-label={t.options} title={t.options}>
            ||
          </button>
        </div>
      </div>

      {/* Bottom-Right Authentic Colored Player Name Badges (P1..P4) */}
      {party.length > 0 && (
        <div className="vs-coop-corner-tags">
          {party.map((m) => {
            const color = getCoopPlayerColor(m.slot);
            const inCoffin = m.coffinProgress > 0;
            const pct = inCoffin
              ? Math.round(Math.max(0, Math.min(1, m.coffinProgress)) * 100)
              : Math.round(Math.max(0, Math.min(1, m.maxHp > 0 ? m.hp / m.maxHp : 0)) * 100);
            return (
              <div key={m.slot} className="vs-coop-corner-tag" style={{ background: color }}>
                <span className="vs-coop-corner-name">{m.name.slice(0, 10)}</span>
                <span className="vs-coop-corner-stat">{!m.connected ? "!" : inCoffin ? `${pct}%` : `${Math.ceil(m.hp)}`}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
