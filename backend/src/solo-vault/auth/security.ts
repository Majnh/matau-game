import type { SoloRole } from "../../contracts/solo";
import { timingSafeEqual } from "node:crypto";
import { HTTPException } from "hono/http-exception";
import type { Context } from "hono";
import { sign, verify } from "hono/jwt";
import { z } from "zod";

export interface Secrets {
  SOLO_ADMIN_USERNAME:string; SOLO_ADMIN_EMAIL:string; SOLO_ADMIN_PASSWORD:string;
  SOLO_APPROVER_EMAIL:string; SOLO_JWT_SECRET:string; RESEND_API_KEY?:string;
  PUBLIC_API_URL:string; SOLO_MAIL_FROM?:string; SOLO_MAIL_REPLY_TO?:string;
}
declare global { interface Env extends Partial<Secrets> {} }
export type Config=Pick<Env,"DB"|"ENVIRONMENT">&Secrets;
export type User={id:string;username:string;email:string;version:number;role:SoloRole;status:"ACTIVE"|"BANNED"};
export type Scope={Bindings:Env;Variables:{config:Config;user:User;input:unknown}};
export type Ctx=Context<Scope>;
export function fail(status:400|401|403|404|409|412|429|503,message:string):never {
  throw new HTTPException(status,{message});
}
export const name=z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,32}$/);
export const identity=z.object({username:name,email:z.string().trim().email().max(254).toLowerCase()});
const sessionIssuer="matau-solo";
const sessionClaims=z.object({sub:z.string().uuid(),ver:z.number().int().positive(),exp:z.number().int().positive(),jti:z.string().optional()});
const passwordMinLength=6;
export const accountPassword=z.string().max(256).refine(value=>value.trim().length>=passwordMinLength);
export function config(e:Env):Config{
  const admin=identity.safeParse({username:e.SOLO_ADMIN_USERNAME,email:e.SOLO_ADMIN_EMAIL});
  if(!admin.success||admin.data.email!==e.SOLO_APPROVER_EMAIL||
    !e.SOLO_ADMIN_PASSWORD||!e.SOLO_JWT_SECRET||e.SOLO_JWT_SECRET.length<32||!e.PUBLIC_API_URL||
    (e.ENVIRONMENT!=="development" && (!e.PUBLIC_API_URL.startsWith("https://")||e.SOLO_ADMIN_PASSWORD.trim().length<passwordMinLength)))
    fail(503,"Solo configuration required");
  return {DB:e.DB,ENVIRONMENT:e.ENVIRONMENT,SOLO_ADMIN_USERNAME:admin.data.username,
    SOLO_ADMIN_EMAIL:admin.data.email,SOLO_ADMIN_PASSWORD:e.SOLO_ADMIN_PASSWORD,
    SOLO_JWT_SECRET:e.SOLO_JWT_SECRET,SOLO_APPROVER_EMAIL:e.SOLO_APPROVER_EMAIL,
    PUBLIC_API_URL:new URL(e.PUBLIC_API_URL).origin,RESEND_API_KEY:e.RESEND_API_KEY,
    SOLO_MAIL_FROM:e.SOLO_MAIL_FROM,SOLO_MAIL_REPLY_TO:e.SOLO_MAIL_REPLY_TO?.trim()||undefined};
}
const bytes=(s:string)=>new TextEncoder().encode(s);
const encode=(b:ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
export const random=()=>encode(crypto.getRandomValues(new Uint8Array(18)).buffer);
export async function mac(e:Config,value:string){
  const key=await crypto.subtle.importKey("raw",bytes(e.SOLO_JWT_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return encode(await crypto.subtle.sign("HMAC",key,bytes(value)));
}
export function same(a:string,b:string){
  const x=bytes(a),y=bytes(b);
  return x.length===y.length && timingSafeEqual(x,y);
}
export async function hash(password:string,salt=random()){
  const key=await crypto.subtle.importKey("raw",bytes(password),"PBKDF2",false,["deriveBits"]);
  const out=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",iterations:100000,salt:bytes(salt)},key,256);
  return salt+"."+encode(out);
}
export async function bootstrap(e:Config){
  const admin=await e.DB.prepare("SELECT username,email FROM solo_users WHERE is_owner=1").first<User>();
  if(!admin)await e.DB.prepare("INSERT OR IGNORE INTO solo_users(id,username,email,password_hash,role,is_owner,created_at) VALUES(?,?,?,?,'ADMIN',1,?)")
    .bind(crypto.randomUUID(),e.SOLO_ADMIN_USERNAME,e.SOLO_ADMIN_EMAIL,await hash(e.SOLO_ADMIN_PASSWORD),Date.now()).run();
  else if(admin.username!==e.SOLO_ADMIN_USERNAME||admin.email!==e.SOLO_ADMIN_EMAIL)fail(503,"Admin mismatch");
}
export async function reserve(c:Ctx,kind:string,limit:number){
  const e=c.var.config,ip=c.req.header("CF-Connecting-IP")||(e.ENVIRONMENT==="development"?"local":"");
  if(!ip)fail(403,"Missing address");
  const key=await mac(e,kind+"/"+ip),id=random(),now=Date.now();
  const result=await e.DB.batch([
    e.DB.prepare("DELETE FROM solo_attempts WHERE ts<=?").bind(now-300000),
    e.DB.prepare("INSERT INTO solo_attempts SELECT ?,?,? WHERE (SELECT count(*) FROM solo_attempts WHERE bucket=?)<?")
      .bind(id,key,now,key,limit)
  ]);
  if(!result[1]?.meta.changes)fail(429,"Try again later");
  return id;
}
export async function login(c:Ctx){
  const e=c.var.config;
  const input=z.object({username:z.union([name,identity.shape.email]),password:z.string().min(1).max(256)}).parse(c.var.input);
  const slot=await reserve(c,"login",5);
  const u=await e.DB.prepare("SELECT id,username,email,password_hash,version,status,CASE WHEN is_owner=1 THEN 'OWNER' ELSE role END AS role FROM solo_users WHERE username=? OR email=?").bind(input.username,input.username).first<User&{password_hash:string}>();
  if(u?.role==="PLAYER" && u.status==="ACTIVE" && input.username===u.email){
    const tokenHash="login:"+await mac(e,"email-login/"+input.password.trim());
    const used=await e.DB.prepare(`DELETE FROM solo_password_resets
      WHERE token_hash=? AND user_id=? AND user_version=? AND expires_at>?
      AND EXISTS(SELECT 1 FROM solo_users WHERE id=? AND version=? AND status='ACTIVE')`)
      .bind(tokenHash,u.id,u.version,Date.now(),u.id,u.version).run();
    if(used.meta.changes){
      await e.DB.prepare("DELETE FROM solo_attempts WHERE id=?").bind(slot).run();
      return issueSession(c,u);
    }
  }
  const digest=await hash(input.password,u?.password_hash.split(".")[0]);
  if(!u||!same(digest,u.password_hash))fail(401,"Invalid login");
  if(u.status==="BANNED")fail(403,"Balatro account locked");
  await e.DB.prepare("DELETE FROM solo_attempts WHERE id=?").bind(slot).run();
  return issueSession(c,u);
}
async function issueSession(c:Ctx,u:User){
  const exp=Math.floor(Date.now()/1000)+86400;
  const jti=random(),db=c.var.config.DB;
  const token=await sign({iss:sessionIssuer,sub:u.id,ver:u.version,exp,jti},c.var.config.SOLO_JWT_SECRET,"HS256");
  await db.batch([
    db.prepare("DELETE FROM solo_sessions WHERE expires_at<=?").bind(Date.now()),
    db.prepare("INSERT INTO solo_sessions(jti,user_id,expires_at) VALUES(?,?,?)").bind(jti,u.id,exp*1000)
  ]);
  return c.json({token,expiresAt:exp*1000,role:u.role,username:u.username});
}
export async function changePassword(c:Ctx){
  const user=c.var.user,db=c.var.config.DB;
  const {currentPassword,newPassword}=z.object({
    currentPassword:z.string().min(1).max(256),
    newPassword:accountPassword,
  }).strict().parse(c.var.input);
  if(currentPassword===newPassword)fail(400,"Password unchanged");
  const slot=await reserve(c,"change-password/"+user.id,5);
  const existing=await db.prepare("SELECT password_hash FROM solo_users WHERE id=? AND version=? AND status='ACTIVE'")
    .bind(user.id,user.version).first<string>("password_hash");
  if(!existing)fail(401,"Session revoked");
  if(!same(await hash(currentPassword,existing.split(".")[0]),existing))fail(400,"Incorrect current password");
  const [updated]=await db.batch([
    db.prepare("UPDATE solo_users SET password_hash=?,version=version+1 WHERE id=? AND version=? AND status='ACTIVE'")
      .bind(await hash(newPassword),user.id,user.version),
    db.prepare("DELETE FROM solo_attempts WHERE id=? AND changes()=1").bind(slot),
  ]);
  if(!updated?.meta.changes)fail(401,"Session revoked");
  return issueSession(c,{...user,version:user.version+1});
}
export async function readSession(e:Config,token:string){
  const parts=token.split(".");
  if(parts.length===3){
    try{
      const {sub,ver,jti}=sessionClaims.parse(await verify(token,e.SOLO_JWT_SECRET,{alg:"HS256",iss:sessionIssuer}));
      return {id:sub,version:ver,jti};
    }catch{fail(401,"Sign in");}
  }
  // Sessions issued before JWT adoption retain their original expiration.
  const [id,version,expiry,nonce,sig]=parts;
  if(parts.length!==5||!id||!version||!expiry||!nonce||!sig||!(Number(expiry)>Date.now())||
    !same(sig,await mac(e,"session/"+[id,version,expiry,nonce].join("."))))fail(401,"Sign in");
  return {id,version};
}
export async function session(c:Ctx){
  const e=c.var.config,token=c.req.header("Authorization")?.match(/^Bearer ([\w.-]{1,512})$/)?.[1]||"";
  const {id,version}=await readSession(e,token);
  const user=await e.DB.prepare("SELECT id,username,email,CASE WHEN is_owner=1 THEN 'OWNER' ELSE role END AS role,status,version FROM solo_users WHERE id=?")
    .bind(id).first<User>();
  if(!user)fail(403,"Balatro account deleted");
  if(user.status==="BANNED")fail(403,"Balatro account locked");
  if(user.version!==Number(version))fail(401,"Session revoked");
  return user;
}
