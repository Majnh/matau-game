import type { ConsumableInstance, JokerDefinition, JokerInstance, SoloRunView } from "../../contracts/solo";
import { hands } from "./joker-hands-list";
import {
  PLANET_HAND_MAP,
  POKER_HAND_INFO,
  SPECTRAL_INFO,
  TAG_DESCRIPTIONS,
  TAROT_INFO,
  pickText,
  type SoloLocale,
} from "./solo-i18n";
import { jokerText } from "./joker-text";

export function describeJoker(j: JokerDefinition | JokerInstance, lang: SoloLocale = "en", r?: SoloRunView | null) {
  const vi = lang === "vi", n = j.order;
  const st = "state" in j ? j.state : undefined;
  const extras: string[] = [];
  const chips = (x: number) => extras.push("+" + x + " Chips");
  const mult = (x: number) => extras.push("+" + x + " Mult");
  const times = (x: number) => extras.push("X" + Number(x.toFixed(2)) + " Mult");
  const cash = (x: number) => extras.push("$" + x);
  const counter = st?.counter ?? 0;
  if ([49, 50, 65, 103, 124].includes(n)) chips(st?.chips ?? (n === 50 ? 100 : 0));
  if ([21, 44, 58, 63, 96, 97, 98].includes(n)) mult(st?.mult ?? (n === 97 ? 20 : 0));
  if ([55, 64, 68, 70, 75, 91, 100, 105, 120, 130, 146, 148].includes(n)) times(st?.xMult ?? (n === 100 ? 2 : 1));
  if (st?.targetSuit !== undefined) extras.push((vi ? ["♥ Cơ", "♣ Chuồn", "♦ Rô", "♠ Bích"] : ["♥ Hearts", "♣ Clubs", "♦ Diamonds", "♠ Spades"])[st.targetSuit]!);
  if (st?.targetRank !== undefined) extras.push(["J", "Q", "K", "A"][st.targetRank - 11] ?? String(st.targetRank));
  if (st?.targetHand !== undefined) extras.push(POKER_HAND_INFO[hands[st.targetHand]!]!.name[lang]);
  if (n === 25 || n === 102) {
    const left = st?.counter ?? (n === 25 ? 5 : 10);
    extras.push(vi ? "còn " + left + " lượt" : left + " hands left");
  }
  if (n === 74) cash(1 + counter);
  if (n === 80) extras.push("+" + (st?.counter ?? 5) + (vi ? " lá trên tay" : " hand size"));
  if (n === 137) extras.push(counter + "/2");
  if (n === 148) extras.push((counter % 23) + "/23");
  if (r) switch (n) {
    case 17: times(Math.max(1, r.jokerSlotLimit - r.jokers.filter((x) => x.order !== 17 && x.edition !== "negative").length)); break;
    case 22: chips(30 * r.discardsLeft); break;
    case 32: times(1 + 0.2 * r.fullDeck.filter((c) => c.enhancement === "steel").length); break;
    case 34: mult(3 * r.jokers.length); break;
    case 46: if ("sellValue" in j) cash(j.sellValue); break;
    case 53: chips(2 * r.drawPileCount); break;
    case 73: cash(r.fullDeck.filter((c) => c.rank === 9 && c.enhancement !== "stone").length); break;
    case 81: mult(4 * Math.max(0, (r.deckKey === "abandoned" ? 40 : r.challengeId === 5 ? 32 : 52) - r.fullDeck.length)); break;
    case 86: mult(r.runStats.tarotsUsed ?? 0); break;
    case 89: chips(25 * r.fullDeck.filter((c) => c.enhancement === "stone").length); break;
    case 93: chips(2 * Math.max(0, r.money)); break;
    case 110: mult(r.jokers.reduce((sum, x) => sum + ("id" in j && x.id === j.id ? 0 : x.sellValue), 0)); break;
    case 114: times(1 + 0.25 * (r.runStats.blindsSkipped ?? 0)); break;
    case 139: cash(r.runStats.planetsUsed?.length ?? 0); break;
    case 141: extras.push(r.fullDeck.filter((c) => c.enhancement).length + "/16"); break;
    case 145: mult(2 * Math.max(0, Math.floor(r.money / 5))); break;
  }
  const odds = 2 ** (r?.jokers.filter((x) => x.order === 126 && !x.disabled).length ?? 0);
  const base = jokerText[n]![lang].replace(/\b1( in |\/)(\d+)/g, (_, sep, d) => Math.min(Number(d), odds) + sep + d);
  return base + (extras.length ? " (" + (vi ? "Hiện tại " : "Currently ") + extras.join(" · ") + ")" : "");
}

export function getConsumableTargetRule(c: Pick<ConsumableInstance, "set" | "key">): {
  min: number;
  max: number;
} {
  if (c.set === "planet") return { min: 0, max: 0 };
  if (c.set === "tarot") {
    const info = TAROT_INFO[c.key];
    return { min: info?.minTargets ?? 0, max: info?.maxTargets ?? 0 };
  }
  const info = SPECTRAL_INFO[c.key];
  return { min: info?.minTargets ?? 0, max: info?.maxTargets ?? 0 };
}

export function canUseConsumableWithSelection(
  c: Pick<ConsumableInstance, "set" | "key">,
  selectedCount: number
): boolean {
  const { min, max } = getConsumableTargetRule(c);
  if (max === 0) return true;
  return selectedCount >= min && selectedCount <= max;
}

/** Validates whether an instant (0-target) consumable can legally execute right now, returning a clear button hint if blocked */
export function checkInstantConsumable(
  c: Pick<ConsumableInstance, "set" | "key">,
  r: SoloRunView,
  fromShop: boolean,
  lang: SoloLocale
): { ok: boolean; reason?: string } {
  const vi = lang === "vi";
  const nonNegJokers = r.jokers.filter((j) => j.edition !== "negative").length;
  const nonNegCons = r.consumables.filter((x) => !x.negative).length;
  const hasTrayRoom = !fromShop || nonNegCons < r.consumableSlotLimit;
  const hasJokerRoom = nonNegJokers < r.jokerSlotLimit;
  const hasBaseJoker = r.jokers.some((j) => !j.edition);

  switch (c.key) {
    case "The Fool":
      if (!r.lastUsedConsumable || r.lastUsedConsumable.key === "The Fool") {
        return { ok: false, reason: vi ? "Chưa có thẻ sao" : "No last card" };
      }
      if (!hasTrayRoom) return { ok: false, reason: vi ? "Đầy khay" : "Tray full" };
      return { ok: true };
    case "The High Priestess":
    case "The Emperor":
      return hasTrayRoom ? { ok: true } : { ok: false, reason: vi ? "Đầy khay" : "Tray full" };
    case "The Wheel of Fortune":
    case "Ectoplasm":
    case "Hex":
      return hasBaseJoker ? { ok: true } : { ok: false, reason: vi ? "Cần Joker thường" : "Need base Joker" };
    case "Ankh": {
      if (!r.jokers.length) return { ok: false, reason: vi ? "Cần có Joker" : "Need a Joker" };
      const keptEternals = r.jokers.filter((j) => j.eternal && j.edition !== "negative").length;
      return keptEternals < r.jokerSlotLimit ? { ok: true } : { ok: false, reason: vi ? "Đầy ô Joker" : "Jokers full" };
    }
    case "Judgement":
    case "Wraith":
    case "The Soul":
      return hasJokerRoom ? { ok: true } : { ok: false, reason: vi ? "Đầy ô Joker" : "Jokers full" };
    case "Sigil":
    case "Ouija":
    case "Immolate":
    case "Familiar":
    case "Grim":
    case "Incantation":
      return r.hand.length > 0 ? { ok: true } : { ok: false, reason: vi ? "Dùng ở Vòng bài" : "Use in Round" };
    default:
      return { ok: true };
  }
}

/** Builds rich, explicit before -> after preview description for any Tarot / Planet / Spectral card */
export function describeConsumable(
  item: ConsumableInstance,
  lang: SoloLocale,
  r?: SoloRunView | null,
  inShop = false
): string {
  const vi = lang === "vi";
  const odds = 2 ** (r?.jokers.filter((x) => x.order === 126 && !x.disabled).length ?? 0);

  if (item.set === "planet") {
    const planet = PLANET_HAND_MAP[item.key];
    if (!planet) return item.key;
    const handTitle = POKER_HAND_INFO[planet.hand]?.name[lang] ?? planet.hand;
    let text = `${vi ? "Nâng cấp" : "Level up"} ${handTitle} (+${planet.mult} Mult, +${planet.chips} Chips)`;
    const cur = r?.handLevels.find((h) => h.name === planet.hand);
    if (cur) {
      text += vi
        ? ` · Hiện tại Lv.${cur.level} (${cur.chips} Chips × ${cur.mult} Mult) ➔ Lv.${cur.level + 1} (${cur.chips + planet.chips} Chips × ${cur.mult + planet.mult} Mult)`
        : ` · Lv.${cur.level} (${cur.chips} × ${cur.mult}) ➔ Lv.${cur.level + 1} (${cur.chips + planet.chips} × ${cur.mult + planet.mult})`;
    }
    return text;
  }

  const raw = item.set === "tarot" ? TAROT_INFO[item.key]?.desc : SPECTRAL_INFO[item.key]?.desc;
  let text = raw ? pickText(raw, lang).replace(/\b1( in |\/)(\d+)/g, (_, sep, d) => Math.min(Number(d), odds) + sep + d) : item.key;

  if (r) {
    if (item.key === "The Fool") {
      const last = r.lastUsedConsumable;
      text += last && last.key !== "The Fool"
        ? vi ? ` (Sẽ tạo: ${last.key})` : ` (Creates: ${last.key})`
        : vi ? " (Chưa dùng Tarot/Planet nào)" : " (No Tarot/Planet used yet)";
    } else if (item.key === "The Hermit") {
      const gain = Math.min(20, Math.max(0, r.money));
      text += vi ? ` (Nhận ngay +$${gain})` : ` (Gain +$${gain} now)`;
    } else if (item.key === "Temperance") {
      const gain = Math.min(50, r.jokers.reduce((s, j) => s + j.sellValue, 0));
      text += vi ? ` (Nhận ngay +$${gain})` : ` (Gain +$${gain} now)`;
    }
  }

  const rule = getConsumableTargetRule(item);
  if (inShop && rule.max > 0) {
    text += vi
      ? " · Mua cất vào khay trên phải, dùng khi vào Vòng đánh bài"
      : " · Stored in top-right tray; select cards & use in round";
  }
  return text;
}

/** Live Balatro 1.0.1o-FULL Skip Tag description including dynamic cash payout preview */
export function describeTag(tag: string, lang: SoloLocale, r?: SoloRunView | null, queued = false): string {
  const vi = lang === "vi";
  const base = TAG_DESCRIPTIONS[tag] ? pickText(TAG_DESCRIPTIONS[tag]!, lang) : tag;
  if (!r) return base;
  if (tag === "Handy") {
    const handsPlayed = r.handLevels.reduce((n, h) => n + h.playedCount, 0);
    return `${base} (${vi ? `Sẽ nhận $${handsPlayed}` : `Will give $${handsPlayed}`})`;
  }
  if (tag === "Garbage") {
    const unused = r.runStats.unusedDiscards ?? 0;
    return `${base} (${vi ? `Sẽ nhận $${unused}` : `Will give $${unused}`})`;
  }
  if (tag === "Speed") {
    const amt = 5 * ((r.runStats.blindsSkipped ?? 0) + (queued ? 0 : 1));
    return `${base} (${vi ? `Sẽ nhận $${amt}` : `Will give $${amt}`})`;
  }
  if (tag === "Economy") {
    const amt = Math.max(0, Math.min(40, r.money));
    return `${base} (${vi ? `Sẽ nhận +$${amt}` : `Will give +$${amt}`})`;
  }
  return base;
}
