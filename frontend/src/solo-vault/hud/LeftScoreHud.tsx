import { useEffect, useRef } from "react";
import type { ScoreStepEvent, SoloCatalog, SoloRunView } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { chipSliceStyle } from "../cards/sprites";
import { formatBalatroScore, scoreToNumber, type HandPreviewResult } from "../engine/handPreview";
import { BOSS_DESCRIPTIONS, getHandLevelColor, pickText, type SoloLocale } from "../i18n/solo-i18n";

interface LeftScoreHudProps {
  run: SoloRunView;
  catalog: SoloCatalog;
  lang: SoloLocale;
  preview: HandPreviewResult | null;
  replaying?: boolean;
  displayRoundScore?: number | string;
  activeStep?: ScoreStepEvent;
  lastPlayedHandName?: string;
  lastPlayedHandLevel?: number;
  onOpenRunInfo: () => void;
  onOpenOptions: () => void;
  onOpenNewRun: () => void;
}

export function LeftScoreHud({
  run,
  catalog,
  lang,
  preview,
  replaying = false,
  displayRoundScore,
  activeStep,
  lastPlayedHandName,
  lastPlayedHandLevel,
  onOpenRunInfo,
  onOpenOptions,
  onOpenNewRun,
}: LeftScoreHudProps) {
  const vi = lang === "vi";
  const boss = catalog.bosses.find((b) => b.key === run.bossKey);
  const activeBlindColor =
    run.blindSlot === "BOSS"
      ? boss?.color ?? "#8a59a5"
      : run.blindSlot === "BIG"
      ? "#e0a23a"
      : "#3a55ab";

  const effectivePhase = replaying ? "PLAYING_ROUND" : run.phase;
  const isShopHeader =
    effectivePhase === "SHOP" || (effectivePhase === "PACK_OPEN" && run.shopCards.length + run.shopPacks.length > 0);
  const isChooseBlindHeader = effectivePhase === "BLIND_SELECT" || (effectivePhase === "PACK_OPEN" && !isShopHeader);

  const rewardDollars =
    run.blindSlot === "BOSS"
      ? "$".repeat(run.ante % 8 === 0 ? 8 : 5)
      : run.blindSlot === "BIG"
      ? "$$$$"
      : run.stakeKey === "white"
      ? "$$$"
      : "—";

  const shownRoundScore =
    displayRoundScore !== undefined && replaying
      ? displayRoundScore
      : effectivePhase === "SHOP" || effectivePhase === "BLIND_SELECT"
      ? 0
      : run.roundScore;
  const shownChips = activeStep ? activeStep.chips : preview ? preview.chips : 0;
  const shownMult = activeStep ? activeStep.mult : preview ? preview.mult : 0;
  const handName = activeStep ? lastPlayedHandName ?? "" : preview ? preview.name : "";
  const handLvl = activeStep ? lastPlayedHandLevel ?? 1 : preview ? preview.level : 0;

  const targetNum = scoreToNumber(run.blindTarget);
  const roundNum = scoreToNumber(shownRoundScore);
  const handProduct = scoreToNumber(shownChips) * scoreToNumber(shownMult);
  const onFire =
    effectivePhase === "PLAYING_ROUND" &&
    targetNum > 0 &&
    (handProduct >= targetNum || (handProduct > 0 && roundNum + handProduct >= targetNum));

  const prevFire = useRef(false);
  useEffect(() => {
    if (onFire && !prevFire.current) balatroSfx.playFlameBurst();
    prevFire.current = onFire;
  }, [onFire]);

  return (
    <aside className="solo-hud-shell flex w-full lg:w-[292px] xl:w-[306px] shrink-0 flex-col lg:justify-center p-2 lg:p-3.5 border-b-3 lg:border-b-0 border-[#455458] select-none">
      <div className="solo-hud-stack flex w-full lg:flex-1 lg:max-h-[1040px] flex-col gap-1.5 lg:gap-3">
        {/* 1. Stage Header Card (Spans top ~27% of desktop sidebar, aligned with top Joker bar) */}
        {isShopHeader ? (
          <div className="solo-shop-sign solo-hud-stage flex lg:flex-[1.35] lg:min-h-[164px] flex-col items-center justify-center rounded-xl px-2.5 py-1.5 lg:px-4 lg:py-5 text-center">
            <div className="solo-hud-stage-title text-2xl lg:text-5xl xl:text-6xl leading-none font-black tracking-widest text-[#f3b958]" style={{ textShadow: "0 3px 0 #a62b23, 0 0 12px #fe5f55" }}>
              SHOP
            </div>
            <div className="solo-hud-stage-sub mt-0.5 lg:mt-2 text-xs lg:text-lg font-bold text-[#ffdf9e]">
              {vi ? "Nâng cấp bộ bài!" : "Improve your run!"}
            </div>
          </div>
        ) : isChooseBlindHeader ? (
          <div className="solo-inset solo-hud-stage flex min-h-[44px] lg:flex-[1.35] lg:min-h-[164px] items-center justify-center px-3 py-1.5 lg:py-5 text-center">
            <div className="solo-hud-stage-title sm:whitespace-pre-line text-lg lg:text-[28px] leading-tight font-bold text-white drop-shadow">
              {vi ? "Chọn Blind\nkế tiếp" : "Choose your\nnext Blind"}
            </div>
          </div>
        ) : (
          <div className="solo-hud-stage flex lg:flex-[1.35] lg:min-h-[164px] flex-col justify-between rounded-xl border-2 border-white/25 bg-[#1d2628] p-1.5 lg:p-3 shadow-lg">
            <div className="solo-hud-blind-head flex lg:block items-center justify-between gap-2">
              <div style={{ backgroundColor: activeBlindColor }} className="solo-hud-stage-title rounded-lg px-2.5 py-0.5 lg:py-2 text-center text-base lg:text-2xl font-bold text-white shadow">
                {run.blindSlot === "BOSS" ? boss?.name ?? "Boss Blind" : run.blindSlot === "BIG" ? "Big Blind" : "Small Blind"}
              </div>
              {run.blindSlot === "BOSS" && boss && (
                <div className="solo-hud-stage-sub lg:mt-2 px-1 text-right lg:text-center text-[11px] lg:text-xs leading-tight text-slate-200">
                  {run.bossDisabled ? (vi ? "Đã vô hiệu kỹ năng Boss!" : "Boss ability disabled!") : BOSS_DESCRIPTIONS[boss.key] ? pickText(BOSS_DESCRIPTIONS[boss.key]!, lang) : ""}
                </div>
              )}
            </div>
            <div className="solo-hud-blind-target-box mt-1 lg:mt-2 flex flex-1 items-center gap-2 rounded-lg bg-[#12181a] px-2 py-1 lg:p-3">
              <div style={{ backgroundColor: activeBlindColor }} className="solo-hud-blind-medal flex h-7 w-7 lg:h-13 lg:w-13 shrink-0 items-center justify-center rounded-full border-2 lg:border-3 border-white/35 text-[8px] lg:text-xs leading-none font-black uppercase text-white shadow-inner">
                {run.blindSlot === "BOSS" ? "BOSS" : run.blindSlot}
              </div>
              <div className="solo-hud-target-row min-w-0 flex-1 flex lg:block items-center justify-between gap-1 text-center">
                <div className="solo-hud-stat-label text-[11px] lg:text-xs text-slate-300">{vi ? "Điểm tối thiểu" : "Score at least"}</div>
                <div className="flex items-center justify-center gap-1 text-base lg:text-[26px] leading-none font-bold text-[#FE5F55] lg:my-1">
                  <span className="inline-block h-3.5 w-3.5 lg:h-5 lg:w-5 shrink-0 rounded-full solo-pixel" style={chipSliceStyle(run.stakeKey)} />
                  <span className="truncate">{formatBalatroScore(run.blindTarget)}</span>
                </div>
                <div className="solo-hud-stat-label text-xs lg:text-sm text-slate-300">
                  <span className="hidden sm:inline">{vi ? "Thưởng:" : "Reward:"} </span><span className="font-bold text-[#f3b958]">{rewardDollars}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. Round Score + 3. Hand Preview & [Chips] X [Mult] (Side-by-side on Mobile, proportional flex stack via lg:contents on Desktop) */}
        <div className="solo-hud-score-wrap grid grid-cols-[118px_1fr] gap-1.5 lg:contents">
          <div className="solo-inset solo-hud-round flex lg:flex-[0.55] flex-col lg:flex-row items-center justify-center lg:justify-between px-2 py-1 lg:px-4 lg:py-3">
            <span className="solo-hud-stat-label text-[11px] lg:text-base leading-tight font-semibold text-slate-200 text-center lg:text-left">
              {vi ? <>Điểm<span className="hidden lg:inline"><br /></span> vòng</> : <>Round<span className="hidden lg:inline"><br /></span> score</>}
            </span>
            <div className="solo-hud-stat-val flex items-center gap-1 lg:gap-2 text-lg lg:text-3xl leading-none font-bold text-white">
              <span className="inline-block h-3.5 w-3.5 lg:h-6 lg:w-6 shrink-0 rounded-full solo-pixel" style={chipSliceStyle("white")} />
              <span>{formatBalatroScore(shownRoundScore)}</span>
            </div>
          </div>

          <div className="solo-inset solo-hud-handbox relative flex lg:flex-[1.15] flex-col justify-center px-2 py-1.5 lg:px-3.5 lg:py-4">
            <div className="solo-hud-hand-name relative z-20 mb-1 lg:mb-3 flex min-h-[18px] lg:min-h-[34px] items-center justify-center gap-1.5 text-center drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
              {handName ? (
                <>
                  <span className="truncate text-sm lg:text-2xl font-bold text-white">{handName}</span>
                  {handLvl > 0 && <span style={{ color: getHandLevelColor(handLvl) }} className="text-xs lg:text-base font-bold">lvl.{handLvl}</span>}
                </>
              ) : (
                <span className="text-xs lg:text-lg text-slate-500">—</span>
              )}
            </div>

            <div className="relative flex items-center justify-between gap-1 lg:gap-2 pt-0.5 lg:pt-1">
              <div className={`solo-hud-chips relative flex-1 rounded-lg bg-[#009dff] px-1.5 py-1 lg:px-3 lg:py-3.5 text-right text-lg lg:text-3xl leading-none font-bold text-white shadow-[0_3px_0_#005b99] ${onFire ? "solo-fire-blue" : ""}`}>
                {onFire && (
                  <svg aria-hidden="true" viewBox="0 0 100 32" className="solo-flame-tongue pointer-events-none absolute -top-5 left-0 h-5 w-full">
                    <path d="M4 32 L12 10 L24 24 L38 3 L52 22 L66 5 L80 23 L92 8 L98 32 Z" fill="#00e5ff" />
                    <path d="M14 32 L26 15 L40 27 L54 11 L70 26 L84 14 L94 32 Z" fill="#b8f7ff" />
                  </svg>
                )}
                <span className="relative z-10 drop-shadow">{formatBalatroScore(shownChips)}</span>
              </div>
              <span className="text-sm lg:text-2xl font-black text-[#FE5F55]">X</span>
              <div className={`solo-hud-mult relative flex-1 rounded-lg bg-[#FE5F55] px-1.5 py-1 lg:px-3 lg:py-3.5 text-left text-lg lg:text-3xl leading-none font-bold text-white shadow-[0_3px_0_#a62b23] ${onFire ? "solo-fire-red" : ""}`}>
                {onFire && (
                  <svg aria-hidden="true" viewBox="0 0 100 32" className="solo-flame-tongue pointer-events-none absolute -top-5 left-0 h-5 w-full">
                    <path d="M4 32 L15 7 L28 24 L44 2 L58 22 L73 4 L86 22 L96 9 L99 32 Z" fill="#ff7b29" />
                    <path d="M12 32 L28 14 L45 26 L62 10 L77 25 L90 15 L96 32 Z" fill="#ffe066" />
                  </svg>
                )}
                <span className="relative z-10 drop-shadow">{formatBalatroScore(shownMult)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Bottom Controls: Compact 1-row strip on Mobile Portrait, Full-Height 2-Column Matrix on Mobile Landscape & Desktop */}
        <div className="solo-hud-bottom grid grid-cols-[auto_1fr] lg:flex-[1.85] lg:grid-cols-[96px_1fr] gap-1 lg:gap-2.5">
          <div className="solo-hud-actions flex lg:flex-col gap-1 lg:gap-2">
            <button type="button" onClick={() => { balatroSfx.playButtonThock(); onOpenRunInfo(); }} className="solo-btn solo-btn-red flex-1 lg:flex-col px-2 lg:px-2.5 py-1.5 lg:py-2.5 text-xs lg:text-lg leading-tight">
              <span>Run</span><span>Info</span>
            </button>
            <button type="button" onClick={() => { balatroSfx.playButtonThock(); onOpenOptions(); }} className="solo-btn solo-btn-orange flex-1 px-2 lg:px-2.5 py-1.5 lg:py-2.5 text-xs lg:text-base">
              {vi ? "Cài đặt" : "Options"}
            </button>
            <button
              type="button"
              title={vi ? "Chơi ván mới ngay" : "Start a New Run"}
              onClick={() => { balatroSfx.playButtonThock(); onOpenNewRun(); }}
              className="solo-btn solo-btn-blue px-2 lg:px-2.5 py-1.5 lg:py-2 text-[11px] lg:text-sm leading-tight"
            >
              {vi ? "↻ Mới" : "↻ New"}
            </button>
          </div>

          <div className="solo-hud-stats grid grid-cols-5 lg:flex lg:flex-col lg:justify-between gap-1 lg:gap-2">
            <div className="solo-hud-stat-row col-span-2 grid grid-cols-2 lg:flex-1 gap-1 lg:gap-2">
              <div className="solo-inset flex flex-col items-center justify-center px-0.5 py-0.5 lg:py-2 text-center">
                <div className="solo-hud-stat-label text-[9px] lg:text-xs font-semibold text-slate-300">Hands</div>
                <div className="solo-hud-stat-val text-base lg:text-3xl leading-tight font-bold text-[#009dff]">{run.handsLeft}</div>
              </div>
              <div className="solo-inset flex flex-col items-center justify-center px-0.5 py-0.5 lg:py-2 text-center">
                <div className="solo-hud-stat-label text-[8.5px] lg:text-xs font-semibold tracking-tight lg:tracking-normal text-slate-300">Discards</div>
                <div className="solo-hud-stat-val text-base lg:text-3xl leading-tight font-bold text-[#FE5F55]">{run.discardsLeft}</div>
              </div>
            </div>
            <div className="solo-inset solo-hud-money flex lg:flex-1 items-center justify-center py-0.5 lg:py-2.5 text-center">
              <span className="solo-hud-money-val text-base lg:text-3xl leading-none font-bold text-[#f3b958]">{run.money < 0 ? `-$${Math.abs(run.money)}` : `$${run.money}`}</span>
            </div>
            <div className="solo-hud-stat-row col-span-2 grid grid-cols-2 lg:flex-1 gap-1 lg:gap-2">
              <div className="solo-inset flex flex-col items-center justify-center px-0.5 py-0.5 lg:py-2 text-center">
                <div className="solo-hud-stat-label text-[9px] lg:text-xs font-semibold text-slate-300">Ante</div>
                <div className="solo-hud-stat-val text-sm lg:text-2xl leading-tight font-bold text-[#ff9a00]">{run.ante}<span className="text-[10px] lg:text-sm text-slate-300">/8</span></div>
              </div>
              <div className="solo-inset flex flex-col items-center justify-center px-0.5 py-0.5 lg:py-2 text-center">
                <div className="solo-hud-stat-label text-[9px] lg:text-xs font-semibold text-slate-300">Round</div>
                <div className="solo-hud-stat-val text-sm lg:text-2xl leading-tight font-bold text-[#ff9a00]">{run.round}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
