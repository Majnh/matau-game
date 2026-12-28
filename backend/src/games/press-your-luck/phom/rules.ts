import { type Setup, matchSettings, text } from "../../../contracts/game-config";
import type { CardMove } from "../../../contracts/playing";
import { deal, pull, pay, result, show, rank, sum } from "../../french";
import { manifest } from "./config";
import { best, isKhan, meld, options, sort } from "./cards";

export function setup(input: Setup) {
  const s = deal(input, manifest, 9);
  s.players[s.actor]!.hand.push(pull(s));
  const players = s.players.map((p) => ({
    ...p,
    hand: p.hand.sort(sort),
    taken: [] as string[],
    drops: 0,
    discards: [] as string[],
    table: [] as string[][],
    lowered: false,
    redeal: false,
  }));
  const state = {
    ...s,
    players,
    send: Boolean(matchSettings(manifest, input).send),
    top: "",
    discard: true,
    winner: -1,
    gin: false,
    khan: false,
    tai: false,
    finish: [] as ReturnType<typeof best>[],
  };

  const n = players.length;
  // 1. Check natural 0-deadwood Ù clockwise from opening actor
  for (let k = 0; k < n; k++) {
    const idx = (s.actor + k) % n;
    if (best(players[idx]!.hand, []).score === 0) {
      resolve(state, idx);
      return state;
    }
  }
  // 2. Check Ù Khan (zero pairs & zero suited <=2 draws) clockwise from opening actor
  for (let k = 0; k < n; k++) {
    const idx = (s.actor + k) % n;
    if (isKhan(players[idx]!.hand)) {
      state.khan = true;
      resolve(state, idx);
      return state;
    }
  }
  return state;
}

export type State = ReturnType<typeof setup>;

export function mayTakeFor(s: State, seatIdx: number) {
  const p = s.players[seatIdx]!;
  if (!s.top) return false;
  const hand = [...p.hand, s.top];
  const required = [...p.taken, s.top];
  return Number.isFinite(best(hand, required).score);
}

export function mayTake(s: State) {
  return mayTakeFor(s, s.actor);
}

function resolve(s: State, winner = -1) {
  const ps = s.players;
  const n = ps.length;
  s.over = true;
  s.finish = ps.map((p) => best(p.hand, p.taken));
  const order = ps.map((_, i) => (s.dealer + i) % n);

  if (s.khan && winner >= 0) {
    s.winner = winner;
    s.gin = true;
    const win = ps[winner]!;
    for (const p of ps) if (p !== win) pay(s, p, win, 5, text("Ù khan ×5", "Khan win ×5"));
    return;
  }

  if (winner < 0 && s.send) {
    const table: string[][] = [];
    for (const i of order) {
      const f = s.finish[i]!;
      if (!f.groups.length) continue;
      let sent = true;
      while (sent) {
        sent = false;
        for (const c of [...f.loose]) {
          const g = table.find((grp) => meld([...grp, c]));
          if (g) {
            g.push(c);
            f.loose = f.loose.filter((x) => x !== c);
            sent = true;
          }
        }
      }
      f.score = sum(f.loose.map(rank));
      table.push(...f.groups);
      if (!f.score) {
        winner = i;
        break;
      }
    }
  }

  if (winner >= 0) {
    s.winner = winner;
    s.gin = true;
    const win = ps[winner]!;
    const liable = win.taken.length >= 3 ? ps[(winner + n - 1) % n] : undefined;
    const times = win.hand.length === 10 ? 10 : 5;
    if (liable) {
      pay(s, liable, win, times * (n - 1), text("Đền ù", "Cover the win"));
    } else {
      const label =
        times === 10
          ? text("Ù tròn ×10", "Ten cards ×10")
          : s.tai
            ? text("Ù tái ×5", "Redeal Ù ×5")
            : text("Ù ×5", "Going out ×5");
      for (const p of ps) if (p !== win) pay(s, p, win, times, label);
    }
    return;
  }

  const score = (i: number) => s.finish[i]!.score + (s.finish[i]!.groups.length ? 0 : 200);
  order.sort((a, b) => score(a) - score(b));
  s.winner = order[0]!;
  order.slice(1).forEach((i, j) => {
    const bare = !s.finish[i]!.groups.length;
    pay(
      s,
      ps[i]!,
      ps[s.winner]!,
      bare ? 4 : j + 1,
      bare ? text("Móm", "No meld") : text("Hạng " + (j + 2), "Place " + (j + 2))
    );
  });
}

export function apply(s: State, m: CardMove) {
  const i = s.actor;
  const ps = s.players;
  const p = ps[i]!;
  const prevIdx = (i + ps.length - 1) % ps.length;
  const prev = ps[prevIdx]!;

  if (!s.discard) {
    if (m.type === "take" && mayTake(s)) {
      const isChot = prev.drops >= 4 || prev.lowered;
      p.taken.push(s.top);
      p.hand.push(s.spent.pop()!);
      pay(
        s,
        prev,
        p,
        isChot ? 4 : p.taken.length,
        isChot ? text("Ăn chốt ×4", "Last discard ×4") : text("Ăn ×" + p.taken.length, "Taken ×" + p.taken.length)
      );
      // Tái Hạ: eating a player's discard AFTER they already lowered grants them an extra Tái turn!
      if (prev.lowered) {
        prev.redeal = true;
      }
    } else if (m.type === "draw") {
      p.hand.push(pull(s));
    } else {
      throw Error("Invalid draw");
    }
    s.top = "";
    s.discard = true;
    p.hand.sort(sort);
    if (best(p.hand, p.taken).score === 0) {
      if (p.drops >= 4) s.tai = true;
      resolve(s, i);
    }
    return;
  }

  const plan = options(p.hand, p.taken).find((x) => x.c === m.cards?.[0]);
  if (m.type !== "discard" || m.cards?.length !== 1 || !plan) throw Error("Protected card");
  p.discards.push(plan.c);
  s.spent.push(plan.c);
  s.top = plan.c;
  p.hand = p.hand.filter((c) => c !== plan.c);
  p.drops++;
  const wasRedeal = p.drops > 4;
  if (p.drops >= 4) {
    p.table = plan.groups;
    p.lowered = true;
    p.redeal = false;
  }
  s.note = wasRedeal
    ? text(p.name + " vừa đánh tái chốt", p.name + " discarded on redeal")
    : text(p.name + " vừa đánh", p.name + " discarded");

  if (!plan.score) {
    if (wasRedeal) s.tai = true;
    return resolve(s, i);
  }

  // Find next player clockwise who either hasn't lowered yet (<4 drops) or earned a Tái Hạ turn
  let nextIdx = -1;
  for (let step = 1; step <= ps.length; step++) {
    const cand = (i + step) % ps.length;
    if (!ps[cand]!.lowered || ps[cand]!.redeal) {
      nextIdx = cand;
      break;
    }
  }
  if (nextIdx < 0) return resolve(s);
  if (nextIdx !== (i + 1) % ps.length) s.top = "";
  if (!s.deck.pile.length && !mayTakeFor(s, nextIdx)) return resolve(s);

  if (ps[nextIdx]!.redeal) {
    s.note = text(ps[nextIdx]!.name + " được Tái hạ!", ps[nextIdx]!.name + " gets a Tái turn!");
  }
  s.discard = false;
  s.actor = nextIdx;
}

export function settle(s: State) {
  const name = s.players[s.winner]!.name;
  const title = s.khan
    ? text(name + " ù khan!", name + " wins with Khan!")
    : s.tai
      ? text(name + " ù tái!", name + " wins on Tái!")
      : text(name + (s.gin ? " ù!" : " thắng"), name + (s.gin ? " went out!" : " wins"));

  return result(
    s,
    title,
    (i) => {
      if (s.khan && i === s.winner) {
        return text("Ù khan · " + show(s.players[i]!.hand), "Khan hand · " + show(s.players[i]!.hand));
      }
      const f = s.finish[i]!;
      const groups = f.groups.map(show).join(" · ");
      return text(
        (groups || "Móm") + " · Rác " + f.score,
        (groups || "No meld") + " · Deadwood " + f.score
      );
    },
    (i) => i === s.winner
  );
}
