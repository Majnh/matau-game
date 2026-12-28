import {z} from "zod";
import type {SoloProfile,SoloCommand,SoloRunView} from "../contracts/solo";
import {fail,type Ctx} from "./auth/security";
import {initial,discoveryPercent,type Run} from "./engine/state";
import {jokerUnlocked} from "./engine/items";
import {jokers} from "./engine/catalog-jokers";
import {bosses} from "./engine/catalog-bosses";
import {transition} from "./engine/run-controller";

const int=z.number().int().nonnegative(),key=z.string().min(1).max(64),targetCardIds=int.array().max(5).optional();
const schema=z.object({revision:int,command:z.union([
 z.object({type:z.literal("profile"),language:z.enum(["vi","en"]).optional(),tutorialSkipped:z.boolean().optional(),unlockAll:z.boolean().optional(),
   prefs:z.object({gameSpeed:z.union([z.literal(1),z.literal(2),z.literal(4)]),volume:int.max(100),musicVolume:int.max(100).optional(),
     crtEnabled:z.boolean(),highContrastCards:z.boolean()}).strict().optional()}).strict(),
 z.object({type:z.literal("startRun"),deckKey:key.optional(),stakeKey:key.optional(),challengeId:int.max(19).optional(),
   seed:z.string().trim().min(1).max(64).optional(),ante:int.min(1).max(12).optional(),
   bossKey:key.optional(),master:z.boolean().optional()}).strict(),
 z.object({type:z.enum(["playHand","discardHand","reorderHand","reorderJokers"]),ids:int.array().max(512)}).strict(),
 z.object({type:z.enum(["resumeRun","selectBlind","skipBlind","rerollBoss","cashOut","buyVoucher","skipPack","rerollShop","leaveShop","continueEndless"])}).strict(),
 z.object({type:z.literal("sortHand"),by:z.enum(["rank","suit"])}).strict(),
 z.object({type:z.enum(["sellJoker","sellConsumable","openPack"]),id:int}).strict(),
 z.object({type:z.enum(["useConsumable","pickPackOption"]),id:int,targetCardIds}).strict(),
 z.object({type:z.literal("buyShopItem"),id:int,buyAndUse:z.boolean().optional(),targetCardIds}).strict(),
 // Backward-compatible start and select requests from the previous API.
 z.object({type:z.literal("start"),master:z.boolean().optional(),ante:int.min(1).max(12).optional(),boss:int.max(27).optional()})
   .strict().transform(x=>({type:"startRun" as const,master:x.master,ante:x.ante,bossKey:bosses[x.boss??-1]?.key})),
 z.object({type:z.literal("select")}).strict().transform(()=>({type:"selectBlind" as const}))
])}).strict();

export function expose(r:Run|null):SoloRunView|null{
  if(!r)return null;
  const {schema,serial,streams,pile,played,bossHistory,mouth,ox,bossRerolled,extinct,skips,unused,endless,baseSize,
    freeRolls,paidRoll,ectoplasm,lastUsed,packReturn,pendingPacks,seen,extraVouchers,voucherBought,discardStart,
    couponIds,peakJokers,firstHandWins,progress,blindsSeen,known,debuffIds,playedHearts,...view}=r;
  const remaining=new Set(pile);
  const result={...view,seed:r.isSeeded||r.master||["VICTORY","GAME_OVER"].includes(r.phase)?r.seed:"",
    runStats:{...r.runStats,blindsSkipped:r.skips,unusedDiscards:r.unused},
    drawPileCount:pile.length,remainingDeck:r.fullDeck.filter(c=>remaining.has(c.id)),
    lastUsedConsumable:lastUsed&&(lastUsed.set==="tarot"||lastUsed.set==="planet")?{set:lastUsed.set,key:lastUsed.key}:null,
    boss:bosses.findIndex(b=>b.key===r.bossKey)};
  return result;
}
export async function save(c:Ctx){
  const {id,role,version,username}=c.var.user,db=c.env.DB;
  const since=c.req.method==="GET"?c.req.query("since"):undefined;
  if(since!==undefined){
    const revision=await db.prepare("SELECT revision FROM solo_saves WHERE user_id=?").bind(id).first<number>("revision");
    if(revision!==null&&String(revision)===since)return c.json(null);
  }
  const row=await db.prepare(`SELECT s.data AS run,p.data AS profile,s.revision
    FROM solo_saves s JOIN solo_profiles p USING(user_id) WHERE s.user_id=?`).bind(id)
    .first<{run:string|null;profile:string;revision:number}>();
  if(!row)fail(404,"Save missing");
  const stored:Run|null=row.run?JSON.parse(row.run):null;
  const prev=stored?.schema===2?stored:null;
  const savedProfile:Partial<SoloProfile>=JSON.parse(row.profile);
  const profile:SoloProfile={...initial(),...savedProfile};
  // Older admin profiles could use the five starter decks before their first profile write.
  if(!savedProfile.decks&&(role==="ADMIN"||stored))profile.decks=[0,1,2,3,4];
  if(savedProfile.discoveryPercent===undefined)profile.discoveryPercent=discoveryPercent(profile);
  const snapshot=(revision:number,p:SoloProfile,r:Run|null)=>{
    const unrestricted=Boolean(p.unlockAll||r?.master||r?.challengeId!==undefined);
    const known=r?[...new Set([...p.discovered,...r.known??[]])]:p.discovered;
    const progress={...p.progress,...r?.progress};
    const unlockedJokers=jokers.filter(j=>jokerUnlocked(j,known,progress,unrestricted)).map(j=>j.order);
    return c.json({revision,profile:p,run:expose(r),unlockedJokers});
  };
  if(c.req.method==="GET")return snapshot(row.revision,profile,prev);
  const input=schema.parse(c.var.input);
  const a:SoloCommand=input.command;
  // Older clients automatically replay commands on 409. A failed revision precondition must stop that write.
  if(row.revision!==input.revision)fail(412,"Reload save");
  if(a.type==="resumeRun"){
    if(!prev||prev.phase==="GAME_OVER")fail(409,"No active run");
    return snapshot(row.revision,profile,prev);
  }
  const admin=role==="ADMIN"&&username===c.var.config.SOLO_ADMIN_USERNAME;
  if(a.type==="startRun"&&!admin&&(a.master||a.ante!==undefined||a.bossKey!==undefined))fail(403,"Admin only");
  const next=transition(prev,profile,a,admin);
  const data=a.type==="profile"?row.run:JSON.stringify(next.run);
  // A settings change may arrive from an older client. Persist only the fields it edits.
  let profileData:Partial<SoloProfile>=next.profile;
  if(a.type==="profile"&&!a.unlockAll){
    profileData={...savedProfile};
    if(a.prefs)profileData.prefs=next.profile.prefs;
    if(a.language)profileData.language=a.language;
    if(a.tutorialSkipped!==undefined)profileData.tutorialSkipped=a.tutorialSkipped;
  }
  const [updated]=await db.batch([
    db.prepare(`UPDATE solo_saves SET revision=revision+1,data=?,updated_at=? WHERE user_id=? AND revision=?
       AND EXISTS(SELECT 1 FROM solo_users WHERE id=? AND status='ACTIVE' AND version=?)`)
      .bind(data,Date.now(),id,row.revision,id,version),
    db.prepare("UPDATE solo_profiles SET data=? WHERE user_id=? AND changes()=1").bind(JSON.stringify(profileData),id)
  ]);
  if(!updated?.meta.changes)fail(412,"Reload save");
  return snapshot(row.revision+1,next.profile,next.run);
}
