import { renderColoredDesc } from "../cards/CardTooltip";
import { CollectionGrid } from "./CollectionGrid";
import { challengeText } from "../i18n/challenges";
import { useState } from "react";
import type { SoloCatalog, SoloProfile } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { DECK_BACK_POS, enhancerSliceStyle } from "../cards/sprites";
import {
  BOSS_DESCRIPTIONS,
  STAKE_INFO,
  DECK_INFO,
  TAG_DESCRIPTIONS,
  pickText,
  type SoloLocale,
} from "../i18n/solo-i18n";

interface CollectionModalProps {
  open: boolean;
  onClose: () => void;
  catalog: SoloCatalog;
  profile: SoloProfile;
  lang: SoloLocale;
}

type TabKey = "jokers" | "decks" | "tarots" | "planets" | "spectrals" | "vouchers" | "tags" | "blinds" | "stakes" | "challenges";

export function CollectionModal({
  open,
  onClose,
  catalog,
  profile,
  lang,
}: CollectionModalProps) {
  const [tab, setTab] = useState<TabKey>("jokers");

  if (!open) return null;
  const vi = lang === "vi";
  const cards=tab==="jokers"||tab==="vouchers"||tab==="tarots"||tab==="planets"||tab==="spectrals";

  const tabs: { key: TabKey; label: string; color: string }[] = [
    { key: "jokers", label: `Jokers (${catalog.jokers.length})`, color: "red" },
    { key: "decks", label: `${vi?"Bộ bài":"Decks"} (${catalog.decks.length})`, color: "blue" },
    { key: "tarots", label: `Tarots (${catalog.tarots.length})`, color: "slate" },
    { key: "planets", label: `${vi?"Hành tinh":"Planets"} (${catalog.planets.length})`, color: "slate" },
    { key: "spectrals", label: `Spectrals (${catalog.spectrals.length})`, color: "slate" },
    { key: "vouchers", label: `Vouchers (${catalog.vouchers.length})`, color: "orange" },
    { key: "tags", label: `Tags (${catalog.tags.length})`, color: "green" },
    { key: "stakes", label: (vi?"Mức cược":"Stakes")+" ("+catalog.stakes.length+")", color:"green" },
    { key: "challenges", label: (vi?"Thử thách":"Challenges")+" ("+catalog.challenges.length+")", color:"orange" },
    { key: "blinds", label: `Blinds (${catalog.blinds.length})`, color: "slate" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/75 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="solo-panel flex max-h-[95dvh] w-full max-w-5xl flex-col p-3 sm:p-5 text-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#455458] pb-3">
          <div className="text-xl font-bold text-[#4bc292]">
            {vi?"BỘ SƯU TẬP":"COLLECTION"} · {profile.discoveryPercent}% ({profile.discovered.length})
          </div>
          <div className="grid w-full grid-cols-3 gap-1.5 min-[380px]:grid-cols-5 lg:grid-cols-10">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  balatroSfx.playButtonThock();
                  setTab(t.key);
                }}
                aria-pressed={tab===t.key}
                className={`solo-btn px-1 py-1 text-xs ${
                  tab === t.key ? `solo-btn-${t.color}` : "solo-btn-slate"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div key={tab} className="my-3 flex-1 overflow-y-auto p-2">
          {cards && <CollectionGrid key={tab} tab={tab} catalog={catalog} profile={profile} lang={lang} />}
          {(tab==="stakes"||tab==="challenges") && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(tab==="stakes" ? catalog.stakes.map(stake=>STAKE_INFO[stake.key]!) :
                catalog.challenges.map((name,i)=>({
                  title:"#"+(i+1)+" "+name+(profile.challenges.includes(i)?" ✓":""),
                  desc:challengeText[i]!
                }))).map(({title,desc})=>(
                <div key={title} className="solo-inset p-3">
                  <div className="font-bold text-[#f3b958]">{title}</div>
                  <div className="mt-1 text-sm text-slate-200">{renderColoredDesc(desc[lang])}</div>
                </div>
              ))}
            </div>
          )}

          {tab === "decks" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {catalog.decks.map((d, idx) => {
                const open = profile.decks.includes(idx);
                const info = DECK_INFO[d.key]!;
                return (
                  <div key={d.key} className="solo-inset flex items-center gap-3 p-2.5">
                    <div
                      className="h-[68px] w-[51px] shrink-0 rounded"
                      style={enhancerSliceStyle(
                        open ? DECK_BACK_POS[d.key] ?? [0, 0] : DECK_BACK_POS.locked!
                      )}
                    />
                    <div className="min-w-0 text-xs">
                      <div className="font-bold text-[#f3b958]">{open ? info.title : vi ? "Chưa mở khóa" : "Locked"}</div>
                      <div className="mt-0.5 text-slate-200">
                        {renderColoredDesc(pickText(open?info.desc:info.unlock,lang))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === "tags" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {catalog.tags.map((tag) => (
                <div key={tag} className="solo-inset p-2.5 text-xs">
                  <div className="font-bold text-[#f3b958]">{tag} Tag</div>
                  <div className="mt-0.5 text-slate-200">
                    {renderColoredDesc(pickText(TAG_DESCRIPTIONS[tag]!,lang))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "blinds" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {catalog.blinds.map((b) => (
                <div key={b.id} className="solo-inset flex items-center gap-2.5 p-2.5 text-xs">
                  <span
                    style={{ backgroundColor: b.color }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white/40 font-bold text-white shadow"
                  >
                    {b.factor}X
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-white">{b.name}</div>
                    <div className="text-slate-300">
                      {renderColoredDesc(pickText(BOSS_DESCRIPTIONS[b.key]!,lang))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => { balatroSfx.playButtonThock(); onClose(); }}
          className="solo-btn solo-btn-orange w-full py-2 text-base"
        >
          {vi?"Quay lại":"Back"}
        </button>
      </div>
    </div>
  );
}
