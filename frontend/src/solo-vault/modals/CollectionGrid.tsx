import { useState, useRef } from "react";
import type { SoloCatalog, SoloProfile } from "../../contracts/solo";
import { BalatroConsumableCard, BalatroPackOrVoucherCard } from "../cards/BalatroConsumableCard";
import { BalatroJokerCard } from "../cards/BalatroJokerCard";
import { renderColoredDesc } from "../cards/CardTooltip";
import { describeJoker } from "../i18n/joker-descriptions";
import { PLANET_HAND_MAP, POKER_HAND_INFO, SPECTRAL_INFO, TAROT_INFO, VOUCHER_DESCRIPTIONS, type SoloLocale } from "../i18n/solo-i18n";
import { useSoloStore } from "../store/soloStore";

type Props = {
  tab:"jokers"|"tarots"|"planets"|"spectrals"|"vouchers";
  catalog:SoloCatalog;
  profile:SoloProfile;
  lang:SoloLocale;
};

function entryKey(entry:SoloCatalog[Props["tab"]][number]){
  return typeof entry==="string"?entry:entry.key;
}

export function CollectionGrid({tab,catalog,profile,lang}:Props){
  const [page,setPage]=useState(0);
  const top=useRef<HTMLDivElement>(null);
  const [index,setIndex]=useState(0);
  const run=useSoloStore(s=>s.snapshot?.run);
  const unlockedJokers=useSoloStore(s=>s.snapshot?.unlockedJokers);
  const vi=lang==="vi";
  const entries=catalog[tab];
  const discoveries=new Set(profile.discovered);
  const discovered=(key:string)=>Boolean(profile.unlockAll)||discoveries.has(key);
  const undiscoveredLabel=vi?"Chưa khám phá":"Not discovered";
  const lockedLabel=vi?"Chưa mở khóa":"Locked";
  const hiddenLabel=(entry:(typeof entries)[number])=>{
    if(typeof entry!=="string"&&"order" in entry){
      const unlocked=unlockedJokers?.includes(entry.order)??Boolean(entry.unlocked||profile.progress?.["joker"+entry.order]);
      if(!unlocked)return lockedLabel;
    }
    return undiscoveredLabel;
  };
  const pages=Math.ceil(entries.length/15);
  const change=(p:number)=>{setPage(p);setIndex(15*p);top.current?.parentElement?.scrollTo(0,0)};
  const current=entries[index]!;
  const detail=()=>{
    if(!discovered(entryKey(current))){
      return [hiddenLabel(current),vi?"Khám phá mục này trong ván chơi để xem chi tiết.":"Discover this item during a run to see its details."];
    }
    if(typeof current!=="string"){
      if("order" in current){
        const live=run?.jokers.find(j=>j.order===current.order&&!j.faceDown);
        return [current.name,describeJoker(live??current,lang,run)];
      }
      return [current.key,VOUCHER_DESCRIPTIONS[current.key]![lang]];
    }
    if(tab==="planets"){
      const p=PLANET_HAND_MAP[current]!;
      const hand=POKER_HAND_INFO[p.hand]!.name[lang];
      return [current,(vi?"Nâng cấp ":"Level up ")+hand+" (+"+p.mult+" Mult, +"+p.chips+" Chips)"];
    }
    return [current,(tab==="tarots"?TAROT_INFO:SPECTRAL_INFO)[current]!.desc[lang]];
  };
  const [title,desc]=detail();
  return (
    <div ref={top} className="space-y-3">
      <div className="sticky top-0 z-50 rounded-lg bg-[#edf1ed] px-3 py-2 text-sm text-[#182022] shadow">
        <div className="flex items-center justify-between gap-2">
          <strong>{title}</strong>
          {pages>1&&<div className="flex items-center gap-2">
            <button type="button" className="solo-btn solo-btn-red px-2" disabled={!page} aria-label={vi?"Trang trước":"Previous page"} onClick={()=>change(page-1)}>◀</button>
            <span>{page+1}/{pages}</span>
            <button type="button" className="solo-btn solo-btn-red px-2" disabled={page+1===pages} aria-label={vi?"Trang sau":"Next page"} onClick={()=>change(page+1)}>▶</button>
          </div>}
        </div>
        <div aria-live="polite">{renderColoredDesc(desc!)}</div>
      </div>
      <div className="grid grid-cols-3 justify-items-center gap-x-1 gap-y-4 py-2 sm:grid-cols-5">
        {entries.slice(page*15,page*15+15).map((entry,k)=>{
          const i=15*page+k;
          const key=entryKey(entry);
          const seen=discovered(key);
          const focus=()=>setIndex(i);
          const name=seen?(typeof entry!=="string"&&"name" in entry?entry.name:key):hiddenLabel(entry);
          return <div key={key} tabIndex={0} role="button" aria-label={name} aria-pressed={index===i}
            onFocus={focus} onPointerEnter={focus} onClick={focus}
            onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();focus()}}}
            className={"flex w-full cursor-pointer flex-col items-center gap-1 rounded-lg py-1 "+(index===i?"bg-white/10 ring-2 ring-[#f3b958]":"")}>
            {!seen ? (
              <span aria-hidden="true" className="solo-inset grid h-[95px] w-[71px] place-items-center rounded-md text-2xl font-bold text-white/60">?</span>
            ) : typeof entry==="string" ? (
              <BalatroConsumableCard lang={lang} item={{id:i+1,key,cost:3,sellValue:1,
                set:tab==="tarots"?"tarot":tab==="planets"?"planet":"spectral"}}/>
            ) : "order" in entry ? (
              <BalatroJokerCard joker={entry} lang={lang} size="md"/>
            ) : <BalatroPackOrVoucherCard kind="voucher" lang={lang} voucher={{key,cost:10}}/>}
            <span className="text-center text-xs">{name}</span>
          </div>;
        })}
      </div>
    </div>
  );
}
