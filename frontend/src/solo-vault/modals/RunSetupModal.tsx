import { challengeText } from "../i18n/challenges";
import { useEffect, useState } from "react";
import type { SoloCatalog, SoloCommand, SoloSnapshot } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { chipSliceStyle, DECK_BACK_POS, enhancerSliceStyle } from "../cards/sprites";
import { DECK_INFO, pickText, STAKE_INFO, type SoloLocale } from "../i18n/solo-i18n";

const SEED_MAX_LENGTH = 64;

interface RunSetupModalProps {
  open: boolean;
  onClose: () => void;
  defaultTab?: "new" | "continue" | "challenges";
  snapshot: SoloSnapshot;
  catalog: SoloCatalog;
  lang: SoloLocale;
  isAdmin: boolean;
  busy: boolean;
  onDispatch: (a: SoloCommand) => Promise<boolean>;
  onResumeRun: () => void;
}

export function RunSetupModal({
  open,
  onClose,
  defaultTab,
  snapshot,
  catalog,
  lang,
  isAdmin,
  busy,
  onDispatch,
  onResumeRun,
}: RunSetupModalProps) {
  const hasSavedRun = Boolean(snapshot.run && snapshot.run.phase !== "GAME_OVER");
  const [runTab, setRunTab] = useState<"new" | "continue" | "challenges">(
    defaultTab ?? (hasSavedRun ? "continue" : "new")
  );
  const [deckIdx, setDeckIdx] = useState(0);
  const [stakeIdx, setStakeIdx] = useState(0);
  const [seeded, setSeeded] = useState(false);
  const [seed, setSeed] = useState("");
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [master, setMaster] = useState(false);
  const [ante, setAnte] = useState(1);
  const [bossKey, setBossKey] = useState("");

  useEffect(() => {
    if (!open) return;
    if (defaultTab) setRunTab(defaultTab);
  }, [open, defaultTab]);

  if (!open) return null;
  const vi = lang === "vi";
  const p = snapshot.profile;
  const seedCode = seed.trim();
  const seedTooLong = seedCode.length > SEED_MAX_LENGTH;
  const curDeck = catalog.decks[deckIdx]!;
  const curStake = catalog.stakes[stakeIdx]!;
  const deckMeta = DECK_INFO[curDeck.key] ?? DECK_INFO.red!;
  const stakeMeta = STAKE_INFO[curStake.key] ?? STAKE_INFO.white!;

  const deckUnlocked = master || Boolean(p.unlockAll) || p.decks.includes(deckIdx);
  const deckWins = p.wins[deckIdx] ?? [];
  const highestWonStake = deckWins.length ? Math.max(...deckWins) : -1;
  const stakeUnlocked = (sIdx: number) => master || Boolean(p.unlockAll) || sIdx === 0 || deckWins.includes(sIdx - 1);
  const challengesUnlocked = true;

  const cycleDeck = (dir: -1 | 1) => {
    balatroSfx.playCardSnap(true);
    setDeckIdx((deckIdx + dir + catalog.decks.length) % catalog.decks.length);
    setStakeIdx(0);
  };

  const cycleStake = (dir: -1 | 1) => {
    balatroSfx.playCardSnap(true);
    const next = (stakeIdx + dir + catalog.stakes.length) % catalog.stakes.length;
    if (stakeUnlocked(next)) setStakeIdx(next);
  };

  const startSelectedRun = async () => {
    balatroSfx.playButtonThock();
    if (runTab === "continue") {
      if (hasSavedRun && await onDispatch({ type: "resumeRun" })) { onClose(); onResumeRun(); }
      return;
    }
    if (runTab === "challenges") {
      if (await onDispatch({ type: "startRun", challengeId: challengeIdx, master: isAdmin ? master : undefined })) {
        onClose();
      }
      return;
    }
    if (
      await onDispatch({
        type: "startRun",
        deckKey: curDeck.key,
        stakeKey: curStake.key,
        seed: seeded ? seedCode : undefined,
        master: isAdmin && master ? true : undefined,
        ante: isAdmin && master ? ante : undefined,
        bossKey: isAdmin && master && bossKey ? bossKey : undefined,
      })
    ) {
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-80 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="solo-panel flex max-h-[96dvh] w-full max-w-xl flex-col overflow-y-auto p-3.5 sm:p-5 text-white">
        <div className="flex flex-wrap items-center justify-center gap-2 border-b-2 border-[#455458] pb-3">
          <button type="button" onClick={() => { balatroSfx.playButtonThock(); setRunTab("new"); }} className={`solo-btn px-4 py-1.5 text-base ${runTab === "new" ? "solo-btn-red" : "solo-btn-slate"}`}>NEW RUN</button>
          <button type="button" disabled={!hasSavedRun} onClick={() => { balatroSfx.playButtonThock(); setRunTab("continue"); }} className={`solo-btn px-4 py-1.5 text-base ${runTab === "continue" ? "solo-btn-green" : "solo-btn-slate"}`}>CONTINUE</button>
          <button type="button" onClick={() => { balatroSfx.playButtonThock(); setRunTab("challenges"); }} className={`solo-btn px-4 py-1.5 text-base ${runTab === "challenges" ? "solo-btn-orange" : "solo-btn-slate"}`}>CHALLENGES</button>
        </div>

        {runTab === "continue" && snapshot.run ? (
          <div className="solo-inset my-4 space-y-2 p-4 text-center">
            <div className="text-xl font-bold text-[#f3b958]">{(DECK_INFO[snapshot.run.deckKey]?.title ?? `${snapshot.run.deckKey} Deck`)} · {(STAKE_INFO[snapshot.run.stakeKey]?.title ?? `${snapshot.run.stakeKey} Stake`)}</div>
            <div className="text-base text-slate-200">Ante {snapshot.run.ante}/8 · {vi ? "Vòng" : "Round"} {snapshot.run.round} · ${snapshot.run.money}</div>
          </div>
        ) : runTab === "challenges" ? (
          <div className="my-4">
            <div className="solo-inset p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                <label className="uppercase">{vi ? "Chọn Thử Thách (20 kịch bản gốc)" : "Select Challenge (1-20)"}</label>
                <span className="font-bold text-[#f3b958]">{p.challenges.length}/20</span>
              </div>
              <select value={challengeIdx} onChange={(e) => setChallengeIdx(Number(e.target.value))} className="mt-1.5 w-full rounded border border-[#5f7377] bg-[#222c2e] p-2 text-base font-bold text-white">
                {catalog.challenges.map((cName, idx) => {
                  const open = master || Boolean(p.unlockAll) || idx < 5 + p.challenges.length;
                  return <option key={cName} value={idx} disabled={!open}>#{idx + 1} {cName} {p.challenges.includes(idx) ? "✓" : !open ? "🔒" : ""}</option>;
                })}
              </select>
              <p className="mt-2 text-sm">{challengeText[challengeIdx]![lang]}</p>
              {!master && (
                <p className="mt-1.5 text-[11px] text-slate-400">
                  {vi ? "5 thử thách đầu đã mở sẵn — hoàn thành thử thách để mở tiếp các mức sau." : "First 5 challenges are open — complete challenges to unlock the rest."}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="my-3.5 space-y-3">
            <div className="solo-inset flex items-center gap-3 p-3">
              <button type="button" onClick={() => cycleDeck(-1)} className="solo-btn solo-btn-red h-16 px-2.5 text-lg">◀</button>
              <div className="relative shrink-0">
                <div className="h-[95px] w-[71px] rounded-[5px] shadow-[3px_6px_10px_rgba(0,0,0,0.7)]" style={enhancerSliceStyle(deckUnlocked ? DECK_BACK_POS[curDeck.key] ?? DECK_BACK_POS.red! : DECK_BACK_POS.locked!)} />
                {highestWonStake >= 0 && deckUnlocked && (
                  <div className="absolute -right-2 -top-2 h-6 w-6 rounded-full shadow" style={chipSliceStyle(catalog.stakes[highestWonStake]?.key ?? "white")} />
                )}
              </div>
              <div className="min-w-0 flex-1 text-center">
                <div className="text-lg font-bold text-white">{deckUnlocked ? deckMeta.title : vi ? "Chưa Mở Khóa" : "Locked"}</div>
                <div className="solo-tooltip-desc mt-1 text-xs sm:text-sm font-medium">{deckUnlocked ? pickText(deckMeta.desc, lang) : pickText(deckMeta.unlock, lang)}</div>
              </div>
              <button type="button" onClick={() => cycleDeck(1)} className="solo-btn solo-btn-red h-16 px-2.5 text-lg">▶</button>
            </div>

            {deckUnlocked && (
              <div className="solo-inset space-y-2 p-3">
                <div className="flex items-center justify-center gap-2">
                  {catalog.stakes.map((st, sIdx) => {
                    const open = stakeUnlocked(sIdx);
                    return (
                      <button
                        key={st.key}
                        type="button"
                        disabled={!open}
                        onClick={() => { balatroSfx.playCardSnap(true); setStakeIdx(sIdx); }}
                        title={`${st.key} Stake`}
                        className={`relative h-8 w-8 rounded-full transition-transform cursor-pointer ${stakeIdx === sIdx ? "scale-125 ring-2 ring-[#f3b958]" : open ? "opacity-85 hover:scale-110" : "opacity-25 cursor-not-allowed"}`}
                        style={chipSliceStyle(st.key)}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button type="button" onClick={() => cycleStake(-1)} className="solo-btn solo-btn-slate px-2 py-1 text-xs">◀</button>
                  <div className="flex-1 text-center">
                    <div className="text-sm font-bold text-[#f3b958]">{stakeMeta.title}</div>
                    <div className="solo-tooltip-desc mt-0.5 text-xs">{pickText(stakeMeta.desc, lang)}</div>
                  </div>
                  <button type="button" onClick={() => cycleStake(1)} className="solo-btn solo-btn-slate px-2 py-1 text-xs">▶</button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={seeded} onChange={(e) => setSeeded(e.target.checked)} className="h-4 w-4 accent-[#009dff]" />
                <span>Seeded Run</span>
              </label>
              {seeded && (
                <input value={seed} onChange={(e) => setSeed(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false}
                  aria-label={vi ? "Mã seed" : "Seed code"} aria-invalid={seedTooLong}
                  placeholder={vi ? "Dán mã seed đầy đủ" : "Paste the full seed code"}
                  className="solo-inset min-w-0 flex-1 px-2.5 py-1 text-sm font-bold text-[#f3b958] outline-none" />
              )}
              {!p.unlockAll && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => { balatroSfx.playWinFanfare(); void onDispatch({ type: "profile", unlockAll: true }); }}
                  className="solo-btn solo-btn-gold px-2.5 py-1 text-xs"
                >
                  🔓 {vi ? "Mở khóa 15 Bộ bài & 8 Stake" : "Unlock All Decks & Stakes"}
                </button>
              )}
              {isAdmin && (
                <label className="flex items-center gap-1.5 rounded bg-amber-950/60 px-2.5 py-1 text-xs font-bold text-[#f3b958] cursor-pointer">
                  <input type="checkbox" checked={master} onChange={(e) => setMaster(e.target.checked)} className="accent-[#f3b958]" />
                  ★ Master Unlock
                </label>
              )}
            </div>
            {seeded && seedTooLong && (
              <p role="alert" className="text-xs text-red-200">
                {vi ? `Mã seed tối đa ${SEED_MAX_LENGTH} ký tự.` : `Seed codes can be up to ${SEED_MAX_LENGTH} characters.`}
              </p>
            )}

            {isAdmin && master && (
              <div className="solo-inset flex flex-wrap items-center gap-2.5 p-2.5 text-xs">
                <label className="flex items-center gap-1.5 font-bold text-[#f3b958]">
                  Ante:
                  <input type="number" min={1} max={12} value={ante} onChange={(e) => setAnte(Math.max(1, Math.min(12, Number(e.target.value) || 1)))} className="w-14 rounded border border-[#5f7377] bg-[#222c2e] px-2 py-1 text-white" />
                </label>
                <select value={bossKey} onChange={(e) => setBossKey(e.target.value)} className="flex-1 rounded border border-[#5f7377] bg-[#222c2e] px-2 py-1 font-bold text-white">
                  <option value="">{vi ? "Boss ngẫu nhiên theo Ante" : "Random Boss for Ante"}</option>
                  {catalog.bosses.map((b) => <option key={b.key} value={b.key}>{b.name} ({vi ? "Từ Ante" : "Min Ante"} {b.minAnte})</option>)}
                </select>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-center gap-3">
          <button type="button" disabled={busy || (runTab === "continue" && !hasSavedRun) || (runTab === "new" && (!deckUnlocked || (seeded && (!seedCode || seedTooLong)))) || (runTab === "challenges" && !challengesUnlocked)}
            onClick={startSelectedRun} className="solo-btn solo-btn-blue flex-1 py-2.5 text-xl">
            {busy ? "..." : "PLAY"}
          </button>
          <button type="button" onClick={() => { balatroSfx.playButtonThock(); onClose(); }} className="solo-btn solo-btn-red px-6 py-2.5 text-base">BACK</button>
        </div>
      </div>
    </div>
  );
}
