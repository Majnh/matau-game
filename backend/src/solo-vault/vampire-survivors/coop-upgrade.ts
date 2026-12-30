import { config, readSession } from "../auth/security";

export async function coopUpgrade(request: Request, env: Env, rawCode: string) {
  const code = rawCode.toUpperCase();
  const origin = request.headers.get("Origin");
  if (!/^[A-Z0-9]{6}$/.test(code) || new URL(request.url).search) return new Response(null, { status: 400 });
  if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response(null, { status: 426 });
  if (!origin || !env.ALLOWED_ORIGINS.split(",").some(o => o.trim() === origin))
    return new Response(null, { status: 403 });
  const protocols = request.headers.get("Sec-WebSocket-Protocol")?.split(",").map(p => p.trim()) ?? [];
  const token = protocols.find(p => /^vs\.token\.[\w.-]{1,512}$/.test(p))?.slice(9);
  const identity = token && await readSession(config(env), token).catch(() => null);
  if (!identity || !identity.jti) return new Response(null, { status: 401 });
  const user = await env.DB.prepare(`SELECT u.id,u.username FROM solo_sessions s JOIN solo_users u ON s.user_id=u.id
    WHERE s.jti=? AND s.expires_at>? AND u.id=? AND u.version=? AND u.status='ACTIVE'`)
    .bind(identity.jti, Date.now(), identity.id, identity.version).first<{ id: string; username: string }>();
  if (!user) return new Response(null, { status: 401 });
  // Forward only verified identity. Never forward credentials, cookies or arbitrary client headers.
  const headers = new Headers({ Upgrade: "websocket", "X-User": user.id, "X-Name": user.username });
  if (protocols.includes("vs")) headers.set("Sec-WebSocket-Protocol", "vs");
  return env.VS_COOP_ROOM.getByName(code).fetch("https://coop/" + code, { headers });
}
