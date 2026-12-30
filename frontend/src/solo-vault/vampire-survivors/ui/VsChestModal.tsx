import { useEffect, useState } from "react";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import type { VsChestRewardItem, VsPendingChest } from "../engine/sim-types";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface VsChestModalProps {
  chest: VsPendingChest;
  lang: VsLang;
  onDone: () => void;
}

function getRewardVisual(item: VsChestRewardItem, lang: VsLang) {
  if (item.kind === "amulet") {
    return {
      spriteKey: "pickup_amulet",
      icon: "🧿",
      name: VS_COPY[lang].coopAmuletName,
      badge: lang === "vi" ? "Cả đội +1" : "ALL +1",
    };
  }
  if (item.kind === "evo" || item.kind === "weapon") {
    const def = VS_WEAPONS[item.key];
    return {
      spriteKey: `item_${item.key}`,
      icon: def?.icon ?? "⚔",
      name: def?.name ?? item.key,
      badge: item.kind === "evo" ? (lang === "vi" ? "TIẾN HÓA!" : "EVOLVED!") : `LV ${item.newLevel}`,
    };
  }
  if (item.kind === "passive") {
    const def = VS_PASSIVES[item.key];
    return {
      spriteKey: `item_${item.key}`,
      icon: def?.icon ?? "✦",
      name: def?.name ?? item.key,
      badge: `LV ${item.newLevel}`,
    };
  }
  return {
    spriteKey: "coin_gold",
    icon: "🪙",
    name: lang === "vi" ? "Kho Báu Vàng" : "Gold Hoard",
    badge: `+${item.goldValue ?? 50}g`,
  };
}

export function VsChestModal({ chest, lang, onDone }: VsChestModalProps) {
  const t = VS_COPY[lang];
  const [phase, setPhase] = useState<"closed" | "opening" | "revealed">("opening");
  const [shownCount, setShownCount] = useState(0);
  const [displayGold, setDisplayGold] = useState(0);

  const isPenta = chest.tier === 5;
  const isTriple = chest.tier === 3;
  const title = isPenta ? t.chestTitle5 : isTriple ? t.chestTitle3 : t.chestTitle1;
  const stepMs = isPenta ? 520 : isTriple ? 440 : 320;

  useEffect(() => {
    if (phase !== "opening") return;
    let count = 0;
    const timer = window.setInterval(() => {
      count++;
      setShownCount(count);
      setDisplayGold(Math.round((chest.bonusGold * Math.min(count, chest.items.length)) / Math.max(1, chest.items.length)));
      if (count >= chest.items.length) {
        window.clearInterval(timer);
        setDisplayGold(chest.bonusGold);
        setPhase("revealed");
      }
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [phase, chest.items.length, chest.bonusGold, stepMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Escape" || e.code === "Enter") {
        e.preventDefault();
        if (phase !== "revealed") {
          setShownCount(chest.items.length);
          setDisplayGold(chest.bonusGold);
          setPhase("revealed");
        } else {
          onDone();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, chest.items.length, chest.bonusGold, onDone]);

  const skipOrClose = () => {
    if (phase !== "revealed") {
      setShownCount(chest.items.length);
      setDisplayGold(chest.bonusGold);
      setPhase("revealed");
    } else {
      onDone();
    }
  };

  return (
    <div className="vs-modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="vs-panel vs-modal-card">
        <div className={isPenta ? "vs-chest-stage vs-chest-stage--penta" : "vs-chest-stage"}>
          <div className="vs-chest-rays" />

          {/* Fireworks / Coin fountain dots */}
          <div style={{ position: "relative", zIndex: 2, textAlign: "center" }}>
            <div
              className="vs-pixel-title"
              style={{
                fontSize: isPenta ? 24 : 20,
                color: isPenta ? "#fff176" : "#ffe066",
              }}
            >
              {title}
            </div>
            {isPenta && (
              <div style={{ fontSize: 12, fontWeight: 900, color: "#7dd3fc", marginTop: 4 }}>
                ✦ ✦ {lang === "vi" ? "TRÚNG LỚN" : "DISCO JACKPOT"} ×5 ✦ ✦
              </div>
            )}
          </div>

          <div className="vs-chest-beam-row">
            {chest.items.slice(0, shownCount).map((item, idx) => {
              const vis = getRewardVisual(item, lang);
              return (
                <div
                  key={`${item.key}-${idx}`}
                  className={item.kind === "evo" ? "vs-chest-reward vs-chest-reward--evo" : "vs-chest-reward"}
                >
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <VsSpriteIcon spriteKey={vis.spriteKey} size={40} fallback={vis.icon} />
                  </div>
                  <div style={{ fontWeight: 900, fontSize: 12.5, color: "#fff8dc", marginTop: 4 }}>
                    {vis.name}
                  </div>
                  <div
                    className={item.kind === "evo" ? "vs-tag vs-tag--evo" : "vs-tag vs-tag--lv"}
                    style={{ marginTop: 5 }}
                  >
                    {vis.badge}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ position: "relative", zIndex: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <div
              style={{
                transform: phase === "opening" ? "scale(1.16) rotate(-3deg)" : "scale(1)",
                transition: "transform 180ms ease",
              }}
            >
              <VsSpriteIcon spriteKey="chest" size={64} fallback="🎁" />
            </div>

            <div className="vs-gold-pill">
              <span aria-hidden="true">🪙</span>
              <span>+{displayGold.toLocaleString()}</span>
            </div>

            <button
              type="button"
              className={phase === "revealed" ? "vs-btn vs-btn--green vs-btn--lg" : "vs-btn vs-btn--gold"}
              onClick={skipOrClose}
            >
              {phase === "revealed" ? t.done : `⏩ ${t.skip}`}
            </button>
            <span style={{ fontSize: 11, color: "#cbd5e1", opacity: 0.85 }}>{t.skipHint}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
