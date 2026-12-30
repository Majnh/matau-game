import {Hono} from "hono";
import type {VsProfile,VsSaveSnapshot} from "../../contracts/vampire-survivors";
import {fail,type Ctx,type Scope} from "../auth/security";
import {applyCommand,newProfile,unlock} from "./saves";
import {action} from "./schema";

async function save(c:Ctx){
  const {id,version,role}=c.var.user,db=c.env.DB;
  const input=c.req.method==="POST"?action.parse(c.var.input):null;
  if(input?.command.type==="masterUnlock"&&role!=="OWNER")fail(403,"Owner only");
  if(!input){
    await db.prepare("INSERT OR IGNORE INTO vs_profiles(user_id,data,updated_at) VALUES(?,?,?)")
      .bind(id,JSON.stringify(newProfile()),Date.now()).run();
  }
  const row=await db.prepare(`SELECT p.data,p.revision,a.profile AS alternate FROM vs_profiles p
    LEFT JOIN vs_alternate_saves a USING(user_id) WHERE p.user_id=?`).bind(id)
    .first<{data:string;revision:number;alternate:string|null}>();
  if(!row||input&&input.revision!==row.revision)fail(412,"Reload save");
  let profile:VsProfile=JSON.parse(row.data);
  if(profile.unlockAll)unlock(profile);
  let switching=false;
  const snapshot=(revision:number):VsSaveSnapshot=>({revision,profile,hasAlternateSave:switching||row.alternate!==null});
  if(!input)return c.json(snapshot(row.revision));
  const a=input.command;
  if(a.type==="masterUnlock"){
    switching=a.enabled!==!!profile.unlockAll;
    if(!switching)return c.json(snapshot(row.revision));
    if(row.alternate){profile=JSON.parse(row.alternate);if(a.enabled)unlock(profile);}
    else if(a.enabled)unlock(profile);
    else fail(412,"Missing backup");
  }else applyCommand(profile,a);
  if(!Number.isSafeInteger(profile.gold+profile.powerUpSpentGold)||!Number.isFinite(profile.totalHealed)
    ||!Number.isSafeInteger(profile.totalKills))fail(400,"Profile overflow");
  const now=Date.now(),data=JSON.stringify(profile);
  if(data.length>900000)fail(400,"Profile too large");
  const statements=[db.prepare(`UPDATE vs_profiles SET revision=revision+1,data=?,updated_at=?
    WHERE user_id=? AND revision=? AND EXISTS(
      SELECT 1 FROM solo_users WHERE id=? AND status='ACTIVE' AND version=?
      AND (CASE WHEN is_owner=1 THEN 'OWNER' ELSE role END)=?)`)
    .bind(data,now,id,row.revision,id,version,role)];
  if(switching)statements.push(db.prepare(`INSERT INTO vs_alternate_saves(user_id,profile,updated_at)
    SELECT ?,?,? WHERE changes()=1 ON CONFLICT(user_id) DO UPDATE SET
    profile=excluded.profile,updated_at=excluded.updated_at`).bind(id,row.data,now));
  const [result]=await db.batch(statements);
  if(!result?.meta.changes)fail(412,"Reload save");
  return c.json(snapshot(row.revision+1));
}
export const vsRoutes=new Hono<Scope>();
vsRoutes.get("/save",save);
vsRoutes.post("/action",save);
