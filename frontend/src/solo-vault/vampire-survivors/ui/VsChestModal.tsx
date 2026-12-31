import { useEffect, useRef, useState } from "react";
import { vsAudio } from "../audio/vs-audio";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import type { VsChestRewardItem, VsPendingChest } from "../engine/sim-types";
import { getLoadedVsAtlas, loadVsAtlas, type VsSpriteAtlas } from "../render/atlas";
import { VsChestCanvasFx } from "../render/chest-canvas";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface VsChestModalProps {
  chest: VsPendingChest;
  lang: VsLang;
  openerSpriteKey?: string;
  openerName?: string;
  onDone: () => void;
}

function getRewardVisual(item: VsChestRewardItem, lang: VsLang) {
  if (item.kind === "amulet") {
    return { spriteKey: "pickup_amulet", icon: "🧿", name: VS_COPY[lang].coopAmuletName, badge: lang === "vi" ? "Cả đội +1" : "ALL +1", desc: VS_COPY[lang].coopAmuletDesc };
  }
  if (item.kind === "evo" || item.kind === "weapon") {
    const def = VS_WEAPONS[item.key];
    const spec = def?.levels[Math.min(Math.max(0, item.newLevel - 1), (def?.levels.length ?? 1) - 1)];
    return {
      spriteKey: `item_${item.key}`, icon: def?.icon ?? "⚔", name: def?.name ?? item.key,
      badge: item.kind === "evo" ? (lang === "vi" ? "TIẾN HÓA!" : "EVOLVED!") : `${lang === "vi" ? "Cấp" : "LV"} ${item.newLevel}`,
      desc: spec?.desc[lang] ?? "",
    };
  }
  if (item.kind === "passive") {
    const def = VS_PASSIVES[item.key];
    return {
      spriteKey: `item_${item.key}`, icon: def?.icon ?? "✦", name: def?.name ?? item.key,
      badge: `${lang === "vi" ? "Cấp" : "LV"} ${item.newLevel}`, desc: def?.perLevelDesc[lang] ?? "",
    };
  }
  return {
    spriteKey: "coin_gold", icon: "🪙", name: lang === "vi" ? "Kho Báu Vàng" : "Gold Hoard",
    badge: `+${item.goldValue ?? 50}g`, desc: VS_COPY[lang].goldBagDesc,
  };
}

export function VsChestModal({ chest, lang, openerSpriteKey, openerName, onDone }: VsChestModalProps) {
  const t = VS_COPY[lang];
  const vi = lang === "vi";
  const [phase, setPhase] = useState<"closed" | "opening" | "revealed">("closed");
  const [displayGold, setDisplayGold] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const atlasRef = useRef<VsSpriteAtlas | null>(getLoadedVsAtlas());
  const fxRef = useRef<VsChestCanvasFx | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const isPenta = chest.tier === 5;
  const isTriple = chest.tier === 3;
  const openDurationMs = isPenta ? 3200 : isTriple ? 2400 : 1650;

  useEffect(() => {
    if (atlasRef.current) return;
    let alive = true;
    void loadVsAtlas().then((a) => { if (alive) atlasRef.current = a; }).catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (phase !== "opening") return;
    const fx = (fxRef.current = new VsChestCanvasFx());
    const boxEl = frameRef.current;
    const rect = boxEl?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width * 0.5 : window.innerWidth * 0.5;
    const cy = rect ? rect.top + rect.height - 118 : window.innerHeight * 0.65;
    fx.reset(cx, cy, chest.tier);

    const startTs = performance.now();
    let lastTs = startTs;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const elapsed = now - startTs;
      const prog = Math.min(1, elapsed / openDurationMs);
      setDisplayGold(+(chest.bonusGold * prog).toFixed(2));
      if (prog >= 1 && phaseRef.current === "opening") {
        setDisplayGold(chest.bonusGold);
        setPhase("revealed");
      }
      const c = canvasRef.current;
      const r = frameRef.current?.getBoundingClientRect();
      if (c && r) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = window.innerWidth, h = window.innerHeight;
        if (c.width !== Math.floor(w * dpr) || c.height !== Math.floor(h * dpr)) {
          c.width = Math.floor(w * dpr); c.height = Math.floor(h * dpr);
        }
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          fx.render(ctx, atlasRef.current, w, h, { x: r.left, y: r.top, w: r.width, h: r.height }, chest.tier, phaseRef.current === "revealed" ? "revealed" : "opening", dt);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase === "closed", chest.tier, chest.bonusGold, openDurationMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Escape" || e.code === "Enter") {
        e.preventDefault();
        if (phase === "closed") setPhase("opening");
        else if (phase === "opening") { setDisplayGold(chest.bonusGold); setPhase("revealed"); }
        else onDone();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, chest.bonusGold, onDone]);

  const handleAction = () => {
    if (phase === "closed") { vsAudio.playChestFanfare(chest.tier); setPhase("opening"); }
    else if (phase === "opening") { setDisplayGold(chest.bonusGold); setPhase("revealed"); }
    else onDone();
  };

  return (
    <div className="vs-modal-backdrop vs-modal-backdrop--live" role="dialog" aria-modal="true" aria-label={t.chestTitle1}>
      {phase !== "closed" && (
        <canvas ref={canvasRef} className="vs-chest-fx-canvas" onClick={handleAction} />
      )}

      <div className="vs-chest-wrap" style={{ position: "relative", zIndex: 3 }}>
        <div ref={frameRef} className={phase === "closed" ? "vs-panel vs-chest-box" : "vs-panel vs-chest-box vs-chest-box--open"}>
          {phase === "closed" ? (
            <>
              <div className="vs-panel-title">{vi ? "Tìm Thấy Rương Báu!" : "Treasure Found!"}</div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, padding: 16 }}>
                <div className="vs-chest-bounce">
                  <VsSpriteIcon spriteKey="chest" size={96} fallback="🎁" />
                </div>
                <div style={{ fontSize: 13.5, color: "#fff8dc", textAlign: "center", textShadow: "1px 1px 0 #000" }}>
                  {vi ? "Bấm MỞ RƯƠNG để quay phần thưởng & tiến hóa vũ khí!" : "Press OPEN to reveal your treasure & evolve weapons!"}
                </div>
              </div>
              <div style={{ padding: "12px 16px 18px", display: "flex", justifyContent: "center" }}>
                <button type="button" className="vs-btn vs-btn--lg" style={{ minWidth: 180 }} onClick={handleAction}>
                  {t.openChest}
                </button>
              </div>
            </>
          ) : (
            <div className="vs-chest-overlay-inner">
              {phase === "revealed" ? (
                <div className="vs-chest-beam-row">
                  {chest.items.map((item, idx) => {
                    const vis = getRewardVisual(item, lang);
                    return (
                      <div key={`${item.key}-${idx}`} className={item.kind === "evo" ? "vs-chest-reward vs-chest-reward--evo" : "vs-chest-reward"}>
                        <div style={{ display: "flex", justifyContent: "center" }}>
                          <VsSpriteIcon spriteKey={vis.spriteKey} size={42} fallback={vis.icon} />
                        </div>
                        <div style={{ fontWeight: 900, fontSize: 12.5, color: "#ffffff", marginTop: 4 }}>{vis.name}</div>
                        <div className={item.kind === "evo" ? "vs-tag vs-tag--evo" : "vs-tag vs-tag--lv"} style={{ marginTop: 4 }}>
                          {vis.badge}
                        </div>
                        {chest.items.length <= 3 && vis.desc && (
                          <div style={{ fontSize: 11, color: "#e5ecff", marginTop: 4, lineHeight: 1.25 }}>{vis.desc}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ flex: 1 }} />
              )}

              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, marginTop: "auto" }}>
                <VsSpriteIcon spriteKey="chest_open" size={88} fallback="🎁" />
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 24, fontWeight: 900, color: "#ffffff", textShadow: "2px 2px 0 #14182a, -1px -1px 0 #14182a" }}>
                  <span>{displayGold.toFixed(2)}</span>
                  <VsSpriteIcon spriteKey="coin_gold" size={24} fallback="🪙" />
                </div>
                <button
                  type="button"
                  className={phase === "revealed" ? "vs-btn vs-btn--green vs-btn--lg" : "vs-btn vs-btn--sm"}
                  style={{ minWidth: phase === "revealed" ? 170 : 120 }}
                  onClick={handleAction}
                >
                  {phase === "revealed" ? t.done : t.skip}
                </button>
              </div>
            </div>
          )}
        </div>

        {openerSpriteKey && (
          <div className="vs-panel vs-chest-opener">
            <VsSpriteIcon spriteKey={openerSpriteKey} size={78} />
            {openerName && <span style={{ fontSize: 12, fontWeight: 900, color: "#ffffff", textShadow: "1px 1px 0 #000" }}>{openerName}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
