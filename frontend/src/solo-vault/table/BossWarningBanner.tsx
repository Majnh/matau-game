import type { PlayingCard, SoloCatalog, SoloRunView } from "../../contracts/solo";
import { BOSS_DESCRIPTIONS, pickText, type SoloLocale } from "../i18n/solo-i18n";

interface BossWarningBannerProps {
  run: SoloRunView;
  catalog: SoloCatalog;
  selectedCards: PlayingCard[];
  lang: SoloLocale;
}

/**
 * Subtle, high-contrast Boss Blind reminder ribbon above the center play area.
 * Alerts the player to the active Boss rule and warns if current selection triggers/violates it.
 */
export function BossWarningBanner({
  run,
  catalog,
  selectedCards,
  lang,
}: BossWarningBannerProps) {
  if (run.blindSlot !== "BOSS") return null;
  const boss = catalog.bosses.find((b) => b.key === run.bossKey);
  if (!boss) return null;
  const vi = lang === "vi";

  if (run.bossDisabled) {
    return (
      <div className="mx-auto mb-2 flex w-fit items-center gap-2 rounded-full border-2 border-[#4BC292]/80 bg-[#10261e]/90 px-4 py-1 text-xs sm:text-sm font-bold text-[#8ef0c7] shadow-lg">
        <span>✓</span>
        <span>
          {boss.name}: {vi ? "Đã vô hiệu hóa hiệu ứng Boss!" : "Boss ability disabled!"}
        </span>
      </div>
    );
  }

  const baseDesc = BOSS_DESCRIPTIONS[boss.key]
    ? pickText(BOSS_DESCRIPTIONS[boss.key]!, lang)
    : boss.name;

  // Contextual gentle warning based on currently selected cards
  let liveHint = "";
  const debuffedSelected = selectedCards.filter((c) => c.debuffed).length;
  if (boss.key === "psychic" && selectedCards.length > 0 && selectedCards.length < 5) {
    liveHint = vi
      ? `Cần chọn đủ 5 lá (${selectedCards.length}/5) — đánh ít hơn sẽ không tính điểm!`
      : `Must play 5 cards (${selectedCards.length}/5) — fewer will not score!`;
  } else if (debuffedSelected > 0) {
    liveHint = vi
      ? `Đang chọn ${debuffedSelected} lá bị Boss khóa (X đỏ — 0 điểm)`
      : `${debuffedSelected} selected card(s) debuffed by Boss (0 chips)`;
  } else if (boss.key === "tooth" && selectedCards.length > 0) {
    liveHint = vi
      ? `Đánh tay này sẽ trừ -$${selectedCards.length}`
      : `Playing this hand costs -$${selectedCards.length}`;
  } else if (boss.key === "verdant_leaf") {
    liveHint = vi
      ? "Mẹo: Bán 1 Joker bất kỳ để gỡ khóa ngay toàn bộ lá bài!"
      : "Tip: Sell 1 Joker to unlock all cards immediately!";
  } else if (boss.key === "needle") {
    liveHint = vi
      ? "Cẩn thận: Chỉ có duy nhất 1 lượt đánh!"
      : "Warning: Only 1 hand to beat the Boss!";
  }

  return (
    <div
      style={{ borderColor: boss.color }}
      className={`solo-boss-banner mx-auto mb-2 flex max-w-2xl flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-xl border-2 bg-[#141a1d]/92 px-3.5 py-1.5 text-center shadow-[0_6px_18px_rgba(0,0,0,0.6)] backdrop-blur-xs ${
        liveHint ? "ring-2 ring-[#FE5F55]/65" : ""
      }`}
    >
      <span
        style={{ backgroundColor: boss.color }}
        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-black uppercase tracking-wider text-white shadow"
      >
        ☠ {boss.name}
      </span>
      <span className="text-xs sm:text-sm font-bold text-slate-100">{baseDesc}</span>
      {liveHint && (
        <span className="rounded-md bg-[#FE5F55]/25 border border-[#FE5F55]/60 px-2 py-0.5 text-xs font-bold text-[#ffb4ae]">
          ⚠ {liveHint}
        </span>
      )}
    </div>
  );
}
