import { useEffect, useState } from "react";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import type { VsChestRewardItem, VsPendingChest } from "../engine/sim-types";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface VsChestModalProps {
  chest: VsPendingChest;
  lang: VsLang;
  openerSpriteKey?: string;
  openerName?: string;
  onDone: () => void;
}

const REEL_SPRITES = [
  "item_whip", "item_magic_wand", "item_knife", "item_axe", "item_cross",
  "item_king_bible", "item_fire_wand", "item_garlic", "item_santa_water",
  "item_runetracer", "item_lightning_ring", "item_spinach", "item_empty_tome",
  "item_clover", "item_crown", "coin_gold",
];

const BEAM_PRESETS: Record<1 | 3 | 5, { angle: number; color: string }[]> = {
  1: [{ angle: 0, color: "linear-gradient(180deg, rgba(36,72,255,0.88), rgba(66,138,255,0.28))" }],
  3: [
    { angle: -20, color: "linear-gradient(180deg, rgba(235,168,94,0.86), rgba(235,168,94,0.24))" },
    { angle: 0, color: "linear-gradient(180deg, rgba(235,62,118,0.9), rgba(235,62,118,0.26))" },
    { angle: 20, color: "linear-gradient(180deg, rgba(235,168,94,0.86), rgba(235,168,94,0.24))" },
  ],
  5: [
    { angle: -32, color: "linear-gradient(180deg, rgba(238,238,84,0.88), rgba(238,238,84,0.22))" },
    { angle: -16, color: "linear-gradient(180deg, rgba(235,168,94,0.88), rgba(235,168,94,0.24))" },
    { angle: 0, color: "linear-gradient(180deg, rgba(235,62,118,0.92), rgba(235,62,118,0.26))" },
    { angle: 16, color: "linear-gradient(180deg, rgba(235,168,94,0.88), rgba(235,168,94,0.24))" },
    { angle: 32, color: "linear-gradient(180deg, rgba(238,238,84,0.88), rgba(238,238,84,0.22))" },
  ],
};

const COIN_ARCS = [
  { cx: "-148px", cy: "-270px", d: "0s" }, { cx: "-96px", cy: "-330px", d: "0.14s" },
  { cx: "-42px", cy: "-360px", d: "0.3s" }, { cx: "38px", cy: "-350px", d: "0.1s" },
  { cx: "98px", cy: "-320px", d: "0.24s" }, { cx: "152px", cy: "-265px", d: "0.4s" },
  { cx: "-126px", cy: "-205px", d: "0.55s" }, { cx: "126px", cy: "-210px", d: "0.68s" },
];

function getRewardVisual(item: VsChestRewardItem, lang: VsLang) {
  if (item.kind === "amulet") return { spriteKey: "pickup_amulet", icon: "🧿", name: VS_COPY[lang].coopAmuletName, badge: lang === "vi" ? "Cả đội +1" : "ALL +1" };
  if (item.kind === "evo" || item.kind === "weapon") {
    const def = VS_WEAPONS[item.key];
    return { spriteKey: `item_${item.key}`, icon: def?.icon ?? "⚔", name: def?.name ?? item.key, badge: item.kind === "evo" ? (lang === "vi" ? "TIẾN HÓA!" : "EVOLVED!") : `LV ${item.newLevel}` };
  }
  if (item.kind === "passive") {
    const def = VS_PASSIVES[item.key];
    return { spriteKey: `item_${item.key}`, icon: def?.icon ?? "✦", name: def?.name ?? item.key, badge: `LV ${item.newLevel}` };
  }
  return { spriteKey: "coin_gold", icon: "🪙", name: lang === "vi" ? "Kho Báu Vàng" : "Gold Hoard", badge: `+${item.goldValue ?? 50}g` };
}

export function VsChestModal({ chest, lang, openerSpriteKey, openerName, onDone }: VsChestModalProps) {
  const t = VS_COPY[lang];
  const [phase, setPhase] = useState<"opening" | "revealed">("opening");
  const [shownCount, setShownCount] = useState(0);
  const [reelTick, setReelTick] = useState(0);
  const [displayGold, setDisplayGold] = useState(0);

  const isPenta = chest.tier === 5;
  const isTriple = chest.tier === 3;
  const title = isPenta ? t.chestTitle5 : isTriple ? t.chestTitle3 : t.chestTitle1;
  const stepMs = isPenta ? 520 : isTriple ? 440 : 340;
  const beams = BEAM_PRESETS[chest.tier] ?? BEAM_PRESETS[1];

  useEffect(() => {
    if (phase !== "opening") return;
    const spinId = window.setInterval(() => setReelTick((n) => n + 1), 65);
    const goldId = window.setInterval(() => {
      setDisplayGold((g) => Math.min(chest.bonusGold, +(g + Math.max(0.47, chest.bonusGold / 28)).toFixed(2)));
    }, 55);
    let count = 0;
    const revealId = window.setInterval(() => {
      count++;
      setShownCount(count);
      if (count >= chest.items.length) {
        window.clearInterval(revealId);
        setDisplayGold(chest.bonusGold);
        setPhase("revealed");
      }
    }, stepMs);
    return () => {
      window.clearInterval(spinId);
      window.clearInterval(goldId);
      window.clearInterval(revealId);
    };
  }, [phase, chest.items.length, chest.bonusGold, stepMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Escape" || e.code === "Enter") {
        e.preventDefault();
        if (phase !== "revealed") { setShownCount(chest.items.length); setDisplayGold(chest.bonusGold); setPhase("revealed"); }
        else onDone();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, chest.items.length, chest.bonusGold, onDone]);

  const skipOrClose = () => {
    if (phase !== "revealed") { setShownCount(chest.items.length); setDisplayGold(chest.bonusGold); setPhase("revealed"); }
    else onDone();
  };

  return (
    <div className="vs-modal-backdrop vs-modal-backdrop--live" role="dialog" aria-modal="true" aria-label={title}>
      <div className="vs-chest-wrap">
        <div className="vs-panel" style={{ overflow: "hidden" }}>
          <div className={isPenta ? "vs-chest-stage vs-chest-stage--penta" : "vs-chest-stage"}>
            <div className="vs-chest-beams">
              {beams.map((b, bi) => (
                <div key={bi} className="vs-chest-beam" style={{ background: b.color, transform: `translateX(-50%) rotate(${b.angle}deg)` }}>
                  {phase === "opening" && (
                    <div className="vs-chest-reel">
                      {[0, 1, 2, 3, 4].map((slot) => (
                        <VsSpriteIcon key={slot} spriteKey={REEL_SPRITES[(reelTick + bi * 3 + slot * 2) % REEL_SPRITES.length]!} size={26} />
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {COIN_ARCS.map((c, i) => (
                <span key={i} className="vs-chest-coin" style={{ ["--cx" as string]: c.cx, ["--cy" as string]: c.cy, animationDelay: c.d, background: i % 3 === 0 ? "#d8e2f0" : "#ffe047" }} />
              ))}
            </div>

            <div style={{ position: "relative", zIndex: 3, textAlign: "center" }}>
              <div className="vs-pixel-title" style={{ fontSize: isPenta ? 22 : 18, color: "#fff176" }}>{title}</div>
              {isPenta && (
                <div style={{ fontSize: 12, fontWeight: 900, color: "#7dd3fc", marginTop: 3 }}>
                  ✦ ✦ {lang === "vi" ? "TRÚNG LỚN" : "DISCO JACKPOT"} ×5 ✦ ✦
                </div>
              )}
            </div>

            <div className="vs-chest-beam-row">
              {chest.items.slice(0, shownCount).map((item, idx) => {
                const vis = getRewardVisual(item, lang);
                return (
                  <div key={`${item.key}-${idx}`} className={item.kind === "evo" ? "vs-chest-reward vs-chest-reward--evo" : "vs-chest-reward"}>
                    <div style={{ display: "flex", justifyContent: "center" }}>
                      <VsSpriteIcon spriteKey={vis.spriteKey} size={40} fallback={vis.icon} />
                    </div>
                    <div style={{ fontWeight: 900, fontSize: 12, color: "#fff8dc", marginTop: 4 }}>{vis.name}</div>
                    <div className={item.kind === "evo" ? "vs-tag vs-tag--evo" : "vs-tag vs-tag--lv"} style={{ marginTop: 4 }}>
                      {vis.badge}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ position: "relative", zIndex: 3, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <div style={{ transform: phase === "opening" ? "scale(1.18) rotate(-2deg)" : "scale(1.06)", transition: "transform 160ms ease" }}>
                <VsSpriteIcon spriteKey={shownCount > 0 || phase === "opening" ? "chest_open" : "chest"} size={74} fallback="🎁" />
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 22, fontWeight: 900, color: "#ffffff", textShadow: "2px 2px 0 #000" }}>
                <span>{displayGold.toFixed(2)}</span>
                <VsSpriteIcon spriteKey="coin_gold" size={22} fallback="🪙" />
              </div>
              <button type="button" className={phase === "revealed" ? "vs-btn vs-btn--green vs-btn--lg" : "vs-btn vs-btn--gold"} onClick={skipOrClose}>
                {phase === "revealed" ? t.done : t.skip}
              </button>
              <span style={{ fontSize: 11, color: "#e5e8f8", opacity: 0.9 }}>{t.skipHint}</span>
            </div>
          </div>
        </div>

        {openerSpriteKey && (
          <div className="vs-chest-opener">
            <VsSpriteIcon spriteKey={openerSpriteKey} size={76} />
            {openerName && <span style={{ fontSize: 12, fontWeight: 900, color: "#fff8dc", textShadow: "1px 1px 0 #000" }}>{openerName}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
