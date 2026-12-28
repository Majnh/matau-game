import type { RoyalRole, RoyalView } from "../../../contracts/games";
import { reward, isMatchOver, active, finalBell, forced, getPendingActorIds, type State } from "./rules";
import { names, type Card } from "./cards";

import {text} from "../../../contracts/game-config";

const effects={
  duke:text("Thu 3 xu","Collect 3 coins"),
  captain:text("Lấy tối đa 2 xu của mục tiêu","Steal up to 2 coins from your target"),
  assassin:text("Trả 3 xu ngay, không hoàn. Mục tiêu mất khiên hoặc 1 mạng",
    "Pay 3 coins upfront, no refund. Target loses a shield or one life"),
  contessa:text("Nhận 2 xu và 1 khiên, không cộng dồn","Gain 2 coins and a shield. Shields do not stack"),
  envoy:text("Nhận 1 xu và đổi 1 lá","Gain 1 coin and exchange one card"),
  inquisitor:text("Nhận 1 xu, xem 1 lá đối thủ và có thể buộc đổi",
    "Gain 1 coin, inspect a rival card and optionally replace it")
};
function context(s:State){
  const actor=active(s),claim=s.claim;
  const target=s.players.find(p=>p.id===claim?.target);
  const shielded=claim?.role==="assassin"&&!!target?.guard;
  const price=finalBell(s)?0:7;
  const hints={
    act:forced(s)?text(`Bắt buộc Lật Mặt · ${price} xu, mục tiêu mất 1 mạng`,
      `Mandatory coup · ${price} coins, target loses one life`):
      text("Lấy 1 xu, xưng vai hoặc trả 7 xu Lật Mặt để hạ 1 mạng","Take 1 coin, claim a role or pay 7 for a coup to remove one life"),
    respond:text("Bắt bài hoặc bỏ qua. Ưu tiên theo chiều kim đồng hồ","Challenge or pass. Clockwise priority applies"),
    lose:text("Chọn 1 vai để lật và mất 1 mạng","Reveal one role to lose one life"),
    exchange:text("Chọn 1 lá để đổi kín","Choose one card to exchange privately"),
    inspect:text("Giữ hoặc buộc mục tiêu đổi lá vừa xem","Keep or replace the inspected card")
  };
  return {
    roleGuide:s.roles.map(role=>({role,name:names[role],cost:role==="assassin"?3:0,reward:reward(role),effect:effects[role]})),
    guardEffect:text("Khiên Phu Nhân chặn 1 lần ám sát. Không chặn Lật Mặt hoặc bắt sai",
      "The Countess shield stops one assassination. Coups and challenge losses bypass it"),
    phaseHint:isMatchOver(s)?text("Kết thúc","Game over"):hints[s.phase],
    lossesPending:isMatchOver(s)?[]:[...s.wounds],
    challenge:s.phase==="respond"&&claim?{
      actor:actor.id,target:claim.target,cost:claim.role==="assassin"?3:0,reward:reward(claim.role,target?.coins),shielded,
      correct:text(actor.displayName+" mất 1 mạng, hủy hành động",actor.displayName+" loses one life. Action cancelled"),
      wrong:text("Người bắt mất 1 mạng. "+(claim.role==="assassin"?
        target!.displayName+(shielded?" mất khiên":" mất thêm 1 mạng"):effects[claim.role].vi),
        "Challenger loses one life. "+(claim.role==="assassin"?
        target!.displayName+(shielded?" loses their shield":" also loses one life"):effects[claim.role].en))
    }:null
  };
}
export function getSpectatorView(s: State):RoyalView {
  return { ...context(s),phase: s.phase, turn: s.turn, actor: active(s).id, pending: getPendingActorIds(s),
    forced: forced(s), price: finalBell(s) ? 0 : 7, claim: s.claim, roles: s.roles, copies: s.copies, last: s.last,
    players: s.players.map(p => ({ id: p.id, coins: p.coins, lives: p.hand.length, guard: p.guard,
      exposed: p.exposed, caught: p.caught, lost: p.lost.map(c => c.role) })),
    hand: [] as Card[], inspected: null as RoyalRole | null };
}
export function getPlayerView(s: State, id: string) {
  const p = s.players.find(p => p.id === id)!;
  const inspected = s.phase === "inspect" && active(s).id === id ?
    s.players.find(x => x.id === s.claim!.target)!.hand[0]!.role : null;
  return { ...getSpectatorView(s), hand: p.hand.map(c => ({ ...c })), inspected };
}
export const getForbiddenTokensForViewer = (s: State, id: string | null) => [
  s.deck.seed, ...s.deck.pile.map(c => c.id), ...s.players.flatMap(p => p.id === id ? [] : p.hand.map(c => c.id))
];