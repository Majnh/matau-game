import { useEffect, useState } from "react";
import type { SoloCommand, SoloRunView } from "../../contracts/solo";
import { POKER_HAND_INFO, VOUCHER_DESCRIPTIONS, pickText, type SoloLocale } from "../i18n/solo-i18n";
import { getConsumableTargetRule } from "../i18n/joker-descriptions";

export interface ActionToastData {
  id: number;
  tone: "gold" | "blue" | "green" | "red" | "purple";
  text: string;
}

const EDITION_NAMES: Record<string, string> = {
  foil: "Foil (+50 Chips)",
  holo: "Holographic (+10 Mult)",
  polychrome: "Polychrome (X1.5 Mult)",
  negative: "Negative (+1 Slot)",
};

export function summarizeRunAction(
  prev: SoloRunView,
  next: SoloRunView,
  cmd: SoloCommand,
  lang: SoloLocale
): Omit<ActionToastData, "id"> | null {
  const vi = lang === "vi";

  // 1. Select Blind: warn if Ceremonial Dagger (#21) or Madness (#64) ate a Joker!
  if (cmd.type === "selectBlind") {
    if (next.jokers.length < prev.jokers.length) {
      const nextIds = new Set(next.jokers.map((j) => j.id));
      const eaten = prev.jokers.find((j) => !nextIds.has(j.id));
      const hasDagger = next.jokers.some((j) => j.order === 21);
      if (eaten) {
        return {
          tone: "red",
          text: vi
            ? `${hasDagger ? "🗡 Ceremonial Dagger" : "💀 Madness"} đã hiến tế ${eaten.name} để tăng Mult!`
            : `${hasDagger ? "🗡 Ceremonial Dagger" : "💀 Madness"} destroyed ${eaten.name} to gain Mult!`,
        };
      }
    }
    return null;
  }

  // 2. Buy Voucher
  if (cmd.type === "buyVoucher" && prev.shopVoucher) {
    const vKey = prev.shopVoucher.key;
    const desc = VOUCHER_DESCRIPTIONS[vKey] ? pickText(VOUCHER_DESCRIPTIONS[vKey]!, lang) : vKey;
    return {
      tone: "gold",
      text: vi ? `🎟 Voucher ${vKey}: ${desc}` : `🎟 Redeemed ${vKey}: ${desc}`,
    };
  }

  // 3. Identify if a consumable was activated (via Buy & Use, Use from Tray, or Pick from Arcana/Celestial/Spectral Pack)
  let usedCons: { set: string; key: string } | undefined;
  if (cmd.type === "buyShopItem") {
    const item = prev.shopCards.find((c) => c.id === cmd.id);
    if (!item) return null;

    if ("set" in item && !cmd.buyAndUse) {
      const rule = getConsumableTargetRule(item);
      return {
        tone: "purple",
        text: rule.max > 0
          ? vi
            ? `📥 Đã cất ${item.key} vào khay trên phải — chọn bài & bấm Dùng khi vào Vòng đánh bài!`
            : `📥 Stored ${item.key} in top-right tray — select cards & Use during a round!`
          : vi
          ? `📥 Đã cất ${item.key} vào khay trên phải — chạm vào thẻ để Dùng bất kỳ lúc nào!`
          : `📥 Stored ${item.key} in top-right tray — tap it to Use anytime!`,
      };
    }
    if ("order" in item) {
      const posHint = item.order === 123 || item.order === 138 || item.order === 21;
      return {
        tone: "blue",
        text: posHint
          ? vi
            ? `🃏 Đã mua ${item.name} — kéo thả trên khay để đặt cạnh Joker muốn tác động!`
            : `🃏 Bought ${item.name} — drag on tray to position its target Joker!`
          : vi
          ? `🃏 Đã thêm ${item.name} vào khay Joker!`
          : `🃏 Added ${item.name} to your Joker tray!`,
      };
    }
    if ("rank" in item) {
      return {
        tone: "green",
        text: vi
          ? `🂡 Đã thêm lá bài mới vào bộ bài (Tổng ${next.fullDeck.length} lá)!`
          : `🂡 Added card to your deck (${next.fullDeck.length} cards total)!`,
      };
    }
    if ("set" in item && cmd.buyAndUse) usedCons = item;
  } else if (cmd.type === "useConsumable") {
    usedCons = prev.consumables.find((c) => c.id === cmd.id);
  } else if (cmd.type === "pickPackOption" && prev.activePack) {
    const opt = prev.activePack.options.find((o) => o.id === cmd.id);
    if (opt && "set" in opt) usedCons = opt;
    else if (opt && "order" in opt) {
      return { tone: "blue", text: vi ? `🃏 Đã chọn Joker: ${opt.name}!` : `🃏 Selected Joker: ${opt.name}!` };
    } else if (opt && "rank" in opt) {
      return {
        tone: "green",
        text: vi
          ? `🂡 Đã thêm lá bài vào bộ bài (Tổng ${next.fullDeck.length} lá)!`
          : `🂡 Added playing card to deck (${next.fullDeck.length} cards)!`,
      };
    }
  }

  if (!usedCons) return null;

  // 4. Explain exact outcome of the activated Tarot / Planet / Spectral card!
  if (usedCons.key === "Black Hole") {
    return { tone: "blue", text: vi ? "🌌 Black Hole: Tất cả mọi tay bài Poker tăng +1 Level!" : "🌌 Black Hole: Upgraded every poker hand by +1 Level!" };
  }
  const leveled = next.handLevels.find((h, i) => h.level > (prev.handLevels[i]?.level ?? h.level));
  if (leveled) {
    const name = POKER_HAND_INFO[leveled.name]?.name[lang] ?? leveled.name;
    return {
      tone: "blue",
      text: vi
        ? `🪐 ${name} tăng lên Lv.${leveled.level} (${leveled.chips} Chips × ${leveled.mult} Mult)!`
        : `🪐 ${name} upgraded to Lv.${leveled.level} (${leveled.chips} Chips × ${leveled.mult} Mult)!`,
    };
  }

  if (usedCons.key === "The Wheel of Fortune") {
    const upgraded = next.jokers.find((nj) => {
      const pj = prev.jokers.find((x) => x.id === nj.id);
      return pj && !pj.edition && nj.edition;
    });
    if (upgraded && upgraded.edition) {
      return {
        tone: "gold",
        text: vi
          ? `🎡 Trúng! ${upgraded.name} nhận hiệu ứng ${EDITION_NAMES[upgraded.edition] ?? upgraded.edition}!`
          : `🎡 Hit! ${upgraded.name} gained ${EDITION_NAMES[upgraded.edition] ?? upgraded.edition}!`,
      };
    }
    return {
      tone: "red",
      text: vi ? "🎡 Nope! Vòng quay may mắn trượt — chưa trúng hiệu ứng!" : "🎡 Nope! Wheel of Fortune missed this time!",
    };
  }

  const prevJokerIds = new Set(prev.jokers.map((j) => j.id));
  const addedJokers = next.jokers.filter((j) => !prevJokerIds.has(j.id));
  if (addedJokers.length > 0) {
    return {
      tone: "gold",
      text: vi
        ? `🃏 Đã triệu hồi: ${addedJokers.map((j) => j.name).join(", ")}!`
        : `🃏 Summoned: ${addedJokers.map((j) => j.name).join(", ")}!`,
    };
  }

  const prevConsIds = new Set(prev.consumables.map((c) => c.id));
  const addedCons = next.consumables.filter((c) => !prevConsIds.has(c.id));
  if (addedCons.length > 0) {
    return {
      tone: "purple",
      text: vi
        ? `✨ Đã tạo vào khay: ${addedCons.map((c) => c.key).join(", ")}!`
        : `✨ Created in tray: ${addedCons.map((c) => c.key).join(", ")}!`,
    };
  }

  const netMoney = next.money - prev.money + (cmd.type === "buyShopItem" ? (prev.shopCards.find((c) => c.id === cmd.id)?.cost ?? 0) : 0);
  if (netMoney > 0) {
    return { tone: "gold", text: vi ? `💰 ${usedCons.key}: Nhận ngay +$${netMoney}!` : `💰 ${usedCons.key}: Gained +$${netMoney}!` };
  }

  if (next.fullDeck.length < prev.fullDeck.length) {
    const diff = prev.fullDeck.length - next.fullDeck.length;
    return {
      tone: "red",
      text: vi
        ? `🔥 Đã hủy vĩnh viễn ${diff} lá khỏi bộ bài (Còn ${next.fullDeck.length} lá)!`
        : `🔥 Destroyed ${diff} card(s) from deck (${next.fullDeck.length} left)!`,
    };
  }
  if (next.fullDeck.length > prev.fullDeck.length) {
    const diff = next.fullDeck.length - prev.fullDeck.length;
    return {
      tone: "green",
      text: vi
        ? `✨ Đã thêm ${diff} lá mới vào bộ bài (Tổng ${next.fullDeck.length} lá)!`
        : `✨ Added ${diff} new card(s) to deck (${next.fullDeck.length} total)!`,
    };
  }

  return {
    tone: "green",
    text: vi
      ? `✨ Đã áp dụng hiệu ứng ${usedCons.key} lên bài thành công!`
      : `✨ Applied ${usedCons.key} successfully!`,
  };
}

const TONE_STYLES: Record<ActionToastData["tone"], string> = {
  gold: "border-[#f3b958] bg-[#241c0c]/95 text-[#ffe6a3]",
  blue: "border-[#009dff] bg-[#0e2030]/95 text-[#d6f0ff]",
  green: "border-[#4bc292] bg-[#0e261d]/95 text-[#d2faea]",
  red: "border-[#fe5f55] bg-[#2b1212]/95 text-[#ffd9d6]",
  purple: "border-[#a882dd] bg-[#211530]/95 text-[#efe3ff]",
};

export function useActionFeedbackToast() {
  const [toast, setToast] = useState<ActionToastData | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2700);
    return () => window.clearTimeout(t);
  }, [toast]);

  const notify = (prev: SoloRunView, cmd: SoloCommand, lang: SoloLocale, next?: SoloRunView | null) => {
    if (!next) return;
    const info = summarizeRunAction(prev, next, cmd, lang);
    if (info) setToast({ id: Date.now(), ...info });
  };

  return { toast, notify };
}

export function ActionFeedbackToast({ toast }: { toast: ActionToastData | null }) {
  if (!toast) return null;
  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-3 left-1/2 z-[10005] -translate-x-1/2 px-3 sm:bottom-4"
    >
      <div
        className={`rounded-xl border-2 px-3.5 py-1.5 text-center text-xs sm:text-sm font-bold shadow-[0_10px_24px_rgba(0,0,0,0.82)] backdrop-blur-xs ${TONE_STYLES[toast.tone]}`}
      >
        {toast.text}
      </div>
    </div>
  );
}
