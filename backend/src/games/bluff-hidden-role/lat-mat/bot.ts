import type { RoyalAction } from "../../../contracts/games";
import type { State } from "./rules";
import { getPlayerView } from "./view";

const power = { duke: 5, captain: 3, contessa: 4, assassin: 6, envoy: 1, inquisitor: 2 };

export function getBotAction(s: State, id: string): RoyalAction {
  const v = getPlayerView(s,id);
  const { turn, hand, phase } = v;
  const me = v.players.find(p => p.id === id)!;
  const has = (role: keyof typeof power) => hand.some(c => c.role === role);
  if (phase === "lose" || phase === "exchange") {
    const weak = hand.reduce((a,b) => power[a.role] <= power[b.role] ? a : b);
    return { type: phase, card: weak.id, turn };
  }
  if (phase === "inspect") return { type: "inspect", replace: power[v.inspected!] >= 4, turn };
  if (phase === "respond") {
    const claim = v.claim!;
    const visible = v.players.reduce((n,p) => n + p.lost.filter(role => role === claim.role).length, 0)
      + hand.filter(c => c.role === claim.role).length;
    const claimant = v.players.find(p => p.id === v.actor)!;
    const danger = claim.role === "assassin" && claim.target === id && !me.guard;
    const challenge = visible === v.copies || (danger && me.lives === 1) ||
      (me.lives === 2 && (visible * 2 >= v.copies || claimant.exposed > 0 && claim.target === id));
    return { type: "respond", challenge, turn };
  }
  const seat = v.players.indexOf(me);
  const rivals = v.players.slice(seat+1).concat(v.players.slice(0,seat)).filter(p => p.lives);
  const strength = (p: typeof me) => p.coins + p.lives * 3;
  rivals.sort((a,b) => strength(b) - strength(a));
  const target = rivals[0]!.id;
  if (v.forced || me.coins >= v.price) return { type: "unmask", target, turn };
  const victim = rivals.find(p => !p.guard);
  const bluff = me.lives === 2 && (turn + me.coins) % 4 === 0;
  if (victim && me.coins >= 3 && (has("assassin") || bluff))
    return { type: "claim", role: "assassin", target: victim.id, turn };
  if (has("captain") && rivals[0]!.coins >= 3) return { type: "claim", role: "captain", target, turn };
  if (has("contessa") && !me.guard && rivals.some(p => p.coins >= 3))
    return { type: "claim", role: "contessa", turn };
  if (has("duke") || bluff) return { type: "claim", role: "duke", turn };
  if (has("envoy")) return { type: "claim", role: "envoy", turn };
  if (has("inquisitor") && turn % 2) return { type: "claim", role: "inquisitor", target, turn };
  return { type: "income", turn };
}