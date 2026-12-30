import { summary } from "./schema";
import type { VsCoopHostSnapshot, VsCoopServerPacket } from "../../contracts/vampire-survivors";

export function guestPacket(slot:number, packet:Record<string,unknown>): VsCoopServerPacket | undefined {
  const {type,seq,dx,dy,choiceIndex,action}=packet;
  if ((type==="input" || type==="guest_input") && typeof seq==="number" && Number.isSafeInteger(seq) && seq>=0 &&
      typeof dx==="number" && typeof dy==="number" && Math.abs(dx)<=1 && Math.abs(dy)<=1)
    return {type:"guest_input",slot,seq,dx,dy};
  if ((type==="pick_upgrade" || type==="guest_pick") && typeof choiceIndex==="number" &&
      Number.isInteger(choiceIndex) && choiceIndex>=0 && choiceIndex<32 &&
      (action===undefined || action==="pick" || action==="reroll" || action==="banish" || action==="skip"))
    return {type:"guest_pick",slot,choiceIndex,action};
  if (type==="claim_chest" || type==="guest_claim_chest") return {type:"guest_claim_chest",slot};
}

const tuples=(a:number[],n:number,max:number)=>Array.isArray(a) && a.length%n===0 && a.length<=n*max && a.every(Number.isFinite);
export function validSnapshot(p:VsCoopHostSnapshot,count:number) {
  return Array.isArray(p.players) && p.players.length===count &&
    p.players.every((v,i)=>v.slot===i && Number.isFinite(v.x) && Number.isFinite(v.y) &&
      (v.result===undefined || ((p.modal==="GAME_OVER" || p.modal==="VICTORY") && summary.safeParse(v.result).success &&
        v.result.mode==="coop" && v.result.victory===(p.modal==="VICTORY") &&
        v.result.kills===p.kills && v.result.goldEarned===Math.floor(p.gold)))) &&
    (!p.changes || Array.isArray(p.changes) && p.changes.length<=128 && p.changes.every(c=>
      Array.isArray(c) && c.length===4 && Number.isSafeInteger(c[0]) && Number.isInteger(c[1]) &&
      c[1]>=0 && c[1]<count && Number.isFinite(c[3]) && (typeof c[2]==="number" ?
        Math.abs(c[2])<=1 && Math.abs(c[3])<=1 : ["pick","reroll","skip","banish","claim"].includes(c[2])))) &&
    tuples(p.enemies,6,3000) && tuples(p.projectiles,6,1600) && tuples(p.pickups,4,2400) &&
    (!p.projectileFx || tuples(p.projectileFx,5,800)) &&
    (!p.hits || tuples(p.hits,4,300)) && (!p.lights || tuples(p.lights,2,10));
}
