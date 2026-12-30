import { z } from "zod";
import { allStages } from "../../contracts/catalog-vs-progress";
import { vsSlotCap, type VsCoopLobbyState, type VsCoopMember } from "../../contracts/vampire-survivors";
import { characters } from "./catalog-characters";

const modifiers = { hyper:false, hurry:false, arcanas:false, inverse:false, endless:false, limitBreak:false };
const flag = z.boolean().optional();
const update = z.object({
  charKey:z.string().refine(k => Object.hasOwn(characters,k)).optional(), ready:flag,
  cameraMode:z.enum(["tether","free"]).optional(),
  stageKey:z.string().refine(k => allStages.includes(k)).optional(),
  modifiers:z.object({ hyper:flag, hurry:flag, arcanas:flag, inverse:flag, endless:flag, limitBreak:flag }).strict().optional()
}).strict();

export function createLobby(code:string): VsCoopLobbyState {
  return { code, phase:"LOBBY", stageKey:"mad_forest", modifiers:{...modifiers}, cameraMode:"tether",
    seed:"", maxWeaponsPerPlayer:6, members:[] };
}

export function join(state:VsCoopLobbyState, userId:string, username:string) {
  let member=state.members.find(m => m.userId===userId);
  if (!member) {
    if (state.phase!=="LOBBY" || state.members.length>=4) return;
    member={slot:state.members.length, userId, username, isHost:!state.members.length,
      ready:false, connected:true, charKey:""};
    state.members.push(member);
    state.maxWeaponsPerPlayer=vsSlotCap(state.members.length);
  }
  member.connected=true;
  return member;
}

export function changeLobby(s:VsCoopLobbyState, m:VsCoopMember, packet:Record<string,unknown>) {
  const {type,...fields}=packet;
  if (type==="start_match") {
    if (!m.isHost || s.members.length<2 || !s.members.every(p=>p.connected && p.charKey && p.ready)) return false;
    s.seed=Array.from(crypto.getRandomValues(new Uint8Array(32)), b=>b.toString(16).padStart(2,"0")).join("");
    s.phase="PLAYING";
    return true;
  }
  if (type!=="lobby_update") return false;
  const parsed=update.safeParse(fields);
  if (!parsed.success) return false;
  const {charKey,ready,stageKey,modifiers,cameraMode}=parsed.data;
  if (!m.isHost && (stageKey || modifiers || cameraMode)) return false;
  if (charKey && s.members.some(other=>other!==m && other.charKey===charKey)) return false;
  if (charKey && charKey!==m.charKey) { m.charKey=charKey; m.ready=false; }
  if (ready && !m.charKey) return false;
  if (ready!==undefined) m.ready=ready;
  if (stageKey) s.stageKey=stageKey;
  if (cameraMode) s.cameraMode=cameraMode;
  if (modifiers) Object.assign(s.modifiers,modifiers);
  return true;
}
