import type { MatchResult } from "../../../contracts";
import type { RowAction } from "../../../contracts/games";
import { matchSettings, text, type Setup } from "../../../contracts/game-config";
import { cost, deal, destination, sizeFor, value } from "./cards";
import { manifest } from "./config";

type Pick = { id: string; card: string; cool: boolean };
type Move = Pick & { row: number; taken: string[]; saved: number };
export function setupMatch(input: Setup) {
  const config = matchSettings(manifest, input);
  const size = sizeFor(input.players.length, config.deckMode === "classic");
  const { rows, hands, reserve } = deal(input.seed, 1, size, input.players.length);
  const players = input.players.map(({ playerId: id, displayName }, i) => ({
    id, displayName, hand: hands[i]!, selected: null as Pick | null,
    cooled: false, captured: [] as string[], penalties: [0], savings: [0]
  }));
  return { seed: input.seed, limit: Number(config.penaltyLimit), round: 1, turn: 1, size,
    rows, players, reserve, queue: [] as Pick[], moves: [] as Move[], done: false };
}
export type State = ReturnType<typeof setupMatch>;
type Player = State["players"][number];
export const score = (p: Player) => p.penalties.reduce((a,b) => a + b, 0) - p.savings.reduce((a,b) => a + b, 0);
export const isMatchOver = (s: State) => s.done;
export function getPendingActorIds(s: State) {
  if (s.done) return [];
  return s.queue.length ? [s.queue[0]!.id] : s.players.filter(p => !p.selected).map(p => p.id);
}

function place(s: State, row: number, take: boolean) {
  const pick = s.queue.shift()!;
  const p = s.players.find(x => x.id === pick.id)!;
  const line = s.rows[row]!;
  const taken = take || line.length === 5 ? line.splice(0) : [];
  const raw = cost(taken);
  const saved = pick.cool ? Math.min(3, raw) : 0;
  if (pick.cool) p.cooled = true;
  p.penalties[s.round - 1]! += raw;
  p.savings[s.round - 1]! += saved;
  p.captured.push(...taken);
  line.push(pick.card);
  s.moves.push({ ...pick, row, taken, saved });
}

function resolve(s: State) {
  while (s.queue.length) {
    const index = destination(s.rows, s.queue[0]!.card);
    if (index < 0) return;
    place(s, index, false);
  }
  s.turn++;
  if (s.players[0]!.hand.length) return;
  if (s.players.some(p => score(p) >= s.limit)) { s.done = true; return; }
  const next = deal(s.seed, ++s.round, s.size, s.players.length);
  s.rows = next.rows;
  s.reserve = next.reserve;
  s.players.forEach((p,i) => {
    p.hand = next.hands[i]!;
    p.captured = [];
    p.cooled = false;
    p.penalties.push(0);
    p.savings.push(0);
  });
}

export function applyAction(s: State, id: string, a: RowAction) {
  if (!getPendingActorIds(s).includes(id) || a?.turn !== s.turn) throw Error("Out of turn");
  if (s.queue.length) {
    if (a.type !== "take" || !Number.isInteger(a.row) || !s.rows[a.row]) throw Error("Choose a row");
    place(s, a.row, true);
  } else {
    const p = s.players.find(x => x.id === id)!;
    if (a.type !== "pick" || !p.hand.includes(a.card) ||
      (a.cool !== undefined && typeof a.cool !== "boolean") || (a.cool && p.cooled)) throw Error("Invalid pick");
    p.selected = { id, card: a.card, cool: a.cool === true };
    if (s.players.some(x => !x.selected)) return s;
    s.moves = [];
    for (const x of s.players) {
      s.queue.push(x.selected!);
      x.hand.splice(x.hand.indexOf(x.selected!.card), 1);
      x.selected = null;
    }
    s.queue.sort((a,b) => value(a.card) - value(b.card));
  }
  resolve(s);
  return s;
}

export function checkInvariant(s: State) {
  const all = [...s.reserve, ...s.rows.flat(), ...s.queue.map(p => p.card),
    ...s.players.flatMap(p => [...p.hand, ...p.captured])];
  if (all.length !== s.size || new Set(all).size !== s.size ||
      all.some(c => value(c) < 1 || value(c) > s.size)) return "Deck mismatch";
  if (s.rows.length !== 4 || s.rows.some(row => !row.length || row.length > 5 ||
      row.some((c,i) => i > 0 && value(c) <= value(row[i-1]!)))) return "Invalid row";
  if (s.players.some(p => cost(p.captured) !== p.penalties.at(-1) || p.savings.at(-1)! > 3)) return "Penalty mismatch";
  return null;
}

export function settleMatch(s: State): MatchResult {
  if (!s.done) throw Error("Unfinished deal");
  return { mode: "LOWEST_PENALTY", headline: text("Xếp hạng né phạt", "Row rankings"),
    subheadline: text("Ít phạt nhất sau " + s.round + " đợt thắng.", "Lowest penalties after " + s.round + " deals win."),
    entries: s.players.map(p => {
      const points = score(p), rank = 1 + s.players.filter(x => score(x) < points).length;
      const saved = p.savings.reduce((a,b) => a+b, 0);
      return { playerId: p.id, displayName: p.displayName, rank, isWinner: rank === 1, totalMatchPoints: points,
        sessionScoreDelta: s.players.length - rank + 1,
        fateSummary: text(points + " phạt sau khi giảm " + saved + " điểm, hạng " + rank + ".",
          points + " penalties after saving " + saved + ", rank " + rank + "."),
        pointBreakdown: [...p.penalties.map((points,i) => ({ label: text("Đợt " + (i+1), "Deal " + (i+1)), points })),
          { label: text("Dập lửa", "Cooling"), points: -saved }],
        awardBadge: rank === 1 ? text("Lướt qua lửa", "Firewalker") : undefined };
    }) };
}