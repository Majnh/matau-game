import type { Pack } from "../../contracts/solo";
import { VOUCHER_DESCRIPTIONS, pickText, type SoloLocale } from "../i18n/solo-i18n";
import { CardActionTabs, CardTooltip, type AttachedTabAction } from "./CardTooltip";
import { PackPixelEmblem, VoucherPixelEmblem } from "./PackTagBlindArt";
import { useHoverTilt } from "./useHoverTilt";

const PACK_COLORS: Record<Pack["packType"], { bg: string; border: string; title: string }> = {
  arcana: { bg: "from-[#7e46a8] via-[#512878] to-[#2e144a]", border: "#d4a5ff", title: "Arcana Pack" },
  celestial: { bg: "from-[#206b9e] via-[#134266] to-[#0a233b]", border: "#8be0ff", title: "Celestial Pack" },
  standard: { bg: "from-[#b84440] via-[#7d2624] to-[#4a1312]", border: "#ffb3ad", title: "Standard Pack" },
  buffoon: { bg: "from-[#d48422] via-[#9c5511] to-[#572b05]", border: "#ffe08a", title: "Buffoon Pack" },
  spectral: { bg: "from-[#2e76fd] via-[#1b46a8] to-[#0d235c]", border: "#99d5ff", title: "Spectral Pack" },
};

export function BalatroPackOrVoucherCard({
  kind,
  pack,
  voucher,
  lang,
  selected = false,
  notDiscovered = false,
  actions,
  onClick,
}: {
  kind: "pack" | "voucher";
  pack?: Pack;
  voucher?: { key: string; cost: number };
  lang: SoloLocale;
  selected?: boolean;
  notDiscovered?: boolean;
  actions?: AttachedTabAction[];
  onClick?: () => void;
}) {
  const { elRef, hovered, selectedOnTouch, onPointerEnter, onPointerMove, onPointerLeave, buildTiltStyle } = useHoverTilt(5.4, selected);

  if (kind === "voucher" && voucher) {
    const desc = VOUCHER_DESCRIPTIONS[voucher.key]
      ? pickText(VOUCHER_DESCRIPTIONS[voucher.key]!, lang)
      : voucher.key;
    return (
      <div
        ref={elRef}
        role="button"
        tabIndex={0}
        onClick={(e) => {
          if (selected) e.currentTarget.blur();
          onClick?.();
        }}
        onPointerEnter={onPointerEnter}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        style={buildTiltStyle(selected ? -8 : 0)}
        className={`solo-idle-float solo-card-snap solo-card-voucher relative h-[108px] w-[80px] lg:h-[132px] lg:w-[98px] cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[#009dff] ${
          selected ? "solo-card-selected" : ""
        } ${hovered || selected ? "z-[70]" : "z-10"}`}
      >
        <div className="solo-price-tag absolute -top-6 left-1/2 -translate-x-1/2 rounded border border-[#f3b958] bg-[#182022] px-2 py-0.2 text-xs font-bold text-[#f3b958]">
          ${voucher.cost}
        </div>
        <div
          className={`solo-voucher-inner relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[6px] border-2 border-[#f3b958] bg-gradient-to-b from-[#cb724c] via-[#9e4c2b] to-[#632a13] p-1.5 text-center shadow-[3px_8px_12px_rgba(0,0,0,0.65)] ${
            selected ? "ring-2 ring-[#f3b958]" : ""
          }`}
        >
          <span className="pointer-events-none absolute -left-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border border-[#f3b958] bg-[#171e20]" />
          <span className="pointer-events-none absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border border-[#f3b958] bg-[#171e20]" />
          <span className="solo-voucher-head w-full border-b border-dashed border-amber-200/45 pb-0.5 text-[9px] font-bold tracking-widest text-amber-200">
            VOUCHER
          </span>
          <span className="solo-voucher-icon flex items-center justify-center"><VoucherPixelEmblem voucherKey={voucher.key} /></span>
          <span className="solo-voucher-name line-clamp-2 w-full break-words text-[11px] leading-tight font-bold text-white">
            {voucher.key}
          </span>
        </div>
        {(hovered || selectedOnTouch) && (
          <CardTooltip lang={lang}
            title={voucher.key}
            body={desc}
            placement="top"
            notDiscovered={notDiscovered}
            badgeText="Voucher"
            badgeColor="#cb724c"
          />
        )}
        {actions && <CardActionTabs actions={actions} side="bottom" />}
      </div>
    );
  }

  if (!pack) return null;
  const meta = PACK_COLORS[pack.packType];
  const totalCards =
    (pack.size === "normal" ? 3 : 5) -
    Number(pack.packType === "buffoon" || pack.packType === "spectral");
  const pickCount = pack.size === "mega" ? 2 : 1;
  const fullTitle = `${pack.size === "normal" ? "" : pack.size.toUpperCase() + " "}${meta.title}`.trim();
  const body =
    lang === "vi"
      ? `Chọn ${pickCount} trong tối đa ${totalCards} thẻ ${meta.title.replace(" Pack", "")}`
      : `Choose ${pickCount} of up to ${totalCards} ${meta.title.replace(" Pack", "")} cards`;

  return (
    <div
      ref={elRef}
      role="button"
      tabIndex={0}
      onClick={(e) => {
        if (selected) e.currentTarget.blur();
        onClick?.();
      }}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={buildTiltStyle(selected ? -8 : 0)}
      className={`solo-idle-float solo-card-snap solo-card-pack relative h-[110px] w-[82px] lg:h-[134px] lg:w-[100px] cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[#009dff] ${
        selected ? "solo-card-selected" : ""
      } ${hovered || selected ? "z-[70]" : "z-10"}`}
    >
      <div className="solo-price-tag absolute -top-6 left-1/2 -translate-x-1/2 rounded border border-[#f3b958] bg-[#182022] px-2 py-0.2 text-xs font-bold text-[#f3b958]">
        ${pack.cost}
      </div>
      <div
        style={{ borderColor: meta.border }}
        className={`flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[6px] border-2 bg-gradient-to-b ${meta.bg} px-1.5 py-1 text-center shadow-[3px_8px_12px_rgba(0,0,0,0.65)] ${
          selected ? "ring-2 ring-[#f3b958]" : ""
        }`}
      >
        <div className="h-1.5 w-full border-b border-white/35 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.38)_0_3px,transparent_3px_6px)]" />
        <div className="text-[9.5px] font-bold uppercase tracking-wider text-amber-200">
          {pack.size !== "normal" ? pack.size : "BOOSTER"}
        </div>
        <PackPixelEmblem packType={pack.packType} />
        <div className="text-[10.5px] leading-tight font-bold uppercase text-white drop-shadow">
          {meta.title}
        </div>
        <div className="h-1.5 w-full border-t border-white/35 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.38)_0_3px,transparent_3px_6px)]" />
      </div>
      {(hovered || selectedOnTouch) && (
        <CardTooltip lang={lang}
          title={fullTitle}
          body={body}
          placement="top"
          badgeText="Booster"
          badgeColor="#646eb7"
        />
      )}
      {actions && <CardActionTabs actions={actions} side="bottom" />}
    </div>
  );
}
