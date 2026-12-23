import { useState } from "react";
import type { SoloCommand, SoloProfile, SoloRunView } from "../../contracts/solo";
import { balatroSfx } from "../audio/balatroSfx";
import { BalatroConsumableCard, BalatroPackOrVoucherCard } from "../cards/BalatroConsumableCard";
import { BalatroJokerCard } from "../cards/BalatroJokerCard";
import { BalatroPlayingCard } from "../cards/BalatroPlayingCard";
import type { AttachedTabAction } from "../cards/CardTooltip";
import { getConsumableTargetRule } from "../i18n/joker-descriptions";
import type { SoloLocale } from "../i18n/solo-i18n";

interface ShopPanelProps {
  run: SoloRunView;
  profile: SoloProfile;
  lang: SoloLocale;
  busy: boolean;
  onDispatch: (cmd: SoloCommand) => Promise<boolean>;
}

export function ShopPanel({ run, profile, lang, busy, onDispatch }: ShopPanelProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const vi = lang === "vi";
  const minMoney = run.jokers.some((j) => j.order === 20 && !j.disabled) ? -20 : 0;
  const canPay = (cost: number) => run.money - cost >= minMoney;
  const nonNegJokers = run.jokers.filter((j) => j.edition !== "negative").length;
  const nonNegCons = run.consumables.filter((c) => !c.negative).length;

  const toggleSelect = (k: string) => {
    balatroSfx.playCardSnap(selectedKey !== k);
    setSelectedKey((prev) => (prev === k ? null : k));
  };

  return (
    <div className="mx-auto w-full max-w-4xl rounded-2xl border-3 border-[#FE5F55]/70 bg-[#1e2628]/95 p-4 sm:p-5 shadow-[0_14px_30px_rgba(0,0,0,0.7)]">
      <div className="grid grid-cols-1 sm:grid-cols-[175px_1fr] gap-3.5">
        <div className="flex sm:flex-col gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => { balatroSfx.playButtonThock(); void onDispatch({ type: "leaveShop" }); }}
            className="solo-btn solo-btn-red flex-1 py-3.5 text-lg lg:text-xl leading-tight"
          >
            {vi ? "Vòng Kế" : "Next Round"}
          </button>
          <button
            type="button"
            disabled={busy || !canPay(run.rerollCost)}
            onClick={() => { balatroSfx.playButtonThock(); setSelectedKey(null); void onDispatch({ type: "rerollShop" }); }}
            className="solo-btn solo-btn-green flex-1 flex-col py-2.5 text-base lg:text-lg leading-tight"
          >
            <span>Reroll</span>
            <span className="text-lg lg:text-xl font-bold">${run.rerollCost}</span>
          </button>
        </div>

        <div className="solo-inset flex min-h-[168px] lg:min-h-[200px] flex-wrap items-center justify-center gap-7 px-5 pt-8 pb-6">
          {run.shopCards.length === 0 ? (
            <span className="text-sm text-slate-500">{vi ? "Đã mua hết kệ này" : "Shelf empty — Reroll for more!"}</span>
          ) : (
            run.shopCards.map((item) => {
              const key = `card-${item.id}`;
              const isSel = selectedKey === key;
              const affordable = canPay(item.cost);

              if ("order" in item) {
                const hasRoom = item.edition === "negative" || nonNegJokers < run.jokerSlotLimit;
                const actions: AttachedTabAction[] = isSel
                  ? [{ label: `Buy $${item.cost}`, color: "orange", disabled: busy || !affordable || !hasRoom, onClick: () => { setSelectedKey(null); void onDispatch({ type: "buyShopItem", id: item.id }); } }]
                  : [];
                return (
                  <BalatroJokerCard
                    key={item.id}
                    joker={item}
                    lang={lang}
                    selected={isSel}
                    priceTag={item.cost}
                    notDiscovered={!profile.discovered.includes(item.key)}
                    tooltipPlacement="top"
                    actions={actions}
                    actionSide="bottom"
                    onClick={() => toggleSelect(key)}
                  />
                );
              }

              if ("set" in item) {
                const hasSpace = Boolean(item.negative) || nonNegCons < run.consumableSlotLimit;
                const canInstant = getConsumableTargetRule(item).max === 0;
                const actions: AttachedTabAction[] = isSel
                  ? [
                      { label: `Buy $${item.cost}`, color: "orange", disabled: busy || !affordable || !hasSpace, onClick: () => { setSelectedKey(null); void onDispatch({ type: "buyShopItem", id: item.id }); } },
                      ...(canInstant ? [{ label: vi ? "Mua & Dùng" : "Buy & Use", color: "red" as const, disabled: busy || !affordable, onClick: () => { setSelectedKey(null); void onDispatch({ type: "buyShopItem", id: item.id, buyAndUse: true }); } }] : []),
                    ]
                  : [];
                return (
                  <BalatroConsumableCard
                    key={item.id}
                    item={item}
                    lang={lang}
                    selected={isSel}
                    priceTag={item.cost}
                    notDiscovered={!profile.discovered.includes(item.key)}
                    tooltipPlacement="top"
                    actions={actions}
                    actionSide="bottom"
                    onClick={() => toggleSelect(key)}
                  />
                );
              }

              return (
                <BalatroPlayingCard
                  key={item.id}
                  card={item}
                  deckKey={run.deckKey}
                  lang={lang}
                  size="md"
                  selected={isSel}
                  priceTag={item.cost}
                  actions={isSel ? [{ label: `Buy $${item.cost}`, color: "orange", disabled: busy || !affordable, onClick: () => { setSelectedKey(null); void onDispatch({ type: "buyShopItem", id: item.id }); } }] : []}
                  onClick={() => toggleSelect(key)}
                />
              );
            })
          )}
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-[228px_1fr] gap-3.5">
        <div className="solo-inset flex min-h-[178px] lg:min-h-[206px] flex-col items-center justify-between px-3 py-4">
          <div className="mb-7 text-xs font-bold tracking-widest text-slate-400 uppercase">ANTE {run.ante} VOUCHER</div>
          {run.shopVoucher ? (
            <BalatroPackOrVoucherCard
              kind="voucher"
              voucher={run.shopVoucher}
              lang={lang}
              selected={selectedKey === "voucher"}
              notDiscovered={!profile.discovered.includes(run.shopVoucher.key)}
              onClick={() => toggleSelect("voucher")}
              actions={selectedKey === "voucher" ? [{ label: `Buy $${run.shopVoucher.cost}`, color: "orange", disabled: busy || !canPay(run.shopVoucher.cost), onClick: () => { setSelectedKey(null); void onDispatch({ type: "buyVoucher" }); } }] : undefined}
            />
          ) : (
            <span className="text-xs text-slate-500">{vi ? "Đã đổi Voucher Ante này" : "Redeemed this Ante"}</span>
          )}
        </div>

        <div className="solo-inset flex min-h-[178px] lg:min-h-[206px] flex-col items-center justify-between px-4 py-4">
          <div className="mb-7 text-xs font-bold tracking-widest text-slate-400 uppercase">BOOSTER PACKS</div>
          <div className="flex flex-wrap items-center justify-center gap-8">
            {run.shopPacks.length === 0 ? (
              <span className="text-xs text-slate-500">—</span>
            ) : (
              run.shopPacks.map((pack) => {
                const k = `pack-${pack.id}`;
                const isSel = selectedKey === k;
                return (
                  <BalatroPackOrVoucherCard
                    key={pack.id}
                    kind="pack"
                    pack={pack}
                    lang={lang}
                    selected={isSel}
                    onClick={() => toggleSelect(k)}
                    actions={isSel ? [{ label: `Open $${pack.cost}`, color: "orange", disabled: busy || !canPay(pack.cost), onClick: () => { setSelectedKey(null); void onDispatch({ type: "openPack", id: pack.id }); } }] : undefined}
                  />
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
