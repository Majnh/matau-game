import { useState } from "react";
import type { BlindSlot, SoloCatalog, SoloCommand, SoloRunView } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { CardTooltip } from "../cards/CardTooltip";
import { chipSliceStyle } from "../cards/sprites";
import { useCardInspect } from "../cards/useCardInspect";
import { formatBalatroScore } from "../engine/handPreview";
import { BOSS_DESCRIPTIONS, TAG_DESCRIPTIONS, pickText, type SoloLocale } from "../i18n/solo-i18n";

interface BlindSelectColumnsProps {
  run: SoloRunView;
  catalog: SoloCatalog;
  lang: SoloLocale;
  busy: boolean;
  onDispatch: (cmd: SoloCommand) => Promise<boolean>;
}

export function BlindSelectColumns({
  run,
  catalog,
  lang,
  busy,
  onDispatch,
}: BlindSelectColumnsProps) {
  const [hoverTagSlot, setHoverTagSlot] = useState<BlindSlot | null>(null);
  const activeKey = useCardInspect((s) => s.activeKey);
  const toggleInspect = useCardInspect((s) => s.toggle);
  const vi = lang === "vi";
  const boss = catalog.bosses.find((b) => b.key === run.bossKey)!;
  const stake = catalog.stakes.find((s) => s.key === run.stakeKey)!;
  const baseTarget =
    run.ante < 1
      ? 100
      : run.ante <= 8
      ? stake.targets[run.ante - 1]!
      : Number(run.blindTarget) / (run.blindSlot === "BOSS" ? boss.factor : run.blindSlot === "BIG" ? 1.5 : 1);
  const plasmaMult = run.deckKey === "plasma" ? 2 : 1;

  const canRerollBoss =
    run.vouchers.includes("Retcon") || (run.vouchers.includes("Director's Cut") && run.money >= 10);

  const columns: {
    slot: BlindSlot;
    title: string;
    color: string;
    target: number | string;
    reward: string;
    tag?: string;
    desc?: string;
  }[] = [
    {
      slot: "SMALL",
      title: "Small Blind",
      color: "#3a55ab",
      target:
        run.blindSlot === "SMALL"
          ? run.blindTarget
          : Math.floor(baseTarget * 1 * plasmaMult),
      reward: run.stakeKey === "white" ? "$$$" : "—",
      tag: run.upcomingTags[0],
    },
    {
      slot: "BIG",
      title: "Big Blind",
      color: "#e0a23a",
      target:
        run.blindSlot === "BIG"
          ? run.blindTarget
          : Math.floor(baseTarget * 1.5 * plasmaMult),
      reward: "$$$$",
      tag: run.upcomingTags[1],
    },
    {
      slot: "BOSS",
      title: boss?.name ?? "Boss Blind",
      color: boss?.color ?? "#8a59a5",
      target:
        run.blindSlot === "BOSS"
          ? run.blindTarget
          : Math.floor(baseTarget * (boss?.factor ?? 2) * plasmaMult),
      reward: "$".repeat(run.ante % 8 === 0 ? 8 : 5),
      desc:
        boss && BOSS_DESCRIPTIONS[boss.key]
          ? pickText(BOSS_DESCRIPTIONS[boss.key]!, lang)
          : "",
    },
  ];

  return (
    <div className="solo-blind-grid mx-auto grid w-full max-w-3xl grid-cols-1 sm:grid-cols-3 items-stretch gap-3.5 px-1 py-1">
      {columns.map((col) => {
        const status = run.blindStatuses[col.slot];
        const isCurrent = status === "CURRENT";
        const isSkipped = status === "SKIPPED";
        const isDefeated = status === "DEFEATED";

        return (
          <div
            key={col.slot}
            style={{
              borderColor: isCurrent ? col.color : "#455458",
            }}
            className={`solo-blind-card relative flex flex-col items-center justify-between rounded-2xl border-3 bg-[#1e2729]/95 p-3.5 text-center shadow-[0_10px_22px_rgba(0,0,0,0.62)] ${
              isCurrent ? "ring-2 ring-white/30" : "opacity-86"
            }`}
          >
            {/* Diagonal SKIPPED Stamp (Ref 12 & Ref 13) */}
            {isSkipped && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-black/40">
                <span className="-rotate-18 rounded-lg border-3 border-white bg-[#FE5F55]/95 px-4 py-1 text-2xl font-black tracking-widest text-white shadow-xl">
                  SKIPPED
                </span>
              </div>
            )}

            {/* Top Action Pill + Uniform-Height Blind Header Banner */}
            <div className="w-full shrink-0">
              {isCurrent ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    balatroSfx.playButtonThock();
                    void onDispatch({ type: "selectBlind" });
                  }}
                  className="solo-btn solo-btn-orange solo-blind-top-btn flex h-10 w-full items-center justify-center text-lg"
                >
                  Select
                </button>
              ) : (
                <div className="solo-inset solo-blind-top-btn flex h-10 w-full items-center justify-center text-sm font-bold text-slate-400">
                  {isDefeated ? (vi ? "Đã hạ" : "Defeated") : isSkipped ? (vi ? "Đã bỏ qua" : "Skipped") : (vi ? "Sắp tới" : "Upcoming")}
                </div>
              )}

              <div
                style={{ backgroundColor: col.color }}
                className="solo-blind-title mt-2 flex min-h-[48px] flex-col items-center justify-center rounded-xl px-3 py-1 text-lg leading-tight font-bold text-white shadow"
              >
                <span>{col.title}</span>
                {col.slot === "BOSS" && (
                  <span className="text-[10px] font-semibold text-white/85">Boss Blind</span>
                )}
              </div>
            </div>

            {/* Center Medallion + Optional Boss Rule (flex-1 keeps all 3 Score Target boxes aligned!) */}
            <div className="solo-blind-mid my-2 flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5">
              <div
                style={{ backgroundColor: col.color }}
                className="solo-blind-medallion flex h-15 w-15 shrink-0 items-center justify-center rounded-full border-4 border-white/30 text-xs leading-tight font-black uppercase text-white shadow-inner"
              >
                {col.slot === "BOSS" ? "☠" : col.slot}
              </div>

              {col.desc && (
                <p className="solo-blind-desc px-1 text-xs leading-snug text-slate-200">
                  {col.desc}
                </p>
              )}
            </div>

            {/* Score Target Box */}
            <div className="solo-inset solo-blind-target w-full shrink-0 p-2.5">
              <div className="solo-hud-stat-label text-xs text-slate-300">
                {vi ? "Điểm tối thiểu" : "Score at least"}
              </div>
              <div className="solo-blind-target-val mt-0.5 flex items-center justify-center gap-1.5 text-2xl font-bold text-[#FE5F55]">
                <span
                  className="inline-block h-4 w-4 sm:h-5 sm:w-5 rounded-full"
                  style={chipSliceStyle(run.stakeKey)}
                />
                <span>{formatBalatroScore(col.target)}</span>
              </div>
              <div className="solo-hud-stat-label mt-0.5 text-xs text-slate-300">
                {vi ? "Thưởng:" : "Reward:"} <span className="font-bold text-[#f3b958]">{col.reward}</span>
              </div>
            </div>

            {/* Uniform-Height Bottom Skip Blind + Tag Icon OR Boss "Up the Ante" */}
            {col.slot !== "BOSS" ? (
              <div className="solo-blind-skip-row mt-2 flex min-h-[62px] w-full shrink-0 flex-col justify-end">
                <div className="solo-blind-or mb-1 text-xs font-bold text-slate-300">{vi ? "hoặc" : "or"}</div>
                <div
                  className="relative flex items-center gap-1.5 sm:gap-2"
                  onPointerEnter={(e) => { if (e.pointerType === "mouse") setHoverTagSlot(col.slot); }}
                  onPointerLeave={() => setHoverTagSlot(null)}
                >
                  <button
                    type="button"
                    data-solo-inspect-keep="1"
                    aria-label={col.tag ? `${col.tag} Tag` : "Tag"}
                    onClick={() => {
                      const tagKey = `btag-${col.slot}`;
                      balatroSfx.playCardSnap(activeKey !== tagKey);
                      toggleInspect(tagKey);
                    }}
                    className="solo-blind-tag-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-white/40 bg-[#f0f4f5] text-xs font-black text-[#1d272b] shadow cursor-pointer"
                  >
                    🏷
                  </button>
                  <button
                    type="button"
                    disabled={!isCurrent || busy}
                    onClick={() => {
                      balatroSfx.playButtonThock();
                      void onDispatch({ type: "skipBlind" });
                    }}
                    className="solo-btn solo-btn-red solo-blind-skip-btn flex-1 py-2 text-sm"
                  >
                    Skip Blind
                  </button>

                  {(hoverTagSlot === col.slot || activeKey === `btag-${col.slot}`) && col.tag && (
                    <CardTooltip
                      lang={lang}
                      title={`${col.tag} Tag`}
                      body={
                        TAG_DESCRIPTIONS[col.tag]
                          ? pickText(TAG_DESCRIPTIONS[col.tag]!, lang)
                          : col.tag
                      }
                      placement="top"
                      badgeText="Tag"
                      badgeColor="#4BC292"
                    />
                  )}
                </div>
              </div>
            ) : (
              <div className="solo-blind-ante-box mt-2 flex min-h-[62px] w-full shrink-0 flex-col items-center justify-center space-y-0.5">
                <div className="text-xs sm:text-sm font-bold text-[#f3b958]">
                  {vi ? "Tăng Bậc Ante" : "Up the Ante"}
                </div>
                <div className="solo-hud-stat-label text-[11px] leading-tight text-slate-300">
                  {vi ? "Tăng mốc điểm & làm mới Blinds" : "Raise all Blinds · Refresh Blinds"}
                </div>
                {canRerollBoss && (
                  <button
                    type="button"
                    disabled={busy || run.money < 10}
                    onClick={() => {
                      balatroSfx.playButtonThock();
                      void onDispatch({ type: "rerollBoss" });
                    }}
                    className="solo-btn solo-btn-red mt-1 w-full py-1 text-xs"
                  >
                    {vi ? "Đổi Boss ($10)" : "Reroll Boss ($10)"}
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
