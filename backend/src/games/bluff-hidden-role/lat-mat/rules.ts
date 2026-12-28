import type { MatchResult } from "../../../contracts";
import type { RoyalAction, RoyalRole } from "../../../contracts/games";
import { matchSettings, text, type Setup } from "../../../contracts/game-config";
import { FiniteDeck } from "../../../core/fair-rng";
import { names, replaceCard, royalDeck, type Card } from "./cards";
import { manifest } from "./config";

type Claim = { role: RoyalRole; target: string | null };
type Phase = "act" | "respond" | "lose" | "exchange" | "inspect";
type Outcome = { cost:number; reward:number; shielded:boolean; actor: string; move: RoyalRole | "income" | "unmask"; target: string | null;
  challenger: string | null; truthful: boolean | null; lost: { id: string; role: RoyalRole }[] };
export function setupMatch(input: Setup) {
  const config = matchSettings(manifest, input);
  const n = input.players.length;
  const { deck, roles, copies } = royalDeck(input.seed, n, config.enableInquisitor === true);
  const players = input.players.map(({ playerId: id, displayName }) => ({
    id, displayName, hand: [deck.draw(), deck.draw()], lost: [] as Card[], guard: false,
    coins: Number(config.startingCoins), rank: 0, caught: 0, exposed: 0
  }));
  const first = new FiniteDeck(players.map((_,i) => i), input.seed, "opening-seat").draw();
  return { players, roles, copies, deck: deck.snapshot(), threshold: Number(config.mandatoryCoupCoins),
    current: first, turn: 1, phase: "act" as Phase, claim: null as Claim | null,
    replies: [] as { id: string; challenge: boolean }[], wounds: [] as string[],
    last: null as Outcome | null };
}
export type State = ReturnType<typeof setupMatch>;
export const active = (s: State) => s.players[s.current]!;
export const living = (s: State) => s.players.filter(p => p.hand.length);
export const isMatchOver = (s: State) => living(s).length === 1;
export const finalBell = (s: State) => s.turn > 9 * s.players.length;
export const forced = (s: State) => finalBell(s) || active(s).coins >= s.threshold;
const player = (s: State, id: string) => s.players.find(p => p.id === id)!;

export function getPendingActorIds(s: State) {
  if (isMatchOver(s)) return [];
  if (s.phase === "respond") return living(s).filter(p => p !== active(s) &&
    !s.replies.some(r => r.id === p.id)).map(p => p.id);
  return [s.phase === "lose" ? s.wounds[0]! : active(s).id];
}

function finish(s: State) {
  s.claim = null;
  s.replies = [];
  while (s.wounds.length && !player(s,s.wounds[0]!).hand.length) s.wounds.shift();
  if (s.wounds.length && !isMatchOver(s)) { s.phase = "lose"; return; }
  s.phase = "act";
  if (!isMatchOver(s)) {
    do { s.current = (s.current+1) % s.players.length; } while (!active(s).hand.length);
    s.turn++;
  }
}

function resolveClaim(s: State) {
  const me = active(s), { role, target } = s.claim!;
  const rival = target ? player(s,target) : null;
  const order = s.players.slice(s.current+1).concat(s.players.slice(0,s.current));
  const caller = order.find(p => s.replies.some(r => r.id === p.id && r.challenge));
  s.last = { cost:role==="assassin"?3:0,reward:0,shielded:false,actor: me.id, move: role, target, challenger: caller?.id ?? null, truthful: null, lost: [] };
  s.replies = [];
  if (caller) {
    const proof = me.hand.findIndex(c => c.role === role);
    s.last.truthful = proof !== -1;
    if (proof < 0) {
      me.exposed++;
      caller.caught++;
      s.wounds.push(me.id);
      return finish(s);
    }
    s.deck = replaceCard(s.deck, me.hand, proof);
    s.wounds.push(caller.id);
  }
  s.last.reward=reward(role,rival?.coins);
  me.coins+=s.last.reward;
  switch (role) {
    case "duke": break;
    case "contessa": me.guard = true; break;
    case "captain": {
      rival!.coins -= s.last.reward;
      break;
    }
    case "assassin":
      if (rival!.guard) { rival!.guard=false; s.last.shielded=true; }
      else s.wounds.push(rival!.id);
      break;
    case "envoy": s.phase = "exchange"; return;
    case "inquisitor": s.phase = "inspect"; return;
  }
  finish(s);
}

export function applyAction(s: State, id: string, a: RoyalAction) {
  if (!getPendingActorIds(s).includes(id) || a?.turn !== s.turn) throw Error("Out of turn");
  const me = player(s,id);
  if (s.phase === "respond") {
    if (a.type !== "respond" || typeof a.challenge !== "boolean") throw Error("Expected response");
    s.replies.push({ id, challenge: a.challenge });
    if (!getPendingActorIds(s).length) resolveClaim(s);
    return s;
  }
  if (s.phase === "lose" || s.phase === "exchange") {
    if (a.type !== s.phase) throw Error("Choose a seal");
    const index = me.hand.findIndex(c => c.id === a.card);
    if (index < 0) throw Error("Unknown seal");
    if (a.type === "lose") {
      const [lost] = me.hand.splice(index,1);
      me.lost.push(lost!);
      s.last!.lost.push({ id, role: lost!.role });
      s.wounds.shift();
      if (!me.hand.length) me.rank = living(s).length + 1;
    } else s.deck = replaceCard(s.deck,me.hand,index);
    finish(s);
    return s;
  }
  if (s.phase === "inspect") {
    if (a.type !== "inspect" || typeof a.replace !== "boolean") throw Error("Expected verdict");
    if (a.replace) s.deck = replaceCard(s.deck,player(s,s.claim!.target!).hand,0);
    finish(s);
    return s;
  }
  if (forced(s) && a.type !== "unmask") throw Error("Must unmask");
  if (a.type === "income") {
    me.coins++;
    s.last = { cost:0,reward:1,shielded:false,actor: id, move: "income", target: null, challenger: null, truthful: null, lost: [] };
    finish(s);
  } else if (a.type === "unmask" || a.type === "claim") {
    const rival = living(s).find(p => p.id === a.target && p.id !== id);
    if (a.type === "unmask") {
      const price = finalBell(s) ? 0 : 7;
      if (!rival || me.coins < price) throw Error("Cannot unmask");
      me.coins -= price;
      s.last = { cost:price,reward:0,shielded:false,actor: id, move: "unmask", target: rival.id, challenger: null, truthful: null, lost: [] };
      s.wounds.push(rival.id);
      finish(s);
    } else {
      const needsTarget = ["captain","assassin","inquisitor"].includes(a.role);
      if (!s.roles.includes(a.role) || (needsTarget ? !rival : a.target !== undefined)) throw Error("Invalid claim");
      if (a.role === "assassin") {
        if (me.coins < 3) throw Error("Need three coins");
        me.coins -= 3;
      }
      s.claim = { role: a.role, target: rival?.id ?? null };
      s.phase = "respond";
    }
  } else throw Error("Invalid action");
  return s;
}

export function checkInvariant(s: State) {
  const dealt = s.players.flatMap(p => p.hand.concat(p.lost));
  const held = new Set(s.deck.held.map(c => c.id));
  const all = dealt.concat(s.deck.pile);
  if (held.size !== dealt.length || dealt.some(c => !held.has(c.id)) ||
      new Set(all.map(c => c.id)).size !== all.length ||
      s.roles.some(role => all.filter(c => c.role === role).length !== s.copies)) return "Missing seal";
  if (s.players.some(p => p.hand.length + p.lost.length !== 2 || p.coins < 0)) return "Invalid court";
  return null;
}

export function settleMatch(s: State): MatchResult {
  if (!isMatchOver(s)) throw Error("Court still active");
  const winner = living(s)[0]!;
  return { mode: "LAST_STANDING", headline: text(winner.displayName + " giữ ngai", winner.displayName + " holds the throne"),
    subheadline: text("Còn vai sau " + s.turn + " lượt.", "Last survivor after " + s.turn + " turns."),
    entries: s.players.map(p => {
      const rank = p.rank || 1, place = s.players.length + 1 - rank;
      return { playerId: p.id, displayName: p.displayName, rank, isWinner: p === winner,
        revealedHiddenRoles: p.lost.concat(p.hand).map(c => names[c.role]),
        fateSummary: text((p.rank ? "Mất cả hai vai" : "Giữ ngai") + " · bắt đúng " + p.caught + " · bị lộ " + p.exposed,
          (p.rank ? "Lost both roles" : "Survived") + " · caught " + p.caught + " · exposed " + p.exposed),
        totalMatchPoints: place * 10 + Math.min(p.caught,9), sessionScoreDelta: place,
        pointBreakdown: [{ label: text("Thứ hạng", "Placement"), points: place*10 },
          { label: text("Bắt đúng (tối đa 9)", "Correct calls (cap 9)"), points: Math.min(p.caught,9) }],
        awardBadge: !p.rank ? text("Vương miện", "Crown") : p.caught ? text("Mắt thần", "Sharp eye") : undefined };
    }) };
}
export function reward(role:RoyalRole,coins=2){
  return role==="captain"?Math.min(coins,2):{duke:3,assassin:0,contessa:2,envoy:1,inquisitor:1}[role];
}
