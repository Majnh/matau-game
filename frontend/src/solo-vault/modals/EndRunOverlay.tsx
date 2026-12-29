import "./run-dialogs.css";
import { useEffect, useState } from "react";
import type { SoloCatalog, SoloCommand, SoloRunView } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { BalatroJokerCard } from "../cards/BalatroJokerCard";
import { chipSliceStyle } from "../cards/sprites";
import { formatBalatroScore } from "../engine/handPreview";
import { JIMBO_QUIPS, pickText, type SoloLocale } from "../i18n/solo-i18n";

export { UnlockAlertModal } from "./UnlockAlertModal";

const JIMBO_DEF = {
  key: "j_joker",
  order: 1,
  name: "Jimbo",
  pos: [0, 0] as [number, number],
  rarity: 1 as const,
  cost: 2,
  blueprint_compat: true,
  eternal_compat: true,
  perishable_compat: true,
  unlocked: true,
};

interface EndRunOverlayProps {
  run: SoloRunView;
  catalog: SoloCatalog;
  lang: SoloLocale;
  busy: boolean;
  onDispatch: (cmd: SoloCommand) => Promise<boolean>;
  onNewRun: () => void;
  onMainMenu: () => void;
}

export function EndRunOverlay({
  run,
  catalog,
  lang,
  busy,
  onDispatch,
  onNewRun,
  onMainMenu,
}: EndRunOverlayProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const isWin = run.phase === "VICTORY";
  const vi = lang === "vi";

  useEffect(() => {
    if (isWin) balatroSfx.playWinFanfare();
    else balatroSfx.playLossThud();
  }, [isWin]);

  const copySeed = async () => {
    balatroSfx.playButtonThock();
    try {
      await navigator.clipboard.writeText(run.seed);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  };

  const quipList = isWin ? JIMBO_QUIPS.win : JIMBO_QUIPS.loss;
  const quip = quipList[run.round % quipList.length]!;
  const defeatedBoss = catalog.bosses.find((b) => b.key === run.runStats.defeatedBy);
  const defeatedTitle =
    run.runStats.defeatedBy === "SMALL"
      ? "Small Blind"
      : run.runStats.defeatedBy === "BIG"
      ? "Big Blind"
      : defeatedBoss?.name ?? "Boss Blind";
  const defeatedColor =
    run.runStats.defeatedBy === "SMALL"
      ? "#3a55ab"
      : run.runStats.defeatedBy === "BIG"
      ? "#e0a23a"
      : defeatedBoss?.color ?? "#8a59a5";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`run-dialog fixed inset-0 z-65 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 p-3 sm:p-4 backdrop-blur-[2px] ${
        isWin ? "bg-[#0d241c]/78" : "bg-[#7a1614]/65"
      }`}
    >
      <div className="solo-endrun-jimbo flex flex-col items-center gap-2.5">
        <BalatroJokerCard joker={JIMBO_DEF} lang={lang} size="lg" />
        <div className="solo-tooltip-box max-w-[210px]">
          <div className="solo-tooltip-desc px-3 py-2 text-sm font-bold">{pickText(quip, lang)}</div>
        </div>
      </div>

      <div className="solo-panel run-result max-h-[95dvh] overflow-y-auto w-full max-w-md p-3.5 sm:p-5 text-white">
        <h2 className={`text-center text-4xl font-black tracking-wider ${isWin ? "text-[#f3b958]" : "text-[#FE5F55]"}`}>
          {isWin ? "YOU WIN!" : "GAME OVER"}
        </h2>

        <div className="run-stats mt-3 grid grid-cols-[1fr_132px] gap-2 text-sm">
          <div className="run-totals space-y-1.5">
            <StatRow label={vi ? "Tay bài cao nhất" : "Best Hand"} value={formatBalatroScore(run.runStats.bestHandScore)} chipKey={run.stakeKey} accent="#FE5F55" />
            <StatRow label={vi ? "Chơi nhiều nhất" : "Most Played"} value={run.runStats.mostPlayedHand} accent="#ffffff" />
            <StatRow label={vi ? "Lá đã đánh" : "Cards Played"} value={String(run.runStats.cardsPlayed)} accent="#009dff" />
            <StatRow label={vi ? "Lá đã bỏ" : "Cards Discarded"} value={String(run.runStats.cardsDiscarded)} accent="#FE5F55" />
            <StatRow label={vi ? "Thẻ đã mua" : "Cards Purchased"} value={String(run.runStats.cardsPurchased)} accent="#f3b958" />
            <StatRow label={vi ? "Số lần Reroll" : "Times Rerolled"} value={String(run.runStats.timesRerolled)} accent="#4BC292" />
            <StatRow label={vi ? "Khám phá mới" : "New Discoveries"} value={String(run.runStats.newDiscoveries)} accent="#caa0ef" />
          </div>

          <div className="run-progress flex flex-col justify-between gap-1.5">
            <div className="solo-inset p-2 text-center">
              <div className="text-xs text-slate-300">Ante</div>
              <div className="text-xl font-bold text-[#ff9a00]">{run.ante}</div>
            </div>
            <div className="solo-inset p-2 text-center">
              <div className="text-xs text-slate-300">{vi ? "Vòng" : "Round"}</div>
              <div className="text-xl font-bold text-[#ff9a00]">{run.round}</div>
            </div>
            <div className="solo-inset flex flex-1 flex-col items-center justify-center p-2 text-center">
              <div className="text-[11px] text-slate-300">{isWin ? (vi ? "Đã chinh phục" : "Conquered") : (vi ? "Bị đánh bại bởi" : "Defeated By")}</div>
              <div className="mt-0.5 text-xs font-bold text-white">{defeatedTitle}</div>
              <div style={{ backgroundColor: defeatedColor }} className="mt-1.5 flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/40 text-[10px] font-black uppercase text-white shadow">
                {isWin ? "★" : run.runStats.defeatedBy === "BIG" ? "BIG" : run.runStats.defeatedBy === "SMALL" ? "SML" : "☠"}
              </div>
            </div>
          </div>
        </div>

        {run.seed && (
          <div className="run-seed solo-inset mt-2.5 px-3 py-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 text-slate-300">Seed <strong className="break-all select-all text-white">{run.seed}</strong></span>
              <button type="button" onClick={copySeed} className="solo-btn solo-btn-blue shrink-0 px-2.5 py-0.5 text-xs">
                {copyStatus === "copied" ? (vi ? "Đã chép" : "Copied") : (vi ? "Chép" : "Copy")}
              </button>
            </div>
            {copyStatus === "failed" && <p role="status" className="mt-1 text-amber-200">
              {vi ? "Chọn mã seed để sao chép thủ công." : "Select the seed code to copy it manually."}
            </p>}
          </div>
        )}

        <div className="run-actions mt-3.5 space-y-2">
          {isWin && (
            <button type="button" disabled={busy} onClick={() => { balatroSfx.playButtonThock(); void onDispatch({ type: "continueEndless" }); }} className="solo-btn solo-btn-blue w-full py-2.5 text-lg">
              {vi ? "Chơi Tiếp Endless Mode" : "Endless Mode"}
            </button>
          )}
          <button type="button" onClick={() => { balatroSfx.playButtonThock(); onNewRun(); }} className="solo-btn solo-btn-red w-full py-2 text-base">New Run</button>
          <button type="button" onClick={() => { balatroSfx.playButtonThock(); onMainMenu(); }} className="solo-btn solo-btn-red w-full py-2 text-base">Main Menu</button>
        </div>
      </div>
    </div>
  );
}

function StatRow({ label, value, accent, chipKey }: { label: string; value: string; accent: string; chipKey?: string }) {
  return (
    <div className="solo-inset flex items-center justify-between px-2.5 py-1 text-xs sm:text-sm">
      <span className="text-slate-300">{label}</span>
      <span style={{ color: accent }} className="flex items-center gap-1 font-bold">
        {chipKey && <span className="inline-block h-3.5 w-3.5 rounded-full" style={chipSliceStyle(chipKey)} />}
        {value}
      </span>
    </div>
  );
}
