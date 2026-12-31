import { VsPages } from "./VsPages";
import type { VsCoopHostSnapshot, VsCoopLobbyState } from "../../../contracts/vampire-survivors";
import { arcanas } from "../data/catalog-arcanas";
import { VS_CHARACTER_MAP } from "../data/catalog-characters";
import { VS_PASSIVES, VS_WEAPONS } from "../data/catalog-weapons";
import type { PickAction } from "../engine/picker";
import type { VsChestRewardItem, VsLevelUpOption, VsPendingChest } from "../engine/sim-types";
import { getCoopPlayerColor } from "../render/coop-visuals";
import { VsChestModal } from "./VsChestModal";
import { VsLevelUpModal } from "./VsLevelUpModal";
import { VS_COPY, type VsLang } from "./vs-i18n";
import { VsSpriteIcon } from "./VsSpriteIcon";

export interface VsCoopOverlayView {
  modal: VsCoopHostSnapshot["modal"];
  level: number;
  activePickerSlot: number;
  pickerTimeoutSec: number;
  choices: NonNullable<VsCoopHostSnapshot["modalChoices"]>;
  richChoices?: readonly VsLevelUpOption[];
  chestTier?: 1 | 3 | 5;
  pendingChest?: VsPendingChest | null;
  arcanas: number[];
  myWeapons: [string, number][];
  myPassives?: [string, number][];
  maxSlots?: number;
}

export interface VsCoopOverlaysProps {
  view: VsCoopOverlayView;
  lobby: VsCoopLobbyState;
  selfSlot: number;
  rerollsLeft: number;
  skipsLeft: number;
  banishesLeft: number;
  lang: VsLang;
  onChoose: (index: number, action?: PickAction) => void;
  onClaimChest: () => void;
}

function describeNetChoice(c: VsCoopOverlayView["choices"][number], lang: VsLang) {
  const t = VS_COPY[lang];
  if (c.kind === "amulet") return { spriteKey: "pickup_amulet", icon: "🧿", name: t.coopAmuletName, desc: t.coopAmuletDesc, tag: lang === "vi" ? "Cả đội +1" : "ALL +1" };
  if (c.kind === "weapon" || c.kind === "evo") {
    const def = VS_WEAPONS[c.key];
    const spec = def?.levels[Math.min(Math.max(0, c.nextLevel - 1), (def?.levels.length ?? 1) - 1)];
    return {
      spriteKey: `item_${c.key}`,
      icon: def?.icon ?? "⚔",
      name: def?.name ?? c.key,
      desc: spec?.desc[lang] ?? "",
      tag: c.kind === "evo" ? "EVO!" : c.nextLevel <= 1 ? t.newTag : `${lang === "vi" ? "Cấp" : "LV"} ${c.nextLevel}`,
    };
  }
  if (c.kind === "passive") {
    const def = VS_PASSIVES[c.key];
    return {
      spriteKey: `item_${c.key}`,
      icon: def?.icon ?? "✦",
      name: def?.name ?? c.key,
      desc: def?.perLevelDesc[lang] ?? "",
      tag: c.nextLevel <= 1 ? t.newTag : `${lang === "vi" ? "Cấp" : "LV"} ${c.nextLevel}`,
    };
  }
  if (c.kind === "gold") return { spriteKey: "coin_gold", icon: "🪙", name: lang === "vi" ? "Túi Vàng" : "Coin Bag", desc: t.goldBagDesc, tag: "+25g" };
  return { spriteKey: "pickup_chicken", icon: "🍗", name: lang === "vi" ? "Đùi Gà Sàn" : "Floor Chicken", desc: t.chickenDesc, tag: "+30 HP" };
}

export function VsCoopOverlays({
  view,
  lobby,
  selfSlot,
  rerollsLeft,
  skipsLeft,
  banishesLeft,
  lang,
  onChoose,
  onClaimChest,
}: VsCoopOverlaysProps) {
  const t = VS_COPY[lang];
  if (view.modal === "NONE" || view.modal === "GAME_OVER" || view.modal === "VICTORY" || view.modal === "PAUSE") {
    return null;
  }

  const isMyTurn = view.activePickerSlot === selfSlot;
  const picker = lobby.members.find((m) => m.slot === view.activePickerSlot);
  const pickerName = picker?.username ?? `P${view.activePickerSlot + 1}`;
  const pickerSpriteKey = picker ? VS_CHARACTER_MAP[picker.charKey]?.spriteKey : undefined;
  const pickerColor = getCoopPlayerColor(view.activePickerSlot);
  const sec = Math.ceil(Math.max(0, view.pickerTimeoutSec));

  // Teammate's turn -> semi-transparent live preview so squad can coordinate!
  if (!isMyTurn) {
    const actionText =
      view.modal === "CHEST"
        ? `${t.coopWaitChest} ${view.chestTier ?? 1}×`
        : view.modal === "ARCANA"
          ? t.coopWaitArcana
          : view.modal === "LIMIT"
            ? t.coopWaitLimit
            : t.coopWaitPicking;

    return (
      <div className="vs-coop-wait-wrap" role="status" aria-live="polite">
        <div className="vs-coop-wait-card" style={{ ["--slot-color" as string]: pickerColor }}>
          <div
            style={{
              padding: "9px 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              borderBottom: "1.5px solid rgba(230,195,78,0.35)",
              fontWeight: 900,
              fontSize: 13.5,
            }}
          >
            <span>
              ⏳ {t.coopWaitUpgrade}{" "}
              <span style={{ color: pickerColor }}>{pickerName}</span> {actionText} ({sec}s)...
            </span>
          </div>

          <div className="vs-turn-timer-track">
            <div className="vs-turn-timer-fill" style={{ width: `${Math.max(0, Math.min(100, (view.pickerTimeoutSec / 20) * 100)).toFixed(1)}%` }} />
          </div>

          {view.choices.length > 0 && (
            <div className="vs-coop-wait-choices">
              {view.choices.map((c, idx) => {
                const meta = describeNetChoice(c, lang);
                return (
                  <div key={`${c.kind}-${c.key}-${idx}`} className="vs-coop-wait-item">
                    <span className="vs-icon-box" style={{ width: 34, height: 34 }}>
                      <VsSpriteIcon spriteKey={meta.spriteKey} size={26} fallback={meta.icon} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 900, fontSize: 13, color: "#fff8dc" }}>{meta.name}</div>
                      {meta.desc && <div style={{ fontSize: 11.5, color: "#cbd5e1" }}>{meta.desc}</div>}
                    </div>
                    <span className={c.kind === "evo" ? "vs-tag vs-tag--evo" : "vs-tag vs-tag--lv"}>{meta.tag}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // My turn -> Interactive modals with 20s countdown bar!
  if (view.modal === "LEVEL_UP") {
    const opts: readonly VsLevelUpOption[] =
      view.richChoices && view.richChoices.length > 0
        ? view.richChoices
        : view.choices
            .filter((c): c is typeof c & { kind: VsLevelUpOption["kind"] } => c.kind !== "evo")
            .map((c) => ({ kind: c.kind, key: c.key, nextLevel: c.nextLevel, isNew: c.nextLevel <= 1 }));
    return (
      <VsLevelUpModal
        level={view.level}
        choices={opts}
        rerollsLeft={rerollsLeft}
        skipsLeft={skipsLeft}
        banishesLeft={banishesLeft}
        lang={lang}
        timeoutSec={view.pickerTimeoutSec}
        turnLabel={t.coopYourTurn}
        heroSpriteKey={pickerSpriteKey}
        heroName={pickerName}
        maxSlots={view.maxSlots ?? lobby.maxWeaponsPerPlayer}
        ownedWeapons={view.myWeapons.map(([k, lv]) => ({
          key: k, level: lv, maxLevel: VS_WEAPONS[k]?.evolved ? 1 : VS_WEAPONS[k]?.levels.length ?? 8, evolved: VS_WEAPONS[k]?.evolved,
        }))}
        ownedPassives={(view.myPassives ?? []).map(([k, lv]) => ({
          key: k, level: lv, maxLevel: VS_PASSIVES[k]?.maxLevel ?? 5,
        }))}
        showCoopRibbons
        onPick={(i) => onChoose(i, "pick")}
        onReroll={() => onChoose(0, "reroll")}
        onSkip={() => onChoose(0, "skip")}
        onBanish={(i) => onChoose(i, "banish")}
      />
    );
  }

  if (view.modal === "CHEST") {
    const chest: VsPendingChest = view.pendingChest ?? {
      tier: view.chestTier ?? 1,
      bonusGold: (view.chestTier ?? 1) * 35,
      items: view.choices
        .filter((c): c is typeof c & { kind: VsChestRewardItem["kind"] } => c.kind !== "chicken")
        .map((c) => ({ kind: c.kind, key: c.key, newLevel: c.nextLevel })),
    };
    return <VsChestModal chest={chest} lang={lang} openerSpriteKey={pickerSpriteKey} openerName={pickerName} onDone={onClaimChest} />;
  }

  // ARCANA or LIMIT BREAK on my turn
  const isArcana = view.modal === "ARCANA";
  return (
    <div className="vs-modal-backdrop" role="dialog" aria-modal="true">
      <section className="vs-panel vs-modal-card vs-modal-card--wide">
        <div className="vs-panel-title">
          ★ {t.coopYourTurn} · {isArcana ? `ARCANA (${view.arcanas.length + 1}/3)` : "LIMIT BREAK"} ★
        </div>
        <div className="vs-turn-timer-track">
          <div className="vs-turn-timer-fill" style={{ width: `${Math.max(0, Math.min(100, (view.pickerTimeoutSec / 20) * 100)).toFixed(1)}%` }} />
          <span className="vs-turn-timer-text">⏳ {sec}s</span>
        </div>
        <VsPages lang={lang} cellWidth={215} rowHeight={105} className="vs-upgrades" style={{ padding: 12, overflowY: "auto", display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 205px), 1fr))" }}>
          {isArcana
            ? arcanas.map(([num, name, v, e], id) =>
                view.arcanas.includes(id) ? null : (
                  <button
                    key={num}
                    type="button"
                    className="vs-btn vs-btn--slate"
                    style={{ display: "grid", gap: 6, whiteSpace: "normal", textAlign: "left", padding: 10 }}
                    onClick={() => onChoose(id, "pick")}
                  >
                    <strong style={{ color: "#ffe290" }}>{num} · {name}</strong>
                    <span style={{ fontSize: 12, lineHeight: 1.35 }}>{lang === "vi" ? v : e}</span>
                  </button>
                ),
              )
            : view.myWeapons.map(([key, lv], idx) => {
                const w = VS_WEAPONS[key];
                return (
                  <button
                    key={`${key}-${idx}`}
                    type="button"
                    className="vs-btn vs-btn--gold"
                    style={{ display: "flex", justifyContent: "space-between", padding: 12 }}
                    onClick={() => onChoose(idx, "pick")}
                  >
                    <span>{w?.icon ?? "⚔"} {w?.name ?? key}</span>
                    <span>{lang === "vi" ? "Cấp" : "LV"} {lv} → +1</span>
                  </button>
                );
              })}
        </VsPages>
      </section>
    </div>
  );
}
