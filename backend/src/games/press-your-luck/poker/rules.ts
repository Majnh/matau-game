import { vnd, type PotSlice } from "../../../contracts/playing";
import { type Setup, matchSettings, text } from "../../../contracts/game-config";
import type { CardMove } from "../../../contracts/playing";
import { deal, pull, credit, result, show, sum } from "../../french";
import { manifest } from "./config";
import { strength } from "./cards";

export function setup(input: Setup) {
  const settings = matchSettings(manifest, input);
  const base = deal(input, manifest, 2);
  const ante = Boolean(settings.ante);
  const defaultChips = Number(settings.buyIn ?? 100);
  const players = base.players.map((p) => ({
    ...p,
    stack: input.stacks?.[p.id] ?? defaultChips,
    paid: 0,
    bet: 0,
    folded: false,
    at: -1,
  }));
  const s = { ...base, players, street: 0, board: [] as string[], price: 2, raise: 2 };
  for (const p of players) {
    if (ante) {
      put(p, 1);
      p.bet = 0;
    }
  }
  for (const n of [1, 2]) {
    s.actor = (s.actor + 1) % players.length;
    put(players[s.actor]!, n);
  }
  advance(s);
  return s;
}

export type State = ReturnType<typeof setup>;
type Seat = State["players"][number];

function put(p: Seat, n: number) {
  const paid = Math.min(n, p.stack);
  p.stack -= paid;
  p.bet += paid;
  p.paid += paid;
}

/**
 * Computes Main Pot & Side Pots cleanly whenever short-stack all-ins create distinct contestable tiers.
 */
export function buildPotSlices(s: State): PotSlice[] {
  const ps = s.players;
  const caps = [...new Set(ps.map((p) => p.paid))].filter((c) => c > 0).sort((a, b) => a - b);
  const rawSlices: { amount: number; eligibleIds: string[] }[] = [];
  let prior = 0;

  for (const cap of caps) {
    const contributors = ps.filter((p) => p.paid >= cap);
    const eligible = contributors.filter((p) => !p.folded);
    // Unmatched top excess by a single player isn't a separate side pot; merge or skip if 1 contributor at showdown
    if (s.over && contributors.length === 1) {
      prior = cap;
      continue;
    }
    const amount = (cap - prior) * contributors.length * s.unit;
    const eligibleIds = eligible.map((p) => p.id);
    const prev = rawSlices[rawSlices.length - 1];
    // Merge consecutive tiers contested by the exact same set of active players
    if (prev && prev.eligibleIds.join(",") === eligibleIds.join(",")) {
      prev.amount += amount;
    } else if (amount > 0) {
      rawSlices.push({ amount, eligibleIds });
    }
    prior = cap;
  }

  return rawSlices.map((sl, idx) => ({
    amount: sl.amount,
    eligibleIds: sl.eligibleIds,
    label:
      idx === 0
        ? text("Pot chính", "Main Pot")
        : text(`Pot phụ #${idx}`, `Side Pot #${idx}`),
  }));
}

export function limits(s: State) {
  const p = s.players[s.actor]!;
  const call = Math.max(0, s.price - p.bet);
  const max = p.stack + p.bet;
  const canRaise =
    max > s.price &&
    (p.at < 0 || s.price - p.at >= s.raise) &&
    s.players.some((q) => q !== p && !q.folded && q.stack > 0);
  return { call: Math.min(call, p.stack), max, min: Math.min(max, s.price + s.raise), canRaise };
}

export function apply(s: State, m: CardMove) {
  const p = s.players[s.actor]!;
  const { call, min, max, canRaise } = limits(s);
  if (m.type === "fold") p.folded = true;
  else if (m.type === "call") put(p, call);
  else if (m.type === "raise" && canRaise && m.amount !== undefined && m.amount >= min && m.amount <= max) {
    put(p, m.amount - p.bet);
    s.raise = Math.max(s.raise, m.amount - s.price);
    s.price = m.amount;
  } else throw Error("Illegal bet");
  p.at = p.bet;
  const amount = vnd(p.bet * s.unit);
  s.note =
    m.type === "fold"
      ? text(p.name + " bỏ bài", p.name + " folded")
      : m.type === "call" && !call
        ? text(p.name + " xem (Check)", p.name + " checked")
        : p.stack === 0
          ? text(p.name + " ALL-IN " + amount, p.name + " ALL-IN " + amount)
          : text(p.name + " góp " + amount, p.name + " bet " + amount);
  advance(s);
}

function advance(s: State) {
  const ps = s.players;
  const live = ps.filter((p) => !p.folded);
  const able = live.filter((p) => p.stack > 0);
  if (live.length === 1) return payout(s);
  while (true) {
    for (let step = 1; step <= ps.length; step++) {
      const i = (s.actor + step) % ps.length;
      const p = ps[i]!;
      if (p.stack > 0 && !p.folded && (p.bet < s.price || (p.at < 0 && able.length > 1))) {
        s.actor = i;
        return;
      }
    }
    if (s.street === 3) return payout(s);
    s.street++;
    s.actor = s.dealer;
    s.price = 0;
    s.raise = 2;
    for (const p of ps) {
      p.at = -1;
      p.bet = 0;
    }
    s.spent.push(pull(s));
    for (let i = 0; i < (s.street === 1 ? 3 : 1); i++) {
      const c = pull(s);
      s.board.push(c);
      s.spent.push(c);
    }
  }
}

export function payout(s: State) {
  const ps = s.players;
  s.over = true;
  const order = ps.map((_, i) => ps[(s.dealer + 1 + i) % ps.length]!);
  const scores = ps.map((p) => strength([...s.board, ...p.hand]).score);
  for (const p of ps) credit(s, p, -p.paid, text("Đã góp vào Pot", "Committed"));
  let prior = 0;
  for (const cap of [...new Set(ps.map((p) => p.paid))].sort((a, b) => a - b)) {
    if (!cap) continue;
    const contributors = order.filter((p) => p.paid >= cap);
    const eligible = contributors.filter((p) => !p.folded);
    const amount = (cap - prior) * contributors.length;
    const score = (p: Seat) => scores[ps.indexOf(p)]!;
    const top = Math.max(...eligible.map(score));
    const winners = eligible.filter((p) => score(p) === top);
    const label =
      contributors.length === 1
        ? text("Hoàn tiền dư", "Returned uncalled")
        : prior
          ? text("Thắng Pot phụ", "Side pot win")
          : text("Thắng Pot chính", "Main pot win");
    if (!winners.length) {
      for (const p of contributors) credit(s, p, cap - prior, text("Hoàn tiền dư", "Returned"));
      prior = cap;
      continue;
    }
    winners.forEach((p, i) =>
      credit(s, p, Math.floor(amount / winners.length) + (i < amount % winners.length ? 1 : 0), label)
    );
    prior = cap;
  }
}

export function settle(s: State) {
  const live = s.players.filter((p) => !p.folded);
  const showdown = live.length > 1;
  const evals = s.players.map((p) => (p.folded ? null : strength([...s.board, ...p.hand])));
  const topScore = showdown ? Math.max(...live.map((p) => evals[s.players.indexOf(p)]!.score)) : 0;
  const champs = showdown ? live.filter((p) => evals[s.players.indexOf(p)]!.score === topScore) : live;
  const champNames = champs.map((p) => p.name).join(" & ");
  const champRank = showdown ? evals[s.players.indexOf(champs[0]!)]!.label : null;

  const headline = showdown
    ? text(`${champNames} thắng với ${champRank!.vi}!`, `${champNames} wins with ${champRank!.en}!`)
    : text(`${champNames} thắng Pot (Cả bàn bỏ bài)`, `${champNames} wins uncontested`);

  const report = result(
    s,
    headline,
    (i) => {
      const p = s.players[i]!;
      if (p.folded) return text("Đã bỏ bài", "Folded");
      if (!showdown) return text("Thắng do cả bàn bỏ bài", "Won uncontested");
      const ev = evals[i]!;
      return text(`${show(p.hand)} · ${ev.label.vi}`, `${show(p.hand)} · ${ev.label.en}`);
    },
    (i) => !s.players[i]!.folded && (showdown ? champs.includes(s.players[i]!) || s.players[i]!.net > 0 : true)
  );
  if (s.board.length) report.subheadline = text("5 lá bàn · " + show(s.board), "Board · " + show(s.board));
  return report;
}
