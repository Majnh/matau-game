import { z } from "zod";
import { fail,hash,identity,mac,random,reserve,same,type Config,type Ctx } from "./security";

const esc=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export async function send(e:Config,to:string,subject:string,html:string){
  if(!e.RESEND_API_KEY)return false;
  try{
    const reply=await fetch("https://api.resend.com/emails",{
      method:"POST",redirect:"manual",signal:AbortSignal.timeout(8000),
      headers:{Authorization:"Bearer "+e.RESEND_API_KEY,"Content-Type":"application/json"},
      body:JSON.stringify({from:e.SOLO_MAIL_FROM||"MaTau <onboarding@resend.dev>",reply_to:e.SOLO_MAIL_REPLY_TO,to:[to],subject,html})
    });
    await reply.body?.cancel();
    return reply.ok;
  }catch{return false;}
}
export async function requestAccess(c:Ctx){
  const e=c.var.config;
  const {username,email,note}=identity.extend({note:z.string().trim().max(500).default("")}).parse(c.var.input);
  await reserve(c,"request",3);
  const id=crypto.randomUUID(),nonce=random(),now=Date.now(),expires=now+172800000;
  const result=await e.DB.batch([
    e.DB.prepare("UPDATE solo_access_requests SET status='REJECTED',decision_token_hash=NULL WHERE status='PENDING' AND expires_at<=?").bind(now),
    e.DB.prepare(`INSERT OR IGNORE INTO solo_access_requests(id,username,email,note,decision_token_hash,expires_at,created_at)
      SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM solo_users WHERE username=? OR email=?)`)
      .bind(id,username,email,note,await mac(e,"nonce/"+nonce),expires,now,username,email)
  ]);
  if(result[1]?.meta.changes){
    const link=async(action:string)=>{
      const body=[id,nonce,expires].join(".");
      const sig=await mac(e,"decision/"+action+"/"+body);
      return e.PUBLIC_API_URL+"/api/solo/email-decision?token="+body+"."+sig+"&action="+action;
    };
    const yes=await link("approve"),no=await link("reject");
    if(!e.RESEND_API_KEY&&e.ENVIRONMENT==="development")
      console.info("[MATAU][ROOM:system][GAME:solo] local",yes,no);
    else if(!await send(e,e.SOLO_APPROVER_EMAIL,"Balatro · "+username,
      '<h2>'+username+' · '+esc(email)+'</h2><p>'+esc(note)+'</p><p>48h</p>'+
      '<p><a style="background:#136846;color:white;padding:12px" href="'+esc(yes)+'">✅ ĐỒNG Ý & CẤP MẬT KHẨU / Approve</a></p><br>'+
      '<p><a style="background:#982443;color:white;padding:12px" href="'+esc(no)+'">❌ TỪ CHỐI / Reject</a></p>'))
      console.error("[MATAU][ROOM:system][GAME:solo] Approval mail unavailable, review in admin");
  }
  return c.json({status:"PENDING"},202);
}
type Account={username:string;email:string};
async function credentials(e:Config,u:Account,password:string){
  const mailed=await send(e,u.email,"MaTau · Balatro",
    "<h2>Balatro</h2><p>Tên đăng nhập / Username: "+u.username+
    "</p><p>Mật khẩu tạm / Temporary password</p><code>"+password+"</code>"+
    "<p>Sau khi đăng nhập, vào Cài đặt → Đổi mật khẩu. / After signing in, go to Settings → Change password.</p>");
  return {username:u.username,password,mailed};
}
async function decide(e:Config,id:string,action:"approve"|"reject",nonce?:string){
  const constraint=" WHERE id=? AND status='PENDING' AND expires_at>?"+(nonce?" AND decision_token_hash=?":"");
  const proof=nonce?[await mac(e,"nonce/"+nonce)]:[];
  if(action==="reject"){
    const r=await e.DB.prepare("UPDATE solo_access_requests SET status='REJECTED',decision_token_hash=NULL"+constraint).bind(id,Date.now(),...proof).run();
    if(!r.meta.changes)fail(409,"Expired or used");
    return {status:"REJECTED"} as const;
  }
  const password=random();
  // The insert trigger consumes this request and creates both private rows atomically.
  const u=await e.DB.prepare(`INSERT OR IGNORE INTO solo_users(id,username,email,password_hash,created_at)
    SELECT id,username,email,?,? FROM solo_access_requests`+constraint+" RETURNING username,email")
    .bind(await hash(password),Date.now(),id,Date.now(),...proof).first<Account>();
  if(!u)fail(409,"Expired or used");
  return {status:"APPROVED",...await credentials(e,u,password)} as const;
}
export async function emailDecision(c:Ctx){
  if(c.req.method!=="GET"||/prefetch/i.test(c.req.header("Sec-Purpose")||c.req.header("Purpose")||""))fail(403,"No preview");
  const e=c.var.config;
  const {token,action}=z.object({token:z.string().max(240),action:z.enum(["approve","reject"])}).parse(c.req.query());
  const [id,nonce,exp,sig,...extra]=token.split(".");
  if(!id||!nonce||!sig||!exp||extra.length||!(+exp>Date.now())||
    !same(sig,await mac(e,"decision/"+action+"/"+[id,nonce,exp].join("."))))fail(403,"Invalid link");
  const result=await decide(e,id,action,nonce);
  const msg=result.status==="REJECTED"?"Đã từ chối / Rejected":
    result.username+"<p>"+(result.mailed?"Đã gửi email / Email sent":
      "Đã duyệt. Đặt lại mật khẩu trong trang Admin để cấp cho người chơi. / Approved. Reset the password in Admin to share it with the player.")+"</p>";
  return c.html('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">'+
    '<style>body{margin:12vh auto;text-align:center;background:#10162b;color:white;font:18px system-ui}code{color:#ffda75}</style>'+
    '<h1>Balatro</h1>'+msg);
}
export async function dashboard(c:Ctx){
  const db=c.env.DB;
  const [requests,users]=await db.batch([
    db.prepare("SELECT id,username,email,note,expires_at FROM solo_access_requests WHERE status='PENDING' AND expires_at>? ORDER BY created_at").bind(Date.now()),
    db.prepare("SELECT id,username,email,status FROM solo_users WHERE role='PLAYER' ORDER BY created_at DESC")
  ]);
  return c.json({requests:requests!.results,users:users!.results});
}
export async function manage(c:Ctx){
  const e=c.var.config;
  const cmd=z.union([identity.extend({action:z.literal("create")}),z.object({
    id:z.string().uuid(),action:z.enum(["approve","reject","ban","unban","reset","delete"])
  })]).parse(c.var.input);
  if(cmd.action==="approve"||cmd.action==="reject")return c.json(await decide(e,cmd.id,cmd.action));
  if(cmd.action==="delete"){
    const result=await e.DB.prepare("DELETE FROM solo_users WHERE id=? AND role='PLAYER'").bind(cmd.id).run();
    if(!result.meta.changes)fail(404,"Player missing");
    return c.json({ok:true});
  }
  if(cmd.action==="ban"||cmd.action==="unban"){
    const result=await e.DB.prepare("UPDATE solo_users SET version=version+1,status=? WHERE id=? AND role='PLAYER'")
      .bind(cmd.action==="ban"?"BANNED":"ACTIVE",cmd.id).run();
    if(!result.meta.changes)fail(404,"Player missing");
    return c.json({ok:true});
  }
  const password=random(),digest=await hash(password);
  const stmt=cmd.action==="create"?
    e.DB.prepare("INSERT OR IGNORE INTO solo_users(id,username,email,password_hash,created_at) VALUES(?,?,?,?,?) RETURNING username,email")
      .bind(crypto.randomUUID(),cmd.username,cmd.email,digest,Date.now()):
    e.DB.prepare("UPDATE solo_users SET password_hash=?,version=version+1 WHERE id=? AND role='PLAYER' RETURNING username,email")
      .bind(digest,cmd.id);
  const u=await stmt.first<Account>();
  if(!u){
    if(cmd.action!=="create")fail(404,"Player missing");
    if(cmd.username===e.SOLO_ADMIN_USERNAME||cmd.email===e.SOLO_ADMIN_EMAIL)fail(409,"Admin account already exists");
    const taken=await e.DB.prepare("SELECT EXISTS(SELECT 1 FROM solo_users WHERE username=?) AS taken")
      .bind(cmd.username).first<number>("taken");
    fail(409,taken?"Username already exists":"Email already exists");
  }
  return c.json(await credentials(e,u,password));
}
