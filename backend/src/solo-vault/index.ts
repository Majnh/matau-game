import {Hono} from "hono";
import {HTTPException} from "hono/http-exception";
import {bodyLimit} from "hono/body-limit";
import {ZodError} from "zod";
import {bootstrap,changePassword,config,fail,login,session,type Scope} from "./auth/security";
import {dashboard,emailDecision,emailPassword,manage,requestAccess} from "./auth/access";
import {forgotPassword,resetPassword} from "./auth/reset";
import {catalog} from "./engine/state";
import {save} from "./saves";
import {vsRoutes} from "./vampire-survivors";

export const solo=new Hono<Scope>();
solo.onError((err,c)=>{
  if(err instanceof HTTPException)return c.json({error:err.message},err.status);
  if(err instanceof ZodError||err instanceof SyntaxError||err instanceof RangeError)return c.json({error:"Invalid input or move"},400);
  console.error("[MATAU][ROOM:system][GAME:solo] Request failed",err.name);
  return c.json({error:"Solo unavailable"},500);
});
solo.use("*",bodyLimit({maxSize:8192}),async(c,next)=>{
  c.header("Cache-Control","no-store");
  c.header("Referrer-Policy","no-referrer");
  c.header("Content-Security-Policy","default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'");
  const e=config(c.env);c.set("config",e);
  if(c.req.method==="POST"){
    if(!c.req.header("content-type")?.startsWith("application/json"))fail(400,"JSON required");
    c.set("input",await c.req.json());
  }
  if(c.req.path.endsWith("/email-password")||c.req.path.endsWith("/login")||c.req.path.endsWith("/request-access"))await bootstrap(e);
  await next();
});
solo.post("/login",login);
solo.post("/email-password",emailPassword);
solo.post("/request-access",requestAccess);
solo.post("/forgot-password",forgotPassword);
solo.post("/reset-password",resetPassword);
solo.get("/email-decision",emailDecision);
solo.use("*",async(c,next)=>{
  const user=await session(c);c.set("user",user);

  await next();
});
solo.route("/vs",vsRoutes);
solo.use("/admin",async(c,next)=>{if(c.var.user.role!=="OWNER"&&c.var.user.role!=="ADMIN")fail(403,"Admin only");await next();});
solo.get("/admin",dashboard);
solo.post("/admin",manage);
solo.get("/session",c=>c.json({ok:true,role:c.var.user.role}));
solo.get("/catalog",c=>c.json(catalog));
solo.post("/change-password",changePassword);
solo.get("/save",save);
solo.post("/action",save);
